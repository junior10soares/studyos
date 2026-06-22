# StudyOS

> Plataforma web de estudos com IA integrada: planos de estudo personalizados, quizzes automáticos, correção de redação, flashcards com repetição espaçada e um coach que conhece seu progresso.

Projeto de portfólio: um app full-stack real, do banco de dados ao deploy, com IA generativa em cinco fluxos diferentes.

## Funcionalidades

- **Planner** — gera um cronograma de estudos semanal a partir das matérias e da data da prova.
- **Quiz** — gera questões de múltipla escolha sobre um tema ou texto de referência, com correção automática.
- **Redação** — corrige textos nas 5 competências do ENEM, com notas, pontos fortes e sugestões de reescrita.
- **Flashcards** — gera cards de memorização ativa a partir de um texto, com revisão espaçada (algoritmo SM-2).
- **Coach** — chat com IA que conhece o histórico de estudos e os resultados de quiz do usuário.
- **Salas colaborativas** — chat em tempo real entre usuários (Supabase Realtime).
- **Dashboard** — gráfico de horas estudadas, sequência de dias e timer Pomodoro que persiste entre páginas.

## Stack

- [Next.js](https://nextjs.org/) (App Router) + TypeScript
- Tailwind CSS
- [Supabase](https://supabase.com/) (Postgres + Auth + Realtime)
- IA generativa com provedor alternável: [Claude](https://www.anthropic.com/) (Anthropic) ou [Gemini](https://ai.google.dev/) (Google), via variável de ambiente
- Chart.js

## Arquitetura

- **Provedor de IA plugável** (`lib/ai.ts`) — Claude e Gemini ficam atrás da mesma interface de streaming, trocáveis pela variável `AI_PROVIDER` sem alterar nenhuma rota. Permite usar o free tier do Gemini em produção e Claude quando for preciso mais qualidade.
- **Row Level Security** no Supabase isola os dados de cada usuário a nível de banco.
- **Schema isolado** (`studyos`) — as tabelas do projeto vivem em um schema Postgres próprio, permitindo compartilhar um único projeto Supabase com outros apps sem conflito de nomes.

## Como rodar

```bash
npm install
cp .env.local.example .env.local   # preencha com suas chaves
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

O schema do banco (tabelas, RLS, trigger de criação de perfil) está documentado em [CLAUDE.md](./CLAUDE.md).
