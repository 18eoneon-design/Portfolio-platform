import { createClient } from '@/lib/supabase/server'
import { KeywordManager } from '@/components/admin/KeywordManager'

export default async function KeywordsPage() {
  const supabase = await createClient()
  const { data: companies } = await supabase.from('companies').select('*').order('name')

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">뉴스 키워드 관리</h1>
        <p className="text-sm text-gray-500 mt-1">
          포폴사별 키워드를 설정하면 매주 해당 분야의 뉴스와 정부지원사업이 자동 수집됩니다.
          키워드가 없으면 기본 키워드로 수집됩니다.
        </p>
      </div>
      <KeywordManager companies={companies ?? []} />
    </div>
  )
}
