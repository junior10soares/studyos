# CLAUDE.md — StudyOS

Este arquivo descreve o projeto StudyOS para o Claude Code. Leia antes de qualquer tarefa.

---

## O que é o StudyOS

Plataforma web de estudos com IA integrada. Permite ao usuário criar planos de estudo personalizados, gerar quizzes automáticos a partir de textos/PDFs, corrigir redações, revisar com flashcards espaçados e conversar com um coach de IA que conhece seu progresso.

**Demo alvo:** app funcional no ar na Vercel, código aberto no GitHub.

---

## Stack

| Camada | Tecnologia |
|--------|-----------|
| Framework | Next.js 14 (App Router) |
| Estilização | Tailwind CSS |
| Banco de dados + Auth | Supabase |
| IA | Anthropic Claude (claude-sonnet-4-6) |
| Gráficos | Chart.js + react-chartjs-2 |
| Mapas mentais | React Flow |
| Upload de PDF | pdf-parse |
| Deploy | Vercel |

---

## Estrutura de pastas

```
studyos/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── (app)/
│   │   ├── layout.tsx             ← sidebar + header autenticados
│   │   ├── dashboard/page.tsx
│   │   ├── planner/page.tsx       ← gerador de plano com IA
│   │   ├── quiz/page.tsx          ← quiz automático com IA
│   │   ├── essay/page.tsx         ← corretor de redação com IA
│   │   ├── flashcards/page.tsx    ← revisão espaçada com IA
│   │   ├── coach/page.tsx         ← chat coach com IA
│   │   └── rooms/page.tsx         ← salas colaborativas
│   ├── api/
│   │   ├── ai/
│   │   │   ├── generate-plan/route.ts
│   │   │   ├── generate-quiz/route.ts
│   │   │   ├── correct-essay/route.ts
│   │   │   ├── generate-flashcards/route.ts
│   │   │   └── coach/route.ts
│   │   └── sessions/route.ts
│   └── layout.tsx
├── components/
│   ├── ui/                        ← botões, inputs, cards reutilizáveis
│   ├── dashboard/
│   │   ├── StudyChart.tsx
│   │   ├── PomodoroTimer.tsx
│   │   └── StreakCard.tsx
│   ├── quiz/
│   │   ├── QuizForm.tsx
│   │   └── QuizResult.tsx
│   ├── flashcards/
│   │   └── FlashcardViewer.tsx
│   └── coach/
│       └── ChatInterface.tsx
├── lib/
│   ├── supabase/
│   │   ├── client.ts              ← cliente browser
│   │   └── server.ts              ← cliente server-side
│   ├── anthropic.ts               ← instância do cliente Anthropic
│   ├── sm2.ts                     ← algoritmo de revisão espaçada
│   └── prompts.ts                 ← todos os system prompts da IA
├── types/
│   └── index.ts                   ← tipos TypeScript globais
├── middleware.ts                  ← proteção de rotas autenticadas
└── CLAUDE.md
```

---

## Schema do banco (Supabase)

```sql
-- Usuários (estende auth.users do Supabase)
create table profiles (
  id uuid references auth.users on delete cascade primary key,
  name text,
  avatar_url text,
  created_at timestamptz default now()
);

-- Matérias
create table subjects (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id) on delete cascade,
  name text not null,
  color text default '#534AB7',
  weekly_goal_hours int default 5,
  created_at timestamptz default now()
);

-- Sessões de estudo (Pomodoro)
create table study_sessions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id) on delete cascade,
  subject_id uuid references subjects(id),
  duration_minutes int not null,
  started_at timestamptz default now(),
  notes text
);

-- Planos de estudo gerados pela IA
create table study_plans (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id) on delete cascade,
  title text not null,
  exam_date date,
  plan_json jsonb not null,  -- cronograma gerado pela IA
  created_at timestamptz default now()
);

-- Flashcards
create table flashcards (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id) on delete cascade,
  subject_id uuid references subjects(id),
  front text not null,
  back text not null,
  -- SM-2
  ease_factor float default 2.5,
  interval_days int default 1,
  repetitions int default 0,
  next_review date default now(),
  created_at timestamptz default now()
);

-- Resultados de quiz
create table quiz_results (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id) on delete cascade,
  subject_id uuid references subjects(id),
  score int,
  total int,
  questions_json jsonb,
  created_at timestamptz default now()
);

-- RLS: cada usuário só vê seus próprios dados
alter table profiles enable row level security;
alter table subjects enable row level security;
alter table study_sessions enable row level security;
alter table study_plans enable row level security;
alter table flashcards enable row level security;
alter table quiz_results enable row level security;

create policy "users see own data" on profiles for all using (auth.uid() = id);
create policy "users see own data" on subjects for all using (auth.uid() = user_id);
create policy "users see own data" on study_sessions for all using (auth.uid() = user_id);
create policy "users see own data" on study_plans for all using (auth.uid() = user_id);
create policy "users see own data" on flashcards for all using (auth.uid() = user_id);
create policy "users see own data" on quiz_results for all using (auth.uid() = user_id);
```

