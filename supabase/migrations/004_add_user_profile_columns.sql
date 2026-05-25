-- users 테이블 확장: 연락처, 이메일 알림, 아이템 정보
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS email_notify BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS item_name TEXT,
  ADD COLUMN IF NOT EXISTS business_field TEXT,
  ADD COLUMN IF NOT EXISTS item_description TEXT;
