import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { aiErrorResponse, generateTextStream } from '@/lib/ai'
import { PROMPTS } from '@/lib/prompts'

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return new Response('Unauthorized', { status: 401 })

  const { subjects, examDate } = await req.json()

  if (!Array.isArray(subjects) || subjects.length === 0) {
    return new Response('Informe ao menos uma matéria.', { status: 400 })
  }

  try {
    const stream = await generateTextStream({
      systemInstruction: PROMPTS.studyPlan,
      messages: [{
        role: 'user',
        content: `Matérias: ${subjects.join(', ')}\nData da prova: ${examDate || 'não informada'}\nCrie um plano de estudos detalhado.`,
      }],
      maxOutputTokens: 8000,
    })
    return new Response(stream)
  } catch (err) {
    return aiErrorResponse(err)
  }
}
