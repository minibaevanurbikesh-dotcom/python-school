const hasSupabaseConfig = Boolean(
  window.supabase &&
  window.SUPABASE_CONFIG?.url &&
  window.SUPABASE_CONFIG?.anonKey &&
  !window.SUPABASE_CONFIG.url.includes('YOUR_') &&
  !window.SUPABASE_CONFIG.anonKey.includes('YOUR_')
);

const supabaseClient = hasSupabaseConfig
  ? window.supabase.createClient(window.SUPABASE_CONFIG.url, window.SUPABASE_CONFIG.anonKey)
  : null;

function normalizeRemoteOrder(order) {
  return {
    id: order.id,
    orderNumber: order.order_number,
    customer: { name: order.customer_name, phone: order.phone, address: order.address },
    items: (order.order_items || []).map((item) => ({
      productId: item.product_id,
      name: item.product_name,
      quantity: item.quantity,
      price: Number(item.unit_price),
      cost: Number(item.unit_cost)
    })),
    total: Number(order.total),
    status: order.status,
    createdAt: order.created_at
  };
}

const DB = {
  remote: Boolean(supabaseClient),
  async getProducts() {
    if (supabaseClient) {
      const { data, error } = await supabaseClient.from('products').select('*').eq('is_active', true).order('created_at', { ascending: false });
      if (!error) return data || [];
      console.warn('Supabase products fallback:', error.message);
    }
    return getProducts();
  },
  async saveProducts(products) {
    if (supabaseClient) {
      const { error } = await supabaseClient.from('products').upsert(products.map(({ id, name, category, price, cost, stock, emoji, badge, is_active = true }) => ({ id, name, category, price, cost, stock, emoji, badge, is_active })));
      if (!error) return;
      console.warn('Supabase product save fallback:', error.message);
    }
    saveProducts(products);
  },
  async getOrders() {
    if (supabaseClient) {
      const { data, error } = await supabaseClient.from('orders').select('*, order_items(*)').order('created_at', { ascending: false });
      if (!error) return (data || []).map(normalizeRemoteOrder);
      console.warn('Supabase orders fallback:', error.message);
    }
    return getOrders();
  },
  async createOrder({ customer, items }) {
    if (supabaseClient) {
      const { data, error } = await supabaseClient.rpc('create_order', {
        p_customer_name: customer.name,
        p_phone: customer.phone,
        p_address: customer.address,
        p_items: items.map((item) => ({ product_id: item.productId, quantity: item.quantity }))
      });
      if (error) throw error;
      return { orderNumber: data?.[0]?.order_number, total: Number(data?.[0]?.total || 0) };
    }
    const orders = getOrders();
    const order = { id: 'QM-' + String(orders.length + 1).padStart(4, '0'), createdAt: new Date().toISOString(), customer, items, total: items.reduce((sum, item) => sum + item.price * item.quantity, 0), status: 'Новый' };
    orders.unshift(order); saveOrders(orders); return { orderNumber: order.id, total: order.total };
  },
  async updateOrderStatus(orderId, status) {
    if (supabaseClient) {
      const { error } = await supabaseClient.from('orders').update({ status, updated_at: new Date().toISOString() }).eq('id', orderId);
      if (error) throw error;
      return;
    }
    const orders = getOrders(); const order = orders.find((entry) => entry.id === orderId); if (order) { order.status = status; saveOrders(orders); }
  },
  async getSession() { return supabaseClient ? (await supabaseClient.auth.getSession()).data.session : null; },
  async signIn(email, password) { if (!supabaseClient) return null; const result = await supabaseClient.auth.signInWithPassword({ email, password }); if (result.error) throw result.error; return result.data.session; },
  async signOut() { if (supabaseClient) await supabaseClient.auth.signOut(); }
};
