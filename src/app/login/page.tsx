import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { LoginForm } from '@/components/auth/LoginForm'

export default async function LoginPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (user) {
    const { data: profile } = await supabase
      .from('users')
      .select('role, is_super_admin')
      .eq('id', user.id)
      .single()

    const dest = profile?.is_super_admin ? '/admin'
      : profile?.role === 'vc' ? '/feed'
      : '/feed'
    redirect(dest)
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-full max-w-sm bg-white rounded-xl shadow-sm p-8">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-gray-900">오픈놀 포폴사 플랫폼</h1>
          <p className="mt-2 text-sm text-gray-500">계정으로 로그인하세요</p>
        </div>
        <LoginForm />
      </div>
    </main>
  )
}
