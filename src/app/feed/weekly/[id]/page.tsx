import { notFound } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { renderMarkdown } from '@/lib/render-markdown'

interface Props {
  params: Promise<{ id: string }>
}

export default async function WeeklyDigestPage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()

  const { data: digest } = await supabase
    .from('weekly_digests')
    .select('*')
    .eq('id', id)
    .single()

  if (!digest || digest.status !== 'published') notFound()

  const dateStr = new Date(digest.published_at ?? digest.created_at).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  return (
    <div className="max-w-4xl mx-auto">
      <Link href="/feed" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-6">
        ← 목록으로
      </Link>

      <div className="bg-white rounded-xl border border-gray-200 p-8">
        <p className="text-xs font-bold text-blue-600 uppercase tracking-widest mb-1">
          Openknowl Weekly
        </p>
        <h1 className="text-2xl font-bold text-gray-900 mb-1">
          {digest.week_label} 스타트업 소식
        </h1>
        <p className="text-sm text-gray-400 mb-8">{dateStr}</p>

        <div className="prose-custom">
          {renderMarkdown(
            digest.content
              .split('\n')
              .filter(line => !(line.match(/^#{1,2}\s/) && line.includes(digest.week_label)))
              .join('\n')
          )}
        </div>
      </div>
    </div>
  )
}
