-- 기존 articles 테이블의 구 카테고리 값을 새 값으로 일괄 변환
UPDATE public.articles SET category = 'R&D'    WHERE category = 'RD';
UPDATE public.articles SET category = '업계뉴스' WHERE category = '기타';
