import Link from 'next/link'
import { signOut } from '@/actions/auth'
import { Button } from '@/components/ui/Button'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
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
            href="/admin/article-create"
            className="flex items-center px-3 py-2 text-sm rounded-lg text-gray-700 hover:bg-gray-100"
          >
            아티클 작성
          </Link>
          <Link
            href="/admin/articles"
            className="flex items-center px-3 py-2 text-sm rounded-lg text-gray-700 hover:bg-gray-100"
          >
            아티클 관리
          </Link>
          <Link
            href="/admin/news-queue"
            className="flex items-center px-3 py-2 text-sm rounded-lg text-gray-700 hover:bg-gray-100"
          >
            뉴스 대기열
          </Link>
          <Link
            href="/admin/keywords"
            className="flex items-center px-3 py-2 text-sm rounded-lg text-gray-700 hover:bg-gray-100"
          >
            뉴스 키워드
          </Link>
        </nav>
        <div className="px-3 py-4 border-t border-gray-100">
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
