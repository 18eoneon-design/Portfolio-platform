'use client'

import { useRouter, useSearchParams } from 'next/navigation'

interface PaginationProps {
  currentPage: number
  totalCount: number
  pageSize: number
}

export function Pagination({ currentPage, totalCount, pageSize }: PaginationProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const totalPages = Math.ceil(totalCount / pageSize)

  if (totalPages <= 1) return null

  function goTo(page: number) {
    const params = new URLSearchParams(searchParams.toString())
    params.set('page', String(page))
    router.push(`/feed?${params.toString()}`)
  }

  // 현재 페이지 주변 2페이지씩, 첫/끝 페이지 항상 표시
  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (p) => Math.abs(p - currentPage) <= 2 || p === 1 || p === totalPages,
  )

  return (
    <div className="flex justify-center items-center gap-1 mt-8">
      <button
        onClick={() => goTo(currentPage - 1)}
        disabled={currentPage <= 1}
        className="px-3 py-1.5 text-sm rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50 transition-colors"
      >
        이전
      </button>

      {pageNumbers.map((p, idx) => {
        const prev = pageNumbers[idx - 1]
        const showEllipsis = prev !== undefined && p - prev > 1

        return (
          <span key={p} className="flex items-center gap-1">
            {showEllipsis && (
              <span className="px-1 text-gray-400 text-sm">…</span>
            )}
            <button
              onClick={() => goTo(p)}
              className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${
                p === currentPage
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'border-gray-200 hover:bg-gray-50'
              }`}
            >
              {p}
            </button>
          </span>
        )
      })}

      <button
        onClick={() => goTo(currentPage + 1)}
        disabled={currentPage >= totalPages}
        className="px-3 py-1.5 text-sm rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50 transition-colors"
      >
        다음
      </button>
    </div>
  )
}
