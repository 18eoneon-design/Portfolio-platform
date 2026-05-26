import { createClient } from '@/lib/supabase/server'
import { WeeklyDigestCard } from '@/components/feed/WeeklyDigestCard'

export default async function FeedPage() {
  const supabase = await createClient()

  const { data: digests } = await supabase
    .from('weekly_digests')
    .select('id, week_label, content, status, published_at, created_at')
    .eq('status', 'published')
    .order('published_at', { ascending: false })

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">스타트업 주간 소식</h1>

      {!digests || digests.length === 0 ? (
        <div className="text-center py-20 text-gray-400 text-sm">
          아직 게시된 주간 소식이 없습니다.
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {digests.map((digest) => (
            <WeeklyDigestCard key={digest.id} digest={digest} />
          ))}
        </div>
      )}
    </div>
  )
}
