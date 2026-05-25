import dynamic from 'next/dynamic'

const ArticleCreateForm = dynamic(
  () => import('@/components/admin/ArticleCreateForm').then((m) => m.ArticleCreateForm),
)

export default function ArticleCreatePage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">아티클 작성</h1>
      <ArticleCreateForm />
    </div>
  )
}
