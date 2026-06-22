import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { aiErrorResponse, generateTextStream } from '@/lib/ai'
import { PROMPTS } from '@/lib/prompts'

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return new Response('Unauthorized', { status: 401 })

  const { topic, text } = await req.json()

  if (!topic && !text) {
    return new Response('Informe um tema ou um texto de referência.', { status: 400 })
  }

  try {
    const stream = await generateTextStream({
      systemInstruction: PROMPTS.quiz,
      messages: [{
        role: 'user',
        content: text
          ? `Crie o quiz a partir do texto:\n\n${text}`
          : `Crie o quiz sobre o tema: ${topic}`,
      }],
      maxOutputTokens: 8000,
    })
    return new Response(stream)
  } catch (err) {
    return aiErrorResponse(err)
  }
}
