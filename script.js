/* script.js
   - Generates 100 sample products (picsum.photos seeds)
   - Implements search, category filter, price slider
   - Implements cart with quantity change, remove, clear, checkout (simulated)
   - Persists cart to localStorage (key: shop_cart_v1)
*/

// ---------- generate 100 products programmatically ----------
const CATEGORIES = ["electronics","fashion","accessories","home","kitchen"];
const PRODUCTS = [];
for (let i = 1; i <= 100; i++) {
  const cat = CATEGORIES[i % CATEGORIES.length]; // distribute categories
  // pseudo-random price between 5 and 999
  const price = Math.round((5 + (i * 13.7) % 995) * 100) / 100;
  const name = `${cat.charAt(0).toUpperCase() + cat.slice(1)} Product ${i}`;
  const img = `https://picsum.photos/seed/shop${i}/600/400`;
  PRODUCTS.push({ id: i, name, category: cat, price, img });
}

// ---------- DOM refs ----------
const productGrid = document.getElementById('productGrid');
const searchInput = document.getElementById('searchInput');
const categorySelect = document.getElementById('categoryFilter');
const priceRange = document.getElementById('priceRange');
const priceValue = document.getElementById('priceValue');
const cartCountEl = document.getElementById('cartCount');
const openCartBtn = document.getElementById('openCart');
const cartPanel = document.getElementById('cartPanel');
const cartItemsEl = document.getElementById('cartItems');
const cartTotalEl = document.getElementById('cartTotal');
const clearCartBtn = document.getElementById('clearCart');
const checkoutBtn = document.getElementById('checkout');
const closeCartBtn = document.getElementById('closeCart');

// ---------- app state ----------
let state = {
  products: PRODUCTS.slice(),
  query: '',
  category: 'all',
  maxPrice: Number(priceRange.value || 1000),
  cart: JSON.parse(localStorage.getItem('shop_cart_v1') || '[]')
};

// ---------- helpers ----------
const format = n => '₹' + Math.round(Number(n));// ✅ changed from $ to ₹

// populate category options
function populateCategories() {
  const cats = ['all', ...Array.from(new Set(PRODUCTS.map(p => p.category)))];
  categorySelect.innerHTML = cats.map(c => `<option value="${c}">${c === 'all' ? 'All' : (c.charAt(0).toUpperCase() + c.slice(1))}</option>`).join('');
  categorySelect.value = 'all';
}

