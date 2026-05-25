import { createClient } from '@/lib/supabase/server'
import { NewsQueueList } from '@/components/admin/NewsQueueList'

export type NewsQueueWithCompany = {
  id: string
  title: string
  summary: string | null
  source_url: string | null
  status: string
  created_at: string
  companies: { id: string; name: string } | null
}

export default async function NewsQueuePage() {
  const supabase = await createClient()

  const { data: items } = await supabase
    .from('news_queue')
    .select('id, title, summary, source_url, status, created_at, companies(id, name)')
    .eq('status', 'pending')
    .order('created_at', { ascending: false })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">뉴스 대기열</h1>
        <span className="text-sm text-gray-500">
          검토 대기 중 {items?.length ?? 0}건
        </span>
      </div>
      <NewsQueueList items={(items as NewsQueueWithCompany[]) ?? []} />
    </div>
  )
}
