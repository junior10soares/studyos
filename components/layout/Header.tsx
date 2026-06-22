import { signOut } from '@/app/(app)/actions'
import { Button } from '@/components/ui/Button'

export function Header({ name }: { name: string | null }) {
  return (
    <header className="flex h-16 items-center justify-between border-b border-gray-200 bg-white px-6">
      <span className="text-sm text-gray-600">Olá, {name ?? 'estudante'}</span>
      <form action={signOut}>
        <Button type="submit" variant="ghost">
          Sair
        </Button>
      </form>
    </header>
  )
}
