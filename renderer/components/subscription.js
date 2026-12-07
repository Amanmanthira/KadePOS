/* ==========================================================================
   VIEW 8: SUBSCRIPTION & SUPER ADMIN'S BANK ACCOUNT CONFIGURATION
   ========================================================================== */
async function vSubs() {
  const [{ status: s, payments }, codesInfo] = await Promise.all([
    call('sub:overview'),
    call('sub:listCodes')
  ]);
  const isSubActive = s.subEnabled !== false;
  const label = { ok: t('stActive'), warning: t('stWarn'), locked: t('stLocked') }[s.state];
  const b = s.bankDetails || {};

  $('#view').innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px; flex-wrap:wrap; gap:12px;">
      <div>
        <h2 style="margin:0; font-size:22px; font-weight:800; display:flex; align-items:center; gap:8px;">
          <span>⚙️ ${t('subs')} & License Control</span>
        </h2>
        <span class="muted small">Configure billing model: Monthly Subscription vs One-Time Payment (Lifetime License)</span>
      </div>
      <div style="display:flex; gap:10px;">
        <button class="btn btn-sm" id="btnBankCfg">${t('bankCfg')}</button>
        <button class="btn btn-sm" id="cfg">${t('feeCfg')}</button>
        ${isSubActive ? `<button class="btn btn-primary btn-sm" id="pay">${t('recPay')}</button>` : ''}
      </div>
    </div>

    <!-- Master Licensing Model Switcher Card -->
    <div class="panel-card" style="margin-bottom:20px; border:2px solid ${isSubActive ? 'rgba(99,102,241,0.35)' : 'rgba(16,185,129,0.35)'}; background: ${isSubActive ? 'var(--bg-card)' : 'rgba(16,185,129,0.03)'};">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:16px;">
        <div style="flex:1; min-width:280px;">
          <div style="display:flex; align-items:center; gap:10px;">
            <h3 style="margin:0; font-size:18px; font-weight:800;">Billing & Licensing Model</h3>
            <span class="pill ${isSubActive ? 'info' : 'ok'}" style="font-size:11px;">
              ${isSubActive ? '🔄 MONTHLY SUBSCRIPTION ACTIVE' : '💎 ONE-TIME PAYMENT (LIFETIME)'}
            </span>
          </div>
          <p style="margin:6px 0 0; font-size:13px; color:var(--text-muted); line-height:1.45;">
            ${isSubActive 
              ? '<b>Default Model:</b> System operates on a monthly recurring subscription. Client dashboards show your bank card and renewal code inputs near the 25th.' 
              : '<b>One-Time Payment Model:</b> Client paid in full for permanent ownership. <b>Your bank card details, subscription alerts, and renewal boxes are completely hidden from all client dashboards.</b>'}
          </p>
        </div>

        <!-- Mode Toggle Segmented Control -->
        <div style="display:inline-flex; align-items:center; gap:6px; background:var(--bg-input); padding:5px 6px; border-radius:14px; border:1px solid var(--border-card);">
          <button type="button" class="btn btn-sm ${isSubActive ? 'btn-primary' : 'btn-ghost'}" id="btnSelectSubMode" style="font-weight:800; border-radius:10px;">
            <span>🔄 Monthly Subscription</span>
          </button>
          <button type="button" class="btn btn-sm ${!isSubActive ? 'btn-primary' : 'btn-ghost'}" id="btnSelectLifetimeMode" style="font-weight:800; border-radius:10px; ${!isSubActive ? 'background:linear-gradient(135deg, #10b981 0%, #059669 100%); border-color:#059669; box-shadow:0 4px 14px rgba(16,185,129,0.3);' : ''}">
            <span>💎 One-Time Payment (Turn OFF Subscription)</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Master Business Profile & Shop Type Customizer Card -->
    <div class="panel-card" style="margin-bottom:20px; border:2px solid rgba(99,102,241,0.25);">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:16px;">
        <div style="flex:1; min-width:280px;">
          <div style="display:flex; align-items:center; gap:10px;">
            <h3 style="margin:0; font-size:18px; font-weight:800;">🏪 Multi-Shop Business Profile</h3>
            <span class="pill ok" style="font-size:11px;">${currentShopProfile?.icon || '🏪'} ${esc(currentShopProfile?.name || 'General')}</span>
            ${currentShopType === 'restaurant' 
              ? `<span class="pill warn" style="font-size:11px;">🍽️ Food Match Active</span>` 
              : `<span class="pill info" style="font-size:11px;">🛍️ Retail Mode</span>`}
          </div>
          <p style="margin:6px 0 0; font-size:13px; color:var(--text-muted); line-height:1.45;">
            Adapt system for any shop: Pet Food Shop, Grocery Store, Lovers/Gift Shop, Restaurant, Clothing, Pharmacy, Hardware, or General Retail.
          </p>
        </div>
        <button class="btn btn-primary btn-sm" id="btnSubsChangeShop" style="font-weight:800; padding:9px 18px; border-radius:10px;">
          🔄 Switch Shop Kind / Presets
        </button>
      </div>
    </div>

    <!-- Hourly Database Backup Card -->
    <div class="fin-stat-card" style="margin-bottom:20px; border-left:5px solid var(--brand); padding:20px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:16px;">
      <div>
        <div style="display:flex; align-items:center; gap:8px;">
          <h3 style="margin:0; font-size:16px; font-weight:800;">💾 Automated Hourly Database Backup</h3>
          <span class="pill ok">Active (Every Hour)</span>
        </div>
        <p style="margin:6px 0 0; font-size:13px; color:var(--text-dim);">
          Saving one consolidated backup file per day, refreshed every hour with all transactions & inventory.
        </p>
      </div>
      <button class="btn btn-primary btn-sm" id="btnGoBackups">Manage Backups ➔</button>
    </div>

    <!-- License State Card -->
    ${isSubActive ? `
    <div class="fin-stat-card" style="margin-bottom:20px; border-left:5px solid ${s.state === 'ok' ? 'var(--accent-lime)' : s.state === 'warning' ? 'var(--accent-amber)' : 'var(--bad)'};">
      <div>
        <div style="display:flex; align-items:center; gap:10px;">
          <h3 style="margin:0; font-size:18px;">${label}</h3>
          <span class="pill ${s.state === 'ok' ? 'ok' : s.state === 'warning' ? 'warn' : 'no'}">${s.state.toUpperCase()}</span>
          <span class="pill info">Free Month: ${s.freeMonth}</span>
        </div>
        <p style="margin:8px 0 3px; font-size:13.5px;">
          📅 <b>${t('installDate')}</b>: <b style="color:var(--brand);">${s.installedOn || 'Not Set'}</b> · Free Installation Month: <b>${s.freeMonth}</b> (No codes or fees needed)
        </p>
        <p style="margin:3px 0 2px;">
          ${t('monthlyFee')}: <b>${fmt(s.fee)}</b> · ${t('dueDay')}: <b>${s.dueDay}</b> ${t('dayOfMonth')} · First Monthly Subscription Begins: <b style="color:var(--brand);">${s.nextDue || 'Next month'}</b>
        </p>
        <small class="muted">${t('freeMonthNote')}</small>
      </div>
    </div>
    ` : `
    <div class="fin-stat-card" style="margin-bottom:20px; border-left:5px solid var(--accent-lime); background:rgba(16,185,129,0.03);">
      <div>
        <div style="display:flex; align-items:center; gap:10px;">
          <h3 style="margin:0; font-size:18px; color:var(--text-main);">💎 Perpetual Lifetime License</h3>
          <span class="pill ok">NO MONTHLY SUBSCRIPTION</span>
          <span class="pill info">One-Time Project</span>
        </div>
        <p style="margin:8px 0 3px; font-size:13.5px; color:var(--text-main);">
          📅 <b>${t('installDate')}</b>: <b style="color:var(--accent-lime);">${s.installedOn || 'Not Set'}</b> · License Type: <b>Permanent Unlimited (No Expiry)</b>
        </p>
        <p style="margin:3px 0 2px; font-size:13px; color:var(--text-muted);">
          All client terminals run without payment prompts, warning banners, or renewal codes. <b>Your bank account details are hidden from client dashboards.</b>
        </p>
      </div>
    </div>
    `}

    <!-- Super Admin Bank Account Card (What customers see when payment is due) -->
    <div class="bank-showcase-panel" style="margin-bottom:24px;">
      <div class="panel-header-row">
        <div>
          <div style="display:flex; align-items:center; gap:10px;">
            <h3 class="panel-heading">💳 ${t('superAdminBankDetails')}</h3>
            ${!isSubActive ? `<span class="pill warn" style="font-size:10px;">HIDDEN FROM CLIENT DASHBOARDS</span>` : `<span class="pill ok" style="font-size:10px;">VISIBLE ON CLIENT DASHBOARDS</span>`}
          </div>
          <small class="muted">${isSubActive ? 'Customers and cashiers see this bank account on the 25th of every month to make payments.' : 'Subscription is turned OFF: Cashiers and clients will NOT see your bank card on their dashboard.'}</small>
        </div>
        <button class="btn btn-sm btn-primary" id="btnEditBank">Edit My Bank Details</button>
      </div>

      <div class="superadmin-credit-card">
        <div class="card-hologram-shine"></div>
        <div class="card-top-row">
          <span class="card-brand-label">SUPER ADMIN / VENDOR ACCOUNT</span>
          <span class="card-subscription-tag">${t('dueTag')}</span>
        </div>
        <div class="card-number-row">
          <span>${esc(b.accNumber || '8030194935')}</span>
          <button type="button" class="btn-card-copy" id="subsCopyBtn">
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
          <span class="bank-meta-val" style="font-family:monospace; color:var(--brand);">${esc(b.accNumber || '8030194935')}</span>
        </div>
        <div class="bank-meta-item">
          <span class="bank-meta-label">${t('bankBranch')}:</span>
          <span class="bank-meta-val">${esc(b.bankBranch || 'Gampaha')}</span>
        </div>
        <div class="bank-meta-item">
          <span class="bank-meta-label">${t('bankNotes')}:</span>
          <span class="bank-meta-val" style="font-size:12px; color:var(--text-muted);">${esc(b.bankNotes || 'Please send slip to WhatsApp')}</span>
        </div>
      </div>
    </div>

    <!-- Master Activation Codes Section -->
    <div class="panel-card" style="margin-bottom:24px;">
      <div class="panel-header-row" style="flex-wrap:wrap; gap:10px;">
        <div>
          <div style="display:flex; align-items:center; gap:8px;">
            <h3 class="panel-heading" style="margin:0;">🔑 Secret Pattern License Codes</h3>
            <span class="pill ok" style="font-size:10px;">10-Character Algorithmic</span>
          </div>
          <small class="muted">Instant code generator with secret pattern (3 ones & 1 letter A). Anti-cheat system locks terminals on 2 failed attempts.</small>
        </div>
        <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
          <button class="btn btn-primary btn-sm" id="btnGenSecretCode" style="font-weight:800; display:flex; align-items:center; gap:6px; box-shadow:0 3px 12px rgba(99,102,241,0.3);">
            <span>🎲</span>
            <span>Generate Customer Code</span>
          </button>
          <div class="theme-switch-pill" style="height:32px; padding:2px;">
            <button type="button" class="theme-switch-btn active" id="codeFilterAll">${t('allCodes')} (${codesInfo.total})</button>
            <button type="button" class="theme-switch-btn" id="codeFilterUsed">${t('usedCodes')} (${codesInfo.used})</button>
          </div>
          <input id="codeSearchInp" placeholder="Search redeemed code…" style="width:160px; height:32px; font-size:12px; padding:0 10px; border-radius:8px; border:1px solid var(--border); background:var(--bg-input); color:var(--text-main);">
        </div>
      </div>

      <div id="codesGridContainer" style="display:grid; grid-template-columns:repeat(auto-fill, minmax(280px, 1fr)); gap:10px; max-height:380px; overflow-y:auto; padding:6px 2px; margin-top:10px;">
      </div>
    </div>

    <!-- Payments History Table -->
    <h3 style="margin:20px 0 12px; font-size:17px; font-weight:800;">${t('history')}</h3>
    <div class="table-card">
      <table>
        <thead>
          <tr>
            <th>${t('periodC')}</th>
            <th>${t('amount')}</th>
            <th>${t('method')}</th>
            <th>${t('note')}</th>
            <th>${t('paidAt')}</th>
            <th>${t('by')}</th>
          </tr>
        </thead>
        <tbody>
          ${payments.map(p => `
            <tr>
              <td><b>${p.Period}</b></td>
              <td><b>${fmt(p.Amount)}</b></td>
              <td><span class="pill info">${esc(p.Method)}</span></td>
              <td><small class="muted">${esc(p.Note || '—')}</small></td>
              <td><small>${fd(p.PaidAt)}</small></td>
              <td><small>${esc(p.RecordedBy)}</small></td>
            </tr>
          `).join('') || `<tr><td colspan="6" class="muted" style="text-align:center; padding:24px;">${t('noData')}</td></tr>`}
        </tbody>
      </table>
    </div>
  `;

  $('#btnSelectSubMode').onclick = async () => {
    if (s.subEnabled !== false) return;
    try {
      await call('sub:setMode', { subEnabled: true });
      await refreshSub();
      toast('Switched to Monthly Subscription Mode! Client terminals will follow monthly schedule and show your bank details on due dates.');
      vSubs();
    } catch (err) {
      toast(err.message, 1);
    }
  };

  $('#btnSelectLifetimeMode').onclick = async () => {
    if (s.subEnabled === false) return;
    try {
      await call('sub:setMode', { subEnabled: false });
      await refreshSub();
      toast('Switched to One-Time Payment (Lifetime License)! Subscription is turned OFF and your bank card is now hidden from client dashboards.');
      vSubs();
    } catch (err) {
      toast(err.message, 1);
    }
  };

  // Attach Activation Codes handlers
  let currentFilter = 'all';
  const renderCodesGrid = () => {
    const q = ($('#codeSearchInp')?.value || '').trim().toUpperCase();
    const filtered = (codesInfo.codes || []).filter(c => {
      if (currentFilter === 'avail' && c.used) return false;
      if (currentFilter === 'used' && !c.used) return false;
      if (q && !c.code.toUpperCase().includes(q)) return false;
      return true;
    });

    const container = $('#codesGridContainer');
    if (!container) return;
    if (!filtered.length) {
      container.innerHTML = `<div class="muted small" style="grid-column:1/-1; text-align:center; padding:20px;">No activation codes match filter</div>`;
      return;
    }

    container.innerHTML = filtered.map(c => `
      <div style="display:flex; justify-content:space-between; align-items:center; padding:10px 12px; background:var(--bg-input); border-radius:10px; border:1px solid ${c.used ? 'var(--border)' : 'rgba(91,82,249,0.3)'};">
        <div>
          <div style="font-family:monospace; font-weight:700; font-size:13px; color:${c.used ? 'var(--text-dim)' : 'var(--brand)'}; letter-spacing:0.5px;">
            ${esc(c.code)}
          </div>
          <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">
            ${c.used 
              ? `<span style="color:var(--text-dim);">Used for <b>${esc(c.usedPeriod || '—')}</b> · ${c.usedBy || ''}</span>` 
              : `<span style="color:var(--accent-lime); font-weight:600;">Ready to send to customer</span>`}
          </div>
        </div>
        <div>
          ${c.used 
            ? `<span class="pill" style="font-size:9.5px; opacity:0.6;">REDEEMED</span>` 
            : `<button class="btn btn-sm btn-primary copy-sub-code-btn" data-code="${esc(c.code)}" style="font-size:11px; padding:3px 10px; height:auto;">
                 Copy Code
               </button>`}
        </div>
      </div>
    `).join('');

    container.querySelectorAll('.copy-sub-code-btn').forEach(btn => {
      btn.onclick = () => {
        navigator.clipboard.writeText(btn.dataset.code);
        toast(`Code ${btn.dataset.code} copied!`);
      };
    });
  };

  renderCodesGrid();

  const btnGen = $('#btnGenSecretCode');
  if (btnGen) {
    btnGen.onclick = async () => {
      try {
        const res = await call('sub:generateCode');
        const code = res.code;
        const m = modal(`
          <div class="modal-header">
            <h3 class="modal-title">🎲 Generated Customer Secret Code</h3>
            <button class="modal-close-x" data-x>✕</button>
          </div>
          <div style="padding:16px 0 8px; text-align:center;">
            <div style="font-size:12px; color:var(--text-muted); margin-bottom:8px;">
              Valid 1-Month Renewal Secret Code
            </div>
            <div style="display:inline-block; font-family:monospace; font-weight:800; font-size:26px; letter-spacing:4px; padding:12px 24px; background:var(--bg-input); border:2px dashed var(--brand); border-radius:12px; color:var(--brand); user-select:all; margin-bottom:12px;">
              ${code}
            </div>
            <div style="display:flex; justify-content:center; gap:8px; margin-bottom:14px; flex-wrap:wrap;">
              <span class="pill ok" style="font-size:11px;">✓ Exactly Three 1s</span>
              <span class="pill ok" style="font-size:11px;">✓ Exactly One A</span>
              <span class="pill ok" style="font-size:11px;">✓ 10 Characters</span>
            </div>
            <p class="small muted" style="margin:0 0 16px; font-size:12px; max-width:400px; margin-left:auto; margin-right:auto; line-height:1.45;">
              Provide this code to your customer after they transfer their subscription fee. Customer enters this 10-character code in the POS terminal to instantly unlock.
            </p>
            <div style="display:flex; justify-content:center; gap:10px;">
              <button class="btn btn-ghost" data-x>${t('close')}</button>
              <button class="btn btn-primary" id="btnCopyGeneratedCode" style="font-weight:700;">
                📋 Copy Code to Clipboard
              </button>
            </div>
          </div>
        `);
        m.querySelectorAll('[data-x]').forEach(el => el.onclick = m.close);
        m.querySelector('#btnCopyGeneratedCode').onclick = () => {
          navigator.clipboard.writeText(code);
          toast(`Secret Code ${code} copied to clipboard!`);
        };
      } catch (err) {
        toast(err.message, 1);
      }
    };
  }

  $('#codeFilterAll').onclick = () => {
    currentFilter = 'all';
    $('#codeFilterAll').classList.add('active');
    if ($('#codeFilterAvail')) $('#codeFilterAvail').classList.remove('active');
    $('#codeFilterUsed').classList.remove('active');
    renderCodesGrid();
  };
  if ($('#codeFilterAvail')) {
    $('#codeFilterAvail').onclick = () => {
      currentFilter = 'avail';
      $('#codeFilterAvail').classList.add('active');
      $('#codeFilterAll').classList.remove('active');
      $('#codeFilterUsed').classList.remove('active');
      renderCodesGrid();
    };
  }
  $('#codeFilterUsed').onclick = () => {
    currentFilter = 'used';
    $('#codeFilterUsed').classList.add('active');
    $('#codeFilterAll').classList.remove('active');
    if ($('#codeFilterAvail')) $('#codeFilterAvail').classList.remove('active');
    renderCodesGrid();
  };
  $('#codeSearchInp').oninput = renderCodesGrid;

  const editBankModal = () => formModal(
    'Configure Super Admin Bank Account (For Customer Subscriptions)',
    [
      ['bankName', t('bankName')],
      ['accName', t('accName')],
      ['accNumber', t('accNumber')],
      ['bankBranch', t('bankBranch')],
      ['bankNotes', t('bankNotes')]
    ],
    {
      bankName: b.bankName || 'Commercial Bank',
      accName: b.accName || 'H.A Aman Manthira Hapuarachchi',
      accNumber: b.accNumber || '8030194935',
      bankBranch: b.bankBranch || 'Gampaha',
      bankNotes: b.bankNotes || 'Please state store name and bill invoice ID as payment reference.'
    },
    async v => {
      await call('sub:saveBank', v);
      await refreshSub();
      vSubs();
    }
  );

  $('#btnBankCfg').onclick = editBankModal;
  $('#btnEditBank').onclick = editBankModal;
  $('#subsCopyBtn').onclick = () => {
    navigator.clipboard.writeText((b.accNumber || '8030194935').replace(/\s+/g, ''));
    toast(t('copied'));
  };

  $('#cfg').onclick = () => formModal(
    'License & Installation Settings',
    [
      ['subEnabled', 'Licensing Model', 'select', ['Monthly Subscription', 'One-Time Payment (Lifetime)']],
      ['installedOn', t('installDate'), 'date'],
      ['fee', t('feeLkr'), 'number'],
      ['dueDay', t('dueDayIn'), 'number']
    ],
    {
      subEnabled: s.subEnabled !== false ? 'Monthly Subscription' : 'One-Time Payment (Lifetime)',
      installedOn: s.installedOn || today(),
      fee: s.fee,
      dueDay: s.dueDay
    },
    async v => {
      const subEnabled = v.subEnabled === 'Monthly Subscription';
      await call('sub:save', { fee: +v.fee, dueDay: +v.dueDay, installedOn: v.installedOn, subEnabled });
      await refreshSub();
      vSubs();
    }
  );

  $('#pay').onclick = () => formModal(
    t('recTitle'),
    [
      ['period', t('period')],
      ['amount', t('amount'), 'number'],
      ['method', t('method'), 'select', ['Cash', 'Bank', 'Other']],
      ['note', t('note')]
    ],
    { period: s.period || today().slice(0, 7), amount: s.fee },
    async v => {
      await call('sub:pay', { ...v, amount: +v.amount });
      await refreshSub();
      vSubs();
    }
  );

  const goBackupsBtn = $('#btnGoBackups');
  if (goBackupsBtn) goBackupsBtn.onclick = () => go('backup');

  const btnSubsChangeShop = $('#btnSubsChangeShop');
  if (btnSubsChangeShop) btnSubsChangeShop.onclick = () => openShopProfileModal();
}

