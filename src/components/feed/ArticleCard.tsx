import Link from 'next/link'
import type { Database } from '@/lib/types/database.types'

type Article = Database['public']['Tables']['articles']['Row']

const CATEGORY_COLORS: Record<string, string> = {
  '정부지원': 'bg-blue-100 text-blue-700',
  'R&D': 'bg-purple-100 text-purple-700',
  '데모데이': 'bg-orange-100 text-orange-700',
  '포폴사소식': 'bg-green-100 text-green-700',
  '업계뉴스': 'bg-gray-100 text-gray-700',
}

function getDdayInfo(deadline: string | null): { label: string; isUrgent: boolean } | null {
  if (!deadline) return null
  const diff = Math.ceil(
    (new Date(deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24),
  )
  if (diff < 0) return { label: '마감', isUrgent: false }
  if (diff === 0) return { label: 'D-day', isUrgent: true }
  return { label: `D-${diff}`, isUrgent: diff <= 7 }
}

export function ArticleCard({ article }: { article: Article }) {
  const dday = getDdayInfo(article.deadline)

  return (
    <Link
      href={`/feed/${article.id}`}
      className="flex flex-col bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-shadow"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 flex-wrap">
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
                dday.isUrgent ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-500'
              }`}
            >
              {dday.label}
            </span>
          )}
        </div>
        <time className="text-xs text-gray-400 shrink-0">
          {new Date(article.created_at).toLocaleDateString('ko-KR')}
        </time>
      </div>

      <h2 className="font-semibold text-gray-900 mb-2 line-clamp-2 leading-snug">
        {article.title}
      </h2>

      {article.summary && (
        <p className="text-sm text-gray-500 line-clamp-3 leading-relaxed flex-1">
          {article.summary}
        </p>
      )}

      {article.deadline && (
        <div className="mt-3 pt-3 border-t border-gray-100 text-xs text-gray-400">
          마감: {new Date(article.deadline).toLocaleDateString('ko-KR')}
        </div>
      )}
    </Link>
  )
}
