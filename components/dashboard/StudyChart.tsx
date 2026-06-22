"use client"

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js'
import { Bar } from 'react-chartjs-2'
import { Card } from '@/components/ui/Card'

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend)

export function StudyChart({ data }: { data: { day: string; hours: number }[] }) {
  return (
    <Card>
      <h2 className="mb-4 text-sm font-medium text-gray-600">Horas estudadas (últimos 7 dias)</h2>
      <Bar
        data={{
          labels: data.map((d) => d.day),
          datasets: [
            {
              label: 'Horas',
              data: data.map((d) => d.hours),
              backgroundColor: '#534ab7',
              borderRadius: 6,
            },
          ],
        }}
        options={{
          responsive: true,
          plugins: { legend: { display: false } },
          scales: { y: { beginAtZero: true } },
        }}
      />
    </Card>
  )
}
