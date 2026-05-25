'use client'

import { useState } from 'react'
import type { Database } from '@/lib/types/database.types'
import { MemberTable } from '@/components/admin/MemberTable'
import { PortfolioInfoManager } from '@/components/admin/PortfolioInfoManager'
import { RoleManager } from '@/components/admin/RoleManager'

type User = Database['public']['Tables']['users']['Row']

interface MembersSectionProps {
  members: User[]
  isSuperAdmin: boolean
  roles: string[]
}

export function MembersSection({ members, isSuperAdmin, roles }: MembersSectionProps) {
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null)
  const [isRoleManagerOpen, setIsRoleManagerOpen] = useState(false)

  const selectedMember = members.find((m) => m.id === selectedMemberId) ?? null

  return (
    <>
      <MemberTable
        members={members}
        isSuperAdmin={isSuperAdmin}
        roles={roles}
        selectedMemberId={selectedMemberId}
        onSelectMember={(id) => setSelectedMemberId(id === selectedMemberId ? null : id)}
        onOpenRoleManager={isSuperAdmin ? () => setIsRoleManagerOpen(true) : undefined}
      />

      <section className="mt-10">
        <h2 className="text-xl font-bold text-gray-900 mb-4">포폴사 아이템 정보</h2>
        <PortfolioInfoManager member={selectedMember} />
      </section>

      {isRoleManagerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setIsRoleManagerOpen(false)}
          />
          <div className="relative bg-white rounded-xl shadow-xl p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-gray-900">역할 카테고리 관리</h2>
              <button
                onClick={() => setIsRoleManagerOpen(false)}
                className="text-gray-400 hover:text-gray-600 text-lg leading-none"
              >
                ✕
              </button>
            </div>
            <RoleManager initialRoles={roles} />
          </div>
        </div>
      )}
    </>
  )
}
