const STORE_KEYS = { products: 'qadam_products', orders: 'qadam_orders' };

const DEMO_PRODUCTS = [
  { id: 'organizer-01', name: 'Органайзер для кухни', category: 'Дом', price: 3490, cost: 2990, stock: 24, emoji: '🧺', badge: 'Хит' },
  { id: 'lamp-01', name: 'Лампа для чтения', category: 'Уют', price: 4290, cost: 3790, stock: 18, emoji: '💡', badge: 'Новинка' },
  { id: 'bag-01', name: 'Складная дорожная сумка', category: 'Путешествия', price: 4990, cost: 4490, stock: 12, emoji: '🧳', badge: 'Практично' },
  { id: 'brush-01', name: 'Щётка для ухода за питомцем', category: 'Питомцы', price: 2990, cost: 2490, stock: 31, emoji: '🐾', badge: '' },
  { id: 'stand-01', name: 'Подставка для телефона', category: 'Техника', price: 2490, cost: 1990, stock: 40, emoji: '📱', badge: '' },
  { id: 'boxes-01', name: 'Набор коробок для хранения', category: 'Дом', price: 3890, cost: 3390, stock: 20, emoji: '📦', badge: '' }
];

function readStorage(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch { return fallback; }
}
function getProducts() { return readStorage(STORE_KEYS.products, DEMO_PRODUCTS); }
function saveProducts(products) { localStorage.setItem(STORE_KEYS.products, JSON.stringify(products)); }
function getOrders() { return readStorage(STORE_KEYS.orders, []); }
function saveOrders(orders) { localStorage.setItem(STORE_KEYS.orders, JSON.stringify(orders)); }
function formatMoney(value) { return new Intl.NumberFormat('ru-RU').format(value || 0) + ' ₸'; }
function formatDate(value) { return new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(value)); }
