import { InviteForm } from '@/components/auth/InviteForm'

export default function InvitePage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-full max-w-sm bg-white rounded-xl shadow-sm p-8">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-gray-900">초대 수락</h1>
          <p className="mt-2 text-sm text-gray-500">
            사용할 비밀번호를 설정해주세요
          </p>
        </div>
        <InviteForm />
      </div>
    </main>
  )
}
