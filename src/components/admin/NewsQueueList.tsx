'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import type { NewsQueueWithCompany } from '@/app/admin/news-queue/page'

export function NewsQueueList({ items }: { items: NewsQueueWithCompany[] }) {
  const router = useRouter()
  const [approving, setApproving] = useState<string | null>(null)
  const [rejecting, setRejecting] = useState<string | null>(null)
  const [filterCompany, setFilterCompany] = useState<string>('all')

  const supabase = createClient()

  // 포폴사 목록 (중복 제거)
  const companies = Array.from(
    new Map(
      items
        .filter((i) => i.companies)
        .map((i) => [i.companies!.id, i.companies!.name]),
    ).entries(),
  ).map(([id, name]) => ({ id, name }))

  const filtered =
    filterCompany === 'all' ? items : items.filter((i) => i.companies?.id === filterCompany)

  async function handleApprove(item: NewsQueueWithCompany) {
    setApproving(item.id)
    const { error: insertError } = await supabase.from('articles').insert({
      title: item.title,
      summary: item.summary,
      source_url: item.source_url,
      category: '포폴사소식',
      status: 'published',
    })

    if (insertError) {
      alert(insertError.message)
      setApproving(null)
      return
    }

    const { error: updateError } = await supabase
      .from('news_queue')
      .update({ status: 'approved' })
      .eq('id', item.id)

    setApproving(null)
    if (updateError) { alert(updateError.message); return }
    router.refresh()
  }

  async function handleReject(id: string) {
    setRejecting(id)
    const { error } = await supabase
      .from('news_queue')
      .update({ status: 'rejected' })
      .eq('id', id)
    setRejecting(null)
    if (error) { alert(error.message); return }
    router.refresh()
  }

  return (
    <div>
      {/* 포폴사 필터 */}
      {companies.length > 0 && (
        <div className="mb-4 flex items-center gap-2">
          <label className="text-sm text-gray-600">포폴사 필터:</label>
          <select
            className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
            value={filterCompany}
            onChange={(e) => setFilterCompany(e.target.value)}
          >
            <option value="all">전체 ({items.length})</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({items.filter((i) => i.companies?.id === c.id).length})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* 카드 목록 */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center text-gray-400">
          <p className="text-sm">검토 대기 중인 뉴스가 없습니다.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-xl border border-gray-200 p-5 flex flex-col gap-3"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex flex-col gap-1 flex-1 min-w-0">
                  {item.companies && (
                    <span className="inline-flex w-fit px-2 py-0.5 bg-blue-100 text-blue-700 text-xs font-medium rounded-full">
                      {item.companies.name}
                    </span>
                  )}
                  <h3 className="text-sm font-semibold text-gray-900 line-clamp-2">
                    {item.title}
                  </h3>
                  {item.summary && (
                    <p className="text-xs text-gray-600 line-clamp-3">{item.summary}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1 border-t border-gray-100">
                <div className="flex items-center gap-3 text-xs text-gray-400">
                  {item.source_url && (
                    <a
                      href={item.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-blue-600 underline underline-offset-2 truncate max-w-xs"
                    >
                      원문 보기
                    </a>
                  )}
                  <span>
                    {new Date(item.created_at).toLocaleDateString('ko-KR', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                <div className="flex gap-2 shrink-0">
                  <Button
                    className="text-xs py-1 px-3"
                    onClick={() => handleApprove(item)}
                    loading={approving === item.id}
                    disabled={rejecting === item.id}
                  >
                    승인
                  </Button>
                  <Button
                    variant="danger"
                    className="text-xs py-1 px-3"
                    onClick={() => handleReject(item.id)}
                    loading={rejecting === item.id}
                    disabled={approving === item.id}
                  >
                    삭제
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
