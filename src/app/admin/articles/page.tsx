import { createClient } from '@/lib/supabase/server'
import { ArticleList } from '@/components/admin/ArticleList'
import Link from 'next/link'
import { Button } from '@/components/ui/Button'

export default async function ArticlesPage() {
  const supabase = await createClient()

  const { data: articles } = await supabase
    .from('articles')
    .select('*')
    .in('status', ['published', 'draft'])
    .order('created_at', { ascending: false })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">아티클 관리</h1>
        <Link href="/admin/article-create">
          <Button>+ 아티클 작성</Button>
        </Link>
      </div>
      <ArticleList articles={articles ?? []} />
    </div>
  )
}