---

## Variáveis de ambiente

Crie `.env.local` na raiz do projeto:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...

# Anthropic — NUNCA exponha no cliente
ANTHROPIC_API_KEY=sk-ant-...
```

> A chave da Anthropic só pode ser usada em route handlers (server-side). Nunca importe `ANTHROPIC_API_KEY` em componentes client (`"use client"`).

---

## Como chamar a API do Claude (padrão do projeto)

Toda chamada à IA passa por um route handler em `app/api/ai/`. Exemplo com streaming:

```typescript
// app/api/ai/generate-plan/route.ts
import Anthropic from '@anthropic-ai/sdk'
import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export async function POST(req: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return new Response('Unauthorized', { status: 401 })

  const { subjects, examDate } = await req.json()

  const stream = await anthropic.messages.stream({
    model: 'claude-sonnet-4-6',
    max_tokens: 2000,
    system: `Você é um especialista em planejamento de estudos.
Retorne APENAS um JSON válido com o cronograma semanal.
Formato: { "weeks": [{ "week": 1, "days": [{ "day": "Segunda", "subject": "...", "hours": 2, "topics": ["..."] }] }] }`,
    messages: [
      {
        role: 'user',
        content: `Matérias: ${subjects.join(', ')}\nData da prova: ${examDate}\nCrie um plano de estudos detalhado.`
      }
    ]
  })

  return stream.toReadableStream()
}
```

---

## System prompts (lib/prompts.ts)

```typescript
export const PROMPTS = {
  studyPlan: `Você é um especialista em planejamento de estudos para vestibulares e concursos brasileiros.
Crie cronogramas realistas, considerando revisões e descanso.
Retorne sempre JSON válido no formato especificado.`,

  quiz: `Você é um professor criando questões de múltipla escolha.
Gere exatamente 10 questões com 4 alternativas cada (A, B, C, D).
Retorne JSON: { "questions": [{ "question": "...", "options": {"A":"...","B":"...","C":"...","D":"..."}, "answer": "A", "explanation": "..." }] }`,

  essayCorrector: `Você é um corretor especializado na redação do ENEM.
Avalie nas 5 competências (nota 0-200 cada):
1. Domínio da norma culta
2. Compreensão do tema
3. Seleção de argumentos
4. Coesão e coerência
5. Proposta de intervenção
Retorne JSON com notas, pontos fortes, pontos a melhorar e sugestões de reescrita.`,

  flashcards: `Você é um professor criando flashcards para memorização ativa.
A partir do texto fornecido, gere flashcards concisos e eficazes.
Retorne JSON: { "flashcards": [{ "front": "pergunta curta", "back": "resposta clara e direta" }] }`,

  coach: (progress: string) => `Você é um coach de estudos pessoal, empático e motivador.
Você conhece o progresso do aluno: ${progress}
Responda dúvidas, sugira ajustes no plano e motive o aluno quando necessário.
Seja direto, amigável e use linguagem brasileira informal.`
}
```

---

## Algoritmo SM-2 (lib/sm2.ts)

```typescript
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
```

---

## Convenções do projeto

- **Componentes client** sempre com `"use client"` no topo
- **Chamadas à IA** sempre via route handlers, nunca direto do cliente
- **Carregamento com streaming** usando `useEffect` + `ReadableStream` no cliente
- **Erros de IA** sempre tratados com try/catch e mensagem amigável ao usuário
- **Tipos** definidos em `types/index.ts` e importados em todo o projeto
- **Nomes de arquivo** em kebab-case para pastas, PascalCase para componentes `.tsx`
- **Commits** em português, descritivos: `feat: adiciona gerador de plano com IA`

---

## Ordem de implementação recomendada

1. `npx create-next-app@latest studyos --typescript --tailwind --app`
2. Configurar Supabase: criar projeto, rodar o SQL do schema, copiar as env vars
3. Instalar dependências: `npm install @supabase/supabase-js @anthropic-ai/sdk chart.js react-chartjs-2 pdf-parse @types/pdf-parse`
4. Criar `lib/supabase/client.ts` e `lib/supabase/server.ts`
5. Criar `middleware.ts` para proteger as rotas `/app/*`
6. Implementar páginas de login/cadastro
7. Implementar dashboard com timer Pomodoro e gráficos
8. Implementar features de IA uma a uma (plano → quiz → redação → flashcards → coach)
9. Adicionar salas colaborativas com Supabase Realtime
10. Deploy na Vercel: `vercel deploy --prod` e configurar env vars no painel

---

## Links úteis

- Supabase docs: https://supabase.com/docs
- Anthropic SDK: https://docs.anthropic.com/en/api/getting-started
- Next.js App Router: https://nextjs.org/docs/app
- Vercel deploy: https://vercel.com/docs/deployments/overview
- React Flow (mapas mentais): https://reactflow.dev

---

*Gerado para o projeto StudyOS — portfólio completo com IA*
