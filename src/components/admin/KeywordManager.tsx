'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Database } from '@/lib/types/database.types'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

type Company = Database['public']['Tables']['companies']['Row']

export function KeywordManager({ companies }: { companies: Company[] }) {
  const [list, setList] = useState(companies)
  const [newKeyword, setNewKeyword] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState<string | null>(null)

  const supabase = createClient()

  async function addKeyword(companyId: string) {
    const kw = (newKeyword[companyId] || '').trim()
    if (!kw) return

    const company = list.find((c) => c.id === companyId)
    if (!company) return

    const updated = [...company.keywords, kw]
    setSaving(companyId)

    const { error } = await supabase
      .from('companies')
      .update({ keywords: updated })
      .eq('id', companyId)

    setSaving(null)

    if (!error) {
      setList((prev) =>
        prev.map((c) => (c.id === companyId ? { ...c, keywords: updated } : c)),
      )
      setNewKeyword((prev) => ({ ...prev, [companyId]: '' }))
    }
  }

  async function removeKeyword(companyId: string, keyword: string) {
    const company = list.find((c) => c.id === companyId)
    if (!company) return

    const updated = company.keywords.filter((k) => k !== keyword)
    setSaving(companyId)

    const { error } = await supabase
      .from('companies')
      .update({ keywords: updated })
      .eq('id', companyId)

    setSaving(null)

    if (!error) {
      setList((prev) =>
        prev.map((c) => (c.id === companyId ? { ...c, keywords: updated } : c)),
      )
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {list.length === 0 && (
        <p className="text-sm text-gray-400">등록된 포폴사가 없습니다.</p>
      )}
      {list.map((company) => (
        <div key={company.id} className="border border-gray-200 rounded-lg p-4">
          <h3 className="font-medium text-gray-900 mb-3">{company.name}</h3>
          <div className="flex flex-wrap gap-2 mb-3">
            {company.keywords.map((kw) => (
              <span
                key={kw}
                className="inline-flex items-center gap-1 px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded-full"
              >
                {kw}
                <button
                  onClick={() => removeKeyword(company.id, kw)}
                  className="hover:text-blue-900 font-bold"
                  aria-label={`${kw} 삭제`}
                >
                  ×
                </button>
              </span>
            ))}
            {company.keywords.length === 0 && (
              <span className="text-xs text-gray-400">등록된 키워드 없음</span>
            )}
          </div>
          <div className="flex gap-2">
            <Input
              className="text-xs"
              value={newKeyword[company.id] || ''}
              onChange={(e) =>
                setNewKeyword((prev) => ({ ...prev, [company.id]: e.target.value }))
              }
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addKeyword(company.id))}
              placeholder="키워드 추가 후 Enter"
            />
            <Button
              variant="secondary"
              onClick={() => addKeyword(company.id)}
              loading={saving === company.id}
              className="text-xs whitespace-nowrap"
            >
              추가
            </Button>
          </div>
        </div>
      ))}
    </div>
  )
}
