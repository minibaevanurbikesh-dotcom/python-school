const adminProducts = getProducts();
const admin$ = (selector) => document.querySelector(selector);
const statuses = ['Новый', 'Подтверждён', 'Собран', 'Выдан', 'Отменён'];

function showAdminToast(message) { const toast = admin$('#toast'); toast.textContent = message; toast.classList.remove('hidden'); setTimeout(() => toast.classList.add('hidden'), 3000); }
function orderProfit(order) { return order.items.reduce((sum, item) => sum + (item.price - item.cost) * item.quantity, 0); }
function renderStats(orders) { const issued = orders.filter((order) => order.status === 'Выдан'); admin$('#new-orders').textContent = orders.filter((order) => order.status === 'Новый').length; admin$('#all-orders').textContent = orders.length; admin$('#revenue').textContent = formatMoney(issued.reduce((sum, order) => sum + order.total, 0)); admin$('#products-count').textContent = adminProducts.filter((product) => product.stock > 0).length; }
function renderOrders() {
  const orders = getOrders(); const query = admin$('#order-search').value.trim().toLowerCase(); const filtered = orders.filter((order) => !query || order.id.toLowerCase().includes(query) || order.customer.name.toLowerCase().includes(query));
  admin$('#orders-body').innerHTML = filtered.map((order) => `<tr><td><strong>${order.id}</strong><small>${order.customer.phone}</small></td><td>${order.customer.name}<small>${order.customer.address}</small></td><td>${order.items.map((item) => `${item.name} × ${item.quantity}`).join('<br />')}</td><td><strong>${formatMoney(order.total)}</strong><small>прибыль ${formatMoney(orderProfit(order))}</small></td><td>${formatDate(order.createdAt)}</td><td><select class="status-select status-${order.status.replace('ё', 'е')}" data-order-status="${order.id}">${statuses.map((status) => `<option ${status === order.status ? 'selected' : ''}>${status}</option>`).join('')}</select></td></tr>`).join('');
  admin$('#orders-empty').classList.toggle('hidden', filtered.length > 0); renderStats(orders); admin$('#orders-body').querySelectorAll('[data-order-status]').forEach((select) => select.addEventListener('change', () => { const nextOrders = getOrders(); const order = nextOrders.find((entry) => entry.id === select.dataset.orderStatus); order.status = select.value; saveOrders(nextOrders); renderOrders(); showAdminToast(`Статус ${order.id} обновлён`); }));
}
function renderProducts() { admin$('#products-body').innerHTML = adminProducts.map((product) => `<tr><td><span class="admin-product-name"><span>${product.emoji}</span><strong>${product.name}</strong></span></td><td>${product.category}</td><td>${formatMoney(product.price)}</td><td>${product.stock} шт.</td><td><span class="active-dot"></span> Активен</td></tr>`).join(''); }
admin$('#order-search').addEventListener('input', renderOrders);
admin$('#clear-demo').addEventListener('click', () => { if (!getOrders().length) return showAdminToast('Демо-заказов уже нет'); saveOrders([]); renderOrders(); showAdminToast('Демо-заказы очищены'); });
admin$('#seed-products').addEventListener('click', () => { saveProducts(DEMO_PRODUCTS); showAdminToast('Демо-каталог восстановлен'); setTimeout(() => location.reload(), 500); });
renderOrders(); renderProducts();
