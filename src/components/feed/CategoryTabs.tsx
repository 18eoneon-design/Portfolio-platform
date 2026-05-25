'use client'

import { useRouter, useSearchParams } from 'next/navigation'

const CATEGORIES = ['전체', '정부지원', 'R&D', '데모데이', '포폴사소식', '업계뉴스'] as const

export function CategoryTabs() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const currentCategory = searchParams.get('category') ?? '전체'

  function handleCategoryChange(cat: string) {
    const params = new URLSearchParams(searchParams.toString())
    if (cat === '전체') {
      params.delete('category')
    } else {
      params.set('category', cat)
    }
    params.delete('page')
    router.push(`/feed?${params.toString()}`)
  }

  return (
    <div className="flex gap-2 flex-wrap mb-6">
      {CATEGORIES.map((cat) => (
        <button
          key={cat}
          onClick={() => handleCategoryChange(cat)}
          className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
            currentCategory === cat
              ? 'bg-blue-600 text-white'
              : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
          }`}
        >
          {cat}
        </button>
      ))}
    </div>
  )
}
