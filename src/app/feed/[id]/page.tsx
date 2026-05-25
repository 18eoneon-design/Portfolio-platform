import { notFound } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { ArticleCard } from '@/components/feed/ArticleCard'

interface ArticleDetailPageProps {
  params: Promise<{ id: string }>
}

const CATEGORY_COLORS: Record<string, string> = {
  '정부지원': 'bg-blue-100 text-blue-700',
  'R&D': 'bg-purple-100 text-purple-700',
  '데모데이': 'bg-orange-100 text-orange-700',
  '포폴사소식': 'bg-green-100 text-green-700',
  '업계뉴스': 'bg-gray-100 text-gray-700',
}

function getDdayInfo(deadline: string | null): { diff: number; label: string } | null {
  if (!deadline) return null
  const diff = Math.ceil(
    (new Date(deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24),
  )
  const label = diff === 0 ? 'D-day' : diff > 0 ? `D-${diff}` : '마감'
  return { diff, label }
}

export async function generateMetadata({ params }: ArticleDetailPageProps): Promise<Metadata> {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase
    .from('articles')
    .select('title, summary')
    .eq('id', id)
    .single()

  return {
    title: data?.title ?? '아티클',
    description: data?.summary?.slice(0, 160) ?? '',
  }
}

export default async function ArticleDetailPage({ params }: ArticleDetailPageProps) {
  const { id } = await params
  const supabase = await createClient()

  const { data: article } = await supabase
    .from('articles')
    .select('*')
    .eq('id', id)
    .eq('status', 'published')
    .single()

  if (!article) notFound()

  const { data: related } = await supabase
    .from('articles')
    .select('*')
    .eq('status', 'published')
    .eq('category', article.category ?? '')
    .neq('id', id)
    .order('created_at', { ascending: false })
    .limit(3)

  const dday = getDdayInfo(article.deadline)

  return (
    <div className="max-w-3xl mx-auto">
      <Link
        href="/feed"
        className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-6 transition-colors"
      >
        ← 피드로 돌아가기
      </Link>

      <article className="bg-white rounded-xl border border-gray-200 p-6 md:p-8">
        <div className="flex items-center gap-2 flex-wrap mb-4">
          {article.category && (
            <span
              className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                CATEGORY_COLORS[article.category] ?? 'bg-gray-100 text-gray-600'
              }`}
            >
              {article.category}
            </span>
          )}
          {dday && (
            <span
              className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                dday.diff >= 0 && dday.diff <= 7
                  ? 'bg-red-100 text-red-600'
                  : 'bg-gray-100 text-gray-500'
              }`}
            >
              {dday.label}
            </span>
          )}
        </div>

        <h1 className="text-xl md:text-2xl font-bold text-gray-900 mb-4 leading-snug">
          {article.title}
        </h1>

        <div className="flex items-center gap-4 text-xs text-gray-400 mb-6 pb-6 border-b border-gray-100">
          <time>{new Date(article.created_at).toLocaleDateString('ko-KR')}</time>
          {article.deadline && (
            <span className="font-medium text-red-500">
              마감: {new Date(article.deadline).toLocaleDateString('ko-KR')}
            </span>
          )}
        </div>

        {article.summary && (
          <div className="text-gray-700 leading-relaxed whitespace-pre-line mb-8">
            {article.summary}
          </div>
        )}

        {article.source_url && (
          <a
            href={article.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
          >
            원문 보기 →
          </a>
        )}
      </article>

      {related && related.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">관련 아티클</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {related.map((rel) => (
              <ArticleCard key={rel.id} article={rel} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
