-- UUID 확장 활성화
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─────────────────────────────────────
-- users: auth.users와 1:1 연동
-- ─────────────────────────────────────
CREATE TABLE public.users (
  id           UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email        TEXT NOT NULL,
  role         TEXT NOT NULL CHECK (role IN ('vc', 'portfolio')) DEFAULT 'portfolio',
  company_name TEXT,
  name         TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email ON public.users(email);

-- ─────────────────────────────────────
-- companies: 포트폴리오사 정보 + 뉴스 키워드
-- ─────────────────────────────────────
CREATE TABLE public.companies (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  keywords    TEXT[] DEFAULT '{}',
  description TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────
-- articles: 공지/정보 게시물
-- ─────────────────────────────────────
CREATE TABLE public.articles (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title      TEXT NOT NULL,
  summary    TEXT,
  source_url TEXT,
  category   TEXT,
  deadline   TIMESTAMPTZ,
  status     TEXT NOT NULL CHECK (status IN ('published', 'draft', 'pending')) DEFAULT 'draft',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────
-- news_queue: 포폴사별 뉴스 수집 큐
-- ─────────────────────────────────────
CREATE TABLE public.news_queue (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE,
  title      TEXT NOT NULL,
  summary    TEXT,
  source_url TEXT,
  status     TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'rejected')) DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────
-- channels: 채팅 채널
-- ─────────────────────────────────────
CREATE TABLE public.channels (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  type       TEXT NOT NULL CHECK (type IN ('public', 'announcement', 'dm')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────
-- channel_members: 채널 멤버십
-- ─────────────────────────────────────
CREATE TABLE public.channel_members (
  channel_id UUID REFERENCES public.channels(id) ON DELETE CASCADE,
  user_id    UUID REFERENCES public.users(id) ON DELETE CASCADE,
  PRIMARY KEY (channel_id, user_id)
);

-- ─────────────────────────────────────
-- messages: 채팅 메시지
-- ─────────────────────────────────────
CREATE TABLE public.messages (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id UUID NOT NULL REFERENCES public.channels(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  content    TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 채팅 조회 성능을 위한 복합 인덱스
CREATE INDEX idx_messages_channel_created ON public.messages(channel_id, created_at);
