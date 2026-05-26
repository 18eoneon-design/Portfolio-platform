'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { Database } from '@/lib/types/database.types'
import { Button } from '@/components/ui/Button'
import { PortfolioInfoManager } from '@/components/admin/PortfolioInfoManager'

type User = Database['public']['Tables']['users']['Row']

interface ReviewerColor {
  border: string
  dot: string
  tab: string
}

interface MemberTableProps {
  members: User[]
  isSuperAdmin?: boolean
  isVc?: boolean
  vcMembers?: User[]
  reviewerColorMap?: Map<string, ReviewerColor>
  selectedMemberId?: string | null
  onSelectMember?: (id: string) => void
}

export function MemberTable({ members, isSuperAdmin, isVc, vcMembers, reviewerColorMap, selectedMemberId, onSelectMember }: MemberTableProps) {
  const router = useRouter()
  const [deactivating, setDeactivating] = useState<string | null>(null)
  const [changingPassword, setChangingPassword] = useState<string | null>(null)
  const [newPassword, setNewPassword] = useState('')
  const [changingPwLoading, setChangingPwLoading] = useState(false)
  const [changingReviewerFor, setChangingReviewerFor] = useState<string | null>(null)

  async function handleDeactivate(userId: string) {
    if (!confirm('이 계정을 비활성화하시겠습니까?')) return

    setDeactivating(userId)

    const res = await fetch('/api/admin/deactivate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId }),
    })

    setDeactivating(null)

    if (!res.ok) {
      const data = await res.json()
      alert(data.error || '비활성화에 실패했습니다.')
      return
    }

    router.refresh()
  }

  async function handleChangePassword(userId: string) {
    if (newPassword.length < 6) {
      alert('비밀번호는 6자 이상이어야 합니다.')
      return
    }

    setChangingPwLoading(true)

    const res = await fetch('/api/admin/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, password: newPassword }),
    })

    setChangingPwLoading(false)

    if (!res.ok) {
      const data = await res.json()
      alert(data.error || '비밀번호 변경에 실패했습니다.')
      return
    }

    setChangingPassword(null)
    setNewPassword('')
    alert('비밀번호가 변경되었습니다.')
  }

  async function handleChangeReviewer(userId: string, reviewerId: string) {
    setChangingReviewerFor(userId)
    const res = await fetch('/api/admin/update-member', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, reviewerId: reviewerId || null }),
    })
    setChangingReviewerFor(null)
    if (!res.ok) {
      const data = await res.json()
      alert(data.error || '담당 심사역 변경에 실패했습니다.')
      return
    }
    router.refresh()
  }

  function cancelPasswordChange() {
    setChangingPassword(null)
    setNewPassword('')
  }

  const roleLabel: Record<string, string> = {
    vc: '심사역',
    portfolio: '포트폴리오사',
  }

  const canManageReviewer = isSuperAdmin || isVc

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 text-gray-500 text-left">
          <tr>
            <th className="px-4 py-3 font-medium">이름</th>
            <th className="px-4 py-3 font-medium">회사</th>
            <th className="px-4 py-3 font-medium">이메일</th>
            <th className="px-4 py-3 font-medium">역할</th>
            <th className="px-4 py-3 font-medium">아이템명</th>
            <th className="px-4 py-3 font-medium">사업분야</th>
            <th className="px-4 py-3 font-medium">담당 심사역</th>
            <th className="px-4 py-3 font-medium">등록일</th>
            <th className="px-4 py-3 font-medium"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {members.length === 0 && (
            <tr>
              <td colSpan={9} className="px-4 py-8 text-center text-gray-400">
                등록된 회원이 없습니다.
              </td>
            </tr>
          )}
          {members.map((member) => {
            const isSelected = selectedMemberId === member.id
            const reviewerColor = member.reviewer_id ? reviewerColorMap?.get(member.reviewer_id) : undefined
            const rowBorder = reviewerColor ? reviewerColor.border : ''

            return (
              <React.Fragment key={member.id}>
                <tr
                  className={`cursor-pointer transition-colors border-l-4 ${rowBorder || 'border-l-transparent'} ${isSelected ? 'bg-blue-50' : 'hover:bg-gray-50'}`}
                  onClick={() => onSelectMember?.(member.id)}
                >
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {member.name || '-'}
                    {member.is_super_admin && (
                      <span className="ml-1.5 text-xs text-purple-600 font-medium">(슈퍼어드민)</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {member.company_name || '-'}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{member.email}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                      member.is_super_admin
                        ? 'bg-purple-100 text-purple-700'
                        : member.role === 'vc'
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-gray-100 text-gray-700'
                    }`}>
                      {member.is_super_admin ? '슈퍼어드민' : (roleLabel[member.role] ?? member.role)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-600 max-w-[140px]">
                    <span className="line-clamp-1">{member.item_name || '-'}</span>
                  </td>
                  <td className="px-4 py-3 text-gray-600 max-w-[120px]">
                    <span className="line-clamp-1">{member.business_field || '-'}</span>
                  </td>
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    {member.role !== 'vc' && canManageReviewer && vcMembers && vcMembers.length > 0 ? (
                      <select
                        value={member.reviewer_id ?? ''}
                        onChange={(e) => handleChangeReviewer(member.id, e.target.value)}
                        disabled={changingReviewerFor === member.id}
                        className="px-2 py-1 border border-gray-200 rounded-lg text-xs outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                      >
                        <option value="">미배정</option>
                        {vcMembers.map((vc) => (
                          <option key={vc.id} value={vc.id}>
                            {vc.name || vc.email}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="text-gray-400 text-xs">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                    {new Date(member.created_at).toLocaleDateString('ko-KR')}
                  </td>
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    {member.role !== 'vc' && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            setChangingPassword(changingPassword === member.id ? null : member.id)
                            setNewPassword('')
                          }}
                          className="text-xs text-blue-600 hover:text-blue-800 transition-colors whitespace-nowrap"
                        >
                          비밀번호 변경
                        </button>
                        <Button
                          variant="danger"
                          onClick={() => handleDeactivate(member.id)}
                          loading={deactivating === member.id}
                          className="text-xs py-1 px-3"
                        >
                          비활성화
                        </Button>
                      </div>
                    )}
                  </td>
                </tr>
                {changingPassword === member.id && (
                  <tr className="bg-blue-50">
                    <td colSpan={9} className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-600 shrink-0">새 비밀번호</span>
                        <input
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="6자 이상 입력"
                          className="px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-48"
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleChangePassword(member.id)
                            if (e.key === 'Escape') cancelPasswordChange()
                          }}
                        />
                        <Button
                          onClick={() => handleChangePassword(member.id)}
                          loading={changingPwLoading}
                          className="text-xs py-1 px-3"
                        >
                          확인
                        </Button>
                        <button
                          onClick={cancelPasswordChange}
                          className="text-xs text-gray-500 hover:text-gray-700"
                        >
                          취소
                        </button>
                      </div>
                    </td>
                  </tr>
                )}
                {isSelected && member.role !== 'vc' && (
                  <tr>
                    <td colSpan={9} className="px-4 py-4 bg-blue-50/40 border-b border-blue-100">
                      <PortfolioInfoManager member={member} />
                    </td>
                  </tr>
                )}
              </React.Fragment>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
