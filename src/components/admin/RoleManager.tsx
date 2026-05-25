'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'

interface RoleManagerProps {
  initialRoles: string[]
}

export function RoleManager({ initialRoles }: RoleManagerProps) {
  const router = useRouter()
  const [roles, setRoles] = useState(initialRoles)
  const [newRole, setNewRole] = useState('')
  const [adding, setAdding] = useState(false)
  const [deletingRole, setDeletingRole] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleAdd() {
    if (!newRole.trim()) return
    setAdding(true)
    setError(null)

    const res = await fetch('/api/admin/roles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newRole.trim() }),
    })

    setAdding(false)

    if (!res.ok) {
      const data = await res.json()
      setError(data.error || '추가에 실패했습니다.')
      return
    }

    setRoles((prev) => [...prev, newRole.trim()].sort())
    setNewRole('')
    router.refresh()
  }

  async function handleDelete(name: string) {
    if (!confirm(`'${name}' 역할을 삭제하시겠습니까?`)) return
    setDeletingRole(name)
    setError(null)

    const res = await fetch('/api/admin/roles', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    })

    setDeletingRole(null)

    if (!res.ok) {
      const data = await res.json()
      setError(data.error || '삭제에 실패했습니다.')
      return
    }

    setRoles((prev) => prev.filter((r) => r !== name))
    router.refresh()
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-4">
        {roles.map((role) => (
          <div
            key={role}
            className="flex items-center gap-1.5 px-3 py-1 bg-gray-100 rounded-full text-sm"
          >
            <span className="text-gray-700">{role}</span>
            <button
              onClick={() => handleDelete(role)}
              disabled={deletingRole === role}
              className="text-gray-400 hover:text-red-500 transition-colors text-xs leading-none disabled:opacity-50"
              title="삭제"
            >
              ✕
            </button>
          </div>
        ))}
        {roles.length === 0 && (
          <p className="text-sm text-gray-400">등록된 역할이 없습니다.</p>
        )}
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={newRole}
          onChange={(e) => setNewRole(e.target.value)}
          placeholder="새 역할명 입력"
          className="flex-1 px-3 py-1.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          onKeyDown={(e) => { if (e.key === 'Enter') handleAdd() }}
        />
        <Button onClick={handleAdd} loading={adding} className="text-sm py-1.5 px-4">
          추가
        </Button>
      </div>

      {error && <p className="text-xs text-red-500 mt-2">{error}</p>}
    </div>
  )

}
