"use client"

import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

const FOCUS_MINUTES = 25
const FOCUS_SECONDS = FOCUS_MINUTES * 60

interface PomodoroContextValue {
  secondsLeft: number
  isRunning: boolean
  start: () => void
  stop: () => void
}

const PomodoroContext = createContext<PomodoroContextValue | null>(null)

export function PomodoroProvider({ children }: { children: React.ReactNode }) {
  const supabase = createClient()
  const [secondsLeft, setSecondsLeft] = useState(FOCUS_SECONDS)
  const [isRunning, setIsRunning] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (!isRunning) return

    intervalRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(intervalRef.current!)
          setIsRunning(false)
          saveSession(FOCUS_MINUTES)
          return FOCUS_SECONDS
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(intervalRef.current!)
  }, [isRunning])

  async function saveSession(minutes: number) {
    if (minutes <= 0) return
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    await supabase.from('study_sessions').insert({
      user_id: user.id,
      duration_minutes: minutes,
    })
  }

  function start() {
    setIsRunning(true)
  }

  function stop() {
    setIsRunning(false)
    const elapsedMinutes = Math.round((FOCUS_SECONDS - secondsLeft) / 60)
    saveSession(elapsedMinutes)
    setSecondsLeft(FOCUS_SECONDS)
  }

  return (
    <PomodoroContext.Provider value={{ secondsLeft, isRunning, start, stop }}>
      {children}
    </PomodoroContext.Provider>
  )
}

export function usePomodoro() {
  const ctx = useContext(PomodoroContext)
  if (!ctx) throw new Error('usePomodoro deve ser usado dentro de PomodoroProvider')
  return ctx
}
