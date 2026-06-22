import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { aiErrorResponse, generateTextStream } from '@/lib/ai'
import { PROMPTS } from '@/lib/prompts'
import type { ChatMessage } from '@/types'

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return new Response('Unauthorized', { status: 401 })

  const { messages }: { messages: ChatMessage[] } = await req.json()

  const [{ data: sessions }, { data: quizResults }] = await Promise.all([
    supabase
      .from('study_sessions')
      .select('duration_minutes')
      .eq('user_id', user.id),
    supabase
      .from('quiz_results')
      .select('score, total')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(5),
  ])

  const totalHours = (sessions ?? []).reduce((acc, s) => acc + s.duration_minutes, 0) / 60
  const avgScore = quizResults?.length
    ? quizResults.reduce((acc, q) => acc + q.score / q.total, 0) / quizResults.length
    : null

  const progress = `Total estudado: ${totalHours.toFixed(1)}h. ` +
    (avgScore !== null
      ? `Média nos últimos ${quizResults!.length} quizzes: ${(avgScore * 100).toFixed(0)}%.`
      : 'Ainda não fez nenhum quiz.')

  try {
    const stream = await generateTextStream({
      systemInstruction: PROMPTS.coach(progress),
      messages,
      maxOutputTokens: 1500,
    })
    return new Response(stream)
  } catch (err) {
    return aiErrorResponse(err)
  }
}
