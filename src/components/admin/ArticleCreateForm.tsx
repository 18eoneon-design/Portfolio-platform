'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import type { GeneratedArticleCard, ArticleCategory } from '@/lib/types/database.types'

const CATEGORIES: ArticleCategory[] = ['정부지원', 'R&D', '데모데이', '포폴사소식', '업계뉴스']

export function ArticleCreateForm() {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<'url' | 'text'>('url')
  const [urlInput, setUrlInput] = useState('')
  const [textInput, setTextInput] = useState('')
  const [generating, setGenerating] = useState(false)
  const [genError, setGenError] = useState<string | null>(null)

  const [card, setCard] = useState<GeneratedArticleCard | null>(null)
  const [title, setTitle] = useState('')
  const [summary, setSummary] = useState('')
  const [deadline, setDeadline] = useState('')
  const [category, setCategory] = useState<ArticleCategory>('업계뉴스')
  const [sourceUrl, setSourceUrl] = useState('')
  const [publishing, setPublishing] = useState(false)
  const [saving, setSaving] = useState(false)

  async function handleGenerate() {
    const content = activeTab === 'url' ? urlInput : textInput
    if (!content.trim()) return

    setGenerating(true)
    setGenError(null)

    const res = await fetch('/api/admin/generate-article', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: activeTab, content }),
    })

    const data = await res.json()
    setGenerating(false)

    if (!res.ok) {
      setGenError(data.error || '카드 생성에 실패했습니다.')
      return
    }

    setCard(data)
    setTitle(data.title ?? '')
    setSummary(data.summary ?? '')
    setDeadline(data.deadline ?? '')
    setCategory(data.suggested_category ?? '업계뉴스')
    setSourceUrl(data.source_url ?? (activeTab === 'url' ? urlInput : ''))
  }

  async function handleSave(status: 'published' | 'draft') {
    const supabase = createClient()
    const setLoading = status === 'published' ? setPublishing : setSaving

    setLoading(true)
    const { error } = await supabase.from('articles').insert({
      title,
      summary: summary || null,
      deadline: deadline || null,
      category: category || null,
      source_url: sourceUrl || null,
      status,
    })
    setLoading(false)

    if (error) {
      alert(error.message)
      return
    }

    router.push('/admin/articles')
  }

  const tabClass = (tab: 'url' | 'text') =>
    `px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
      activeTab === tab
        ? 'border-blue-600 text-blue-600'
        : 'border-transparent text-gray-500 hover:text-gray-700'
    }`

  return (
    <div className="grid grid-cols-2 gap-6" style={{ height: 'calc(100vh - 160px)' }}>
      {/* 왼쪽: 입력 패널 */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 flex flex-col">
        <div className="flex border-b border-gray-200 mb-4">
          <button className={tabClass('url')} onClick={() => setActiveTab('url')}>
            URL 입력
          </button>
          <button className={tabClass('text')} onClick={() => setActiveTab('text')}>
            텍스트 입력
          </button>
        </div>

        {activeTab === 'url' ? (
          <div className="flex flex-col gap-3">
            <Input
              label="공고 URL"
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://example.com/notice"
            />
          </div>
        ) : (
          <div className="flex flex-col gap-2 flex-1">
            <label className="text-sm font-medium text-gray-700">공고 텍스트</label>
            <textarea
              className="flex-1 w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="공고 내용을 붙여넣으세요"
            />
          </div>
        )}

        {genError && (
          <p className="text-xs text-red-500 mt-3">{genError}</p>
        )}

        <div className="mt-4">
          <Button onClick={handleGenerate} loading={generating} className="w-full">
            {generating ? '분석 중...' : '카드 생성'}
          </Button>
        </div>
      </div>

      {/* 오른쪽: 미리보기 패널 */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 flex flex-col">
        {!card ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center text-gray-400 gap-2">
            <p className="text-sm">왼쪽에서 URL 또는 텍스트를 입력하고</p>
            <p className="text-sm">카드 생성 버튼을 누르세요</p>
          </div>
        ) : (
          <>
            <h2 className="text-sm font-semibold text-gray-700 mb-4">미리보기 및 수정</h2>
            <div className="flex flex-col gap-4 flex-1 overflow-y-auto">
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
            </div>
            <div className="flex gap-2 mt-4 pt-4 border-t border-gray-100">
              <Button
                onClick={() => handleSave('published')}
                loading={publishing}
                disabled={saving || !title}
                className="flex-1"
              >
                즉시 게시
              </Button>
              <Button
                variant="secondary"
                onClick={() => handleSave('draft')}
                loading={saving}
                disabled={publishing || !title}
                className="flex-1"
              >
                임시저장
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
