import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { CronSettingsSection } from '@/components/admin/CronSettingsSection'

export default async function ApiSettingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('users')
    .select('is_super_admin')
    .eq('id', user.id)
    .single()

  if (!profile?.is_super_admin) redirect('/admin')

  const admin = createAdminClient()
  const { data: settings } = await admin
    .from('cron_settings')
    .select('*')
    .not('job_name', 'in', '("gov-support","industry-news")')
    .order('job_name')

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">API 관리</h1>
        <p className="text-sm text-gray-500 mt-1">
          자동 수집 Job의 실행 요일과 활성화 여부를 설정합니다. 매일 09:00 UTC에 트리거되며 설정된 요일에만 실제 실행됩니다.
        </p>
      </div>

      <CronSettingsSection settings={settings ?? []} />
    </div>
  )
}
