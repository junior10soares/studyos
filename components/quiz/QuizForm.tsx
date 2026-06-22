"use client"

import { useState } from 'react'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/Label'
import { Textarea } from '@/components/ui/Textarea'
import { Button } from '@/components/ui/Button'

interface QuizFormProps {
  onSubmit: (data: { topic: string; text: string }) => void
  isLoading: boolean
  error: string | null
}

export function QuizForm({ onSubmit, isLoading, error }: QuizFormProps) {
  const [topic, setTopic] = useState('')
  const [text, setText] = useState('')

  return (
    <Card>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          onSubmit({ topic, text })
        }}
        className="space-y-4"
      >
        <div>
          <Label htmlFor="topic">Tema</Label>
          <Input
            id="topic"
            placeholder="Ex: Revolução Francesa"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="text">Ou cole um texto de referência</Label>
          <Textarea
            id="text"
            rows={6}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <Button type="submit" isLoading={isLoading}>
          Gerar quiz
        </Button>
      </form>
    </Card>
  )
}
