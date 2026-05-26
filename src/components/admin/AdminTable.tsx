'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { Database } from '@/lib/types/database.types'
import { Button } from '@/components/ui/Button'

type User = Database['public']['Tables']['users']['Row']

interface AdminTableProps {
  admins: User[]
  allMembers: User[]
  isSuperAdmin?: boolean
}

export function AdminTable({ admins, allMembers, isSuperAdmin }: AdminTableProps) {
  const router = useRouter()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [editMap, setEditMap] = useState<Record<string, { name: string; companyName: string; position: string; phone: string }>>({})
  const [changingPassword, setChangingPassword] = useState<string | null>(null)
  const [newPassword, setNewPassword] = useState('')
  const [changingPwLoading, setChangingPwLoading] = useState(false)

  function openRow(adminId: string, admin: User) {
    if (selectedId === adminId) {
      setSelectedId(null)
      return
    }
    setSelectedId(adminId)
    setEditMap((prev) => ({
      ...prev,
      [adminId]: {
        name: admin.name ?? '',
        companyName: admin.company_name ?? '',
        position: admin.position ?? '',
        phone: admin.phone ?? '',
      },
    }))
    setChangingPassword(null)
    setNewPassword('')
  }

  function setField(adminId: string, field: string, value: string) {
    setEditMap((prev) => ({
      ...prev,
      [adminId]: { ...prev[adminId], [field]: value },
    }))
  }

  async function handleSave(adminId: string) {
    const fields = editMap[adminId]
    if (!fields) return
    setSaving(true)
    const res = await fetch('/api/admin/update-member', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: adminId,
        name: fields.name,
        companyName: fields.companyName,
        position: fields.position,
        phone: fields.phone,
      }),
    })
    setSaving(false)
    if (!res.ok) {
      const data = await res.json()
      alert(data.error || '저장에 실패했습니다.')
      return
    }
    router.refresh()
    setSelectedId(null)
  }

  async function handleChangePassword(adminId: string) {
    if (newPassword.length < 6) {
      alert('비밀번호는 6자 이상이어야 합니다.')
      return
    }
    setChangingPwLoading(true)
    const res = await fetch('/api/admin/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: adminId, password: newPassword }),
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

  const roleLabel: Record<string, string> = {
    vc: '심사역',
    portfolio: '포트폴리오사',
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 text-gray-500 text-left">
          <tr>
            <th className="px-4 py-3 font-medium">이름</th>
            <th className="px-4 py-3 font-medium">회사</th>
            <th className="px-4 py-3 font-medium">직급</th>
            <th className="px-4 py-3 font-medium">역할</th>
            <th className="px-4 py-3 font-medium">이메일</th>
            <th className="px-4 py-3 font-medium">연락처</th>
            <th className="px-4 py-3 font-medium">등록일</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {admins.length === 0 && (
            <tr>
              <td colSpan={7} className="px-4 py-8 text-center text-gray-400">
                등록된 어드민이 없습니다.
              </td>
            </tr>
          )}
          {admins.map((admin) => {
            const isSelected = selectedId === admin.id
            const edit = editMap[admin.id]
            const assignedCompanies = allMembers.filter(
              (m) => m.reviewer_id === admin.id && m.role !== 'vc',
            )

            return (
              <React.Fragment key={admin.id}>
                <tr
                  className={`cursor-pointer transition-colors ${isSelected ? 'bg-blue-50' : 'hover:bg-gray-50'}`}
                  onClick={() => openRow(admin.id, admin)}
                >
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {admin.name || '-'}
                    {admin.is_super_admin && (
                      <span className="ml-1.5 text-xs text-purple-600 font-medium">(슈퍼어드민)</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{admin.company_name || '-'}</td>
                  <td className="px-4 py-3 text-gray-600">{admin.position || '-'}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                      admin.is_super_admin
                        ? 'bg-purple-100 text-purple-700'
                        : 'bg-blue-100 text-blue-700'
                    }`}>
                      {admin.is_super_admin ? '슈퍼어드민' : (roleLabel[admin.role] ?? admin.role)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{admin.email}</td>
                  <td className="px-4 py-3 text-gray-600">{admin.phone || '-'}</td>
                  <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                    {new Date(admin.created_at).toLocaleDateString('ko-KR')}
                  </td>
                </tr>

                {isSelected && edit && (
                  <tr>
                    <td colSpan={7} className="px-6 py-5 bg-blue-50/40 border-b border-blue-100">
                      <div className="flex flex-col gap-5">
                        {/* 편집 폼 */}
                        <div>
                          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">정보 수정</p>
                          <div className="grid grid-cols-2 gap-3 max-w-lg">
                            <label className="flex flex-col gap-1">
                              <span className="text-xs text-gray-500">이름</span>
                              <input
                                type="text"
                                value={edit.name}
                                onChange={(e) => setField(admin.id, 'name', e.target.value)}
                                className="px-2 py-1.5 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                              />
                            </label>
                            <label className="flex flex-col gap-1">
                              <span className="text-xs text-gray-500">회사</span>
                              <input
                                type="text"
                                value={edit.companyName}
                                onChange={(e) => setField(admin.id, 'companyName', e.target.value)}
                                className="px-2 py-1.5 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                              />
                            </label>
                            <label className="flex flex-col gap-1">
                              <span className="text-xs text-gray-500">직급</span>
                              <input
                                type="text"
                                value={edit.position}
                                onChange={(e) => setField(admin.id, 'position', e.target.value)}
                                className="px-2 py-1.5 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                              />
                            </label>
                            <label className="flex flex-col gap-1">
                              <span className="text-xs text-gray-500">연락처</span>
                              <input
                                type="text"
                                value={edit.phone}
                                onChange={(e) => setField(admin.id, 'phone', e.target.value)}
                                className="px-2 py-1.5 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                              />
                            </label>
                          </div>
                          <div className="flex items-center gap-2 mt-3">
                            <Button
                              onClick={() => handleSave(admin.id)}
                              loading={saving}
                              className="text-xs py-1 px-4"
                            >
                              저장
                            </Button>
                            <button
                              onClick={() => setSelectedId(null)}
                              className="text-xs text-gray-500 hover:text-gray-700"
                            >
                              취소
                            </button>
                          </div>
                        </div>

                        {/* 슈퍼어드민만: 비밀번호 변경 */}
                        {isSuperAdmin && (
                          <div>
                            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">비밀번호 변경</p>
                            {changingPassword === admin.id ? (
                              <div className="flex items-center gap-2">
                                <input
                                  type="password"
                                  value={newPassword}
                                  onChange={(e) => setNewPassword(e.target.value)}
                                  placeholder="6자 이상 입력"
                                  className="px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-48"
                                  autoFocus
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleChangePassword(admin.id)
                                    if (e.key === 'Escape') { setChangingPassword(null); setNewPassword('') }
                                  }}
                                />
                                <Button
                                  onClick={() => handleChangePassword(admin.id)}
                                  loading={changingPwLoading}
                                  className="text-xs py-1 px-3"
                                >
                                  확인
                                </Button>
                                <button
                                  onClick={() => { setChangingPassword(null); setNewPassword('') }}
                                  className="text-xs text-gray-500 hover:text-gray-700"
                                >
                                  취소
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => { setChangingPassword(admin.id); setNewPassword('') }}
                                className="text-xs text-blue-600 hover:text-blue-800 transition-colors"
                              >
                                비밀번호 재설정
                              </button>
                            )}
                          </div>
                        )}

                        {/* 담당기업 목록 */}
                        <div>
                          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                            담당기업 ({assignedCompanies.length})
                          </p>
                          {assignedCompanies.length === 0 ? (
                            <p className="text-xs text-gray-400">배정된 기업이 없습니다.</p>
                          ) : (
                            <ul className="flex flex-col gap-1.5">
                              {assignedCompanies.map((company) => (
                                <li key={company.id} className="flex items-start gap-2 text-xs text-gray-700">
                                  <span className="text-gray-300 mt-0.5">·</span>
                                  <span>
                                    <span className="font-medium">{company.company_name || '-'}</span>
                                    {company.item_name && (
                                      <span className="text-gray-500"> / {company.item_name}</span>
                                    )}
                                    {company.business_field && (
                                      <span className="text-gray-400"> / {company.business_field}</span>
                                    )}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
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
