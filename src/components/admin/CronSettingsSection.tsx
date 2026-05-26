'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { Database } from '@/lib/types/database.types'
import { Button } from '@/components/ui/Button'

type CronSetting = Database['public']['Tables']['cron_settings']['Row']

interface CronSettingsSectionProps {
  settings: CronSetting[]
}

const DAY_LABELS = ['일', '월', '화', '수', '목', '금', '토']

export function CronSettingsSection({ settings }: CronSettingsSectionProps) {
  const router = useRouter()
  const [triggering, setTriggering] = useState<string | null>(null)
  const [saving, setSaving] = useState<string | null>(null)
  const [localSettings, setLocalSettings] = useState<CronSetting[]>(settings)

  async function handleToggleEnabled(jobName: string, enabled: boolean) {
    setSaving(jobName)
    await fetch('/api/admin/cron-settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobName, enabled }),
    })
    setSaving(null)
    setLocalSettings((prev) => prev.map((s) => s.job_name === jobName ? { ...s, enabled } : s))
  }

  async function handleDayChange(jobName: string, dayOfWeek: number) {
    setLocalSettings((prev) => prev.map((s) => s.job_name === jobName ? { ...s, day_of_week: dayOfWeek } : s))
    setSaving(jobName)
    await fetch('/api/admin/cron-settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobName, dayOfWeek }),
    })
    setSaving(null)
  }

  async function handleTrigger(jobName: string) {
    if (!confirm(`"${localSettings.find(s => s.job_name === jobName)?.label}" 을 지금 실행할까요?`)) return
    setTriggering(jobName)
    const res = await fetch('/api/admin/trigger-cron', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobName }),
    })
    setTriggering(null)
    const data = await res.json()
    if (!res.ok) {
      alert(data.error || '실행에 실패했습니다.')
      return
    }
    alert(data.message || '실행이 완료됐습니다.')
    router.refresh()
  }

  return (
    <div className="flex flex-col gap-4">
      {localSettings.map((setting) => (
        <div
          key={setting.job_name}
          className={`rounded-xl border p-5 transition-colors ${
            setting.enabled ? 'bg-white border-gray-200' : 'bg-gray-50 border-gray-200'
          }`}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className={`text-base font-semibold ${setting.enabled ? 'text-gray-900' : 'text-gray-400'}`}>
                  {setting.label}
                </span>
                {saving === setting.job_name && (
                  <span className="text-xs text-gray-400">저장 중...</span>
                )}
              </div>
              {setting.description && (
                <p className="text-sm text-gray-500 mb-3">{setting.description}</p>
              )}

              {/* 요일 선택 */}
              <div className="flex items-center gap-2 mb-3">
                <span className="text-xs text-gray-500 shrink-0">실행 요일</span>
                <div className="flex gap-1">
                  {DAY_LABELS.map((label, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleDayChange(setting.job_name, idx)}
                      disabled={!setting.enabled || saving === setting.job_name}
                      className={`w-8 h-8 rounded-full text-xs font-medium transition-colors disabled:opacity-40 ${
                        setting.day_of_week === idx
                          ? 'bg-gray-800 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 마지막 실행 정보 */}
              <div className="text-xs text-gray-400">
                {setting.last_run_at ? (
                  <>
                    <span>마지막 실행: {new Date(setting.last_run_at).toLocaleString('ko-KR')}</span>
                    {setting.last_run_status && (
                      <span className={`ml-2 ${setting.last_run_status === 'success' ? 'text-green-600' : 'text-red-500'}`}>
                        {setting.last_run_status === 'success' ? '✓' : '✗'} {setting.last_run_message}
                      </span>
                    )}
                  </>
                ) : (
                  <span>실행 기록 없음</span>
                )}
              </div>
            </div>

            {/* 우측 컨트롤 */}
            <div className="flex flex-col items-end gap-2 shrink-0">
              {/* 활성화 토글 */}
              <button
                onClick={() => handleToggleEnabled(setting.job_name, !setting.enabled)}
                disabled={saving === setting.job_name}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors disabled:opacity-50 ${
                  setting.enabled ? 'bg-gray-800' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                    setting.enabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
              <span className="text-xs text-gray-400">{setting.enabled ? '활성화' : '비활성화'}</span>

              {/* 수동 실행 */}
              <Button
                onClick={() => handleTrigger(setting.job_name)}
                loading={triggering === setting.job_name}
                disabled={!!triggering}
                className="text-xs py-1 px-3 mt-1"
              >
                지금 실행
              </Button>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
