"use client"

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/planner', label: 'Planner' },
  { href: '/quiz', label: 'Quiz' },
  { href: '/essay', label: 'Redação' },
  { href: '/flashcards', label: 'Flashcards' },
  { href: '/coach', label: 'Coach' },
  { href: '/rooms', label: 'Salas' },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <nav className="flex h-full w-56 flex-col gap-1 border-r border-gray-200 bg-white p-4">
      <span className="mb-6 px-2 text-xl font-bold text-brand">StudyOS</span>
      {NAV_ITEMS.map((item) => {
        const isActive = pathname.startsWith(item.href)
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              isActive ? 'bg-brand text-white' : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
