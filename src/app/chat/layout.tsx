import Link from 'next/link'
import { signOut } from '@/actions/auth'
import { Button } from '@/components/ui/Button'
import { GnbNav } from '@/components/feed/GnbNav'
import { ChannelSidebar } from '@/components/chat/ChannelSidebar'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export default async function ChatLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('users')
    .select('role')
    .eq('id', user.id)
    .single()

  const isVc = profile?.role === 'vc'

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <header className="relative bg-white border-b border-gray-200 px-4 md:px-6 py-3 flex items-center justify-between shrink-0">
        <Link href="/feed" className="font-bold text-gray-900 text-sm shrink-0">
          오픈놀 포폴사 플랫폼
        </Link>
        <GnbNav isVc={isVc} />
        <form action={signOut} className="hidden md:block">
          <Button variant="secondary" className="text-xs">로그아웃</Button>
        </form>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <ChannelSidebar userId={user.id} />
        <main className="flex-1 flex flex-col overflow-hidden">
          {children}
        </main>
      </div>
    </div>
  )
}
