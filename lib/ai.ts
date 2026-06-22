import { GoogleGenAI } from '@google/genai'
import Anthropic from '@anthropic-ai/sdk'

export interface AiMessage {
  role: 'user' | 'assistant'
  content: string
}

interface GenerateArgs {
  systemInstruction: string
  messages: AiMessage[]
  maxOutputTokens: number
}

const PROVIDER = process.env.AI_PROVIDER === 'anthropic' ? 'anthropic' : 'gemini'

const gemini = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
const anthropic = new Anthropic({ apiKey: process.env.STUDYOS_ANTHROPIC_API_KEY })

const GEMINI_MODEL = 'gemini-2.5-flash'
const CLAUDE_MODEL = 'claude-sonnet-4-6'

function statusOf(err: unknown): number | undefined {
  return (err as { status?: number } | null)?.status
}

function isTransient(status: number | undefined) {
  return status === 429 || status === 503 || status === 529
}

async function withRetry<T>(fn: () => T | Promise<T>): Promise<T> {
  const retryDelaysMs = [2000, 5000]
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn()
    } catch (err) {
      if (isTransient(statusOf(err)) && attempt < retryDelaysMs.length) {
        await new Promise((resolve) => setTimeout(resolve, retryDelaysMs[attempt]))
        continue
      }
      throw err
    }
  }
}

export function aiErrorResponse(err: unknown) {
  const status = statusOf(err)
  if (status === 429) {
    return new Response('Limite de uso da IA foi atingido. Tente novamente mais tarde.', { status: 429 })
  }
  if (status === 503 || status === 529) {
    return new Response('A IA está temporariamente sobrecarregada. Tente novamente em alguns instantes.', { status: 503 })
  }
  return new Response('Não foi possível gerar a resposta da IA.', { status: 500 })
}

function toAnthropicReadableStream(stream: AsyncIterable<Anthropic.Messages.RawMessageStreamEvent>) {
  const encoder = new TextEncoder()
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      for await (const event of stream) {
        if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
          controller.enqueue(encoder.encode(event.delta.text))
        }
      }
      controller.close()
    },
  })
}

function toGeminiReadableStream(chunks: AsyncIterable<{ text?: string }>) {
  const encoder = new TextEncoder()
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      for await (const chunk of chunks) {
        if (chunk.text) controller.enqueue(encoder.encode(chunk.text))
      }
      controller.close()
    },
  })
}

export async function generateTextStream({ systemInstruction, messages, maxOutputTokens }: GenerateArgs) {
  if (PROVIDER === 'anthropic') {
    const stream = await withRetry(() =>
      anthropic.messages.create({
        model: CLAUDE_MODEL,
        max_tokens: maxOutputTokens,
        system: systemInstruction,
        messages: messages.map((m) => ({ role: m.role, content: m.content })),
        stream: true,
      })
    )
    return toAnthropicReadableStream(stream)
  }

  const stream = await withRetry(() =>
    gemini.models.generateContentStream({
      model: GEMINI_MODEL,
      contents: messages.map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      })),
      config: {
        systemInstruction,
        maxOutputTokens,
        thinkingConfig: { thinkingBudget: 0 },
      },
    })
  )
  return toGeminiReadableStream(stream)
}
