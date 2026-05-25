'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Database } from '@/lib/types/database.types'

type User = Database['public']['Tables']['users']['Row']

interface PortfolioInfoManagerProps {
  member: User | null
}

interface EditState {
  name: string
  companyName: string
  itemName: string
  businessField: string
  itemDescription: string
}

export function PortfolioInfoManager({ member }: PortfolioInfoManagerProps) {
  const [editing, setEditing] = useState(false)
  const [editState, setEditState] = useState<EditState>({
    name: '',
    companyName: '',
    itemName: '',
    businessField: '',
    itemDescription: '',
  })
  const [localMember, setLocalMember] = useState<User | null>(member)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setLocalMember(member)
    setEditing(false)
  }, [member?.id])

  if (!member || !localMember) {
    return (
      <div className="text-sm text-gray-400 text-center py-8 bg-white rounded-xl border border-gray-200">
        위 목록에서 회원을 선택하면 아이템 정보가 표시됩니다.
      </div>
    )
  }

  function startEdit() {
    setEditing(true)
    setEditState({
      name: localMember!.name ?? '',
      companyName: localMember!.company_name ?? '',
      itemName: localMember!.item_name ?? '',
      businessField: localMember!.business_field ?? '',
      itemDescription: localMember!.item_description ?? '',
    })
  }

  function cancelEdit() {
    setEditing(false)
  }

  async function handleSave() {
    setSaving(true)

    const res = await fetch('/api/admin/update-member', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: localMember!.id,
        name: editState.name,
        companyName: editState.companyName,
        itemName: editState.itemName,
        businessField: editState.businessField,
        itemDescription: editState.itemDescription,
      }),
    })

    setSaving(false)

    if (!res.ok) {
      const data = await res.json()
      alert(data.error || '저장에 실패했습니다.')
      return
    }

    setLocalMember((prev) => prev ? {
      ...prev,
      name: editState.name.trim() || null,
      company_name: editState.companyName.trim() || null,
      item_name: editState.itemName.trim() || null,
      business_field: editState.businessField.trim() || null,
      item_description: editState.itemDescription.trim() || null,
    } : prev)
    setEditing(false)
  }

  async function handleClear() {
    if (!confirm('아이템 정보를 초기화하시겠습니까?')) return

    setSaving(true)
    const supabase = createClient()

    const { error } = await supabase
      .from('users')
      .update({ item_name: null, business_field: null, item_description: null })
      .eq('id', localMember!.id)

    if (!error) {
      setLocalMember((prev) => prev ? { ...prev, item_name: null, business_field: null, item_description: null } : prev)
    }

    setSaving(false)
  }

  const inputClass = 'px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500'

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="font-medium text-gray-900 text-sm">
            {localMember.name ?? '(이름 없음)'}
          </p>
          <p className="text-xs text-gray-400">{localMember.company_name ?? localMember.email}</p>
        </div>
        <div className="flex gap-2">
          {editing ? (
            <>
              <button
                onClick={handleSave}
                disabled={saving}
                className="text-xs px-3 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                저장
              </button>
              <button
                onClick={cancelEdit}
                disabled={saving}
                className="text-xs px-3 py-1 border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-50 disabled:opacity-50 transition-colors"
              >
                취소
              </button>
            </>
          ) : (
            <>
              <button
                onClick={startEdit}
                className="text-xs px-3 py-1 border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-50 transition-colors"
              >
                수정
              </button>
              {(localMember.item_name || localMember.business_field || localMember.item_description) && (
                <button
                  onClick={handleClear}
                  className="text-xs px-3 py-1 border border-red-200 text-red-500 rounded-lg hover:bg-red-50 transition-colors"
                >
                  초기화
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {editing ? (
        <div className="space-y-3 pt-3 border-t border-gray-100">
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-gray-600">이름</label>
              <input
                type="text"
                value={editState.name}
                onChange={(e) => setEditState((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="담당자 이름"
                className={inputClass}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-gray-600">회사명</label>
              <input
                type="text"
                value={editState.companyName}
                onChange={(e) => setEditState((prev) => ({ ...prev, companyName: e.target.value }))}
                placeholder="회사명"
                className={inputClass}
              />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-600">아이템명</label>
            <input
              type="text"
              value={editState.itemName}
              onChange={(e) => setEditState((prev) => ({ ...prev, itemName: e.target.value }))}
              placeholder="예: AI 기반 물류 최적화 솔루션"
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-600">사업분야</label>
            <input
              type="text"
              value={editState.businessField}
              onChange={(e) => setEditState((prev) => ({ ...prev, businessField: e.target.value }))}
              placeholder="예: SaaS, 핀테크, 헬스케어"
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-600">아이템 설명</label>
            <textarea
              value={editState.itemDescription}
              onChange={(e) => setEditState((prev) => ({ ...prev, itemDescription: e.target.value }))}
              placeholder="서비스/제품에 대한 간략한 설명"
              rows={2}
              className={`${inputClass} resize-none`}
            />
          </div>
        </div>
      ) : (
        <div className="pt-3 border-t border-gray-100 space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-xs text-gray-400 mb-0.5">이름</p>
              <p className="text-gray-700">{localMember.name ?? <span className="text-gray-300">미입력</span>}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-0.5">회사명</p>
              <p className="text-gray-700">{localMember.company_name ?? <span className="text-gray-300">미입력</span>}</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <p className="text-xs text-gray-400 mb-0.5">아이템명</p>
              <p className="text-gray-700">{localMember.item_name ?? <span className="text-gray-300">미입력</span>}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-0.5">사업분야</p>
              <p className="text-gray-700">{localMember.business_field ?? <span className="text-gray-300">미입력</span>}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-0.5">아이템 설명</p>
              <p className="text-gray-700 line-clamp-2">
                {localMember.item_description ?? <span className="text-gray-300">미입력</span>}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
