'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Toast } from '@/components/ui/Toast'

interface ProfileFormProps {
  userId: string
  email: string
  initialName: string
  initialCompanyName: string
  initialPhone: string
  initialEmailNotify: boolean
  initialItemName: string
  initialBusinessField: string
  initialItemDescription: string
}

export function ProfileForm({
  userId,
  email,
  initialName,
  initialCompanyName,
  initialPhone,
  initialEmailNotify,
  initialItemName,
  initialBusinessField,
  initialItemDescription,
}: ProfileFormProps) {
  const [name, setName] = useState(initialName)
  const [companyName, setCompanyName] = useState(initialCompanyName)
  const [phone, setPhone] = useState(initialPhone)
  const [emailNotify, setEmailNotify] = useState(initialEmailNotify)
  const [itemName, setItemName] = useState(initialItemName)
  const [businessField, setBusinessField] = useState(initialBusinessField)
  const [itemDescription, setItemDescription] = useState(initialItemDescription)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)

  function showToast(message: string, type: 'success' | 'error') {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)

    const supabase = createClient()
    const { error } = await supabase
      .from('users')
      .update({
        name: name.trim() || null,
        company_name: companyName.trim() || null,
        phone: phone.trim() || null,
        email_notify: emailNotify,
        item_name: itemName.trim() || null,
        business_field: businessField.trim() || null,
        item_description: itemDescription.trim() || null,
      })
      .eq('id', userId)

    setSaving(false)

    if (error) {
      showToast('저장에 실패했습니다.', 'error')
    } else {
      showToast('프로필이 저장되었습니다.', 'success')
    }
  }

  return (
    <form onSubmit={handleSave} className="bg-white rounded-xl border border-gray-200 p-6 flex flex-col gap-5">
      {/* 이메일: 읽기 전용 */}
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-gray-700">이메일</label>
        <div className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-500">
          {email}
        </div>
        <p className="text-xs text-gray-400">이메일은 변경할 수 없습니다.</p>
      </div>

      <Input
        label="이름 (대표자)"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="홍길동"
      />

      <Input
        label="회사명"
        value={companyName}
        onChange={(e) => setCompanyName(e.target.value)}
        placeholder="(주)예시"
      />

      <Input
        label="연락처"
        type="tel"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        placeholder="010-0000-0000"
      />

      <hr className="border-gray-100" />

      <div>
        <p className="text-sm font-semibold text-gray-800 mb-3">사업 정보</p>
        <div className="flex flex-col gap-4">
          <Input
            label="아이템명"
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
            placeholder="예: AI 기반 물류 최적화 솔루션"
          />

          <Input
            label="사업분야"
            value={businessField}
            onChange={(e) => setBusinessField(e.target.value)}
            placeholder="예: SaaS, 핀테크, 헬스케어"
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
        </div>
      </div>

      <hr className="border-gray-100" />

      {/* 이메일 알림 토글 */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-700">이메일 알림</p>
          <p className="text-xs text-gray-400">새 공지 및 정보 이메일 수신</p>
        </div>
        <button
          type="button"
          onClick={() => setEmailNotify(!emailNotify)}
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
            emailNotify ? 'bg-blue-600' : 'bg-gray-200'
          }`}
          role="switch"
          aria-checked={emailNotify}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
              emailNotify ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      <Button type="submit" loading={saving} className="w-full mt-2">
        저장
      </Button>

      {toast && <Toast message={toast.message} type={toast.type} />}
    </form>
  )
}
