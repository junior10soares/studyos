import { createClient } from '@/lib/supabase/server'
import { PomodoroTimer } from '@/components/dashboard/PomodoroTimer'
import { StudyChart } from '@/components/dashboard/StudyChart'
import { StreakCard } from '@/components/dashboard/StreakCard'

const WEEKDAY_LABELS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const sevenDaysAgo = new Date()
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6)
  sevenDaysAgo.setHours(0, 0, 0, 0)

  const { data: sessions } = await supabase
    .from('study_sessions')
    .select('duration_minutes, started_at')
    .eq('user_id', user!.id)
    .gte('started_at', sevenDaysAgo.toISOString())

  const hoursByDay = new Map<string, number>()
  for (let i = 0; i < 7; i++) {
    const d = new Date(sevenDaysAgo)
    d.setDate(d.getDate() + i)
    hoursByDay.set(d.toDateString(), 0)
  }

  let totalMinutes = 0
  sessions?.forEach((s) => {
    const key = new Date(s.started_at).toDateString()
    hoursByDay.set(key, (hoursByDay.get(key) ?? 0) + s.duration_minutes / 60)
    totalMinutes += s.duration_minutes
  })

  const chartData = Array.from(hoursByDay.entries()).map(([dateStr, hours]) => ({
    day: WEEKDAY_LABELS[new Date(dateStr).getDay()],
    hours: Number(hours.toFixed(1)),
  }))

  const streakDays = chartData.filter((d) => d.hours > 0).length

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <StudyChart data={chartData} />
      </div>
      <PomodoroTimer />
      <div className="lg:col-span-3">
        <StreakCard streakDays={streakDays} totalHours={totalMinutes / 60} />
      </div>
    </div>
  )
}
