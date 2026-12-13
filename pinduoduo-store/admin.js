let adminProducts = [];
const admin$ = (selector) => document.querySelector(selector);
const statuses = ['Новый', 'Подтверждён', 'Собран', 'Выдан', 'Отменён'];

function escapeAdmin(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[character]));
}
function showAdminToast(message) { const toast = admin$('#toast'); toast.textContent = message; toast.classList.remove('hidden'); setTimeout(() => toast.classList.add('hidden'), 3000); }
function orderProfit(order) { return order.items.reduce((sum, item) => sum + (item.price - item.cost) * item.quantity, 0); }
function renderStats(orders) {
  const issued = orders.filter((order) => order.status === 'Выдан');
  admin$('#new-orders').textContent = orders.filter((order) => order.status === 'Новый').length;
  admin$('#all-orders').textContent = orders.length;
  admin$('#revenue').textContent = formatMoney(issued.reduce((sum, order) => sum + order.total, 0));
  admin$('#products-count').textContent = adminProducts.filter((product) => product.stock > 0).length;
}

async function renderOrders() {
  const orders = await DB.getOrders();
  const query = admin$('#order-search').value.trim().toLowerCase();
  const filtered = orders.filter((order) => !query || (order.orderNumber || order.id).toLowerCase().includes(query) || order.customer.name.toLowerCase().includes(query));
  admin$('#orders-body').innerHTML = filtered.map((order) => '<tr><td><strong>' + escapeAdmin(order.orderNumber || order.id) + '</strong><small>' + escapeAdmin(order.customer.phone) + '</small></td><td>' + escapeAdmin(order.customer.name) + '<small>' + escapeAdmin(order.customer.address) + '</small></td><td>' + order.items.map((item) => escapeAdmin(item.name) + ' × ' + item.quantity).join('<br />') + '</td><td><strong>' + formatMoney(order.total) + '</strong><small>прибыль ' + formatMoney(orderProfit(order)) + '</small></td><td>' + formatDate(order.createdAt) + '</td><td><select class="status-select" data-order-id="' + order.id + '">' + statuses.map((status) => '<option ' + (status === order.status ? 'selected' : '') + '>' + status + '</option>').join('') + '</select></td></tr>').join('');
  admin$('#orders-empty').classList.toggle('hidden', filtered.length > 0);
  renderStats(orders);
  admin$('#orders-body').querySelectorAll('[data-order-id]').forEach((select) => select.addEventListener('change', async () => {
    await DB.updateOrderStatus(select.dataset.orderId, select.value);
    await renderOrders();
    showAdminToast('Статус заказа обновлён');
  }));
}

function renderProducts() {
  admin$('#products-body').innerHTML = adminProducts.map((product) => '<tr><td><span class="admin-product-name"><span>' + escapeAdmin(product.emoji) + '</span><strong>' + escapeAdmin(product.name) + '</strong></span></td><td>' + escapeAdmin(product.category) + '</td><td>' + formatMoney(product.price) + '</td><td>' + product.stock + ' шт.</td><td><span class="active-dot"></span> Активен</td></tr>').join('');
}

admin$('#order-search').addEventListener('input', renderOrders);
admin$('#clear-demo').addEventListener('click', async () => {
  if (DB.remote) return showAdminToast('В удалённой базе заказы не удаляются из этой кнопки');
  saveOrders([]);
  await renderOrders();
  showAdminToast('Демо-заказы очищены');
});
admin$('#seed-products').addEventListener('click', async () => {
  await DB.saveProducts(DEMO_PRODUCTS);
  showAdminToast('Демо-каталог восстановлен');
  setTimeout(() => location.reload(), 500);
});

async function bootAdmin() {
  if (DB.remote && !(await DB.getSession())) {
    admin$('#admin-content').classList.add('hidden');
    admin$('#login-gate').classList.remove('hidden');
    return;
  }
  adminProducts = await DB.getProducts();
  await renderOrders();
  renderProducts();
}

admin$('#login-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const error = admin$('#login-error');
  try {
    await DB.signIn(form.get('email'), form.get('password'));
    location.reload();
  } catch (exception) {
    error.textContent = exception.message || 'Не удалось войти';
    error.classList.remove('hidden');
  }
});

bootAdmin();