// render products based on filters
function renderProducts() {
  productGrid.innerHTML = '';
  const q = state.query.trim().toLowerCase();
  const maxP = state.maxPrice;
  const cat = state.category;

  const list = state.products.filter(p =>
    (cat === 'all' || p.category === cat) &&
    p.price <= maxP &&
    p.name.toLowerCase().includes(q)
  );

  if (list.length === 0) {
    productGrid.innerHTML = `<div style="color:#666;padding:12px">No products found.</div>`;
    return;
  }

  const frag = document.createDocumentFragment();
  list.forEach(p => {
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
      <img loading="lazy" src="${p.img}" alt="${p.name}">
      <div class="title">${p.name}</div>
      <div class="meta">
        <div class="price">${format(p.price)}</div>
        <div style="color:${p.category === 'electronics' ? '#0b74de' : '#666'}">${p.category}</div>
      </div>
      <div class="actions">
        <button class="btn" data-add="${p.id}">Add to Cart</button>
        <button class="btn ghost" data-view="${p.id}"><i class="fa-regular fa-eye"></i></button>
      </div>
    `;
    frag.appendChild(card);
  });
  productGrid.appendChild(frag);
}

// ---------- cart functions ----------
function saveCart() {
  localStorage.setItem('shop_cart_v1', JSON.stringify(state.cart));
  updateCartUI();
}

function addToCart(id) {
  const prod = PRODUCTS.find(p => p.id === id);
  if (!prod) return;
  const found = state.cart.find(i => i.id === id);
  if (found) found.qty++;
  else state.cart.push({ id: prod.id, name: prod.name, price: prod.price, img: prod.img, qty: 1 });
  saveCart();
}

function removeFromCart(index) {
  state.cart.splice(index, 1);
  saveCart();
}

function changeQty(index, qty) {
  if (qty < 1) return;
  state.cart[index].qty = qty;
  saveCart();
}

function updateCartUI() {
  cartCountEl.textContent = state.cart.reduce((s, i) => s + i.qty, 0);
  cartItemsEl.innerHTML = '';
  if (state.cart.length === 0) {
    cartItemsEl.innerHTML = '<div style="color:#666;padding:10px">Your cart is empty</div>';
    cartTotalEl.textContent = '₹0.00'; // ✅ changed
    return;
  }
  let total = 0;
  state.cart.forEach((it, idx) => {
    total += it.price * it.qty;
    const el = document.createElement('div');
    el.className = 'cart-item';
    el.innerHTML = `
      <img src="${it.img}" alt="${it.name}">
      <div style="flex:1">
        <div style="font-weight:600">${it.name}</div>
        <div style="color:#666">${format(it.price)} × ${it.qty} = <strong>${format(it.price * it.qty)}</strong></div>
        <div style="margin-top:6px">
          <button class="btn ghost" data-dec="${idx}">-</button>
          <span style="padding:4px 8px;border:1px solid #eee;border-radius:6px;margin:0 6px">${it.qty}</span>
          <button class="btn ghost" data-inc="${idx}">+</button>
          <button class="btn ghost" data-remove="${idx}" style="margin-left:8px;color:#e44">Remove</button>
        </div>
      </div>
    `;
    cartItemsEl.appendChild(el);
  });
  cartTotalEl.textContent = format(total);
}

// ---------- events (delegated) ----------
document.addEventListener('click', (e) => {
  const addBtn = e.target.closest('[data-add]');
  if (addBtn) { addToCart(Number(addBtn.dataset.add)); return; }

  const viewBtn = e.target.closest('[data-view]');
  if (viewBtn) {
    const p = PRODUCTS.find(x => x.id === Number(viewBtn.dataset.view));
    if (p) alert(`${p.name}\nPrice: ${format(p.price)}\nCategory: ${p.category}`);
    return;
  }

  const dec = e.target.closest('[data-dec]');
  if (dec) {
    const i = Number(dec.dataset.dec);
    const it = state.cart[i];
    if (!it) return;
    if (it.qty === 1) removeFromCart(i);
    else changeQty(i, it.qty - 1);
    return;
  }

  const inc = e.target.closest('[data-inc]');
  if (inc) {
    const i = Number(inc.dataset.inc);
    const it = state.cart[i];
    if (!it) return;
    changeQty(i, it.qty + 1);
    return;
  }

  const rem = e.target.closest('[data-remove]');
  if (rem) { removeFromCart(Number(rem.dataset.remove)); return; }
});

// open/close cart
openCartBtn.addEventListener('click', () => {
  const hidden = cartPanel.getAttribute('aria-hidden') === 'true';
  cartPanel.setAttribute('aria-hidden', String(!hidden));
});
if (closeCartBtn) closeCartBtn.addEventListener('click', () => cartPanel.setAttribute('aria-hidden', 'true'));

// clear & checkout
clearCartBtn.addEventListener('click', () => {
  if (!confirm('Clear cart?')) return;
  state.cart = [];
  saveCart();
});
checkoutBtn.addEventListener('click', () => {
  if (state.cart.length === 0) { alert('Cart empty'); return; }
  alert('Checkout simulated — total: ' + cartTotalEl.textContent + '\nThank you!');
  state.cart = [];
  saveCart();
});

// search & filters
searchInput.addEventListener('input', (e) => { state.query = e.target.value; renderProducts(); });
categorySelect.addEventListener('change', (e) => { state.category = e.target.value; renderProducts(); });
priceRange.addEventListener('input', (e) => { state.maxPrice = Number(e.target.value); priceValue.textContent = e.target.value; renderProducts(); });

// keyboard: Esc to close cart
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cartPanel.setAttribute('aria-hidden', 'true'); });

// ---------- init ----------
populateCategories();
state.maxPrice = Number(priceRange.value || 1000);
renderProducts();
updateCartUI();
