import { Resend } from 'resend'
import type { Database } from '@/lib/types/database.types'

type Article = Database['public']['Tables']['articles']['Row']

const resend = new Resend(process.env.RESEND_API_KEY)

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'
const FROM = 'onboarding@resend.dev'

function formatDeadline(deadline: string | null): string {
  if (!deadline) return '상시'
  return `${deadline} 마감`
}

function buildArticleCard(article: Article): string {
  const deadline = formatDeadline(article.deadline)
  const link = article.source_url
    ? `<a href="${article.source_url}" style="color:#2563eb;text-decoration:none;">원문 보기 →</a>`
    : ''
  return `
    <div style="border:1px solid #e5e7eb;border-radius:8px;padding:16px;margin-bottom:12px;">
      <div style="font-size:11px;color:#6b7280;margin-bottom:4px;">${article.category ?? ''} · ${deadline}</div>
      <div style="font-size:15px;font-weight:600;color:#111827;margin-bottom:6px;">${article.title}</div>
      <div style="font-size:13px;color:#4b5563;line-height:1.6;margin-bottom:8px;">${article.summary ?? ''}</div>
      ${link}
    </div>`
}

export async function sendWeeklyDigest(
  category: string,
  articles: Article[],
  recipients: string[],
): Promise<void> {
  if (!process.env.RESEND_API_KEY || !recipients.length || !articles.length) return

  const count = articles.length
  const subject = `[오픈놀] 이번 주 ${category} 공고 ${count}건`
  const cards = articles.map(buildArticleCard).join('')

  const html = `
    <div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:24px;">
      <div style="margin-bottom:24px;">
        <h1 style="font-size:20px;font-weight:700;color:#111827;margin:0 0 4px;">
          이번 주 ${category} 공고 ${count}건
        </h1>
        <p style="font-size:13px;color:#6b7280;margin:0;">오픈놀 포폴사 플랫폼 주간 뉴스레터</p>
      </div>
      ${cards}
      <div style="margin-top:24px;padding-top:16px;border-top:1px solid #e5e7eb;text-align:center;">
        <a href="${SITE_URL}/feed?category=${encodeURIComponent(category)}"
           style="display:inline-block;background:#2563eb;color:#fff;padding:10px 20px;border-radius:6px;text-decoration:none;font-size:13px;font-weight:500;">
          플랫폼에서 더 보기
        </a>
      </div>
      <p style="font-size:11px;color:#9ca3af;margin-top:16px;text-align:center;">
        수신을 원하지 않으시면 프로필 페이지에서 이메일 알림을 끄세요.
      </p>
    </div>`

  // Resend는 한 번에 최대 50명까지 to 배열로 발송 가능
  const chunks: string[][] = []
  for (let i = 0; i < recipients.length; i += 50) {
    chunks.push(recipients.slice(i, i + 50))
  }

  for (const chunk of chunks) {
    await resend.emails.send({ from: FROM, to: chunk, subject, html })
  }
}
