function showBankModal() {
  const b = sub?.bankDetails || {};
  const m = modal(`
    <div class="modal-header">
      <h3 class="modal-title">💳 ${t('superAdminBankDetails')}</h3>
      <button class="modal-close-x" data-x>✕</button>
    </div>

    <!-- Purple Credit Card inside Modal -->
    <div class="superadmin-credit-card" style="margin: 12px 0;">
      <div class="card-hologram-shine"></div>
      <div class="card-top-row">
        <span class="card-brand-label">SUPER ADMIN / VENDOR ACCOUNT</span>
        <span class="card-subscription-tag">${t('dueTag')}</span>
      </div>
      <div class="card-number-row">
        <span id="modalCardNo">${esc(b.accNumber || '8030194935')}</span>
        <button type="button" class="btn-card-copy" id="modalCopyBtn">
          <svg viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
          <span>${t('copy')}</span>
        </button>
      </div>
      <div class="card-bottom-row">
        <div>
          <div style="font-size:9.5px; opacity:0.8;">ACCOUNT HOLDER</div>
          <div class="card-holder-name">${esc(b.accName || 'H.A AMAN MANTHIRA HAPUARACHCHI')}</div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:9.5px; opacity:0.8;">BANK & BRANCH</div>
          <b>${esc(b.bankName || 'Commercial Bank')}</b> · <span>${esc(b.bankBranch || 'Gampaha')}</span>
        </div>
      </div>
    </div>

    <div class="bank-info-meta-list">
      <div class="bank-meta-item">
        <span class="bank-meta-label">${t('bankName')}:</span>
        <span class="bank-meta-val">${esc(b.bankName || 'Commercial Bank')}</span>
      </div>
      <div class="bank-meta-item">
        <span class="bank-meta-label">${t('accName')}:</span>
        <span class="bank-meta-val">${esc(b.accName || 'H.A Aman Manthira Hapuarachchi')}</span>
      </div>
      <div class="bank-meta-item">
        <span class="bank-meta-label">${t('accNumber')}:</span>
        <span class="bank-meta-val" style="font-family:monospace; font-size:14px; color:var(--brand);">${esc(b.accNumber || '8030194935')}</span>
      </div>
      <div class="bank-meta-item">
        <span class="bank-meta-label">${t('bankBranch')}:</span>
        <span class="bank-meta-val">${esc(b.bankBranch || 'Gampaha')}</span>
      </div>
      <div class="bank-meta-item">
        <span class="bank-meta-label">${t('bankNotes')}:</span>
        <span class="bank-meta-val" style="font-size:11.5px; color:var(--text-muted);">${esc(b.bankNotes || 'Please WhatsApp transfer slip with your store name and receipt invoice.')}</span>
      </div>
    </div>

    <div class="modal-actions">
      <button class="btn btn-primary" data-x>${t('close')}</button>
    </div>
  `);

  m.querySelectorAll('[data-x]').forEach(el => el.onclick = m.close);
  m.querySelector('#modalCopyBtn').onclick = () => {
    navigator.clipboard.writeText((b.accNumber || '8030194935').replace(/\s+/g, ''));
    toast(t('copied'));
  };
}

