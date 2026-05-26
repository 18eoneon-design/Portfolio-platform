import Link from 'next/link'

interface WeeklyDigestCardProps {
  digest: {
    id: string
    week_label: string
    content: string
    published_at: string | null
    created_at: string
  }
}

export function WeeklyDigestCard({ digest }: WeeklyDigestCardProps) {
  const date = new Date(digest.published_at ?? digest.created_at)
  const dateStr = date.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' })

  // 콘텐츠에서 섹션 제목들 추출 (## 로 시작하는 줄)
  const sections = digest.content
    .split('\n')
    .filter((line) => line.startsWith('## ') && !line.includes('스타트업 소식'))
    .map((line) => line.replace('## ', '').trim())
    .slice(0, 4)

  return (
    <Link href={`/feed/weekly/${digest.id}`} className="block group">
      <div className="bg-white border border-gray-200 rounded-xl p-6 hover:shadow-md hover:border-gray-300 transition-all">
        <div className="flex items-start justify-between gap-4 mb-3">
          <div>
            <p className="text-xs font-bold text-blue-600 uppercase tracking-widest mb-1">
              Openknowl Weekly
            </p>
            <h2 className="text-lg font-bold text-gray-900 group-hover:text-blue-600 transition-colors">
              {digest.week_label} 스타트업 소식
            </h2>
          </div>
          <p className="text-xs text-gray-400 shrink-0 mt-1">{dateStr}</p>
        </div>

        {sections.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {sections.map((section) => (
              <span
                key={section}
                className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full"
              >
                {section}
              </span>
            ))}
          </div>
        )}
      </div>
    </Link>
  )
}
