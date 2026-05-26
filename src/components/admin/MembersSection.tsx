'use client'

import { useState, useMemo } from 'react'
import type { Database } from '@/lib/types/database.types'
import { MemberTable } from '@/components/admin/MemberTable'
import { AdminTable } from '@/components/admin/AdminTable'

type User = Database['public']['Tables']['users']['Row']

interface MembersSectionProps {
  members: User[]
  isSuperAdmin: boolean
  isVc?: boolean
  roles: string[]
  vcMembers?: User[]
}

const REVIEWER_COLORS = [
  { border: 'border-l-blue-400', dot: 'bg-blue-400', tab: 'text-blue-700 bg-blue-50 border-blue-200' },
  { border: 'border-l-emerald-400', dot: 'bg-emerald-400', tab: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
  { border: 'border-l-orange-400', dot: 'bg-orange-400', tab: 'text-orange-700 bg-orange-50 border-orange-200' },
  { border: 'border-l-violet-400', dot: 'bg-violet-400', tab: 'text-violet-700 bg-violet-50 border-violet-200' },
  { border: 'border-l-pink-400', dot: 'bg-pink-400', tab: 'text-pink-700 bg-pink-50 border-pink-200' },
  { border: 'border-l-teal-400', dot: 'bg-teal-400', tab: 'text-teal-700 bg-teal-50 border-teal-200' },
]

export function MembersSection({ members, isSuperAdmin, isVc, roles, vcMembers }: MembersSectionProps) {
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<string>('portfolio')
  const [searchQuery, setSearchQuery] = useState('')

  // 심사역별 색상 맵
  const reviewerColorMap = useMemo(() => {
    const map = new Map<string, typeof REVIEWER_COLORS[0]>()
    ;(vcMembers ?? []).forEach((vc, i) => {
      map.set(vc.id, REVIEWER_COLORS[i % REVIEWER_COLORS.length])
    })
    return map
  }, [vcMembers])

  // 탭 필터 + 검색 필터 적용
  const filteredMembers = useMemo(() => {
    let result = members

    if (activeTab === 'portfolio') {
      result = result.filter((m) => m.role !== 'vc')
    } else if (activeTab === 'admin') {
      result = result.filter((m) => m.role === 'vc')
    } else {
      // reviewer_id 탭
      result = result.filter((m) => m.reviewer_id === activeTab && m.role !== 'vc')
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase()
      result = result.filter(
        (m) =>
          (m.name ?? '').toLowerCase().includes(q) ||
          (m.company_name ?? '').toLowerCase().includes(q) ||
          m.email.toLowerCase().includes(q),
      )
    }

    return result
  }, [members, activeTab, searchQuery])

  const portfolioCount = members.filter((m) => m.role !== 'vc').length
  const adminCount = members.filter((m) => m.role === 'vc').length

  return (
    <>
      {/* 검색 + 탭 */}
      <div className="mb-3 flex flex-col gap-3">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="이름, 회사명, 이메일로 검색"
          className="w-full max-w-xs px-3 py-1.5 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
        />
        <div className="flex flex-wrap gap-1.5">
          {/* 기본 탭 */}
          {[
            { key: 'portfolio', label: `포폴사 (${portfolioCount})` },
            { key: 'admin', label: `어드민 (${adminCount})` },
          ].map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                activeTab === key
                  ? 'bg-gray-800 text-white border-gray-800'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
              }`}
            >
              {label}
            </button>
          ))}

          {/* 심사역별 탭 — 배정된 포폴사가 있는 심사역만 표시 */}
          {(vcMembers ?? []).map((vc, i) => {
            const assignedCount = members.filter((m) => m.reviewer_id === vc.id).length
            if (assignedCount === 0) return null
            const color = REVIEWER_COLORS[i % REVIEWER_COLORS.length]
            const isActive = activeTab === vc.id
            return (
              <button
                key={vc.id}
                onClick={() => setActiveTab(vc.id)}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors flex items-center gap-1.5 ${
                  isActive ? color.tab + ' border' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${color.dot}`} />
                {vc.name || vc.email} ({assignedCount})
              </button>
            )
          })}
        </div>
      </div>

      {activeTab === 'admin' ? (
        <AdminTable
          admins={filteredMembers}
          allMembers={members}
          isSuperAdmin={isSuperAdmin}
        />
      ) : (
        <MemberTable
          members={filteredMembers}
          isSuperAdmin={isSuperAdmin}
          isVc={isVc}
          vcMembers={vcMembers}
          reviewerColorMap={reviewerColorMap}
          selectedMemberId={selectedMemberId}
          onSelectMember={(id) => setSelectedMemberId(id === selectedMemberId ? null : id)}
        />
      )}

    </>
  )
}
