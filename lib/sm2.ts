export interface SM2Card {
  easeFactor: number    // começa em 2.5
  intervalDays: number  // começa em 1
  repetitions: number   // começa em 0
}

// quality: 0-5 (0-2 = errou, 3-5 = acertou com facilidade crescente)
export function sm2(card: SM2Card, quality: number): SM2Card {
  if (quality < 3) {
    return { ...card, repetitions: 0, intervalDays: 1 }
  }

  const newEase = Math.max(1.3,
    card.easeFactor + 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)
  )

  let newInterval: number
  if (card.repetitions === 0) newInterval = 1
  else if (card.repetitions === 1) newInterval = 6
  else newInterval = Math.round(card.intervalDays * newEase)

  return {
    easeFactor: newEase,
    intervalDays: newInterval,
    repetitions: card.repetitions + 1
  }
}
