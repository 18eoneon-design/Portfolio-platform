import { createAdminClient } from '@/lib/supabase/admin'
import { WeeklyDigestManager } from '@/components/admin/WeeklyDigestManager'

export default async function WeeklyDigestPage() {
  const admin = createAdminClient()
  const { data: digests } = await admin
    .from('weekly_digests')
    .select('id, week_label, status, created_at, published_at')
    .order('created_at', { ascending: false })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">주간 소식</h1>
        <p className="text-sm text-gray-500 mt-1">
          AI가 수집한 뉴스를 바탕으로 주간 소식 초안을 생성합니다. 검토 후 게시하세요.
        </p>
      </div>
      <WeeklyDigestManager digests={digests ?? []} />
    </div>
  )
}
