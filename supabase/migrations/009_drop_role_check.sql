-- role 컬럼의 check constraint 제거 (동적 역할 관리를 위해)
ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_role_check;
