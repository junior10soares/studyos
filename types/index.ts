export interface Profile {
  id: string
  name: string | null
  avatar_url: string | null
  created_at: string
}

export interface Subject {
  id: string
  user_id: string
  name: string
  color: string
  weekly_goal_hours: number
  created_at: string
}

export interface StudySession {
  id: string
  user_id: string
  subject_id: string | null
  duration_minutes: number
  started_at: string
  notes: string | null
}

export interface PlanDay {
  day: string
  subject: string
  hours: number
  topics: string[]
}

export interface PlanWeek {
  week: number
  days: PlanDay[]
}

export interface StudyPlan {
  id: string
  user_id: string
  title: string
  exam_date: string | null
  plan_json: { weeks: PlanWeek[] }
  created_at: string
}

export interface Flashcard {
  id: string
  user_id: string
  subject_id: string | null
  front: string
  back: string
  ease_factor: number
  interval_days: number
  repetitions: number
  next_review: string
  created_at: string
}

export interface QuizQuestion {
  question: string
  options: { A: string; B: string; C: string; D: string }
  answer: 'A' | 'B' | 'C' | 'D'
  explanation: string
}

export interface QuizResult {
  id: string
  user_id: string
  subject_id: string | null
  score: number
  total: number
  questions_json: { questions: QuizQuestion[] }
  created_at: string
}

export interface EssayCorrection {
  scores: {
    normaCulta: number
    compreensaoTema: number
    selecaoArgumentos: number
    coesaoCoerencia: number
    propostaIntervencao: number
  }
  total: number
  pontosFortes: string[]
  pontosAMelhorar: string[]
  sugestoesReescrita: string[]
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}
