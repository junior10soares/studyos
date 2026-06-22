"use client"

import { useState } from 'react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import type { QuizQuestion } from '@/types'

const OPTION_KEYS: Array<keyof QuizQuestion['options']> = ['A', 'B', 'C', 'D']

export function QuizResult({
  questions,
  onFinish,
}: {
  questions: QuizQuestion[]
  onFinish: (score: number) => void
}) {
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [submitted, setSubmitted] = useState(false)

  function handleSubmit() {
    const score = questions.reduce(
      (acc, q, i) => acc + (answers[i] === q.answer ? 1 : 0),
      0
    )
    setSubmitted(true)
    onFinish(score)
  }

  return (
    <div className="space-y-4">
      {questions.map((q, i) => (
        <Card key={i}>
          <p className="mb-3 font-medium text-gray-900">{i + 1}. {q.question}</p>
          <div className="space-y-2">
            {OPTION_KEYS.map((key) => {
              const isSelected = answers[i] === key
              const isCorrect = submitted && key === q.answer
              const isWrongSelected = submitted && isSelected && key !== q.answer
              return (
                <button
                  key={key}
                  type="button"
                  disabled={submitted}
                  onClick={() => setAnswers((prev) => ({ ...prev, [i]: key }))}
                  className={`block w-full rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                    isCorrect
                      ? 'border-green-500 bg-green-50'
                      : isWrongSelected
                      ? 'border-red-500 bg-red-50'
                      : isSelected
                      ? 'border-brand bg-brand/5'
                      : 'border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <strong>{key})</strong> {q.options[key]}
                </button>
              )
            })}
          </div>
          {submitted && (
            <p className="mt-3 text-sm text-gray-600">{q.explanation}</p>
          )}
        </Card>
      ))}

      {!submitted && (
        <Button
          onClick={handleSubmit}
          disabled={Object.keys(answers).length < questions.length}
        >
          Corrigir quiz
        </Button>
      )}
    </div>
  )
}
