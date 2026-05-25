'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Database } from '@/lib/types/database.types'
import type { ArticleCategory } from '@/lib/types/database.types'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

type Article = Database['public']['Tables']['articles']['Row']

const CATEGORIES: ArticleCategory[] = ['정부지원', 'R&D', '데모데이', '포폴사소식', '업계뉴스']

function normalizeCategory(cat: string | null): ArticleCategory {
  if (cat === 'RD') return 'R&D'
  if (cat === '기타') return '업계뉴스'
  if (CATEGORIES.includes(cat as ArticleCategory)) return cat as ArticleCategory
  return '업계뉴스'
}

export function ArticleEditForm({ article }: { article: Article }) {
  const router = useRouter()
  const [title, setTitle] = useState(article.title)
  const [summary, setSummary] = useState(article.summary ?? '')
  const [deadline, setDeadline] = useState(
    article.deadline ? article.deadline.slice(0, 10) : '',
  )
  const [category, setCategory] = useState<ArticleCategory>(
    normalizeCategory(article.category),
  )
  const [sourceUrl, setSourceUrl] = useState(article.source_url ?? '')
  const [saving, setSaving] = useState(false)

  async function handleSave() {
    if (!title.trim()) return
    setSaving(true)

    const supabase = createClient()
    const { error } = await supabase
      .from('articles')
      .update({
        title,
        summary: summary || null,
        deadline: deadline || null,
        category: category || null,
        source_url: sourceUrl || null,
      })
      .eq('id', article.id)

    setSaving(false)

    if (error) {
      alert(error.message)
      return
    }

    router.push('/admin/articles')
  }

  return (
    <div className="max-w-xl bg-white rounded-xl border border-gray-200 p-6 flex flex-col gap-4">
      <Input
        label="제목"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-gray-700">요약</label>
        <textarea
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
          rows={4}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
        />
      </div>
      <Input
        label="마감일"
        type="date"
        value={deadline}
        onChange={(e) => setDeadline(e.target.value)}
      />
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-gray-700">카테고리</label>
        <select
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          value={category}
          onChange={(e) => setCategory(e.target.value as ArticleCategory)}
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>
      <Input
        label="원문 링크"
        type="url"
        value={sourceUrl}
        onChange={(e) => setSourceUrl(e.target.value)}
        placeholder="https://"
      />
      <div className="flex gap-2 pt-2">
        <Button onClick={handleSave} loading={saving} disabled={!title.trim()}>
          수정 저장
        </Button>
        <Button variant="secondary" onClick={() => router.push('/admin/articles')}>
          취소
        </Button>
      </div>
    </div>
  )
}
