import Link from 'next/link'
import { signOut } from '@/actions/auth'
import { Button } from '@/components/ui/Button'
import { GnbNav } from '@/components/feed/GnbNav'
import { createClient } from '@/lib/supabase/server'

export default async function ProfileLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  let isVc = false
  if (user) {
    const { data: profile } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single()
    isVc = profile?.role === 'vc'
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="relative bg-white border-b border-gray-200 px-4 md:px-6 py-3 flex items-center justify-between">
        <Link href="/feed" className="font-bold text-gray-900 text-sm shrink-0">
          오픈놀 포폴사 플랫폼
        </Link>

        <GnbNav isVc={isVc} />

        <form action={signOut} className="hidden md:block">
          <Button variant="secondary" className="text-xs">
            로그아웃
          </Button>
        </form>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">{children}</main>
    </div>
  )
}
