-- gharkala seed data: categories from SRS FR-CAT-02
insert into public.categories (name, name_gu, slug, sort_order) values
  ('Textile & Embroidery', 'કાપડ અને ભરતકામ', 'textile-embroidery', 1),
  ('Jewelry & Accessories', 'ઘરેણાં અને એસેસરીઝ', 'jewelry-accessories', 2),
  ('Festival & Pooja Decor', 'તહેવાર અને પૂજા સજાવટ', 'festival-pooja-decor', 3),
  ('Home Decor', 'ઘર સજાવટ', 'home-decor', 4),
  ('Candles & Soaps', 'મીણબત્તી અને સાબુ', 'candles-soaps', 5),
  ('Crochet & Knitting', 'ક્રોશે અને ગૂંથણકામ', 'crochet-knitting', 6),
  ('Art & Gifting', 'કલા અને ભેટ', 'art-gifting', 7)
on conflict (slug) do nothing;

-- ============================================================
-- MAKE YOURSELF ADMIN after your first login:
-- 1. Sign in once on the site with your mobile number
-- 2. Then run (replace with your mobile in E.164 format):
--
-- update public.profiles set is_admin = true
-- where mobile = '+91XXXXXXXXXX';
-- ============================================================
