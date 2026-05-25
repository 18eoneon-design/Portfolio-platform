'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Database } from '@/lib/types/database.types'

type Channel = Database['public']['Tables']['channels']['Row']

interface DmChannel extends Channel {
  otherName: string
}

interface ChannelSidebarProps {
  userId: string
}

export function ChannelSidebar({ userId }: ChannelSidebarProps) {
  const pathname = usePathname()
  const supabase = createClient()

  const [publicChannels, setPublicChannels] = useState<Channel[]>([])
  const [dmChannels, setDmChannels] = useState<DmChannel[]>([])
  const [unreadMap, setUnreadMap] = useState<Record<string, number>>({})

  useEffect(() => {
    async function load() {
      // 공개/공지 채널
      const { data: channels } = await supabase
        .from('channels')
        .select('*')
        .in('type', ['public', 'announcement'])
        .order('created_at')
      setPublicChannels(channels ?? [])

      // 현재 사용자의 모든 채널 멤버십 조회
      const { data: memberships } = await supabase
        .from('channel_members')
        .select('channel_id')
        .eq('user_id', userId)

      const memberChannelIds = (memberships ?? []).map((m) => m.channel_id)

      // DM 채널만 필터링
      let dmList: DmChannel[] = []
      if (memberChannelIds.length > 0) {
        const { data: dms } = await supabase
          .from('channels')
          .select('*')
          .eq('type', 'dm')
          .in('id', memberChannelIds)

        if (dms && dms.length > 0) {
          // 각 DM 채널의 상대방 이름 조회
          const { data: others } = await supabase
            .from('channel_members')
            .select('channel_id, user_id')
            .in('channel_id', dms.map((d) => d.id))
            .neq('user_id', userId)

          // 상대방 user_id로 이름 조회
          const otherUserIds = [...new Set((others ?? []).map((o) => o.user_id))]
          const { data: otherUsers } = otherUserIds.length
            ? await supabase.from('users').select('id, name, company_name').in('id', otherUserIds)
            : { data: [] }

          const userMap: Record<string, string> = {}
          for (const u of otherUsers ?? []) {
            userMap[u.id] = u.name ?? u.company_name ?? 'DM'
          }

          const channelUserMap: Record<string, string> = {}
          for (const o of others ?? []) {
            channelUserMap[o.channel_id] = userMap[o.user_id] ?? 'DM'
          }

          dmList = dms.map((d) => ({ ...d, otherName: channelUserMap[d.id] ?? 'DM' }))
        }
      }
      setDmChannels(dmList)

      // 읽지 않은 배지 계산
      const allChannelIds = [
        ...(channels ?? []).map((c) => c.id),
        ...dmList.map((d) => d.id),
      ]
      await refreshUnread(allChannelIds)
    }

    load()

    // Realtime: 새 메시지 수신 시 배지 업데이트
    const sub = supabase
      .channel('sidebar-messages')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload) => {
          const channelId = (payload.new as { channel_id: string }).channel_id
          if (pathname === `/chat/${channelId}`) return
          setUnreadMap((prev) => ({ ...prev, [channelId]: (prev[channelId] ?? 0) + 1 }))
        },
      )
      .subscribe()

    return () => { supabase.removeChannel(sub) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId])

  // 채널 열 때 배지 초기화
  useEffect(() => {
    const match = pathname.match(/^\/chat\/([^/]+)$/)
    if (match) {
      setUnreadMap((prev) => ({ ...prev, [match[1]]: 0 }))
    }
  }, [pathname])

  async function refreshUnread(channelIds: string[]) {
    if (!channelIds.length) return

    const { data: reads } = await supabase
      .from('channel_reads')
      .select('channel_id, last_read_at')
      .eq('user_id', userId)
      .in('channel_id', channelIds)

    const readMap: Record<string, string> = {}
    for (const r of reads ?? []) readMap[r.channel_id] = r.last_read_at

    const unread: Record<string, number> = {}
    for (const channelId of channelIds) {
      const lastRead = readMap[channelId]
      const q = supabase
        .from('messages')
        .select('*', { count: 'exact', head: true })
        .eq('channel_id', channelId)
      if (lastRead) q.gt('created_at', lastRead)
      const { count } = await q
      unread[channelId] = count ?? 0
    }
    setUnreadMap(unread)
  }

  const linkClass = (channelId: string) =>
    `flex items-center justify-between px-3 py-1.5 rounded-md text-sm transition-colors ${
      pathname === `/chat/${channelId}`
        ? 'bg-blue-50 text-blue-700 font-medium'
        : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
    }`

  return (
    <aside className="w-60 bg-white border-r border-gray-200 flex flex-col overflow-y-auto shrink-0">
      <div className="px-3 py-4 border-b border-gray-100">
        <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">채팅</span>
      </div>

      {/* 채널 목록 */}
      <div className="px-2 py-3">
        <p className="px-3 text-xs font-semibold text-gray-400 mb-1 uppercase tracking-wide">채널</p>
        {publicChannels.map((ch) => (
          <Link key={ch.id} href={`/chat/${ch.id}`} className={linkClass(ch.id)}>
            <span>
              <span className="text-gray-400 mr-1">#</span>
              {ch.name}
            </span>
            {(unreadMap[ch.id] ?? 0) > 0 && (
              <span className="bg-red-500 text-white text-xs rounded-full px-1.5 py-0.5 min-w-[18px] text-center">
                {unreadMap[ch.id]}
              </span>
            )}
          </Link>
        ))}
      </div>

      {/* DM 목록 */}
      <div className="px-2 py-3 border-t border-gray-100">
        <p className="px-3 text-xs font-semibold text-gray-400 mb-1 uppercase tracking-wide">DM</p>
        {dmChannels.map((ch) => (
          <Link key={ch.id} href={`/chat/${ch.id}`} className={linkClass(ch.id)}>
            <span>
              <span className="text-gray-400 mr-1">💬</span>
              {ch.otherName}
            </span>
            {(unreadMap[ch.id] ?? 0) > 0 && (
              <span className="bg-red-500 text-white text-xs rounded-full px-1.5 py-0.5 min-w-[18px] text-center">
                {unreadMap[ch.id]}
              </span>
            )}
          </Link>
        ))}
        <Link
          href="/chat/members"
          className="flex items-center gap-1 px-3 py-1.5 text-xs text-gray-400 hover:text-blue-600 transition-colors mt-1"
        >
          <span>+</span> 멤버에게 DM 보내기
        </Link>
      </div>
    </aside>
  )
}
