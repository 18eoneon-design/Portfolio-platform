-- 역할 카테고리 테이블 생성
CREATE TABLE IF NOT EXISTS public.roles (
  name TEXT PRIMARY KEY
);

-- 기본 역할 삽입
INSERT INTO public.roles (name) VALUES ('vc'), ('portfolio') ON CONFLICT DO NOTHING;

-- RLS 설정
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "누구나 역할 목록 조회 가능" ON public.roles
  FOR SELECT USING (true);

CREATE POLICY "슈퍼어드민만 역할 추가/삭제" ON public.roles
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND is_super_admin = true)
  );
