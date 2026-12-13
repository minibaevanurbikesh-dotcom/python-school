-- Demo catalogue for Qadam Market.
-- Run after schema.sql. Replace these rows with real products before launch.

insert into public.products (id, name, category, price, cost, stock, emoji, badge)
values
  ('organizer-01', 'Органайзер для кухни', 'Дом', 3490, 2990, 24, '🧺', 'Хит'),
  ('lamp-01', 'Лампа для чтения', 'Уют', 4290, 3790, 18, '💡', 'Новинка'),
  ('bag-01', 'Складная дорожная сумка', 'Путешествия', 4990, 4490, 12, '🧳', 'Практично'),
  ('brush-01', 'Щётка для ухода за питомцем', 'Питомцы', 2990, 2490, 31, '🐾', null),
  ('stand-01', 'Подставка для телефона', 'Техника', 2490, 1990, 40, '📱', null),
  ('boxes-01', 'Набор коробок для хранения', 'Дом', 3890, 3390, 20, '📦', null)
on conflict (id) do update set
  name = excluded.name,
  category = excluded.category,
  price = excluded.price,
  cost = excluded.cost,
  stock = excluded.stock,
  emoji = excluded.emoji,
  badge = excluded.badge,
  is_active = true,
  updated_at = now();
