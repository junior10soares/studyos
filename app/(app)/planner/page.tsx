"use client"

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAiStream } from '@/lib/useAiStream'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/Label'
import { Button } from '@/components/ui/Button'
import type { PlanWeek } from '@/types'

function extractJson(text: string): { weeks: PlanWeek[] } | null {
  const match = text.match(/\{[\s\S]*\}/)
  if (!match) return null
  try {
    return JSON.parse(match[0])
  } catch {
    return null
  }
}

export default function PlannerPage() {
  const supabase = createClient()
  const { run, isLoading, error, setError } = useAiStream()
  const [subjectsInput, setSubjectsInput] = useState('')
  const [examDate, setExamDate] = useState('')
  const [plan, setPlan] = useState<{ weeks: PlanWeek[] } | null>(null)
  const [saved, setSaved] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaved(false)
    const subjects = subjectsInput.split(',').map((s) => s.trim()).filter(Boolean)
    if (subjects.length === 0) return

    const text = await run('/api/ai/generate-plan', { subjects, examDate })
    if (!text) return

    const parsed = extractJson(text)
    setPlan(parsed)

    if (!parsed?.weeks?.length) {
      setError('Não consegui interpretar o plano gerado pela IA. Tente novamente.')
      return
    }

    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      await supabase.from('study_plans').insert({
        user_id: user.id,
        title: `Plano de estudos — ${subjects.join(', ')}`,
        exam_date: examDate || null,
        plan_json: parsed,
      })
      setSaved(true)
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="subjects">Matérias (separadas por vírgula)</Label>
            <Input
              id="subjects"
              placeholder="Matemática, Português, Biologia"
              value={subjectsInput}
              onChange={(e) => setSubjectsInput(e.target.value)}
              required
            />
          </div>
          <div>
            <Label htmlFor="examDate">Data da prova</Label>
            <Input
              id="examDate"
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <Button type="submit" isLoading={isLoading}>
            Gerar plano de estudos
          </Button>
        </form>
      </Card>

      {saved && (
        <p className="text-sm text-green-700">Plano gerado e salvo com sucesso.</p>
      )}

      {plan?.weeks?.map((week) => (
        <Card key={week.week}>
          <h3 className="mb-3 font-semibold text-gray-900">Semana {week.week}</h3>
          <div className="space-y-2">
            {week.days.map((day, i) => (
              <div key={i} className="rounded-lg border border-gray-100 p-3">
                <div className="flex items-center justify-between">
                  <span className="font-medium">{day.day}</span>
                  <span className="text-sm text-gray-500">{day.subject} · {day.hours}h</span>
                </div>
                {day.topics?.length > 0 && (
                  <ul className="mt-1 list-inside list-disc text-sm text-gray-600">
                    {day.topics.map((topic, j) => <li key={j}>{topic}</li>)}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </Card>
      ))}
    </div>
  )
}
