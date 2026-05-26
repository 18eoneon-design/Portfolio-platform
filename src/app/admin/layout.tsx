import Link from 'next/link'
import { signOut } from '@/actions/auth'
import { Button } from '@/components/ui/Button'
import { createClient } from '@/lib/supabase/server'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  let isSuperAdmin = false
  let userRole: string | null = null
  if (user) {
    const { data } = await supabase.from('users').select('is_super_admin, role').eq('id', user.id).single()
    isSuperAdmin = data?.is_super_admin ?? false
    userRole = data?.role ?? null
  }

  return (
    <div className="min-h-screen flex bg-gray-50">
      {/* 사이드바 */}
      <aside className="w-56 bg-white border-r border-gray-200 flex flex-col">
        <div className="px-6 py-5 border-b border-gray-100">
          <span className="text-sm font-bold text-gray-900">오픈놀 어드민</span>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1">
          <Link
            href="/admin"
            className="flex items-center px-3 py-2 text-sm rounded-lg text-gray-700 hover:bg-gray-100"
          >
            대시보드
          </Link>
          <Link
            href="/admin/members"
            className="flex items-center px-3 py-2 text-sm rounded-lg text-gray-700 hover:bg-gray-100"
          >
            회원 관리
          </Link>
          <Link
            href="/admin/keywords"
            className="flex items-center px-3 py-2 text-sm rounded-lg text-gray-700 hover:bg-gray-100"
          >
            뉴스 키워드
          </Link>
          <Link
            href="/admin/weekly-digest"
            className="flex items-center px-3 py-2 text-sm rounded-lg text-gray-700 hover:bg-gray-100"
          >
            주간 소식
          </Link>
          {isSuperAdmin && (
            <Link
              href="/admin/api-settings"
              className="flex items-center px-3 py-2 text-sm rounded-lg text-gray-700 hover:bg-gray-100"
            >
              API 관리
            </Link>
          )}
        </nav>
        <div className="px-3 py-4 border-t border-gray-100 space-y-2">
          <div className="px-3 py-2 bg-gray-50 rounded-lg">
            <p className="text-xs font-medium text-gray-700 truncate">{user?.email}</p>
            <div className="flex items-center gap-1 mt-0.5">
              <p className="text-xs text-gray-400">{userRole ?? '-'}</p>
              {isSuperAdmin && (
                <span className="text-xs text-purple-600 font-medium">· 슈퍼어드민</span>
              )}
            </div>
          </div>
          <form action={signOut}>
            <Button variant="secondary" className="w-full text-xs">
              로그아웃
            </Button>
          </form>
        </div>
      </aside>

      {/* 메인 콘텐츠 */}
      <main className="flex-1 p-8 overflow-y-auto">{children}</main>
    </div>
  )
}
