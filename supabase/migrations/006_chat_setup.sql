-- 읽음 트래킹 테이블
CREATE TABLE IF NOT EXISTS public.channel_reads (
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  channel_id UUID REFERENCES public.channels(id) ON DELETE CASCADE,
  last_read_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, channel_id)
);
ALTER TABLE public.channel_reads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "channel_reads_own" ON public.channel_reads
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- 기본 채널 5개 seed
INSERT INTO public.channels (name, type) VALUES
  ('공지사항', 'announcement'),
  ('자유채팅', 'public'),
  ('지원사업-정보', 'public'),
  ('투자·파트너십', 'public'),
  ('피드백-구해요', 'public')
ON CONFLICT DO NOTHING;

-- 기존 channels RLS 교체: public/announcement 채널은 모든 인증 사용자 조회 허용
DROP POLICY IF EXISTS "channels_select_member" ON public.channels;
CREATE POLICY "channels_select_auth" ON public.channels
  FOR SELECT USING (
    type IN ('public', 'announcement')
    OR auth.uid() IN (
      SELECT user_id FROM public.channel_members WHERE channel_id = id
    )
  );

-- 기존 messages RLS 교체: public/announcement 채널 메시지는 모든 인증 사용자 조회
DROP POLICY IF EXISTS "messages_select_member" ON public.messages;
CREATE POLICY "messages_select_auth" ON public.messages
  FOR SELECT USING (
    (SELECT type FROM public.channels WHERE id = channel_id) IN ('public', 'announcement')
    OR auth.uid() IN (
      SELECT user_id FROM public.channel_members WHERE channel_id = messages.channel_id
    )
  );

-- 공지사항 채널: VC만 INSERT, public/dm: 조건부
DROP POLICY IF EXISTS "messages_insert_member" ON public.messages;
CREATE POLICY "messages_insert_auth" ON public.messages
  FOR INSERT WITH CHECK (
    user_id = auth.uid() AND (
      -- 공지사항: VC만
      (
        (SELECT type FROM public.channels WHERE id = channel_id) = 'announcement'
        AND is_vc()
      )
      OR
      -- public: 모든 인증 사용자
      (SELECT type FROM public.channels WHERE id = channel_id) = 'public'
      OR
      -- DM: 채널 멤버만
      (
        (SELECT type FROM public.channels WHERE id = channel_id) = 'dm'
        AND auth.uid() IN (
          SELECT user_id FROM public.channel_members WHERE channel_id = messages.channel_id
        )
      )
    )
  );
