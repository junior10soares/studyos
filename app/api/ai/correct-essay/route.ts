import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { aiErrorResponse, generateTextStream } from '@/lib/ai'
import { PROMPTS } from '@/lib/prompts'

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return new Response('Unauthorized', { status: 401 })

  const { theme, essay } = await req.json()

  if (!essay) {
    return new Response('Cole o texto da redação.', { status: 400 })
  }

  try {
    const stream = await generateTextStream({
      systemInstruction: PROMPTS.essayCorrector,
      messages: [{
        role: 'user',
        content: `Tema da redação: ${theme || 'não informado'}\n\nTexto da redação:\n${essay}\n\nRetorne APENAS um JSON no formato:\n{ "scores": { "normaCulta": 0, "compreensaoTema": 0, "selecaoArgumentos": 0, "coesaoCoerencia": 0, "propostaIntervencao": 0 }, "total": 0, "pontosFortes": ["..."], "pontosAMelhorar": ["..."], "sugestoesReescrita": ["..."] }`,
      }],
      maxOutputTokens: 6000,
    })
    return new Response(stream)
  } catch (err) {
    return aiErrorResponse(err)
  }
}
