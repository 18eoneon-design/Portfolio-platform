import { createClient } from '@/lib/supabase/server'

export default async function AdminDashboard() {
  const supabase = await createClient()

  const [membersResult, articlesResult, newsResult] = await Promise.all([
    supabase.from('users').select('*', { count: 'exact', head: true }).eq('role', 'portfolio'),
    supabase.from('articles').select('*', { count: 'exact', head: true }).eq('status', 'published'),
    supabase.from('news_queue').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
  ])

  const stats = [
    { label: '포폴사 회원', value: membersResult.count ?? 0, unit: '명' },
    { label: '게시된 공지', value: articlesResult.count ?? 0, unit: '건' },
    { label: '뉴스 검토 대기', value: newsResult.count ?? 0, unit: '건' },
  ]

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">대시보드</h1>
      <div className="grid grid-cols-3 gap-4">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-white rounded-xl border border-gray-200 p-6">
            <p className="text-sm text-gray-500 mb-1">{stat.label}</p>
            <p className="text-3xl font-bold text-gray-900">
              {stat.value}
              <span className="text-base font-normal text-gray-400 ml-1">{stat.unit}</span>
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}
