'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'

interface DigestSummary {
  id: string
  week_label: string
  status: string
  created_at: string
  published_at: string | null
}

interface WeeklyDigestManagerProps {
  digests: DigestSummary[]
}

export function WeeklyDigestManager({ digests: initial }: WeeklyDigestManagerProps) {
  const router = useRouter()
  const [digests, setDigests] = useState(initial)
  const [generating, setGenerating] = useState(false)
  const [actionId, setActionId] = useState<string | null>(null)
  const [introId, setIntroId] = useState<string | null>(null)

  async function handleGenerate() {
    setGenerating(true)
    const res = await fetch('/api/admin/weekly-digest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'generate' }),
    })
    setGenerating(false)
    if (!res.ok) {
      const data = await res.json()
      alert(data.error || '생성 실패')
      return
    }
    const newDigest = await res.json()
    setDigests((prev) => [
      { id: newDigest.id, week_label: newDigest.week_label, status: newDigest.status, created_at: newDigest.created_at, published_at: newDigest.published_at },
      ...prev,
    ])
  }

  async function handleAddIntro(id: string) {
    setIntroId(id)
    const res = await fetch('/api/admin/weekly-digest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'add-intro', id }),
    })
    setIntroId(null)
    if (!res.ok) {
      const data = await res.json()
      alert(data.error || '인트로 생성 실패')
      return
    }
    router.refresh()
  }

  async function handleAction(action: 'publish' | 'unpublish' | 'delete', id: string) {
    if (action === 'delete' && !confirm('삭제하시겠습니까?')) return
    setActionId(id)

    let res: Response
    if (action === 'delete') {
      res = await fetch('/api/admin/weekly-digest', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      })
    } else {
      res = await fetch('/api/admin/weekly-digest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, id }),
      })
    }

    setActionId(null)
    if (!res.ok) {
      const data = await res.json()
      alert(data.error || '작업 실패')
      return
    }

    if (action === 'delete') {
      setDigests((prev) => prev.filter((d) => d.id !== id))
    } else {
      setDigests((prev) =>
        prev.map((d) =>
          d.id === id
            ? {
                ...d,
                status: action === 'publish' ? 'published' : 'draft',
                published_at: action === 'publish' ? new Date().toISOString() : null,
              }
            : d,
        ),
      )
    }
    router.refresh()
  }

  const drafts = digests.filter((d) => d.status === 'draft')
  const published = digests.filter((d) => d.status === 'published')

  return (
    <div className="space-y-8">
      <div>
        <Button onClick={handleGenerate} loading={generating} className="text-sm">
          주간 소식 지금 생성
        </Button>
        <p className="text-xs text-gray-400 mt-1">AI가 지난 7일 수집 데이터를 바탕으로 초안을 생성합니다.</p>
      </div>

      {drafts.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">초안 ({drafts.length})</h2>
          <div className="flex flex-col gap-2">
            {drafts.map((d) => (
              <div key={d.id} className="flex items-center justify-between px-4 py-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div>
                  <p className="text-sm font-medium text-gray-900">{d.week_label} 스타트업 소식</p>
                  <p className="text-xs text-gray-400">{new Date(d.created_at).toLocaleString('ko-KR')}</p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={`/admin/weekly-digest/${d.id}`}
                    className="text-xs text-blue-600 hover:underline"
                  >
                    미리보기
                  </a>
                  <button
                    onClick={() => handleAddIntro(d.id)}
                    disabled={introId === d.id || actionId === d.id}
                    className="text-xs text-indigo-500 hover:text-indigo-700 disabled:opacity-50"
                  >
                    {introId === d.id ? '생성 중...' : '인트로 추가'}
                  </button>
                  <Button
                    onClick={() => handleAction('publish', d.id)}
                    loading={actionId === d.id}
                    className="text-xs py-1 px-3"
                  >
                    게시
                  </Button>
                  <button
                    onClick={() => handleAction('delete', d.id)}
                    disabled={actionId === d.id}
                    className="text-xs text-red-500 hover:text-red-700 disabled:opacity-50"
                  >
                    삭제
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {published.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">게시됨 ({published.length})</h2>
          <div className="flex flex-col gap-2">
            {published.map((d) => (
              <div key={d.id} className="flex items-center justify-between px-4 py-3 bg-white border border-gray-200 rounded-lg">
                <div>
                  <p className="text-sm font-medium text-gray-900">{d.week_label} 스타트업 소식</p>
                  <p className="text-xs text-gray-400">
                    게시: {d.published_at ? new Date(d.published_at).toLocaleString('ko-KR') : '-'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={`/admin/weekly-digest/${d.id}`}
                    className="text-xs text-blue-600 hover:underline"
                  >
                    수정
                  </a>
                  <button
                    onClick={() => handleAddIntro(d.id)}
                    disabled={introId === d.id || actionId === d.id}
                    className="text-xs text-indigo-500 hover:text-indigo-700 disabled:opacity-50"
                  >
                    {introId === d.id ? '생성 중...' : '인트로 추가'}
                  </button>
                  <button
                    onClick={() => handleAction('unpublish', d.id)}
                    disabled={actionId === d.id}
                    className="text-xs text-gray-500 hover:text-gray-700 disabled:opacity-50"
                  >
                    게시 취소
                  </button>
                  <button
                    onClick={() => handleAction('delete', d.id)}
                    disabled={actionId === d.id}
                    className="text-xs text-red-500 hover:text-red-700 disabled:opacity-50"
                  >
                    삭제
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {digests.length === 0 && (
        <p className="text-sm text-gray-400 text-center py-8">생성된 주간 소식이 없습니다.</p>
      )}
    </div>
  )
}
