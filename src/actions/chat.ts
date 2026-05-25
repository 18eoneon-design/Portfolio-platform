'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { redirect } from 'next/navigation'

export async function createDmChannel(otherUserId: string): Promise<void> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const currentUserId = user.id
  const admin = createAdminClient()

  // 현재 사용자의 채널 멤버십 조회
  const { data: myMemberships } = await admin
    .from('channel_members')
    .select('channel_id')
    .eq('user_id', currentUserId)

  const myChannelIds = (myMemberships ?? []).map((m) => m.channel_id)

  let channelId: string | null = null

  if (myChannelIds.length > 0) {
    // DM 채널만 필터링
    const { data: myDmChannels } = await admin
      .from('channels')
      .select('id')
      .eq('type', 'dm')
      .in('id', myChannelIds)

    const dmIds = (myDmChannels ?? []).map((c) => c.id)

    if (dmIds.length > 0) {
      // 상대방도 같은 DM 채널에 있는지 확인
      const { data: shared } = await admin
        .from('channel_members')
        .select('channel_id')
        .eq('user_id', otherUserId)
        .in('channel_id', dmIds)
        .limit(1)
        .maybeSingle()

      channelId = shared?.channel_id ?? null
    }
  }

  if (!channelId) {
    // 새 DM 채널 생성 (admin 클라이언트로 RLS 우회)
    const { data: newChannel, error } = await admin
      .from('channels')
      .insert({ name: '', type: 'dm' })
      .select('id')
      .single()

    if (error || !newChannel) redirect('/chat')

    channelId = newChannel.id

    await admin.from('channel_members').insert([
      { channel_id: channelId, user_id: currentUserId },
      { channel_id: channelId, user_id: otherUserId },
    ])
  }

  redirect(`/chat/${channelId}`)
}
