import { createClient } from '@/lib/supabase/server'
import { MembersSection } from '@/components/admin/MembersSection'
import { InviteMemberForm } from '@/components/admin/InviteMemberForm'
import { InviteAdminForm } from '@/components/admin/InviteAdminForm'

export default async function MembersPage() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()

  const [{ data: members }, { data: myProfile }, { data: rolesData }] = await Promise.all([
    supabase.from('users').select('*').order('created_at', { ascending: false }),
    supabase.from('users').select('is_super_admin').eq('id', user!.id).single(),
    supabase.from('roles').select('name').order('name'),
  ])

  const isSuperAdmin = myProfile?.is_super_admin ?? false
  const roles = (rolesData ?? []).map((r) => r.name)

  return (
    <div className="space-y-10">
      <section>
        <h1 className="text-2xl font-bold text-gray-900 mb-6">회원 관리</h1>
        <div className="mb-6">
          <InviteMemberForm />
        </div>
        <MembersSection
          members={members ?? []}
          isSuperAdmin={isSuperAdmin}
          roles={roles}
        />
      </section>

      {isSuperAdmin && (
        <section>
          <h2 className="text-xl font-bold text-gray-900 mb-2">어드민 계정 관리</h2>
          <p className="text-sm text-gray-500 mb-4">
            초대된 계정은 VC 어드민 권한으로 가입됩니다. 슈퍼어드민만 이 섹션을 볼 수 있습니다.
          </p>
          <InviteAdminForm />
        </section>
      )}
    </div>
  )
}
