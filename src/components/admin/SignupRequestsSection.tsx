'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'

export type SignupRequest = {
  id: string
  name: string
  email: string
  requested_role: string
  reviewer_id: string | null
  company_name: string | null
  message: string | null
  status: string
  created_at: string
  reviewer_name?: string | null
}

const ROLE_LABEL: Record<string, string> = {
  vc: '어드민 (VC)',
  portfolio: '포트폴리오사',
}

export function SignupRequestsSection({ requests }: { requests: SignupRequest[] }) {
  const router = useRouter()
  const [approving, setApproving] = useState<string | null>(null)
  const [rejecting, setRejecting] = useState<string | null>(null)

  async function handleApprove(id: string) {
    setApproving(id)
    const res = await fetch('/api/admin/approve-signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestId: id }),
    })
    setApproving(null)
    if (!res.ok) {
      const data = await res.json()
      alert(data.error || '승인에 실패했습니다.')
      return
    }
    router.refresh()
  }

  async function handleReject(id: string) {
    if (!confirm('이 신청을 거절하시겠습니까?')) return
    setRejecting(id)
    const res = await fetch('/api/admin/reject-signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestId: id }),
    })
    setRejecting(null)
    if (!res.ok) {
      const data = await res.json()
      alert(data.error || '거절에 실패했습니다.')
      return
    }
    router.refresh()
  }

  if (requests.length === 0) {
    return (
      <div className="rounded-lg border border-gray-200 px-4 py-8 text-center text-sm text-gray-400">
        대기 중인 가입 신청이 없습니다.
      </div>
    )
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 text-gray-500 text-left">
          <tr>
            <th className="px-4 py-3 font-medium">이름</th>
            <th className="px-4 py-3 font-medium">이메일</th>
            <th className="px-4 py-3 font-medium">신청 유형</th>
            <th className="px-4 py-3 font-medium">기업명</th>
            <th className="px-4 py-3 font-medium">담당 심사역</th>
            <th className="px-4 py-3 font-medium">신청 메시지</th>
            <th className="px-4 py-3 font-medium">신청일</th>
            <th className="px-4 py-3 font-medium"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {requests.map((req) => (
            <tr key={req.id} className="hover:bg-gray-50">
              <td className="px-4 py-3 font-medium text-gray-900">{req.name}</td>
              <td className="px-4 py-3 text-gray-600">{req.email}</td>
              <td className="px-4 py-3">
                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                  req.requested_role === 'vc'
                    ? 'bg-blue-100 text-blue-700'
                    : 'bg-gray-100 text-gray-700'
                }`}>
                  {ROLE_LABEL[req.requested_role] ?? req.requested_role}
                </span>
              </td>
              <td className="px-4 py-3 text-gray-600">
                {req.company_name ?? '-'}
              </td>
              <td className="px-4 py-3 text-gray-600">
                {req.reviewer_name ?? '-'}
              </td>
              <td className="px-4 py-3 text-gray-500 max-w-xs">
                <span className="line-clamp-1">{req.message || '-'}</span>
              </td>
              <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                {new Date(req.created_at).toLocaleDateString('ko-KR')}
              </td>
              <td className="px-4 py-3">
                <div className="flex gap-2 justify-end">
                  <Button
                    className="text-xs py-1 px-3"
                    onClick={() => handleApprove(req.id)}
                    loading={approving === req.id}
                    disabled={rejecting === req.id}
                  >
                    승인
                  </Button>
                  <Button
                    variant="danger"
                    className="text-xs py-1 px-3"
                    onClick={() => handleReject(req.id)}
                    loading={rejecting === req.id}
                    disabled={approving === req.id}
                  >
                    거절
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
