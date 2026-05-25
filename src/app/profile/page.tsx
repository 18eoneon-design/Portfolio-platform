import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { ProfileForm } from '@/components/profile/ProfileForm'

export default async function ProfilePage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('users')
    .select('name, company_name, phone, email_notify, item_name, business_field, item_description')
    .eq('id', user.id)
    .single()

  return (
    <div className="max-w-lg mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">프로필 설정</h1>
      <ProfileForm
        userId={user.id}
        email={user.email ?? ''}
        initialName={profile?.name ?? ''}
        initialCompanyName={profile?.company_name ?? ''}
        initialPhone={profile?.phone ?? ''}
        initialEmailNotify={profile?.email_notify ?? true}
        initialItemName={profile?.item_name ?? ''}
        initialBusinessField={profile?.business_field ?? ''}
        initialItemDescription={profile?.item_description ?? ''}
      />
    </div>
  )
}
