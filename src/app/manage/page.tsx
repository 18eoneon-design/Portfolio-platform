import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { MembersSection } from '@/components/admin/MembersSection'
import { SignupRequestsSection, type SignupRequest } from '@/components/admin/SignupRequestsSection'

export default async function ManagePage() {
  const supabase = await createClient()
  const admin = createAdminClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: members }, { data: myProfile }, { data: rolesData }, { data: rawRequests }] =
    await Promise.all([
      supabase.from('users').select('*').order('created_at', { ascending: false }),
      supabase.from('users').select('role, is_super_admin').eq('id', user.id).single(),
      supabase.from('roles').select('name').order('name'),
      admin
        .from('signup_requests')
        .select('*, reviewer:reviewer_id(name)')
        .eq('status', 'pending')
        .order('created_at', { ascending: false }),
    ])

  const isSuperAdmin = myProfile?.is_super_admin ?? false
  const isVc = myProfile?.role === 'vc'
  const roles = (rolesData ?? []).map((r) => r.name)

  const requests: SignupRequest[] = (rawRequests ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    email: r.email,
    requested_role: r.requested_role,
    reviewer_id: r.reviewer_id,
    company_name: r.company_name,
    message: r.message,
    status: r.status,
    created_at: r.created_at,
    reviewer_name: (r.reviewer as { name: string | null } | null)?.name ?? null,
  }))

  const vcMembers = (members ?? []).filter((m) => m.role === 'vc')

  return (
    <div className="space-y-10">
      {(isSuperAdmin || isVc) && (
        <section>
          <h2 className="text-xl font-bold text-gray-900 mb-2">가입 신청</h2>
          <p className="text-sm text-gray-500 mb-4">
            승인 시 즉시 계정이 생성되어 바로 로그인할 수 있습니다.
          </p>
          <SignupRequestsSection requests={requests} />
        </section>
      )}

      <section>
        <h1 className="text-2xl font-bold text-gray-900 mb-6">회원 관리</h1>
        <MembersSection
          members={members ?? []}
          isSuperAdmin={isSuperAdmin}
          isVc={isVc}
          roles={roles}
          vcMembers={vcMembers}
        />
      </section>
    </div>
  )
}
