import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { MessageList } from '@/components/chat/MessageList'
import { MessageInput } from '@/components/chat/MessageInput'

interface Props {
  params: Promise<{ channelId: string }>
}

export default async function ChannelPage({ params }: Props) {
  const { channelId } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) notFound()

  const { data: channel } = await supabase
    .from('channels')
    .select('*')
    .eq('id', channelId)
    .single()

  if (!channel) notFound()

  const { data: profile } = await supabase
    .from('users')
    .select('role')
    .eq('id', user.id)
    .single()

  const isVc = profile?.role === 'vc'
  const isAnnouncement = channel.type === 'announcement'
  const canSend = !isAnnouncement || isVc

  // 최근 메시지 50개 (오래된 것부터 표시)
  const { data: messages } = await supabase
    .from('messages')
    .select('*')
    .eq('channel_id', channelId)
    .order('created_at', { ascending: false })
    .limit(50)

  const initialMessages = (messages ?? []).reverse()

  return (
    <>
      <div className="px-4 py-3 border-b border-gray-200 bg-white shrink-0">
        <h2 className="font-semibold text-gray-900 text-sm">
          {channel.type === 'dm' ? '💬' : '#'} {channel.name || 'DM'}
        </h2>
      </div>

      <MessageList
        channelId={channelId}
        userId={user.id}
        initialMessages={initialMessages}
      />

      <MessageInput
        channelId={channelId}
        userId={user.id}
        disabled={!canSend}
        placeholder={
          !canSend
            ? '공지사항 채널은 VC만 메시지를 보낼 수 있습니다.'
            : '메시지 입력... (Enter: 전송, Shift+Enter: 줄바꿈)'
        }
      />
    </>
  )
}
