const SYSTEM_MODULES = [
  { key: 'pos', name: 'POS Terminal', desc: 'Cashier checkout, rapid barcode billing, discounts & receipts', icon: ICON.pos },
  { key: 'reloads', name: 'Mobile Reloads & Airtime', desc: 'Process and track Dialog, Mobitel, Airtel, and Hutch reloads and data packages', icon: ICON.reloads },
  { key: 'dashboard', name: 'Dashboard Overview', desc: 'Summary metrics, sales KPIs, revenue wave charts & alerts', icon: ICON.dashboard },
  { key: 'items', name: 'Inventory & Items', desc: 'Product catalog, pricing, category management & stock levels', icon: ICON.items },
  { key: 'discounts', name: 'Discounts & Promos', desc: 'Seasonal offers (Christmas, Sinhala Awurudu), item & category discounts with time ranges', icon: ICON.discounts },
  { key: 'customers', name: 'Customer Credit Accounts', desc: 'Customer account directory, credit balances, credit limits & payment ledger', icon: ICON.customers },
  { key: 'grn', name: 'Goods Received Note (GRN)', desc: 'Supplier stock entry, batch tracking & purchase costs', icon: ICON.grn },
  { key: 'reports', name: 'Reports & Analytics', desc: 'Sales breakdown, GRN procurement, stock valuation, and cashier performance', icon: ICON.reports },
  { key: 'shifts', name: 'Cash Drawer & Balancing', desc: 'Starting float setup, mid-day float additions, daily cash tally & Z-Reports', icon: ICON.shifts },
  { key: 'receipts', name: 'Receipt Settings', desc: 'Thermal printer 58mm/80mm format, header & footer design', icon: ICON.receipts },
  { key: 'backup', name: 'Database Backups', desc: 'Hourly automated database snapshots, directory selection & restore', icon: ICON.backup },
  { key: 'help', name: 'Help & User Guide', desc: 'Cashier operational flow, billing instructions, loose items & shortcuts', icon: ICON.help }
];

function userHasPerm(k) {
  if (!me) return false;
  // Super Admin always has full master access to everything
  if (me.role === A) return true;
  // Help & User Guide and Cash Drawer Balancing are universally accessible to all store staff
  if (k === 'help' || k === 'shifts') return true;
  // User accounts management & subscription settings are restricted to Super Admin only by default
  if (k === 'users' || k === 'subs') return me.role === A;
  if (k === 'backup') return me.role === A || (me.permissions && me.permissions.split(',').map(s => s.trim().toLowerCase()).includes('backup'));

  if (me.permissions) {
    const list = me.permissions.split(',').map(s => s.trim().toLowerCase());
    return list.includes(k.toLowerCase());
  }
  // Role defaults when no custom permissions are set
  if (me.role === M) return ['dashboard', 'pos', 'shifts', 'reloads', 'items', 'discounts', 'customers', 'grn', 'reports', 'receipts', 'help'].includes(k);
  if (me.role === C) return ['pos', 'shifts', 'reloads', 'dashboard', 'customers', 'help'].includes(k);
  return false;
}

/* Tabs: Role and Permission based access */
const TABS = {
  dashboard: [vDashboard, 2],
  pos: [vPos, null],
  shifts: [vShifts, null],
  reloads: [vReloads, null],
  items: [vItems, null],
  discounts: [vDiscounts, null],
  customers: [vCustomers, null],
  grn: [vGrn, null],
  reports: [vReports, null],
  receipts: [vReceiptSettings, null],
  users: [vUsers, null],
  backup: [vBackup, null],
  help: [vHelp, null],
  subs: [vSubs, null]
};

function shell() {
  $('#av').textContent = me.fullName.trim().charAt(0).toUpperCase();
  $('#uname').textContent = me.fullName;
  $('#urole').textContent = t(me.role);
  $('#userGreeting').textContent = `Hello, ${me.fullName.split(' ')[0]}!`;

  $('#nav').innerHTML = Object.entries(TABS)
    .filter(([k]) => userHasPerm(k))
    .map(([k, v]) => `
      <button data-t="${k}" class="nav-item-btn ${k === tab ? 'on' : ''}">
        <svg viewBox="0 0 24 24">${ICON[k]}</svg>
        <span>${t(k)}</span>
        ${v[1] && k === tab ? `<span class="nav-badge-pill">${v[1]}</span>` : ''}
      </button>
    `).join('');
}

