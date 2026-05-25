import { createClient } from '@/lib/supabase/server'
import { createDmChannel } from '@/actions/chat'

interface Props {
  searchParams: Promise<{ q?: string; page?: string }>
}

export default async function ChatMembersPage({ searchParams }: Props) {
  const { q, page } = await searchParams
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()

  const pageNum = Math.max(1, parseInt(page ?? '1', 10))
  const PAGE_SIZE = 20
  const from = (pageNum - 1) * PAGE_SIZE
  const to = from + PAGE_SIZE - 1

  let query = supabase
    .from('users')
    .select('*', { count: 'exact' })
    .eq('role', 'portfolio')
    .neq('id', user?.id ?? '')
    .order('name')
    .range(from, to)

  if (q?.trim()) {
    query = query.or(`name.ilike.%${q}%,company_name.ilike.%${q}%`)
  }

  const { data: members, count } = await query
  const totalPages = Math.ceil((count ?? 0) / PAGE_SIZE)

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <h2 className="text-lg font-bold text-gray-900 mb-4">멤버 디렉토리</h2>

      <form className="mb-4">
        <input
          name="q"
          defaultValue={q}
          placeholder="이름 또는 회사명 검색"
          className="w-full max-w-sm px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
        />
      </form>

      <div className="space-y-2">
        {(members ?? []).map((member) => (
          <div
            key={member.id}
            className="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-4 py-3"
          >
            <div>
              <p className="text-sm font-medium text-gray-900">{member.name ?? '(이름 없음)'}</p>
              <p className="text-xs text-gray-500">{member.company_name ?? ''}</p>
            </div>
            <form action={createDmChannel.bind(null, member.id)}>
              <button
                type="submit"
                className="text-xs text-blue-600 hover:text-blue-800 font-medium px-3 py-1 border border-blue-200 rounded-full hover:bg-blue-50 transition-colors"
              >
                DM 보내기
              </button>
            </form>
          </div>
        ))}
        {(members ?? []).length === 0 && (
          <p className="text-sm text-gray-400 py-8 text-center">멤버가 없습니다.</p>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex gap-2 mt-6 justify-center">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <a
              key={p}
              href={`?${new URLSearchParams({ ...(q ? { q } : {}), page: String(p) })}`}
              className={`px-3 py-1 text-sm rounded-md border ${
                p === pageNum
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'text-gray-600 border-gray-300 hover:bg-gray-50'
              }`}
            >
              {p}
            </a>
          ))}
        </div>
      )}
    </div>
  )
}
