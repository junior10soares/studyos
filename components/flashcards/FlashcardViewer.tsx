"use client"

import { useState } from 'react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import type { Flashcard } from '@/types'

const QUALITY_OPTIONS = [
  { quality: 0, label: 'Errei' },
  { quality: 3, label: 'Difícil' },
  { quality: 4, label: 'Bom' },
  { quality: 5, label: 'Fácil' },
]

export function FlashcardViewer({
  cards,
  onReview,
}: {
  cards: Flashcard[]
  onReview: (card: Flashcard, quality: number) => void
}) {
  const [index, setIndex] = useState(0)
  const [isFlipped, setIsFlipped] = useState(false)

  if (cards.length === 0) {
    return <p className="text-sm text-gray-600">Nenhum flashcard para revisar agora.</p>
  }

  const card = cards[index]

  function handleReview(quality: number) {
    onReview(card, quality)
    setIsFlipped(false)
    setIndex((i) => (i + 1) % cards.length)
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-500">{index + 1} de {cards.length}</p>
      <Card
        className="flex min-h-[180px] cursor-pointer items-center justify-center text-center text-lg"
        onClick={() => setIsFlipped((f) => !f)}
      >
        {isFlipped ? card.back : card.front}
      </Card>
      {isFlipped ? (
        <div className="flex flex-wrap gap-2">
          {QUALITY_OPTIONS.map((opt) => (
            <Button key={opt.quality} variant="secondary" onClick={() => handleReview(opt.quality)}>
              {opt.label}
            </Button>
          ))}
        </div>
      ) : (
        <Button onClick={() => setIsFlipped(true)}>Mostrar resposta</Button>
      )}
    </div>
  )
}
