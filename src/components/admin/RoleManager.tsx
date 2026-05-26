'use client'

const PERMISSION_LEVELS = [
  { key: 'superadmin', label: '슈퍼어드민', description: '모든 권한' },
  { key: 'vc', label: '심사역', description: '어드민 권한' },
  { key: 'portfolio', label: '포트폴리오사', description: '일반 회원' },
]

interface RoleManagerProps {
  initialRoles?: string[]
}

export function RoleManager({ initialRoles: _ }: RoleManagerProps) {
  return (
    <div className="flex flex-col gap-2">
      {PERMISSION_LEVELS.map((level) => (
        <div
          key={level.key}
          className="flex items-center justify-between px-3 py-2 border border-gray-200 rounded-lg bg-white"
        >
          <span className="text-sm text-gray-700 font-medium">{level.label}</span>
          <span className="text-xs text-gray-400">{level.description}</span>
        </div>
      ))}
    </div>
  )
}
