import { Suspense } from 'react'
import { createClient } from '@/lib/supabase/server'
import { ArticleCard } from '@/components/feed/ArticleCard'
import { CategoryTabs } from '@/components/feed/CategoryTabs'
import { SearchBar } from '@/components/feed/SearchBar'
import { Pagination } from '@/components/feed/Pagination'

const PAGE_SIZE = 20

interface FeedPageProps {
  searchParams: Promise<{ category?: string; q?: string; page?: string }>
}

export default async function FeedPage({ searchParams }: FeedPageProps) {
  const params = await searchParams
  const category = params.category ?? null
  const query = params.q ?? null
  const page = Math.max(1, parseInt(params.page ?? '1', 10))

  const supabase = await createClient()

  // 전체 건수 조회
  let countQuery = supabase
    .from('articles')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'published')

  if (category) countQuery = countQuery.eq('category', category)
  if (query) {
    countQuery = countQuery.or(
      `title.ilike.%${query.replace(/%/g, '\\%').replace(/_/g, '\\_')}%,summary.ilike.%${query.replace(/%/g, '\\%').replace(/_/g, '\\_')}%`,
    )
  }

  const { count } = await countQuery
  const totalCount = count ?? 0

  // 페이지 데이터 조회
  const from = (page - 1) * PAGE_SIZE
  const to = from + PAGE_SIZE - 1

  let dataQuery = supabase
    .from('articles')
    .select('*')
    .eq('status', 'published')
    .order('created_at', { ascending: false })
    .range(from, to)

  if (category) dataQuery = dataQuery.eq('category', category)
  if (query) {
    dataQuery = dataQuery.or(
      `title.ilike.%${query.replace(/%/g, '\\%').replace(/_/g, '\\_')}%,summary.ilike.%${query.replace(/%/g, '\\%').replace(/_/g, '\\_')}%`,
    )
  }

  const { data: articles } = await dataQuery

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">공지 및 정보</h1>

      <Suspense fallback={<div className="h-10 mb-6 bg-gray-100 rounded-lg animate-pulse" />}>
        <SearchBar />
      </Suspense>

      <Suspense fallback={<div className="h-10 mb-6" />}>
        <CategoryTabs />
      </Suspense>

      {query && (
        <p className="text-sm text-gray-500 mb-4">
          &ldquo;{query}&rdquo; 검색 결과 {totalCount}건
        </p>
      )}

      {!articles || articles.length === 0 ? (
        <div className="text-center py-20 text-gray-400 text-sm">
          게시된 아티클이 없습니다.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {articles.map((article) => (
            <ArticleCard key={article.id} article={article} />
          ))}
        </div>
      )}

      <Suspense fallback={null}>
        <Pagination currentPage={page} totalCount={totalCount} pageSize={PAGE_SIZE} />
      </Suspense>
    </div>
  )
}
