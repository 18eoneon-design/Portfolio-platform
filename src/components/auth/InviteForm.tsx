'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

type Step = 'password' | 'item-info'

export function InviteForm() {
  const router = useRouter()
  const [step, setStep] = useState<Step>('password')

  // Step 1: 비밀번호
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [passwordLoading, setPasswordLoading] = useState(false)

  // Step 2: 아이템 정보
  const [itemName, setItemName] = useState('')
  const [businessField, setBusinessField] = useState('')
  const [itemDescription, setItemDescription] = useState('')
  const [itemLoading, setItemLoading] = useState(false)
  const [itemError, setItemError] = useState('')

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault()
    setPasswordError('')

    if (password.length < 8) {
      setPasswordError('비밀번호는 8자 이상이어야 합니다.')
      return
    }
    if (password !== confirm) {
      setPasswordError('비밀번호가 일치하지 않습니다.')
      return
    }

    setPasswordLoading(true)
    const supabase = createClient()
    const { error } = await supabase.auth.updateUser({ password })

    if (error) {
      setPasswordError('비밀번호 설정에 실패했습니다. 초대 링크를 다시 확인해주세요.')
      setPasswordLoading(false)
      return
    }

    setPasswordLoading(false)
    setStep('item-info')
  }

  async function handleItemSubmit(e: React.FormEvent) {
    e.preventDefault()
    setItemError('')

    if (!itemName.trim()) {
      setItemError('아이템명을 입력해주세요.')
      return
    }
    if (!businessField.trim()) {
      setItemError('사업분야를 입력해주세요.')
      return
    }

    setItemLoading(true)
    const supabase = createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      await supabase
        .from('users')
        .update({
          item_name: itemName.trim(),
          business_field: businessField.trim(),
          item_description: itemDescription.trim() || null,
        })
        .eq('id', user.id)
    }

    setItemLoading(false)
    router.push('/feed')
  }

  function handleSkip() {
    router.push('/feed')
  }

  if (step === 'password') {
    return (
      <form onSubmit={handlePasswordSubmit} className="flex flex-col gap-4">
        <Input
          label="새 비밀번호"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="8자 이상 입력"
          required
          autoComplete="new-password"
        />
        <Input
          label="비밀번호 확인"
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="비밀번호 재입력"
          required
          autoComplete="new-password"
        />
        {passwordError && <p className="text-sm text-red-500">{passwordError}</p>}
        <Button type="submit" loading={passwordLoading} className="w-full mt-2">
          다음 단계
        </Button>
      </form>
    )
  }

  return (
    <form onSubmit={handleItemSubmit} className="flex flex-col gap-4">
      <div className="bg-blue-50 border border-blue-100 rounded-lg px-4 py-3 text-sm text-blue-700">
        사업 정보를 등록하면 VC가 빠르게 파악할 수 있습니다.
      </div>

      <Input
        label="아이템명 *"
        value={itemName}
        onChange={(e) => setItemName(e.target.value)}
        placeholder="예: AI 기반 물류 최적화 솔루션"
        required
      />

      <Input
        label="사업분야 *"
        value={businessField}
        onChange={(e) => setBusinessField(e.target.value)}
        placeholder="예: SaaS, 핀테크, 헬스케어"
        required
      />

      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-gray-700">아이템 설명</label>
        <textarea
          value={itemDescription}
          onChange={(e) => setItemDescription(e.target.value)}
          placeholder="서비스/제품에 대한 간략한 설명을 입력해주세요."
          rows={3}
          className="px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 resize-none"
        />
      </div>

      {itemError && <p className="text-sm text-red-500">{itemError}</p>}

      <Button type="submit" loading={itemLoading} className="w-full mt-2">
        완료
      </Button>

      <button
        type="button"
        onClick={handleSkip}
        className="text-sm text-gray-400 hover:text-gray-600 text-center transition-colors"
      >
        나중에 입력하기 →
      </button>
    </form>
  )
}
