import { Card } from '@/components/ui/Card'

export function StreakCard({ streakDays, totalHours }: { streakDays: number; totalHours: number }) {
  return (
    <Card className="flex flex-col gap-4">
      <h2 className="text-sm font-medium text-gray-600">Sequência de estudos</h2>
      <div className="flex items-baseline gap-2">
        <span className="text-4xl font-bold text-brand">{streakDays}</span>
        <span className="text-sm text-gray-500">dias consecutivos</span>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-2xl font-semibold text-gray-900">{totalHours.toFixed(1)}h</span>
        <span className="text-sm text-gray-500">estudadas no total</span>
      </div>
    </Card>
  )
}
