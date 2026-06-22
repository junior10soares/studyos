"use client"

import { useState } from 'react'

export function useAiStream() {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(url: string, body: unknown): Promise<string | null> {
    setIsLoading(true)
    setError(null)

    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (!res.ok || !res.body) {
        setError(await res.text() || 'Algo deu errado ao falar com a IA.')
        return null
      }

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let text = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        text += decoder.decode(value, { stream: true })
      }

      return text
    } catch {
      setError('Não foi possível conectar à IA. Tente novamente.')
      return null
    } finally {
      setIsLoading(false)
    }
  }

  return { run, isLoading, error, setError }
}
