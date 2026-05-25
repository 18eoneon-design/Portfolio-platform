import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { ArticleEditForm } from '@/components/admin/ArticleEditForm'

export default async function ArticleEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: article } = await supabase
    .from('articles')
    .select('*')
    .eq('id', id)
    .single()

  if (!article) notFound()

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">아티클 수정</h1>
      <ArticleEditForm article={article} />
    </div>
  )
}
