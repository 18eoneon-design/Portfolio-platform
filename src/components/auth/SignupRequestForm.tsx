'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

type VcUser = { id: string; name: string | null; email: string }

export function SignupRequestForm() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [role, setRole] = useState<'vc' | 'portfolio'>('portfolio')
  const [companyName, setCompanyName] = useState('')
  const [itemName, setItemName] = useState('')
  const [businessField, setBusinessField] = useState('')
  const [itemDescription, setItemDescription] = useState('')
  const [reviewerId, setReviewerId] = useState('')
  const [message, setMessage] = useState('')
  const [vcList, setVcList] = useState<VcUser[]>([])
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/auth/vc-list')
      .then((r) => r.json())
      .then((data) => setVcList(Array.isArray(data) ? data : []))
      .catch(() => {})
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (!name.trim() || !email.trim()) {
      setError('이름과 이메일을 입력해주세요.')
      return
    }

    if (!password) {
      setError('비밀번호를 입력해주세요.')
      return
    }
    if (password.length < 8) {
      setError('비밀번호는 8자 이상이어야 합니다.')
      return
    }
    if (password !== confirmPassword) {
      setError('비밀번호가 일치하지 않습니다.')
      return
    }

    if (role === 'portfolio') {
      if (!companyName.trim() || !itemName.trim() || !businessField.trim() || !itemDescription.trim()) {
        setError('기업명, 아이템명, 사업분야, 아이템 설명은 필수 입력 항목입니다.')
        return
      }
    }

    setLoading(true)

    const res = await fetch('/api/auth/signup-request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: name.trim(),
        email: email.trim(),
        password,
        requestedRole: role,
        companyName: role === 'portfolio' ? companyName.trim() : null,
        itemName: role === 'portfolio' ? itemName.trim() : null,
        businessField: role === 'portfolio' ? businessField.trim() : null,
        itemDescription: role === 'portfolio' ? itemDescription.trim() || null : null,
        reviewerId: reviewerId || null,
        message: message.trim() || null,
      }),
    })

    const data = await res.json()
    setLoading(false)

    if (!res.ok) {
      setError(data.error || '신청 중 오류가 발생했습니다.')
      return
    }

    setDone(true)
  }

  if (done) {
    return (
      <div className="text-center py-4 flex flex-col gap-3">
        <div className="text-green-600 text-2xl">✓</div>
        <p className="font-semibold text-gray-900">가입 신청이 완료됐습니다</p>
        <p className="text-sm text-gray-500">
          어드민 승인 후 입력하신 이메일과 비밀번호로 바로 로그인하실 수 있습니다.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Input
        label="이름"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="홍길동"
        required
      />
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
        placeholder="8자 이상"
        required
        autoComplete="new-password"
      />
      <Input
        label="비밀번호 확인"
        type="password"
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
        placeholder="비밀번호 재입력"
        required
        autoComplete="new-password"
      />

      {/* 역할 선택 */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-gray-700">가입 유형</label>
        <div className="flex gap-3">
          {(['portfolio', 'vc'] as const).map((r) => (
            <label
              key={r}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 border rounded-lg cursor-pointer text-sm transition-colors ${
                role === r
                  ? 'border-blue-600 bg-blue-50 text-blue-700 font-medium'
                  : 'border-gray-200 text-gray-600 hover:border-gray-300'
              }`}
            >
              <input
                type="radio"
                name="role"
                value={r}
                checked={role === r}
                onChange={() => setRole(r)}
                className="sr-only"
              />
              {r === 'portfolio' ? '포트폴리오사' : '어드민 (VC)'}
            </label>
          ))}
        </div>
      </div>

      {/* 포폴사 상세 정보 */}
      {role === 'portfolio' && (
        <>
          <Input
            label="기업명"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="(주)오픈놀"
            required
          />
          <Input
            label="아이템명"
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
            placeholder="서비스 또는 제품명"
            required
          />
          <Input
            label="사업분야"
            value={businessField}
            onChange={(e) => setBusinessField(e.target.value)}
            placeholder="예: B2B SaaS, 핀테크, 헬스케어"
            required
          />
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">아이템 설명</label>
            <textarea
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              rows={3}
              value={itemDescription}
              onChange={(e) => setItemDescription(e.target.value)}
              placeholder="서비스나 제품에 대한 간략한 설명"
            />
          </div>

          {/* 담당 심사역 */}
          {vcList.length > 0 && (
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">
                담당 심사역 <span className="text-gray-400 font-normal">(선택)</span>
              </label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                value={reviewerId}
                onChange={(e) => setReviewerId(e.target.value)}
              >
                <option value="">선택 안 함</option>
                {vcList.map((vc) => (
                  <option key={vc.id} value={vc.id}>
                    {vc.name || vc.email}
                  </option>
                ))}
              </select>
            </div>
          )}
        </>
      )}

      {/* 신청 메시지 */}
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-gray-700">
          신청 메시지 <span className="text-gray-400 font-normal">(선택)</span>
        </label>
        <textarea
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          rows={2}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="간단한 소개나 가입 이유를 적어주세요"
        />
      </div>

      {error && <p className="text-sm text-red-500">{error}</p>}

      <Button type="submit" loading={loading} className="w-full mt-1">
        가입 신청
      </Button>
    </form>
  )
}