function changeSelfPasswordModal() {
  const m = modal(`
    <div class="modal-header">
      <div>
        <h3 class="modal-title">${t('changePassword')}</h3>
        <span class="muted small">${esc(me.fullName)} (@${esc(me.username)})</span>
      </div>
      <button class="modal-close-x" data-x>✕</button>
    </div>
    <form class="auth-form" style="margin-top:14px; display:flex; flex-direction:column; gap:14px;">
      <label class="field-wrap">
        <span class="field-label">${t('currentPassword')} *</span>
        <input name="currentPassword" type="password" required placeholder="Enter current password" autocomplete="current-password">
      </label>
      <label class="field-wrap">
        <span class="field-label">${t('newPassword')} *</span>
        <input name="newPassword" id="selfNewPwd" type="password" minlength="6" required placeholder="At least 6 characters" autocomplete="new-password">
      </label>
      <label class="field-wrap">
        <span class="field-label">${t('confirmPassword')} *</span>
        <input name="confirmPassword" id="selfConfPwd" type="password" minlength="6" required placeholder="Confirm new password" autocomplete="new-password">
      </label>
      <div style="display:flex; align-items:center; gap:8px;">
        <input type="checkbox" id="showSelfPwdToggle" style="accent-color:var(--brand); cursor:pointer;">
        <label for="showSelfPwdToggle" class="small muted" style="cursor:pointer; user-select:none;">Show passwords</label>
      </div>
      <div class="modal-actions" style="margin-top:14px;">
        <button type="button" class="btn btn-ghost" data-x>${t('cancel')}</button>
        <button type="submit" class="btn btn-primary">${t('changePassword')}</button>
      </div>
    </form>
  `);
  m.querySelectorAll('[data-x]').forEach(el => el.onclick = m.close);
  const showToggle = m.querySelector('#showSelfPwdToggle');
  const p1 = m.querySelector('#selfNewPwd');
  const p2 = m.querySelector('#selfConfPwd');
  showToggle.onchange = () => {
    const ty = showToggle.checked ? 'text' : 'password';
    p1.type = ty;
    p2.type = ty;
  };
  m.querySelector('form').onsubmit = async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    if (data.newPassword !== data.confirmPassword) {
      toast(t('passMismatch') || 'Passwords do not match', 1);
      return;
    }
    if (data.newPassword.length < 6) {
      toast(t('passMinLength') || 'Password must be at least 6 characters', 1);
      return;
    }
    try {
      await call('auth:changePassword', {
        currentPassword: data.currentPassword,
        newPassword: data.newPassword
      });
      m.close();
      toast(t('passUpdated') || 'Password changed successfully!');
    } catch (err) {
      toast(err.message, 1);
    }
  };
}

async function startApp() {
  screen('app');
  applyStatic();
  try {
    await loadActiveShopProfile();
    await loadCategories();
  } catch {}
  if (!userHasPerm(tab)) {
    tab = Object.keys(TABS).find(k => userHasPerm(k)) || 'pos';
  }
  shell();
  banner();
  $('#nav').onclick = e => {
    const b = e.target.closest('button');
    if (b) go(b.dataset.t);
  };
  const selfPwdBtn = $('#btnChangeMyPwd');
  if (selfPwdBtn) selfPwdBtn.onclick = e => { e.stopPropagation(); changeSelfPasswordModal(); };
  const userCard = $('#userProfileCard');
  if (userCard) userCard.onclick = () => changeSelfPasswordModal();

  clearInterval(poll);
  poll = setInterval(refreshSub, 6e5);
  go(tab);
}

async function go(k) {
  if (!userHasPerm(k)) {
    const firstAllowed = Object.keys(TABS).find(x => userHasPerm(x));
    if (firstAllowed && firstAllowed !== k) return go(firstAllowed);
    toast('Access denied: Insufficient permissions', 1);
    return;
  }
  tab = k;
  shell();
  const viewEl = $('#view');
  if (viewEl) {
    viewEl.classList.toggle('pos-view-mode', k === 'pos');
  }
  try {
    await TABS[k][0]();
  } catch (e) {
    toast(e.message, 1);
  }
}


/* Initialize App */
applyStatic();
boot();
