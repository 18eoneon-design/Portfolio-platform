'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

const roles = [
  { key: 'super_admin', label: '슈퍼어드민' },
  { key: 'vc',         label: '심사역' },
  { key: 'portfolio',  label: '포트폴리오사' },
] as const

type RoleKey = typeof roles[number]['key']

export function LoginForm() {
  const router = useRouter()
  const [selectedRole, setSelectedRole] = useState<RoleKey>('portfolio')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    const supabase = createClient()
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (signInError) {
      setError('이메일 또는 비밀번호가 올바르지 않습니다.')
      setLoading(false)
      return
    }

    // role 조회 후 리다이렉트
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data: profile } = await supabase
      .from('users')
      .select('role, is_super_admin')
      .eq('id', user.id)
      .single()

    const isRoleMatch =
      selectedRole === 'super_admin' ? !!profile?.is_super_admin :
      selectedRole === 'vc'          ? profile?.role === 'vc' :
      /* portfolio */                  !profile?.is_super_admin && profile?.role !== 'vc'

    if (!isRoleMatch) {
      await supabase.auth.signOut()
      setError('아이디 및 비밀번호가 일치하지 않습니다.')
      setLoading(false)
      return
    }

    const dest = profile?.is_super_admin ? '/admin'
      : profile?.role === 'vc' ? '/feed'
      : '/feed'
    router.push(dest)
    router.refresh()
  }

  return (
    <>
      <div className="flex rounded-lg border border-gray-200 overflow-hidden mb-6">
        {roles.map((r) => (
          <button
            key={r.key}
            type="button"
            onClick={() => setSelectedRole(r.key)}
            className={`flex-1 py-2 text-sm font-medium transition-colors ${
              selectedRole === r.key
                ? 'bg-blue-600 text-white'
                : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          label="이메일"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@company.com"
          required
          autoComplete="email"
        />
        <Input
          label="비밀번호"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="비밀번호 입력"
          required
          autoComplete="current-password"
        />
        {error && <p className="text-sm text-red-500">{error}</p>}
        <Button type="submit" loading={loading} className="w-full mt-2">
          로그인
        </Button>
        <p className="text-center text-sm text-gray-500 mt-2">
          계정이 없으신가요?{' '}
          <Link href="/signup" className="text-blue-600 hover:underline font-medium">
            가입 신청
          </Link>
        </p>
      </form>
    </>
  )
}
