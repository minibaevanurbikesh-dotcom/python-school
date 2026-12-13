const state = { products: getProducts(), cart: [] };
const $ = (selector) => document.querySelector(selector);
const productGrid = $('#product-grid');

function renderCategories() {
  const select = $('#category-filter');
  [...new Set(state.products.map((product) => product.category))].sort().forEach((category) => {
    const option = document.createElement('option'); option.value = category; option.textContent = category; select.append(option);
  });
}

function renderProducts() {
  const query = $('#search').value.trim().toLowerCase();
  const category = $('#category-filter').value;
  const filtered = state.products.filter((product) => (!query || product.name.toLowerCase().includes(query)) && (category === 'all' || product.category === category) && product.stock > 0);
  productGrid.innerHTML = filtered.map((product) => `<article class="product-card"><div class="product-visual"><span class="product-category">${product.category}</span>${product.badge ? `<span class="product-badge">${product.badge}</span>` : ''}<span class="product-emoji">${product.emoji}</span></div><div class="product-info"><h3>${product.name}</h3><div class="product-bottom"><strong>${formatMoney(product.price)}</strong><button class="add-button" data-add="${product.id}" type="button">Добавить <span>+</span></button></div></div></article>`).join('');
  $('#empty-state').classList.toggle('hidden', filtered.length > 0);
  productGrid.querySelectorAll('[data-add]').forEach((button) => button.addEventListener('click', () => addToCart(button.dataset.add)));
}

function addToCart(productId) { const item = state.cart.find((entry) => entry.productId === productId); if (item) item.quantity += 1; else state.cart.push({ productId, quantity: 1 }); renderCart(); openCart(); }
function changeQuantity(productId, delta) { const item = state.cart.find((entry) => entry.productId === productId); if (!item) return; item.quantity += delta; if (item.quantity <= 0) state.cart = state.cart.filter((entry) => entry.productId !== productId); renderCart(); }
function cartTotal() { return state.cart.reduce((total, item) => total + (state.products.find((product) => product.id === item.productId)?.price || 0) * item.quantity, 0); }
function renderCart() {
  const items = $('#cart-items'); const hasItems = state.cart.length > 0; items.innerHTML = state.cart.map((item) => { const product = state.products.find((entry) => entry.id === item.productId); return `<div class="cart-item"><span class="cart-item-emoji">${product.emoji}</span><div class="cart-item-copy"><strong>${product.name}</strong><small>${formatMoney(product.price)}</small><div class="quantity"><button data-minus="${product.id}" type="button">−</button><span>${item.quantity}</span><button data-plus="${product.id}" type="button">+</button></div></div><strong>${formatMoney(product.price * item.quantity)}</strong></div>`; }).join('');
  $('#cart-empty').classList.toggle('hidden', hasItems); $('#checkout-button').disabled = !hasItems; $('#cart-count').textContent = state.cart.reduce((sum, item) => sum + item.quantity, 0); $('#cart-total').textContent = formatMoney(cartTotal()); $('#checkout-total').textContent = formatMoney(cartTotal());
  items.querySelectorAll('[data-minus]').forEach((button) => button.addEventListener('click', () => changeQuantity(button.dataset.minus, -1))); items.querySelectorAll('[data-plus]').forEach((button) => button.addEventListener('click', () => changeQuantity(button.dataset.plus, 1)));
}
function openCart() { $('#cart-drawer').classList.add('open'); $('#drawer-backdrop').classList.remove('hidden'); }
function closeCart() { $('#cart-drawer').classList.remove('open'); $('#drawer-backdrop').classList.add('hidden'); }
function showToast(message) { const toast = $('#toast'); toast.textContent = message; toast.classList.remove('hidden'); setTimeout(() => toast.classList.add('hidden'), 3500); }

$('#search').addEventListener('input', renderProducts); $('#category-filter').addEventListener('change', renderProducts); $('#open-cart').addEventListener('click', openCart); $('#close-cart').addEventListener('click', closeCart); $('#drawer-backdrop').addEventListener('click', closeCart);
$('#checkout-button').addEventListener('click', () => { closeCart(); $('#checkout-modal').classList.remove('hidden'); });
$('#close-checkout').addEventListener('click', () => $('#checkout-modal').classList.add('hidden'));
$('#checkout-form').addEventListener('submit', (event) => { event.preventDefault(); const form = new FormData(event.currentTarget); const orders = getOrders(); const order = { id: `QM-${String(orders.length + 1).padStart(4, '0')}`, createdAt: new Date().toISOString(), customer: { name: form.get('name'), phone: form.get('phone'), address: form.get('address') }, items: state.cart.map((item) => { const product = state.products.find((entry) => entry.id === item.productId); return { productId: product.id, name: product.name, quantity: item.quantity, price: product.price, cost: product.cost }; }), total: cartTotal(), status: 'Новый' }; orders.unshift(order); saveOrders(orders); state.cart = []; renderCart(); $('#checkout-modal').classList.add('hidden'); event.currentTarget.reset(); showToast(`Заказ ${order.id} принят. Мы скоро свяжемся.`); });

renderCategories(); renderProducts(); renderCart();