/* ---------- Activation / Renewal Code Modal ---------- */
function showCodeModal() {
  const m = modal(`
    <div class="modal-header">
      <h3 class="modal-title">🔑 ${t('enterCode')}</h3>
      <button class="modal-close-x" data-x>✕</button>
    </div>

    <div style="padding:14px 0 6px;">
      <div style="background:var(--brand-light); border-radius:12px; padding:12px 14px; margin-bottom:14px; display:flex; align-items:center; gap:10px;">
        <span style="font-size:20px;">🛡️</span>
        <div>
          <b style="font-size:13px; color:var(--text-main);">${t('activationCode')}</b>
          <p class="small muted" style="margin:2px 0 0; font-size:11.5px;">Enter the 10-character secret license code from vendor Aman to renew your subscription. <b>All 10 keys must be entered before submitting (Maximum 2 attempts allowed).</b></p>
        </div>
      </div>

      <form id="modalCodeForm" style="display:flex; flex-direction:column; gap:12px;">
        <label>
          <span style="font-size:12px; font-weight:700; margin-bottom:6px; display:block;">10-Character Renewal Code:</span>
          <input id="modalCodeInp" name="code" placeholder="10-KEY CODE" maxlength="10" style="font-family:monospace; font-weight:700; font-size:15px; letter-spacing:2px; text-transform:uppercase; text-align:center; padding:10px;" required autocomplete="off">
          <div id="modalCodeCount" style="font-size:11px; color:var(--text-dim); text-align:right; margin-top:4px;">0 / 10 keys entered</div>
        </label>
        <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:8px;">
          <button type="button" class="btn btn-ghost" data-x>${t('cancel')}</button>
          <button type="submit" class="btn btn-primary" id="modalCodeBtn" disabled>${t('activateCode')}</button>
        </div>
      </form>
    </div>
  `);

  m.querySelectorAll('[data-x]').forEach(el => el.onclick = m.close);
  const inp = m.querySelector('#modalCodeInp');
  const btn = m.querySelector('#modalCodeBtn');
  const cnt = m.querySelector('#modalCodeCount');

  inp.oninput = () => {
    const raw = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    inp.value = raw;
    cnt.textContent = `${raw.length} / 10 keys entered`;
    if (raw.length === 10) {
      btn.disabled = false;
      cnt.style.color = 'var(--accent-lime)';
    } else {
      btn.disabled = true;
      cnt.style.color = 'var(--text-dim)';
    }
  };

  m.querySelector('#modalCodeForm').onsubmit = async e => {
    e.preventDefault();
    const code = inp.value.trim();
    if (code.length !== 10) {
      toast('Please enter all 10 characters before submitting.', 1);
      return;
    }
    btn.disabled = true;
    btn.textContent = 'Verifying…';
    try {
      const res = await call('sub:redeemCode', { code });
      m.close();
      toast(t('codeSuccess', { p: res.period }));
      await refreshSub();
      if (tab === 'dashboard') vDashboard();
    } catch (err) {
      toast(err.message, 1);
      btn.disabled = inp.value.length !== 10;
      btn.textContent = t('activateCode');
      if (err.message.includes('TERMINAL SECURITY LOCKOUT') || err.message.includes('permanently locked')) {
        m.close();
        boot();
      }
    }
  };
}

/* ---------- Static Language Application ---------- */

function populateLockBankDetails() {
  if (!sub?.bankDetails) return;
  const b = sub.bankDetails;
  $('#lkBankName').textContent = b.bankName || 'Commercial Bank';
  $('#lkAccName').textContent = (b.accName || 'H.A AMAN MANTHIRA HAPUARACHCHI').toUpperCase();
  $('#lkAccNo').textContent = b.accNumber || '8030194935';
  $('#lkBankBranch').textContent = b.bankBranch || 'Gampaha';
  $('#lkCopyBtn').onclick = () => {
    navigator.clipboard.writeText((b.accNumber || '8030194935').replace(/\s+/g, ''));
    toast(t('copied'));
  };
}

async function boot() {
  document.querySelectorAll('.modal-backdrop').forEach(m => m.remove());
  try {
    sub = await call('sub:status');
  } catch (e) {
    return toast(e.message, 1);
  }
  populateLockBankDetails();

  const isTamper = sub.state === 'tamper_locked' || !!sub.tamperLocked;
  const isLocked = sub.state === 'locked' || isTamper;

  const normalSec = $('#lockNormalSection');
  const tamperSec = $('#lockTamperSection');
  if (normalSec && tamperSec) {
    normalSec.classList.toggle('hide', isTamper);
    tamperSec.classList.toggle('hide', !isTamper);
  }

  if (isLocked) return screen('lock');
  me ? startApp() : screen('login');
}

$('#loginForm').onsubmit = async e => {
  e.preventDefault();
  try {
    me = await call('auth:login', Object.fromEntries(new FormData(e.target)));
    e.target.reset();
    tab = me.role === C ? 'pos' : 'dashboard';
    startApp();
  } catch (x) {
    toast(x.message, 1);
  }
};

$('#togglePass').onclick = () => {
  const inp = $('#loginPass');
  inp.type = inp.type === 'password' ? 'text' : 'password';
};

