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
    `).join('') + (me.role === A ? `
      <div class="sidebar-divider" style="margin:10px 6px 6px;"></div>
      <div style="font-size:10px; font-weight:800; letter-spacing:0.06em; text-transform:uppercase; color:var(--text-dim); padding:4px 12px;">Birthday Preview</div>
      <button type="button" data-preview="bday-modal" class="nav-item-btn">
        <span style="font-size:16px; line-height:1;">🎂</span>
        <span>Preview Birthday Wish</span>
      </button>
      <button type="button" data-preview="bday-banner" class="nav-item-btn">
        <span style="font-size:16px; line-height:1;">🍰</span>
        <span>Preview 3 PM Banner</span>
      </button>
    ` : '');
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

let bdayPoll = null;

function getTodayIsoLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function isUserBirthdayToday(user) {
  if (!user || !user.birthday) return false;
  const parts = String(user.birthday).trim().split('-');
  if (parts.length < 3) return false;
  const mmdd = `${parts[1].padStart(2, '0')}-${parts[2].slice(0, 2).padStart(2, '0')}`;
  const now = new Date();
  const todayMmdd = `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return mmdd === todayMmdd;
}

function getBirthdayTitle(user) {
  if (!user) return 'Birthday Star';
  if (user.gender === 'Female') return 'Birthday Girl';
  if (user.gender === 'Male') return 'Birthday Boy';
  const first = String(user.fullName || user.username || '').trim().split(/\s+/)[0].toLowerCase();
  if (/^(nishadi|dilini|dilani|kavindi|sewwandi|nadeesha|ishara|tharushi|sanduni|hansika|oshadi|nethmi|chamodi|hiruni|amaya|hasini|piumi|sachini|anjali|shehani|sara|emma|olivia|maya|anna|lisa|mary|priya|anushka|kasuni|malsha|rashmi)$/.test(first)) {
    return 'Birthday Girl';
  }
  return 'Birthday Star';
}

function clearBirthdayExperience() {
  if (bdayPoll) {
    clearInterval(bdayPoll);
    bdayPoll = null;
  }
  const existingModal = document.getElementById('bdaySurpriseOverlay');
  if (existingModal) existingModal.remove();
  const existingBanner = document.getElementById('bdayAfternoonBanner');
  if (existingBanner) existingBanner.remove();
}

function showBirthdaySurpriseModal(user) {
  if (!user || document.getElementById('bdaySurpriseOverlay')) return;
  const firstName = esc(String(user.fullName || user.username || 'Friend').trim().split(/\s+/)[0]);
  const bdayTitle = getBirthdayTitle(user);

  const confettiColors = ['#f43f5e', '#f59e0b', '#10b981', '#3b82f6', '#ec4899', '#fbbf24'];
  let confettiHtml = '';
  for (let i = 0; i < 36; i++) {
    const left = ((i * 29) % 100);
    const delay = ((i * 0.17) % 3.2).toFixed(2);
    const dur = (2.8 + (i % 5) * 0.55).toFixed(2);
    const w = 7 + (i % 6);
    const h = 10 + (i % 8);
    const col = confettiColors[i % confettiColors.length];
    confettiHtml += `<span class="bday-confetti-piece" style="left:${left}%; width:${w}px; height:${h}px; background:${col}; animation-duration:${dur}s; animation-delay:${delay}s;"></span>`;
  }

  const overlay = document.createElement('div');
  overlay.id = 'bdaySurpriseOverlay';
  overlay.className = 'bday-overlay';
  overlay.innerHTML = `
    <div class="bday-confetti-layer">${confettiHtml}</div>
    <div class="bday-modal-card">
      <div class="bday-modal-glow"></div>
      <span class="bday-balloon" style="left:14px; top:14px; animation-delay:0s;">🎈</span>
      <span class="bday-balloon" style="right:16px; top:18px; animation-delay:0.8s;">🎈</span>

      <div class="bday-cake-wrap">
        <svg viewBox="0 0 120 120" width="104" height="104" style="fill:none; stroke:none;">
          <!-- Plate -->
          <ellipse cx="60" cy="104" rx="44" ry="8" fill="#e2e8f0"/>
          <!-- Bottom Cake Layer -->
          <rect x="24" y="70" width="72" height="30" rx="8" fill="#fb7185"/>
          <path d="M24 76 Q36 86 48 76 Q60 86 72 76 Q84 86 96 76 L96 70 Q96 66 90 66 L30 66 Q24 66 24 70 Z" fill="#fff1f2"/>
          <!-- Top Cake Layer -->
          <rect x="34" y="44" width="52" height="24" rx="7" fill="#fbbf24"/>
          <path d="M34 50 Q43 58 52 50 Q60 58 68 50 Q77 58 86 50 L86 44 Q86 40 80 40 L40 40 Q34 40 34 44 Z" fill="#ffffff"/>
          <!-- Sprinkles -->
          <circle cx="44" cy="60" r="2" fill="#f43f5e"/>
          <circle cx="60" cy="58" r="2" fill="#3b82f6"/>
          <circle cx="76" cy="61" r="2" fill="#10b981"/>
          <circle cx="38" cy="88" r="2.2" fill="#fde047"/>
          <circle cx="60" cy="90" r="2.2" fill="#ffffff"/>
          <circle cx="82" cy="87" r="2.2" fill="#fde047"/>
          <!-- Candle -->
          <rect x="56" y="21" width="8" height="20" rx="3" fill="#60a5fa"/>
          <path d="M56 27 L64 24 M56 34 L64 31" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>
          <!-- Flickering Flame -->
          <g class="bday-flame">
            <path d="M60 6 C65 13 65 19 60 21 C55 19 55 13 60 6 Z" fill="#f97316"/>
            <path d="M60 11 C62.5 15 62.5 19 60 20.5 C57.5 19 57.5 15 60 11 Z" fill="#fef08a"/>
          </g>
        </svg>
      </div>

      <div class="bday-badge">✨ Special Birthday Surprise ✨</div>
      <h2 class="bday-title">Happy Birthday, ${firstName}!</h2>
      <p class="bday-msg">
        Wishing our wonderful <b>${bdayTitle}</b> a day full of smiles, good vibes, and sweet moments! Thank you for everything you do.
      </p>
      <button type="button" class="bday-celebrate-btn" id="bdayCelebrateClose">
        Thank You! Let's Celebrate 🎉
      </button>
    </div>
  `;

  document.body.appendChild(overlay);
  const closeOverlay = () => {
    overlay.style.opacity = '0';
    setTimeout(() => overlay.remove(), 260);
  };
  overlay.querySelector('#bdayCelebrateClose').onclick = closeOverlay;
  overlay.onclick = e => {
    if (e.target === overlay) closeOverlay();
  };
}

