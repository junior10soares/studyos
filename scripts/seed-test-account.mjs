import { readFileSync, writeFileSync } from 'fs'
import { createClient } from '@supabase/supabase-js'

function loadEnv(path) {
  const env = {}
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq === -1) continue
    env[trimmed.slice(0, eq)] = trimmed.slice(eq + 1)
  }
  return env
}

const env = loadEnv(new URL('../.env.local', import.meta.url))
const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
  db: { schema: 'studyos' },
})

const email = `studyos.demo.recorder.${Date.now()}@gmail.com`
const password = 'DemoRecording123!'
const name = 'Estudante Demo'

const { data, error } = await supabase.auth.signUp({
  email,
  password,
  options: { data: { name } },
})

if (error) {
  console.error('SIGNUP_FAILED:', error.message)
  process.exit(1)
}

if (!data.session) {
  console.error('NO_SESSION: confirmação de e-mail ainda está ativa no Supabase. Desative em Authentication → Sign In/Up → Email → "Confirm email" e rode este script de novo.')
  process.exit(1)
}

const userId = data.user.id
const today = new Date()
today.setHours(0, 0, 0, 0)

function atDay(offsetDays, hour) {
  const d = new Date(today)
  d.setDate(d.getDate() + offsetDays)
  d.setHours(hour, 0, 0, 0)
  return d.toISOString()
}

const sessions = [
  { user_id: userId, duration_minutes: 45, started_at: atDay(-6, 9), notes: 'Revisão de Matemática' },
  { user_id: userId, duration_minutes: 30, started_at: atDay(-6, 15), notes: 'Exercícios de Português' },
  { user_id: userId, duration_minutes: 60, started_at: atDay(-5, 10), notes: 'Leitura de Biologia' },
  { user_id: userId, duration_minutes: 90, started_at: atDay(-3, 14), notes: 'Simulado de Matemática' },
  { user_id: userId, duration_minutes: 50, started_at: atDay(-2, 9), notes: 'Redação' },
  { user_id: userId, duration_minutes: 25, started_at: atDay(-2, 17), notes: 'Flashcards de Química' },
  { user_id: userId, duration_minutes: 40, started_at: atDay(-1, 11), notes: 'Revisão de Física' },
  { user_id: userId, duration_minutes: 60, started_at: atDay(0, 8), notes: 'Estudo de História' },
]

const { error: insertError } = await supabase.from('study_sessions').insert(sessions)

if (insertError) {
  console.error('SEED_FAILED:', insertError.message)
  process.exit(1)
}

writeFileSync(
  new URL('./test-account.json', import.meta.url),
  JSON.stringify({ email, password, name, userId }, null, 2)
)

console.log('OK')
console.log('email:', email)
console.log('password:', password)
console.log('sessions inseridas:', sessions.length)
