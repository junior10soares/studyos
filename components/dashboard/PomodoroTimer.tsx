"use client"

import { usePomodoro } from '@/lib/pomodoroContext'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'

export function PomodoroTimer() {
  const { secondsLeft, isRunning, start, stop } = usePomodoro()

  const minutes = Math.floor(secondsLeft / 60).toString().padStart(2, '0')
  const seconds = (secondsLeft % 60).toString().padStart(2, '0')

  return (
    <Card className="flex flex-col items-center gap-4">
      <h2 className="text-sm font-medium text-gray-600">Pomodoro</h2>
      <span className="text-5xl font-bold tabular-nums text-brand">
        {minutes}:{seconds}
      </span>
      <Button onClick={isRunning ? stop : start}>
        {isRunning ? 'Parar' : 'Iniciar'}
      </Button>
    </Card>
  )
}
