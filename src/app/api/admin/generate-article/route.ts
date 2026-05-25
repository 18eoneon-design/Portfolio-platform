import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateArticleCard } from '@/lib/article-generator'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 })
  }

  const { data: profile } = await supabase
    .from('users')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'vc') {
    return NextResponse.json({ error: '권한이 없습니다.' }, { status: 403 })
  }

  const { type, content } = await request.json()

  if (!type || !content?.trim()) {
    return NextResponse.json({ error: 'type과 content는 필수입니다.' }, { status: 400 })
  }
  if (type !== 'url' && type !== 'text') {
    return NextResponse.json({ error: 'type은 url 또는 text여야 합니다.' }, { status: 400 })
  }

  try {
    const card = await generateArticleCard(type, content)
    return NextResponse.json(card)
  } catch (err) {
    const message = err instanceof Error ? err.message : '카드 생성에 실패했습니다.'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
