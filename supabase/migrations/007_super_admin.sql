-- 슈퍼어드민 컬럼 추가
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS is_super_admin BOOLEAN NOT NULL DEFAULT false;

-- admin@openkwol.com 슈퍼어드민 지정
UPDATE public.users
SET is_super_admin = true
WHERE email = 'admin@openkwol.com';
