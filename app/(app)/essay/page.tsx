"use client"

import { useState } from 'react'
import { useAiStream } from '@/lib/useAiStream'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/Label'
import { Textarea } from '@/components/ui/Textarea'
import { Button } from '@/components/ui/Button'
import type { EssayCorrection } from '@/types'

const COMPETENCY_LABELS: Record<keyof EssayCorrection['scores'], string> = {
  normaCulta: 'Domínio da norma culta',
  compreensaoTema: 'Compreensão do tema',
  selecaoArgumentos: 'Seleção de argumentos',
  coesaoCoerencia: 'Coesão e coerência',
  propostaIntervencao: 'Proposta de intervenção',
}

function extractJson(text: string): EssayCorrection | null {
  const match = text.match(/\{[\s\S]*\}/)
  if (!match) return null
  try {
    return JSON.parse(match[0])
  } catch {
    return null
  }
}

export default function EssayPage() {
  const { run, isLoading, error, setError } = useAiStream()
  const [theme, setTheme] = useState('')
  const [essay, setEssay] = useState('')
  const [correction, setCorrection] = useState<EssayCorrection | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setCorrection(null)
    const text = await run('/api/ai/correct-essay', { theme, essay })
    if (!text) return

    const parsed = extractJson(text)
    if (!parsed) {
      setError('Não consegui interpretar a correção gerada pela IA. Tente novamente.')
      return
    }
    setCorrection(parsed)
  }

  return (
    <div className="space-y-6">
      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="theme">Tema da redação</Label>
            <Input id="theme" value={theme} onChange={(e) => setTheme(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="essay">Texto da redação</Label>
            <Textarea
              id="essay"
              rows={12}
              value={essay}
              onChange={(e) => setEssay(e.target.value)}
              required
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <Button type="submit" isLoading={isLoading}>
            Corrigir redação
          </Button>
        </form>
      </Card>

      {correction && (
        <Card className="space-y-4">
          <div className="flex items-baseline justify-between">
            <h3 className="font-semibold text-gray-900">Resultado</h3>
            <span className="text-2xl font-bold text-brand">{correction.total} / 1000</span>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
            {Object.entries(correction.scores).map(([key, value]) => (
              <div key={key} className="rounded-lg border border-gray-100 p-3 text-center">
                <p className="text-xs text-gray-500">{COMPETENCY_LABELS[key as keyof EssayCorrection['scores']]}</p>
                <p className="text-lg font-semibold text-gray-900">{value}</p>
              </div>
            ))}
          </div>

          <div>
            <h4 className="mb-1 text-sm font-medium text-gray-700">Pontos fortes</h4>
            <ul className="list-inside list-disc text-sm text-gray-600">
              {correction.pontosFortes.map((p, i) => <li key={i}>{p}</li>)}
            </ul>
          </div>
          <div>
            <h4 className="mb-1 text-sm font-medium text-gray-700">Pontos a melhorar</h4>
            <ul className="list-inside list-disc text-sm text-gray-600">
              {correction.pontosAMelhorar.map((p, i) => <li key={i}>{p}</li>)}
            </ul>
          </div>
          <div>
            <h4 className="mb-1 text-sm font-medium text-gray-700">Sugestões de reescrita</h4>
            <ul className="list-inside list-disc text-sm text-gray-600">
              {correction.sugestoesReescrita.map((p, i) => <li key={i}>{p}</li>)}
            </ul>
          </div>
        </Card>
      )}
    </div>
  )
}