function updateLoginClock() {
  const tEl = $('#loginLiveTime');
  const dEl = $('#loginLiveDate');
  if (!tEl || !dEl) return;
  const now = new Date();
  tEl.textContent = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  dEl.textContent = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' });
}
updateLoginClock();
setInterval(updateLoginClock, 15000);

$('#lockForm').onsubmit = async e => {
  e.preventDefault();
  try {
    await call('sub:override', Object.fromEntries(new FormData(e.target)));
    e.target.reset();
    toast(t('unlocked'));
    boot();
  } catch (x) {
    toast(x.message, 1);
  }
};

const lcf = $('#lockCodeForm');
if (lcf) {
  const inp = $('#lockActivationCode');
  const btn = $('#lockCodeSubmitBtn');
  const cnt = $('#lockCodeCharCount');

  if (inp) {
    inp.oninput = () => {
      const raw = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
      inp.value = raw;
      if (cnt) cnt.textContent = `${raw.length} / 10 keys entered`;
      if (raw.length === 10) {
        btn.disabled = false;
        if (cnt) cnt.style.color = 'var(--accent-lime)';
      } else {
        btn.disabled = true;
        if (cnt) cnt.style.color = 'var(--text-dim)';
      }
    };
  }

  lcf.onsubmit = async e => {
    e.preventDefault();
    const code = (inp.value || '').trim();
    if (code.length !== 10) {
      toast('Please enter all 10 characters before submitting.', 1);
      return;
    }
    btn.disabled = true;
    btn.textContent = 'Verifying…';
    try {
      const res = await call('sub:redeemCode', { code });
      toast(t('codeSuccess', { p: res.period }));
      inp.value = '';
      await boot();
    } catch (x) {
      toast(x.message, 1);
      btn.disabled = (inp.value || '').length !== 10;
      btn.textContent = t('activateCode');
      if (x.message.includes('TERMINAL SECURITY LOCKOUT') || x.message.includes('permanently locked')) {
        boot();
      }
    }
  };
}

const tuf = $('#tamperUnlockForm');
if (tuf) {
  tuf.onsubmit = async e => {
    e.preventDefault();
    const fullName = $('#tamperFullName')?.value || '';
    const password = $('#tamperPassword')?.value || '';
    const btn = $('#tamperUnlockBtn');
    btn.disabled = true;
    btn.textContent = 'Verifying Credentials…';
    try {
      await call('sub:unlockTamper', { fullName, password });
      toast('Security lockout cleared successfully! Terminal unlocked.');
      tuf.reset();
      await boot();
    } catch (x) {
      toast(x.message, 1);
      btn.disabled = false;
      btn.textContent = '🛡️ Verify Identity & Clear Security Lockout';
    }
  };
}

$('#logout').onclick = async () => {
  await call('auth:logout');
  me = null;
  cart = [];
  clearInterval(poll);
  if (typeof clearBirthdayExperience === 'function') clearBirthdayExperience();
  screen('login');
};

/* Top Banner Notification near the 25th */
function banner() {
  const b = $('#banner');
  if (!sub || sub.subEnabled === false || (sub.state !== 'warning' && sub.state !== 'locked')) return b.classList.add('hide');

  const d = sub.daysLeft;
  const when = d > 0 ? t('inDays', { n: d }) : d === 0 ? t('today') : t('agoDays', { n: -d });
  b.className = 'payment-alert-banner';
  b.innerHTML = `
    <div class="banner-left-info">
      <span>🔔</span>
      <span>${t('bannerDue', { fee: fmt(sub.fee), date: sub.due || '25th' })} (${when})</span>
    </div>
    <div style="display:flex; gap:8px; align-items:center;">
      <button class="banner-view-bank-btn" id="bannerCodeBtn" style="background:var(--brand); color:#fff; border:none; font-weight:700;">🔑 ${t('enterCode')}</button>
      <button class="banner-view-bank-btn" id="bannerBankBtn">${t('viewBankDetails')}</button>
    </div>
  `;
  b.querySelector('#bannerBankBtn').onclick = showBankModal;
  b.querySelector('#bannerCodeBtn').onclick = showCodeModal;
}

async function refreshSub() {
  try {
    sub = await call('sub:status');
    populateLockBankDetails();
    banner();
    if (sub.state === 'locked' || sub.state === 'tamper_locked' || sub.tamperLocked) boot();
  } catch {}
}

