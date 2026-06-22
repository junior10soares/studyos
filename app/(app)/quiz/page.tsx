"use client"

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAiStream } from '@/lib/useAiStream'
import { QuizForm } from '@/components/quiz/QuizForm'
import { QuizResult } from '@/components/quiz/QuizResult'
import type { QuizQuestion } from '@/types'

function extractJson(text: string): { questions: QuizQuestion[] } | null {
  const match = text.match(/\{[\s\S]*\}/)
  if (!match) return null
  try {
    return JSON.parse(match[0])
  } catch {
    return null
  }
}

export default function QuizPage() {
  const supabase = createClient()
  const { run, isLoading, error, setError } = useAiStream()
  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null)
  const [resultMessage, setResultMessage] = useState<string | null>(null)

  async function handleGenerate({ topic, text }: { topic: string; text: string }) {
    setResultMessage(null)
    const responseText = await run('/api/ai/generate-quiz', { topic, text })
    if (!responseText) return

    const parsed = extractJson(responseText)
    if (!parsed?.questions?.length) {
      setError('Não consegui interpretar o quiz gerado pela IA. Tente novamente.')
      return
    }
    setQuestions(parsed.questions)
  }

  async function handleFinish(score: number) {
    if (!questions) return
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      await supabase.from('quiz_results').insert({
        user_id: user.id,
        score,
        total: questions.length,
        questions_json: { questions },
      })
    }
    setResultMessage(`Você acertou ${score} de ${questions.length} questões.`)
  }

  return (
    <div className="space-y-6">
      <QuizForm onSubmit={handleGenerate} isLoading={isLoading} error={error} />
      {resultMessage && <p className="text-sm font-medium text-brand">{resultMessage}</p>}
      {questions && <QuizResult questions={questions} onFinish={handleFinish} />}
    </div>
  )
}
