-- ─────────────────────────────────────
-- RLS 활성화
-- ─────────────────────────────────────
ALTER TABLE public.users          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.companies      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.articles       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.news_queue     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.channels       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.channel_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages       ENABLE ROW LEVEL SECURITY;

-- VC role 여부를 확인하는 헬퍼 함수 (재귀 방지를 위해 SECURITY DEFINER 사용)
CREATE OR REPLACE FUNCTION public.is_vc()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE id = auth.uid() AND role = 'vc'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ─────────────────────────────────────
-- users 정책
-- ─────────────────────────────────────

-- 본인 프로필 조회
CREATE POLICY "users_select_own" ON public.users
  FOR SELECT USING (auth.uid() = id);

-- vc는 전체 회원 조회 가능
CREATE POLICY "users_select_vc" ON public.users
  FOR SELECT USING (public.is_vc());

-- 본인 프로필 수정
CREATE POLICY "users_update_own" ON public.users
  FOR UPDATE USING (auth.uid() = id);

-- ─────────────────────────────────────
-- companies 정책
-- ─────────────────────────────────────

-- 로그인 사용자 전체 조회
CREATE POLICY "companies_select_authenticated" ON public.companies
  FOR SELECT USING (auth.role() = 'authenticated');

-- vc만 CRUD 가능
CREATE POLICY "companies_all_vc" ON public.companies
  FOR ALL USING (public.is_vc());

-- ─────────────────────────────────────
-- articles 정책
-- ─────────────────────────────────────

-- 로그인 사용자는 published 게시물 조회
CREATE POLICY "articles_select_published" ON public.articles
  FOR SELECT USING (
    auth.role() = 'authenticated' AND status = 'published'
  );

-- vc는 상태 무관 전체 조회
CREATE POLICY "articles_select_vc" ON public.articles
  FOR SELECT USING (public.is_vc());

-- vc만 작성/수정/삭제
CREATE POLICY "articles_write_vc" ON public.articles
  FOR ALL USING (public.is_vc());

-- ─────────────────────────────────────
-- news_queue 정책
-- ─────────────────────────────────────

-- vc는 전체 조회
CREATE POLICY "news_queue_select_vc" ON public.news_queue
  FOR SELECT USING (public.is_vc());

-- vc만 상태 변경(approve/reject)
CREATE POLICY "news_queue_update_vc" ON public.news_queue
  FOR UPDATE USING (public.is_vc());

-- ─────────────────────────────────────
-- channels 정책
-- ─────────────────────────────────────

-- 멤버인 채널만 조회
CREATE POLICY "channels_select_member" ON public.channels
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.channel_members
      WHERE channel_id = channels.id AND user_id = auth.uid()
    )
  );

-- vc는 전체 채널 조회 및 관리
CREATE POLICY "channels_all_vc" ON public.channels
  FOR ALL USING (public.is_vc());

-- ─────────────────────────────────────
-- channel_members 정책
-- ─────────────────────────────────────

-- 본인이 속한 채널 멤버십 조회
CREATE POLICY "channel_members_select_own" ON public.channel_members
  FOR SELECT USING (user_id = auth.uid());

-- vc는 전체 멤버십 관리
CREATE POLICY "channel_members_all_vc" ON public.channel_members
  FOR ALL USING (public.is_vc());

-- ─────────────────────────────────────
-- messages 정책
-- ─────────────────────────────────────

-- 채널 멤버만 메시지 조회
CREATE POLICY "messages_select_member" ON public.messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.channel_members
      WHERE channel_id = messages.channel_id AND user_id = auth.uid()
    )
  );

-- 채널 멤버만 메시지 작성 (본인 user_id만 사용 가능)
CREATE POLICY "messages_insert_member" ON public.messages
  FOR INSERT WITH CHECK (
    auth.uid() = user_id AND
    EXISTS (
      SELECT 1 FROM public.channel_members
      WHERE channel_id = messages.channel_id AND user_id = auth.uid()
    )
  );
