import Link from 'next/link'
import { SignupRequestForm } from '@/components/auth/SignupRequestForm'

export default function SignupPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-full max-w-sm bg-white rounded-xl shadow-sm p-8">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-gray-900">가입 신청</h1>
          <p className="mt-2 text-sm text-gray-500">
            신청 후 슈퍼어드민 승인 시 초대 이메일이 발송됩니다
          </p>
        </div>
        <SignupRequestForm />
        <p className="mt-6 text-center text-sm text-gray-500">
          이미 계정이 있으신가요?{' '}
          <Link href="/login" className="text-blue-600 hover:underline font-medium">
            로그인
          </Link>
        </p>
      </div>
    </main>
  )
}
