import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export default async function ChatPage() {
  const supabase = await createClient()

  const { data: channel } = await supabase
    .from('channels')
    .select('id')
    .eq('type', 'announcement')
    .order('created_at')
    .limit(1)
    .maybeSingle()

  if (channel) {
    redirect(`/chat/${channel.id}`)
  }

  const { data: fallback } = await supabase
    .from('channels')
    .select('id')
    .in('type', ['public', 'announcement'])
    .order('created_at')
    .limit(1)
    .maybeSingle()

  if (fallback) redirect(`/chat/${fallback.id}`)

  return (
    <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">
      채널이 없습니다. 어드민에 문의하세요.
    </div>
  )
}
