'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

interface DigestEditorProps {
  id: string
  initialContent: string
}

export function DigestEditor({ id, initialContent }: DigestEditorProps) {
  const router = useRouter()
  const [editing, setEditing] = useState(false)
  const [content, setContent] = useState(initialContent)
  const [saving, setSaving] = useState(false)

  async function handleSave() {
    setSaving(true)
    const res = await fetch('/api/admin/weekly-digest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update-content', id, content }),
    })
    setSaving(false)
    if (!res.ok) {
      const data = await res.json()
      alert(data.error || '저장 실패')
      return
    }
    setEditing(false)
    router.refresh()
  }

  if (!editing) {
    return (
      <button
        onClick={() => setEditing(true)}
        className="text-xs text-gray-500 hover:text-gray-700 border border-gray-200 rounded px-3 py-1"
      >
        내용 수정
      </button>
    )
  }

  return (
    <div className="mt-6 flex flex-col gap-3">
      <textarea
        value={content}
        onChange={e => setContent(e.target.value)}
        className="w-full h-[60vh] font-mono text-sm border border-gray-300 rounded-lg p-4 resize-y focus:outline-none focus:ring-2 focus:ring-blue-500"
        spellCheck={false}
      />
      <div className="flex gap-2 justify-end">
        <button
          onClick={() => { setContent(initialContent); setEditing(false) }}
          className="text-sm px-4 py-2 border border-gray-200 rounded-lg hover:bg-gray-50"
        >
          취소
        </button>
        <button
          onClick={handleSave}
          disabled={saving}
          className="text-sm px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? '저장 중...' : '저장'}
        </button>
      </div>
    </div>
  )
}
