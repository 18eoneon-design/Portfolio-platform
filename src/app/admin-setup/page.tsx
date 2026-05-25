import { AdminSetupForm } from '@/components/auth/AdminSetupForm'

export default function AdminSetupPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-full max-w-sm bg-white rounded-xl shadow-sm p-8">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-gray-900">어드민 초기 설정</h1>
          <p className="mt-2 text-sm text-gray-500">
            최초 1회 VC 계정을 생성합니다
          </p>
        </div>
        <AdminSetupForm />
      </div>
    </main>
  )
}
