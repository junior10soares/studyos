"use client"

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAiStream } from '@/lib/useAiStream'
import { sm2 } from '@/lib/sm2'
import { Card } from '@/components/ui/Card'
import { Textarea } from '@/components/ui/Textarea'
import { Button } from '@/components/ui/Button'
import { FlashcardViewer } from '@/components/flashcards/FlashcardViewer'
import type { Flashcard } from '@/types'

function extractJson(text: string): { flashcards: { front: string; back: string }[] } | null {
  const match = text.match(/\{[\s\S]*\}/)
  if (!match) return null
  try {
    return JSON.parse(match[0])
  } catch {
    return null
  }
}

export default function FlashcardsPage() {
  const supabase = createClient()
  const { run, isLoading, error, setError } = useAiStream()
  const [text, setText] = useState('')
  const [dueCards, setDueCards] = useState<Flashcard[]>([])

  async function loadDueCards() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data } = await supabase
      .from('flashcards')
      .select('*')
      .eq('user_id', user.id)
      .lte('next_review', new Date().toISOString().slice(0, 10))
    setDueCards(data ?? [])
  }

  useEffect(() => {
    loadDueCards()
  }, [])

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault()
    const responseText = await run('/api/ai/generate-flashcards', { text })
    if (!responseText) return

    const parsed = extractJson(responseText)
    if (!parsed?.flashcards?.length) {
      setError('Não consegui interpretar os flashcards gerados pela IA. Tente novamente.')
      return
    }

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    await supabase.from('flashcards').insert(
      parsed.flashcards.map((c) => ({ user_id: user.id, front: c.front, back: c.back }))
    )
    setText('')
    loadDueCards()
  }

  async function handleReview(card: Flashcard, quality: number) {
    const updated = sm2(
      { easeFactor: card.ease_factor, intervalDays: card.interval_days, repetitions: card.repetitions },
      quality
    )
    const nextReview = new Date()
    nextReview.setDate(nextReview.getDate() + updated.intervalDays)

    await supabase
      .from('flashcards')
      .update({
        ease_factor: updated.easeFactor,
        interval_days: updated.intervalDays,
        repetitions: updated.repetitions,
        next_review: nextReview.toISOString().slice(0, 10),
      })
      .eq('id', card.id)

    setDueCards((prev) => prev.filter((c) => c.id !== card.id))
  }

  return (
    <div className="space-y-6">
      <Card>
        <form onSubmit={handleGenerate} className="space-y-4">
          <Textarea
            rows={6}
            placeholder="Cole um texto para gerar flashcards"
            value={text}
            onChange={(e) => setText(e.target.value)}
            required
          />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <Button type="submit" isLoading={isLoading}>
            Gerar flashcards
          </Button>
        </form>
      </Card>

      <Card>
        <h3 className="mb-4 font-semibold text-gray-900">Revisão de hoje</h3>
        <FlashcardViewer cards={dueCards} onReview={handleReview} />
      </Card>
    </div>
  )
}
