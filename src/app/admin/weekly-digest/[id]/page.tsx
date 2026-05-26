import { notFound } from 'next/navigation'
import Link from 'next/link'
import { createAdminClient } from '@/lib/supabase/admin'
import { renderMarkdown } from '@/lib/render-markdown'
import { DigestEditor } from '@/components/admin/DigestEditor'

interface Props {
  params: Promise<{ id: string }>
}

export default async function AdminWeeklyDigestPreviewPage({ params }: Props) {
  const { id } = await params
  const admin = createAdminClient()

  const { data: digest } = await admin
    .from('weekly_digests')
    .select('*')
    .eq('id', id)
    .single()

  if (!digest) notFound()

  const dateStr = new Date(digest.created_at).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  return (
    <div className="max-w-4xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/admin/weekly-digest" className="text-sm text-gray-500 hover:text-gray-700">
          ← 목록으로
        </Link>
        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
          digest.status === 'published'
            ? 'bg-green-100 text-green-700'
            : 'bg-yellow-100 text-yellow-700'
        }`}>
          {digest.status === 'published' ? '게시됨' : '초안'}
        </span>
      </div>

      <DigestEditor id={digest.id} initialContent={digest.content} />

      <div className="bg-white rounded-xl border border-gray-200 p-8 mt-4">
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
