import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { generateWeeklyDigest } from '@/lib/weekly-digest-generator'
import Anthropic from '@anthropic-ai/sdk'

async function checkVc() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data } = await supabase.from('users').select('role').eq('id', user.id).single()
  return data?.role === 'vc' ? user : null
}

export async function GET() {
  const user = await checkVc()
  if (!user) return NextResponse.json({ error: '권한이 없습니다.' }, { status: 403 })

  const admin = createAdminClient()
  const { data, error } = await admin
    .from('weekly_digests')
    .select('id, week_label, status, created_at, published_at')
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(request: Request) {
  const user = await checkVc()
  if (!user) return NextResponse.json({ error: '권한이 없습니다.' }, { status: 403 })

  const body = await request.json()
  const admin = createAdminClient()

  if (body.action === 'generate') {
    try {
      const { weekLabel, content } = await generateWeeklyDigest()
      const { data, error } = await admin
        .from('weekly_digests')
        .insert({ week_label: weekLabel, content, status: 'draft' })
        .select()
        .single()
      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
      return NextResponse.json(data)
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : '생성 실패' },
        { status: 500 },
      )
    }
  }

  if (body.action === 'add-intro' && body.id) {
    const { data: digest, error: fetchErr } = await admin
      .from('weekly_digests')
      .select('content, week_label')
      .eq('id', body.id)
      .single()
    if (fetchErr || !digest) return NextResponse.json({ error: '다이제스트를 찾을 수 없습니다.' }, { status: 404 })

    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
    const msg = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      messages: [{
        role: 'user',
        content: `아래는 "${digest.week_label} 스타트업 소식" 주간 뉴스레터 내용이야.
이 내용을 바탕으로 에디토리얼 인트로만 작성해줘. 규칙:
- 1행: "안녕하세요, 오픈놀 가족 여러분"
- 2행: "${digest.week_label} 스타트업 소식 전해드립니다."
- 빈 줄 후, 아래 2개 관점으로 트렌드 분석 (레이블 텍스트 출력 금지, 개별 기사 나열 금지, 수치·키워드 포함, 볼드 금지):
  업계 동향 관점: 이번 주 업계 전반의 주요 흐름·테마를 2~3문장으로 서술 후 빈 줄
  투자·VC 관점: 이번 주 투자·펀드·엑싯 관련 주요 흐름을 2~3문장으로 서술
  (해당 데이터가 없는 관점은 생략, 두 관점 사이 빈 줄 한 줄)
- 각 문장은 40자 내외로 간결하게 — 한 줄에 들어오는 길이 유지
- 문장마다 줄바꿈 — 마침표 후 엔터, 한 줄에 문장 하나
- 트렌드 분석 본문에서는 "오픈놀 가족" 호칭 사용 금지, 자연스러운 표현 사용
- 빈 줄 후, 격려/응원 인사말 1행 — "오픈놀 가족"이 문장 안에 자연스럽게 녹아들도록 작성 (쉼표 뒤 호칭 붙이는 방식 금지), 매주 다르게, 과장된 비유 금지
  예시: "이번 주도 오픈놀 가족 여러분을 응원합니다." / "오픈놀 가족의 이번 주를 진심으로 응원합니다."
- 마크다운 없이 순수 텍스트만, 인트로 외 다른 내용 추가 금지

뉴스레터:
${digest.content}`,
      }],
    })

    const intro = msg.content[0].type === 'text' ? msg.content[0].text.trim() : ''
    // 제목 줄 ~ 다음 ## 섹션 사이의 기존 인트로를 제거하고 새 인트로 삽입 (중복 방지)
    const lines = digest.content.split('\n')
    const titleIdx = lines.findIndex(l => l.startsWith('## '))
    const nextSectionIdx = lines.findIndex((l, i) => i > titleIdx + 1 && l.startsWith('## '))
    const removeFrom = titleIdx === -1 ? 0 : titleIdx + 1
    const removeTo = nextSectionIdx === -1 ? lines.length : nextSectionIdx
    lines.splice(removeFrom, removeTo - removeFrom, '', intro, '')
    const newContent = lines.join('\n')

    const { error: updateErr } = await admin
      .from('weekly_digests')
      .update({ content: newContent })
      .eq('id', body.id)
    if (updateErr) return NextResponse.json({ error: updateErr.message }, { status: 500 })
    return NextResponse.json({ ok: true })
  }

  if (body.action === 'update-content' && body.id && typeof body.content === 'string') {
    const { error } = await admin
      .from('weekly_digests')
      .update({ content: body.content })
      .eq('id', body.id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true })
  }

  if (body.action === 'publish' && body.id) {
    const { error } = await admin
      .from('weekly_digests')
      .update({ status: 'published', published_at: new Date().toISOString() })
      .eq('id', body.id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true })
  }

  if (body.action === 'unpublish' && body.id) {
    const { error } = await admin
      .from('weekly_digests')
      .update({ status: 'draft', published_at: null })
      .eq('id', body.id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ error: '알 수 없는 action' }, { status: 400 })
}

export async function DELETE(request: Request) {
  const user = await checkVc()
  if (!user) return NextResponse.json({ error: '권한이 없습니다.' }, { status: 403 })

  const { id } = await request.json()
  if (!id) return NextResponse.json({ error: 'id 필수' }, { status: 400 })

  const admin = createAdminClient()
  const { error } = await admin.from('weekly_digests').delete().eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
