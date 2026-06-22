import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { aiErrorResponse, generateTextStream } from '@/lib/ai'
import { PROMPTS } from '@/lib/prompts'

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return new Response('Unauthorized', { status: 401 })

  const { text } = await req.json()

  if (!text) {
    return new Response('Cole o texto para gerar os flashcards.', { status: 400 })
  }

  try {
    const stream = await generateTextStream({
      systemInstruction: PROMPTS.flashcards,
      messages: [{ role: 'user', content: text }],
      maxOutputTokens: 4000,
    })
    return new Response(stream)
  } catch (err) {
    return aiErrorResponse(err)
  }
}
