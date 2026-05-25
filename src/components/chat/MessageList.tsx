'use client'

import { useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Database } from '@/lib/types/database.types'

type Message = Database['public']['Tables']['messages']['Row']

interface MessageListProps {
  channelId: string
  userId: string
  initialMessages: Message[]
}

function formatTime(ts: string): string {
  const d = new Date(ts)
  return d.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
}

function formatDate(ts: string): string {
  const d = new Date(ts)
  return d.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' })
}

export function MessageList({ channelId, userId, initialMessages }: MessageListProps) {
  const supabase = createClient()
  const [messages, setMessages] = useState<Message[]>(initialMessages)
  const bottomRef = useRef<HTMLDivElement>(null)

  // 채널 읽음 처리
  useEffect(() => {
    supabase
      .from('channel_reads')
      .upsert({ user_id: userId, channel_id: channelId, last_read_at: new Date().toISOString() })
      .then(() => {})
  }, [channelId, userId, supabase])

  // Realtime 구독
  // ※ Supabase 대시보드 Database > Replication에서 messages 테이블 활성화 필요
  useEffect(() => {
    setMessages(initialMessages)

    const sub = supabase
      .channel(`messages:${channelId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `channel_id=eq.${channelId}` },
        (payload) => {
          setMessages((prev) => [...prev, payload.new as Message])
          // 새 메시지 읽음 처리
          supabase
            .from('channel_reads')
            .upsert({ user_id: userId, channel_id: channelId, last_read_at: new Date().toISOString() })
            .then(() => {})
        },
      )
      .subscribe()

    return () => { supabase.removeChannel(sub) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channelId])

  // 스크롤 하단 고정
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // 날짜 구분선 표시용
  let lastDate = ''

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
      {messages.length === 0 && (
        <div className="flex items-center justify-center h-full text-sm text-gray-400">
          첫 메시지를 보내보세요!
        </div>
      )}

      {messages.map((msg) => {
        const dateStr = formatDate(msg.created_at)
        const showDate = dateStr !== lastDate
        lastDate = dateStr
        const isMine = msg.user_id === userId

        return (
          <div key={msg.id}>
            {showDate && (
              <div className="flex items-center gap-3 my-4">
                <div className="flex-1 border-t border-gray-200" />
                <span className="text-xs text-gray-400 shrink-0">{dateStr}</span>
                <div className="flex-1 border-t border-gray-200" />
              </div>
            )}
            <div className={`flex ${isMine ? 'justify-end' : 'justify-start'} gap-2`}>
              <div className={`max-w-[70%] ${isMine ? 'items-end' : 'items-start'} flex flex-col`}>
                <div
                  className={`px-3 py-2 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words ${
                    isMine
                      ? 'bg-blue-600 text-white rounded-br-sm'
                      : 'bg-white border border-gray-200 text-gray-900 rounded-bl-sm'
                  }`}
                >
                  {msg.content}
                </div>
                <span className="text-xs text-gray-400 mt-0.5 px-1">{formatTime(msg.created_at)}</span>
              </div>
            </div>
          </div>
        )
      })}
      <div ref={bottomRef} />
    </div>
  )
}
