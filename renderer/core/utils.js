function initTheme() {
  const saved = localStorage.getItem('kade_theme') || 'light';
  setTheme(saved);
}

function setTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  try { localStorage.setItem('kade_theme', theme); } catch {}
  document.querySelectorAll('.theme-switch-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mode === theme);
  });
}

document.addEventListener('click', e => {
  const btn = e.target.closest('.theme-switch-btn');
  if (!btn) return;
  setTheme(btn.dataset.mode);
});

initTheme();

/* ---------- Helpers ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => 'LKR ' + Number(n || 0).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const hue = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
const C = 'Cashier', M = 'Store Manager', A = 'Super Admin';

/* SVG Icons */
const ICON = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  pos: '<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/><path d="M7 8h10M7 12h5"/>',
  shifts: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/><path d="M4 18v2h16v-2"/>',
  reloads: '<rect x="5" y="2" width="14" height="20" rx="3"/><line x1="12" y1="18" x2="12.01" y2="18"/><path d="M10 6h4"/>',
  items: '<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  discounts: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
  grn: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/>',
  reports: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
  receipts: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  backup: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
  cloud: '<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>',
  customers: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  subs: '<rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>'
};

let me = null, sub = null, items = [], cart = [], cat = 'All', tab = 'dashboard', poll;
let posPaymentMethod = 'Cash';
let posBillDiscount = 0;
let posAutoPrint = localStorage.getItem('kade_pos_autoprint') !== '0';
let cachedReceiptSettings = null;
let currentShopType = 'restaurant';
let currentShopProfile = (typeof SHOP_TEMPLATES !== 'undefined' && SHOP_TEMPLATES.restaurant) || {};
let categories = [];

async function loadActiveShopProfile() {
  try {
    const s = await call('settings:getShopProfile');
    currentShopType = s.shopType || 'restaurant';
    currentShopProfile = s.profile || (typeof SHOP_TEMPLATES !== 'undefined' ? SHOP_TEMPLATES[currentShopType] : {}) || {};
    return s;
  } catch (e) {
    if (typeof SHOP_TEMPLATES !== 'undefined') {
      currentShopProfile = SHOP_TEMPLATES[currentShopType] || SHOP_TEMPLATES.restaurant;
    }
  }
}

async function loadCategories() {
  try {
    categories = await call('categories:list');
    return categories;
  } catch (e) {
    return [];
  }
}

/* API Bridge */
async function call(ch, p) {
  const r = await api.call(ch, p);
  if (!r.ok) {
    if (r.error === 'SYSTEM_LOCKED') boot();
    throw new Error(r.error);
  }
  return r.data;
}

function toast(m, err) {
  const e = document.createElement('div');
  e.className = 'toast-msg' + (err ? ' err' : '');
  e.innerHTML = `<span>${err ? '⚠' : '✓'}</span><span>${esc(m)}</span>`;
  document.body.appendChild(e);
  setTimeout(() => e.remove(), 3500);
}

function modal(html, isLg = false) {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `<div class="modal-card ${isLg ? 'modal-lg' : ''}">${html}</div>`;
  document.body.appendChild(backdrop);
  backdrop.close = () => backdrop.remove();
  backdrop.onclick = e => { if (e.target === backdrop) backdrop.close(); };
  return backdrop;
}

function formModal(title, fields, init, onSubmit) {
  const m = modal(`
    <div class="modal-header">
      <h3 class="modal-title">${title}</h3>
      <button class="modal-close-x" data-x>✕</button>
    </div>
    <form class="auth-form">
      ${fields.map(([n, l, ty = 'text', x]) => `
        <label class="field-wrap">
          <span class="field-label">${l}</span>
          ${ty === 'select' ? `
            <select name="${n}">
              ${x.map(o => `<option value="${esc(o)}" ${o === init[n] ? 'selected' : ''}>${esc(t(o))}</option>`).join('')}
            </select>
          ` : `
            <input name="${n}" type="${ty}" step="any" value="${esc(init[n] ?? '')}" ${Array.isArray(x) ? `list="dl_${n}"` : ''} required>
            ${Array.isArray(x) ? `<datalist id="dl_${n}">${x.map(o => `<option value="${esc(o)}">`).join('')}</datalist>` : ''}
          `}
        </label>
      `).join('')}
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" data-x>${t('cancel')}</button>
        <button type="submit" class="btn btn-primary">${t('save')}</button>
      </div>
    </form>
  `);
  m.querySelectorAll('[data-x]').forEach(el => el.onclick = m.close);
  m.querySelector('form').onsubmit = async e => {
    e.preventDefault();
    try {
      await onSubmit(Object.fromEntries(new FormData(e.target)));
      m.close();
      toast(t('saved'));
    } catch (x) {
      toast(x.message, 1);
    }
  };
}

/* ---------- Super Admin Bank Details Modal (For Customer Transfers) ---------- */