function renderAfternoonBirthdayBanner(user, isPreview = false) {
  if (!user) return;
  const existing = document.getElementById('bdayAfternoonBanner');
  if (existing) existing.remove();

  const todayStr = getTodayIsoLocal();
  const dismissKey = `kade_bday_pm_dismissed_${user.id || 'preview'}_${todayStr}`;
  const firstName = esc(String(user.fullName || user.username || 'Friend').trim().split(/\s+/)[0]);
  const bdayTitle = getBirthdayTitle(user);

  const bannerEl = document.createElement('div');
  bannerEl.id = 'bdayAfternoonBanner';
  bannerEl.className = 'bday-afternoon-banner';
  bannerEl.innerHTML = `
    <span class="bday-banner-cake">🎂</span>
    <span>${isPreview ? '<b style="opacity:0.75; margin-right:4px;">[Preview]</b>' : ''}Hi <b>${bdayTitle} ${firstName}</b>! Did you cut the cake yet? 🍰 Hope your afternoon is super sweet!</span>
    <button type="button" class="bday-banner-close" id="bdayAfternoonClose" title="Dismiss">✕</button>
  `;
  document.body.appendChild(bannerEl);

  bannerEl.querySelector('#bdayAfternoonClose').onclick = () => {
    if (!isPreview) sessionStorage.setItem(dismissKey, '1');
    bannerEl.remove();
  };
}

function checkAfternoonBirthdayBanner() {
  if (!me || !isUserBirthdayToday(me)) return;
  const now = new Date();
  if (now.getHours() < 15) return; // Show in afternoon from 3:00 PM (15:00) onwards

  const todayStr = getTodayIsoLocal();
  const dismissKey = `kade_bday_pm_dismissed_${me.id}_${todayStr}`;
  if (sessionStorage.getItem(dismissKey) === '1') return;
  if (document.getElementById('bdayAfternoonBanner')) return;

  renderAfternoonBirthdayBanner(me, false);
}

function initBirthdayExperience() {
  clearBirthdayExperience();
  if (!me || !isUserBirthdayToday(me)) return;

  const todayStr = getTodayIsoLocal();
  const seenKey = `kade_bday_modal_${me.id}_${todayStr}`;
  if (localStorage.getItem(seenKey) !== '1') {
    localStorage.setItem(seenKey, '1');
    setTimeout(() => showBirthdaySurpriseModal(me), 350);
  }

  checkAfternoonBirthdayBanner();
  bdayPoll = setInterval(checkAfternoonBirthdayBanner, 30000);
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
  initBirthdayExperience();
  $('#nav').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.preview === 'bday-modal') {
      showBirthdaySurpriseModal(me);
      return;
    }
    if (b.dataset.preview === 'bday-banner') {
      renderAfternoonBirthdayBanner(me, true);
      return;
    }
    if (b.dataset.t) go(b.dataset.t);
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
