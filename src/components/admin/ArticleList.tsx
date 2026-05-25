'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import type { Database } from '@/lib/types/database.types'
import { Button } from '@/components/ui/Button'

type Article = Database['public']['Tables']['articles']['Row']

export function ArticleList({ articles }: { articles: Article[] }) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<'published' | 'draft'>('published')
  const [publishing, setPublishing] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)

  const filtered = articles.filter((a) => a.status === activeTab)
  const publishedCount = articles.filter((a) => a.status === 'published').length
  const draftCount = articles.filter((a) => a.status === 'draft').length

  const supabase = createClient()

  async function handlePublish(id: string) {
    setPublishing(id)
    const { error } = await supabase
      .from('articles')
      .update({ status: 'published' })
      .eq('id', id)
    setPublishing(null)
    if (error) { alert(error.message); return }
    router.refresh()
  }

  async function handleDelete(id: string) {
    if (!confirm('이 아티클을 삭제하시겠습니까?')) return
    setDeleting(id)
    const { error } = await supabase.from('articles').delete().eq('id', id)
    setDeleting(null)
    if (error) { alert(error.message); return }
    router.refresh()
  }

  const tabClass = (tab: 'published' | 'draft') =>
    `px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
      activeTab === tab
        ? 'border-blue-600 text-blue-600'
        : 'border-transparent text-gray-500 hover:text-gray-700'
    }`

  return (
    <div>
      <div className="flex border-b border-gray-200 mb-4">
        <button className={tabClass('published')} onClick={() => setActiveTab('published')}>
          게시됨 ({publishedCount})
        </button>
        <button className={tabClass('draft')} onClick={() => setActiveTab('draft')}>
          임시저장 ({draftCount})
        </button>
      </div>

      <div className="overflow-x-auto rounded-lg border border-gray-200">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 text-left">
            <tr>
              <th className="px-4 py-3 font-medium">제목</th>
              <th className="px-4 py-3 font-medium">카테고리</th>
              <th className="px-4 py-3 font-medium">마감일</th>
              <th className="px-4 py-3 font-medium">작성일</th>
              <th className="px-4 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-gray-400">
                  {activeTab === 'published' ? '게시된 아티클이 없습니다.' : '임시저장된 아티클이 없습니다.'}
                </td>
              </tr>
            )}
            {filtered.map((article) => (
              <tr key={article.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-900 max-w-xs">
                  <span className="line-clamp-1">{article.title}</span>
                </td>
                <td className="px-4 py-3 text-gray-600">{article.category ?? '-'}</td>
                <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                  {article.deadline
                    ? new Date(article.deadline).toLocaleDateString('ko-KR')
                    : '-'}
                </td>
                <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                  {new Date(article.created_at).toLocaleDateString('ko-KR')}
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2 justify-end">
                    <Link href={`/admin/articles/${article.id}/edit`}>
                      <Button variant="secondary" className="text-xs py-1 px-3">
                        수정
                      </Button>
                    </Link>
                    {activeTab === 'draft' && (
                      <Button
                        className="text-xs py-1 px-3"
                        onClick={() => handlePublish(article.id)}
                        loading={publishing === article.id}
                        disabled={deleting === article.id}
                      >
                        게시
                      </Button>
                    )}
                    <Button
                      variant="danger"
                      className="text-xs py-1 px-3"
                      onClick={() => handleDelete(article.id)}
                      loading={deleting === article.id}
                      disabled={publishing === article.id}
                    >
                      삭제
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
