/* ==========================================================================
   DYNAMIC REAL DATA SVG CHART GENERATOR
   ========================================================================== */
function renderDynamicWaveChart(days, width = 650, height = 210) {
  if (!days || !days.length) {
    return `<div class="muted small" style="text-align:center; padding:50px;">No sales recorded in the past 14 days</div>`;
  }

  const maxSales = Math.max(...days.map(d => +d.Total || 0), 100);
  const maxBills = Math.max(...days.map(d => +d.Bills || 0), 5);
  const padX = 20;
  const padY = 25;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;
  const step = plotW / (days.length - 1);

  // Compute exact coordinate points for Sales curve
  const salesPoints = days.map((d, i) => {
    const x = padX + i * step;
    const y = padY + plotH - ((+d.Total || 0) / maxSales) * plotH;
    return { x, y, val: +d.Total || 0, date: d.Day, label: d.Weekday.slice(0, 3) };
  });

  // Compute exact coordinate points for Bills curve
  const billsPoints = days.map((d, i) => {
    const x = padX + i * step;
    const y = padY + plotH - ((+d.Bills || 0) / maxBills) * (plotH * 0.75);
    return { x, y, val: +d.Bills || 0 };
  });

  function smoothPath(pts) {
    if (pts.length < 2) return '';
    let path = `M ${pts[0].x},${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const cx1 = p0.x + (p1.x - p0.x) / 2;
      const cy1 = p0.y;
      const cx2 = p0.x + (p1.x - p0.x) / 2;
      const cy2 = p1.y;
      path += ` C ${cx1},${cy1} ${cx2},${cy2} ${p1.x},${p1.y}`;
    }
    return path;
  }

  const salesLine = smoothPath(salesPoints);
  const salesArea = `${salesLine} L ${salesPoints[salesPoints.length - 1].x},${height} L ${salesPoints[0].x},${height} Z`;

  const billsLine = smoothPath(billsPoints);
  const billsArea = `${billsLine} L ${billsPoints[billsPoints.length - 1].x},${height} L ${billsPoints[0].x},${height} Z`;

  return `
    <svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" style="width:100%; height:100%;">
      <defs>
        <linearGradient id="dynSalesGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#5b52f9" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="#5b52f9" stop-opacity="0.0"/>
        </linearGradient>
        <linearGradient id="dynBillsGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#f43f72" stop-opacity="0.32"/>
          <stop offset="100%" stop-color="#f43f72" stop-opacity="0.0"/>
        </linearGradient>
      </defs>

      <!-- Background Grid lines -->
      <line x1="0" y1="${padY}" x2="${width}" y2="${padY}" stroke="rgba(140,160,190,0.12)" stroke-dasharray="4"/>
      <line x1="0" y1="${padY + plotH / 2}" x2="${width}" y2="${padY + plotH / 2}" stroke="rgba(140,160,190,0.12)" stroke-dasharray="4"/>
      <line x1="0" y1="${height - padY}" x2="${width}" y2="${height - padY}" stroke="rgba(140,160,190,0.12)"/>

      <!-- Area Fills -->
      <path d="${salesArea}" fill="url(#dynSalesGrad)"/>
      <path d="${billsArea}" fill="url(#dynBillsGrad)"/>

      <!-- Smooth Line Strokes -->
      <path d="${billsLine}" fill="none" stroke="#f43f72" stroke-width="2.5" stroke-linecap="round"/>
      <path d="${salesLine}" fill="none" stroke="#5b52f9" stroke-width="3.5" stroke-linecap="round"/>

      <!-- Dynamic Data Nodes with Native Tooltip -->
      ${salesPoints.map(p => `
        <circle cx="${p.x}" cy="${p.y}" r="4" fill="#ffffff" stroke="#5b52f9" stroke-width="2.5" class="chart-interactive-dot">
          <title>${p.date} (${p.label}): LKR ${p.val.toFixed(2)}</title>
        </circle>
      `).join('')}
    </svg>
  `;
}

/* ==========================================================================
   MULTI-INDUSTRY BUSINESS PROFILE SWITCHER MODAL (SUPER ADMIN)
   ========================================================================== */
async function openShopProfileModal() {
  await loadActiveShopProfile();
  const allTemplates = (typeof SHOP_TEMPLATES !== 'undefined' ? SHOP_TEMPLATES : {});
  let selectedType = currentShopType;

  const m = modal(`
    <div class="modal-header">
      <div>
        <h3 class="modal-title" style="margin:0; display:flex; align-items:center; gap:8px;">
          <span>🏪 Business Profile & Shop Type Customizer</span>
        </h3>
        <span class="muted small">Configure POS categories, item placeholders, receipt branding & catalog matching for any client's shop</span>
      </div>
      <button class="modal-close-x" data-x>✕</button>
    </div>

    <div style="margin-top:14px;">
      <p style="margin:0 0 12px; font-size:13px; color:var(--text-main); line-height:1.45;">
        Select the business type below. When switching from restaurant to retail (e.g. <b>Pet Food Shop, Grocery Store, Lovers/Gift Shop, Boutique</b>), <b>food matching and restaurant food photos are automatically disabled</b>.
      </p>

      <!-- Shop Profiles Grid -->
      <div class="shop-profile-grid" id="modalShopGrid">
        ${Object.values(allTemplates).map(tpl => `
          <div class="shop-profile-card ${tpl.id === selectedType ? 'active-selected' : ''}" data-type="${tpl.id}">
            <div class="shop-card-header">
              <div class="shop-card-icon">${tpl.icon}</div>
              <div style="flex:1;">
                <h4 class="shop-card-title">${esc(tpl.name)}</h4>
                <div style="display:flex; gap:6px; align-items:center; margin-top:2px;">
                  <span class="pill ${tpl.id === currentShopType ? 'ok' : 'info'}" style="font-size:9.5px; padding:1px 6px;">
                    ${tpl.id === currentShopType ? 'CURRENT ACTIVE' : tpl.shortName}
                  </span>
                  ${tpl.enableFoodAutoMatch 
                    ? '<span class="pill warn" style="font-size:9.5px; padding:1px 6px;">🍽️ Food Match ON</span>' 
                    : '<span class="pill muted" style="font-size:9.5px; padding:1px 6px;">🛍️ Retail Mode</span>'}
                </div>
              </div>
            </div>

            <p class="shop-card-desc">${esc(tpl.description)}</p>

            <div class="shop-card-chips">
              ${(tpl.categories || []).slice(0, 4).map(c => `
                <span class="pill" style="font-size:10px; background:var(--bg-input);">${esc(c)}</span>
              `).join('')}
              ${(tpl.categories || []).length > 4 ? `<span class="muted small" style="font-size:10px;">+${tpl.categories.length - 4} more</span>` : ''}
            </div>
          </div>
        `).join('')}
      </div>

      <!-- Customization Options -->
      <div style="background:var(--bg-input); border:1px solid var(--border-card); border-radius:12px; padding:14px; margin-top:14px; display:flex; flex-direction:column; gap:12px;">
        <label style="display:flex; align-items:flex-start; gap:10px; cursor:pointer;">
          <input type="checkbox" id="chkApplyBrandingPresets" checked style="width:18px; height:18px; margin-top:2px;">
          <div>
            <b style="font-size:13px; color:var(--text-main);">Update Store Branding & Receipt Header/Footer</b>
            <p style="margin:2px 0 0; font-size:11.5px; color:var(--text-dim);">
              Automatically adapts Store Name, Tagline, Receipt Header, and Footer with recommended presets for the selected shop.
            </p>
          </div>
        </label>

        <div style="display:flex; flex-direction:column; gap:4px; padding-top:8px; border-top:1px dashed var(--border-card);">
          <label style="font-size:12.5px; font-weight:700; color:var(--text-main);">Starter Inventory Items:</label>
          <select id="selItemsMode" style="padding:8px 12px; border-radius:8px; border:1px solid var(--border-card); background:var(--bg-card); font-size:13px;">
            <option value="none" selected>Keep current inventory items (Do not change items)</option>
            <option value="replace">⚠️ Replace active items with starter sample products for this shop (Clean setup)</option>
            <option value="append">➕ Append starter sample products to current inventory</option>
          </select>
          <small class="muted" style="font-size:11px;">
            For a new customer shop (e.g. Pet Food or Lovers Gift shop), loading starter items will instantly populate realistic products, prices, and barcodes.
          </small>
        </div>
      </div>

      <div class="modal-actions" style="margin-top:16px;">
        <button type="button" class="btn btn-ghost" data-x>${t('cancel')}</button>
        <button type="button" class="btn btn-primary" id="btnConfirmShopProfile" style="font-weight:800;">
          ✓ Apply Business Profile
        </button>
      </div>
    </div>
  `, true);

  // Profile Card selection handler
  const cards = m.querySelectorAll('.shop-profile-card');
  cards.forEach(card => {
    card.onclick = () => {
      cards.forEach(c => c.classList.remove('active-selected'));
      card.classList.add('active-selected');
      selectedType = card.dataset.type;
    };
  });

  m.querySelector('#btnConfirmShopProfile').onclick = async () => {
    const applyPresets = m.querySelector('#chkApplyBrandingPresets').checked;
    const itemsMode = m.querySelector('#selItemsMode').value;
    const btn = m.querySelector('#btnConfirmShopProfile');
    btn.disabled = true;
    btn.textContent = 'Applying...';

    try {
      await call('settings:setShopProfile', { shopType: selectedType, applyPresets });
      if (itemsMode !== 'none') {
        const loadRes = await call('settings:loadTemplateItems', { shopType: selectedType, mode: itemsMode });
        toast(`Loaded ${loadRes.count} starter items for ${allTemplates[selectedType]?.shortName || selectedType}!`);
      }
      await loadActiveShopProfile();
      try {
        cachedReceiptSettings = await call('settings:getReceipt');
        items = await call('items:list');
      } catch {}

      toast(`✓ Shop profile switched to ${allTemplates[selectedType]?.name || selectedType}!`);
      m.close();
      go(tab);
    } catch (err) {
      toast(err.message, 1);
      btn.disabled = false;
      btn.textContent = '✓ Apply Business Profile';
    }
  };
}

/* ==========================================================================
   VIEW 1: EXECUTIVE DASHBOARD (COMPREHENSIVE & DYNAMIC REAL DATA)
   ========================================================================== */
async function vDashboard() {
  const data = await call('dashboard:overview');
  const b = sub?.bankDetails || {};
  const currentDueDay = sub?.dueDay || 25;
  const curPeriod = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
  const isFreeMonth = sub?.freeMonth && curPeriod <= sub.freeMonth;
  const isSubActive = sub?.subEnabled !== false;

  const totalCatRevenue = data.categorySales?.reduce((s, c) => s + (+c.Total || 0), 0) || 1;
  const catColors = ['#1d4ed8', '#059669', '#d97706', '#0284c7', '#475467', '#dc2626'];

  const cashMethod = data.paymentMethods?.find(m => m.Method === 'Cash') || { Bills: 0, Total: 0 };
  const cardMethod = data.paymentMethods?.find(m => m.Method === 'Card') || { Bills: 0, Total: 0 };
  const totalPayMethodRevenue = (+cashMethod.Total || 0) + (+cardMethod.Total || 0) || 1;
  const cashShare = Math.round(((+cashMethod.Total || 0) / totalPayMethodRevenue) * 100);
  const cardShare = 100 - cashShare;

  $('#view').innerHTML = `
    <div class="dash-layout-grid">
      <!-- Business Profile & Shop Type Banner -->
      <div class="shop-profile-banner">
        <div class="shop-profile-info">
          <div class="shop-profile-icon">${currentShopProfile?.icon || '🏪'}</div>
          <div>
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <h4 style="margin:0; font-size:16px; font-weight:800; color:var(--text-main);">${esc(currentShopProfile?.name || 'Store Profile')}</h4>
              <span class="pill ok" style="font-size:10px; font-weight:800;">ACTIVE PROFILE</span>
              ${currentShopType === 'restaurant' 
                ? `<span class="pill warn" style="font-size:10px;">🍽️ Food Auto-Match ON</span>` 
                : `<span class="pill info" style="font-size:10px;">🛍️ Retail Mode (No Food Images)</span>`}
            </div>
            <p style="margin:4px 0 0; font-size:12px; color:var(--text-muted); line-height:1.4;">
              ${esc(currentShopProfile?.description || 'Multi-industry retail POS terminal')}
            </p>
          </div>
        </div>
        ${me.role === 'Super Admin' ? `
          <button class="btn btn-primary btn-sm" id="btnDashSwitchShop" style="font-weight:800; display:flex; align-items:center; gap:6px; border-radius:10px; padding:8px 16px;">
            <span>🔄 Switch Shop Kind</span>
          </button>
        ` : ''}
      </div>

      <!-- Row 1: Top 4 Executive KPI Cards -->
      <div class="top-stats-row">
        <!-- Card 1: Today's Revenue -->
        <div class="fin-stat-card">
          <div class="stat-text-col">
            <span class="stat-label-title">${t('currentBalance')}</span>
            <div class="stat-main-number coral">${fmt(data.todaySales)}</div>
            <span class="stat-trend-sub">${data.todayBills} ${t('bills')} · Disc: ${fmt(data.todayDiscount)}</span>
          </div>
          <div class="stat-sparkline-box">
            <svg viewBox="0 0 90 48">
              <path d="M 0,40 Q 20,38 35,28 T 65,15 T 90,8 L 90,48 L 0,48 Z" fill="rgba(244,63,114,0.15)"/>
              <path d="M 0,40 Q 20,38 35,28 T 65,15 T 90,8" fill="none" stroke="#f43f72" stroke-width="2.5"/>
            </svg>
          </div>
        </div>

        <!-- Card 2: Monthly Sales & Average Order Value -->
        <div class="fin-stat-card">
          <div class="stat-text-col">
            <span class="stat-label-title">${t('latestIncome')}</span>
            <div class="stat-main-number green">+ ${fmt(data.monthSales)}</div>
            <span class="stat-trend-sub">AOV: ${fmt(data.aov)} (${data.monthBills} bills)</span>
          </div>
          <div class="stat-sparkline-box">
            <svg viewBox="0 0 90 48">
              <path d="M 0,42 Q 25,40 45,22 T 70,18 T 90,6 L 90,48 L 0,48 Z" fill="rgba(16,185,129,0.15)"/>
              <path d="M 0,42 Q 25,40 45,22 T 70,18 T 90,6" fill="none" stroke="#10b981" stroke-width="2.5"/>
            </svg>
          </div>
        </div>

        <!-- Card 3: Inventory Valuation & Stock Units -->
        <div class="fin-stat-card">
          <div class="stat-text-col">
            <span class="stat-label-title">${t('inventoryValuation')}</span>
            <div class="stat-main-number purple">${fmt(data.totalValuation)}</div>
            <span class="stat-trend-sub">${data.totalUnits} units across ${data.totalItems} items</span>
          </div>
          <div class="stat-sparkline-box">
            <svg viewBox="0 0 90 48">
              <path d="M 0,38 Q 20,40 40,25 T 65,30 T 90,10 L 90,48 L 0,48 Z" fill="rgba(91,82,249,0.15)"/>
              <path d="M 0,38 Q 20,40 40,25 T 65,30 T 90,10" fill="none" stroke="#5b52f9" stroke-width="2.5"/>
            </svg>
          </div>
        </div>

        <!-- Card 4: Due Calendar Card or Lifetime License Status -->
        ${isSubActive ? `
        <div class="due-calendar-card">
          <div class="due-cal-header">
            <span>${new Date().toLocaleDateString(lang === 'si' ? 'si-LK' : 'en-US', { weekday: 'long' })}</span>
            <span class="muted">${t('dueTag')}</span>
          </div>
          <div style="font-size:10.5px; color:var(--text-muted); margin:4px 0 6px; display:flex; justify-content:space-between; align-items:center;">
            <span>📅 Installed: <b>${sub?.installedOn || '—'}</b></span>
            <span class="pill ${isFreeMonth ? 'ok' : 'info'}" style="font-size:9px; padding:1px 6px;">${isFreeMonth ? 'FREE MONTH' : 'ACTIVE'}</span>
          </div>
          <div class="due-cal-days">
            <div class="cal-day-cell"><span>22</span><span>Thu</span></div>
            <div class="cal-day-cell"><span>23</span><span>Fri</span></div>
            <div class="cal-day-cell"><span>24</span><span>Sat</span></div>
            <div class="cal-day-cell active-due"><span>${currentDueDay}</span><span>DUE</span></div>
            <div class="cal-day-cell"><span>26</span><span>Mon</span></div>
            <div class="cal-day-cell"><span>27</span><span>Tue</span></div>
            <div class="cal-day-cell"><span>28</span><span>Wed</span></div>
          </div>
        </div>
        ` : `
        <div class="due-calendar-card" style="border-left: 4px solid var(--accent-lime); justify-content: space-between;">
          <div class="due-cal-header">
            <span style="font-size:11.5px; text-transform:uppercase; font-weight:800; color:var(--text-muted); letter-spacing:0.5px;">License Status</span>
            <span class="pill ok" style="font-size:10px;">LIFETIME</span>
          </div>
          <div style="margin: 4px 0;">
            <div style="font-size:18px; font-weight:800; color:var(--text-main); letter-spacing:-0.4px;">One-Time Payment</div>
            <div style="font-size:11.5px; color:var(--text-muted); margin-top:2px;">Perpetual License · Full Access</div>
          </div>
          <div style="font-size:10.5px; color:var(--text-muted); display:flex; justify-content:space-between; align-items:center; padding-top:4px; border-top:1px dashed var(--border-card);">
            <span>📅 Installed: <b>${sub?.installedOn || '—'}</b></span>
            <span class="pill ok" style="font-size:9px; padding:1px 6px;">NO EXPIRY</span>
          </div>
        </div>
        `}
      </div>

      ${data.profitStats ? `
        <!-- Manager / Super Admin Profit & Cost Analytics Strip -->
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:14px;">
          <div class="fin-stat-card" style="border-left:4px solid #10b981; padding:14px 18px;">
            <div class="stat-text-col">
              <span class="stat-label-title">Today's Gross Profit</span>
              <div class="stat-main-number green" style="font-size:20px;">${fmt(data.profitStats.todayGrossProfit)}</div>
              <span class="stat-trend-sub">Margin: <b>${data.profitStats.todayMarginPct}%</b> (Sales − Cost)</span>
            </div>
          </div>
          <div class="fin-stat-card" style="border-left:4px solid #3b82f6; padding:14px 18px;">
            <div class="stat-text-col">
              <span class="stat-label-title">Monthly Gross Profit</span>
              <div class="stat-main-number" style="font-size:20px; color:#3b82f6;">${fmt(data.profitStats.monthGrossProfit)}</div>
              <span class="stat-trend-sub">Before petty cash expenses</span>
            </div>
          </div>
          <div class="fin-stat-card" style="border-left:4px solid #f59e0b; padding:14px 18px;">
            <div class="stat-text-col">
              <span class="stat-label-title">Monthly Petty Expenses</span>
              <div class="stat-main-number" style="font-size:20px; color:#d97706;">- ${fmt(data.profitStats.monthExpenses)}</div>
              <span class="stat-trend-sub">Cash drawer payouts this month</span>
            </div>
          </div>
          <div class="fin-stat-card" style="border-left:4px solid #1d4ed8; padding:14px 18px;">
            <div class="stat-text-col">
              <span class="stat-label-title">Monthly Net Profit</span>
              <div class="stat-main-number" style="font-size:20px; color:var(--brand);">${fmt(data.profitStats.monthNetProfit)}</div>
              <span class="stat-trend-sub">Net Margin: <b>${data.profitStats.monthMarginPct}%</b></span>
            </div>
          </div>
        </div>
      ` : ''}

      <!-- Row 2: ${isSubActive ? '3 Columns (Wave Chart + Bank Card + History)' : '2 Columns (Wave Chart + History)'} -->
      <div class="dash-middle-row" style="${isSubActive ? '' : 'grid-template-columns: 1.8fr 1.2fr;'}">
        <!-- 1. Revenue Real-Data Dynamic Waves Chart -->
        <div class="chart-panel-card">
          <div class="chart-panel-header">
            <div>
              <h3 class="chart-title">${t('revenueChartTitle')}</h3>
              <div class="chart-legends" style="margin-top:4px;">
                <span><span class="legend-dot sales"></span> ${t('salesLegend')}</span>
                <span><span class="legend-dot bills"></span> ${t('billsLegend')}</span>
              </div>
            </div>
            <span class="small muted" style="background:var(--bg-input); padding:4px 10px; border-radius:8px;">
              Live Database Stream · ${data.trendDays?.length || 14} Days
            </span>
          </div>

          <!-- Dynamic SVG Wave generated with exact SQL coordinates -->
          <div class="svg-wave-chart-wrap">
            ${renderDynamicWaveChart(data.trendDays)}
          </div>

          <!-- Real Dates on X-Axis -->
          <div style="display:flex; justify-content:space-between; font-size:11px; color:var(--text-dim); padding-top:4px;">
            ${data.trendDays?.slice(-7).map(d => `<span>${d.Day.slice(5)}</span>`).join('')}
          </div>
        </div>

        ${isSubActive ? `
        <!-- 2. Super Admin Bank Card ("My Cards" from screenshot) -->
        <div class="bank-showcase-panel">
          <div class="panel-header-row">
            <h3 class="panel-heading">${t('myCardsTitle')}</h3>
            <button class="btn btn-sm btn-ghost" id="dashViewBankBtn">Details</button>
          </div>

          <!-- Bank Card -->
          <div class="superadmin-credit-card">
            <div class="card-hologram-shine"></div>
            <div class="card-top-row">
              <span class="card-brand-label">SUPER ADMIN / VENDOR</span>
              <span class="card-subscription-tag">${t('dueTag')}</span>
            </div>
            <div class="card-number-row">
              <span id="dashCardAccNo">${esc(b.accNumber || '8030194935')}</span>
              <button type="button" class="btn-card-copy" id="dashCardCopyBtn">
                <svg viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                <span>${t('copy')}</span>
              </button>
            </div>
            <div class="card-bottom-row" style="align-items:flex-end; gap:12px; padding-top:8px; border-top:1px solid rgba(255,255,255,0.12);">
              <div style="min-width:0;">
                <div style="font-size:9.5px; opacity:0.7; letter-spacing:0.5px; text-transform:uppercase;">Account Name</div>
                <div class="card-holder-name" style="font-size:12.5px; font-weight:700;">${esc(b.accName || 'H.A Aman Manthira Hapuarachchi')}</div>
              </div>
              <div style="text-align:right; flex-shrink:0;">
                <div style="font-size:9.5px; opacity:0.7; letter-spacing:0.5px; text-transform:uppercase;">Bank &amp; Branch</div>
                <div style="font-size:12px;"><b>${esc(b.bankName || 'Commercial Bank')}</b> · <span>${esc(b.bankBranch || 'Gampaha')}</span></div>
              </div>
            </div>
          </div>

          <!-- Activation / Renewal Code Section -->
          <div class="dash-code-box ${isFreeMonth ? 'free-month-box' : sub?.state === 'warning' ? 'warn-box' : sub?.state === 'locked' ? 'lock-box' : ''}">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
              <div style="display:flex; align-items:center; gap:6px;">
                <span style="font-size:14px;">${isFreeMonth ? '🎉' : '🔑'}</span>
                <b style="font-size:12px; font-weight:700;">${isFreeMonth ? t('freeInstallMonth') : t('enterCode')}</b>
              </div>
              <span class="pill ${isFreeMonth ? 'ok' : sub?.state === 'warning' ? 'warn' : sub?.state === 'locked' ? 'bad' : 'ok'}" style="font-size:9.5px; padding:1px 6px;">
                ${isFreeMonth ? 'FREE PERIOD' : sub?.state === 'warning' ? 'PAYMENT DUE' : sub?.state === 'locked' ? 'LOCKED' : 'ACTIVE'}
              </span>
            </div>
            <p class="small muted" style="margin:0 0 10px; font-size:11px; line-height:1.4;">
              ${isFreeMonth 
                ? `System installed on <b>${sub.installedOn}</b>. This installation month (${sub.freeMonth}) is completely free — no codes or payments required! First monthly subscription begins on <b>${sub.nextDue || 'next month'}</b>.`
                : sub?.state === 'warning'
                ? `Pay fee (${fmt(sub.fee)}) to the bank above, then enter the code from your vendor to clear warning.`
                : `Enter vendor activation code after monthly transfer to extend subscription and keep terminal active.`}
            </p>
            <form id="dashActivationForm" style="display:flex; flex-direction:column; gap:4px;">
              <div style="display:flex; gap:6px;">
                <input 
                  id="dashCodeInput" 
                  class="dash-code-inp" 
                  placeholder="${isFreeMonth ? 'Optional 10-key code' : '10-KEY CODE'}" 
                  maxlength="10" 
                  autocomplete="off"
                  style="text-transform:uppercase; letter-spacing:1px; font-family:monospace; font-weight:700;"
                  ${isFreeMonth ? '' : 'required'}
                >
                <button type="submit" class="btn btn-primary btn-sm" id="dashCodeSubmitBtn" disabled style="white-space:nowrap; padding:0 12px; font-weight:700;">
                  ${t('activateCode')}
                </button>
              </div>
              <div id="dashCodeCount" style="font-size:10px; color:var(--text-dim); text-align:right;">0 / 10 keys</div>
            </form>
          </div>
        </div>
        ` : ''}

        <!-- 3. History / Recent Transactions Column with Payment Badges -->
        <div class="history-panel-card">
          <div class="panel-header-row">
            <h3 class="panel-heading">${t('historyTitle')}</h3>
            <span class="small muted">${t('today')}</span>
          </div>

          <input class="history-search-input" id="histSearch" placeholder="Search invoices…">

          ${isSubActive ? `
          <!-- Upcoming Subscription Payment Notice on 25th -->
          <div style="background:var(--brand-light); border-radius:12px; padding:10px 12px; display:flex; flex-direction:column; gap:2px;">
            <span style="font-size:10.5px; font-weight:800; color:var(--brand); text-transform:uppercase;">${t('upcomingPayments')}</span>
            <b style="font-size:12px; color:var(--text-main);">${t('softwareSubDue')}</b>
          </div>
          ` : ''}

          <div class="history-list-stream" id="histStream">
            ${data.recentSales.length ? data.recentSales.map(s => `
              <div class="history-item-row">
                <div>
                  <h5 class="history-item-title">${esc(s.InvoiceNo)}</h5>
                  <p class="history-item-time">${esc(s.Cashier)} · ${new Date(s.CreatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                </div>
                <div style="text-align:right;">
                  <span class="pill ${s.PaymentMethod === 'Card' ? 'info' : 'ok'}" style="font-size:9.5px; padding:1px 6px;">${esc(s.PaymentMethod || 'Cash')}</span>
                  <div class="history-amount-badge">+${fmt(s.Total).replace('LKR ', '')}</div>
                </div>
              </div>
            `).join('') : `<div class="muted small" style="text-align:center; padding:20px;">${t('noData')}</div>`}
          </div>
        </div>
      </div>

      <!-- Row 3: Category Breakdown & Payment Methods (Cash vs Card) -->
      <div class="dash-bottom-row" style="grid-template-columns: 1.2fr 1fr;">
        <!-- Category Sales Multi-color Breakdown -->
        <div class="panel-card" style="display:flex; flex-direction:column; gap:14px;">
          <div class="panel-header-row">
            <h3 class="panel-heading">${t('categorySales')}</h3>
            <span class="small muted">${data.categorySales?.length || 0} Categories</span>
          </div>

          ${data.categorySales?.length ? `
            <div style="display:flex; flex-direction:column; gap:12px;">
              <!-- Multi-color Progress Strip -->
              <div style="display:flex; height:12px; border-radius:99px; overflow:hidden; background:var(--bg-input);">
                ${data.categorySales.map((c, i) => {
                  const pct = Math.max(2, Math.round(((+c.Total || 0) / totalCatRevenue) * 100));
                  return `<div style="width:${pct}%; background:${catColors[i % catColors.length]};" title="${c.Category}: ${pct}% (${fmt(c.Total)})"></div>`;
                }).join('')}
              </div>

              <!-- Category Grid -->
              <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap:10px;">
                ${data.categorySales.map((c, i) => {
                  const pct = Math.round(((+c.Total || 0) / totalCatRevenue) * 100);
                  return `
                    <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 12px; background:var(--bg-input); border-radius:10px;">
                      <div style="display:flex; align-items:center; gap:8px;">
                        <span style="width:8px; height:8px; border-radius:50%; background:${catColors[i % catColors.length]}; flex-shrink:0;"></span>
                        <b style="font-size:12.5px;">${esc(c.Category)}</b>
                      </div>
                      <div style="text-align:right;">
                        <b style="font-size:12px; color:var(--brand);">${fmt(c.Total)}</b>
                        <span class="muted small" style="display:block;">${pct}% (${c.Qty} items)</span>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          ` : `<div class="muted small" style="text-align:center; padding:20px;">No category sales records in past 30 days</div>`}
        </div>

        <!-- Cash vs Card Payment Split -->
        <div class="panel-card" style="display:flex; flex-direction:column; gap:14px;">
          <div class="panel-header-row">
            <h3 class="panel-heading">${t('paymentBreakdown')}</h3>
          </div>

          <div style="display:flex; gap:12px;">
            <div style="flex:1; padding:14px; background:var(--bg-input); border-radius:14px; border:1px solid var(--border-card);">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <b style="font-size:12px; color:var(--accent-lime);">💵 CASH</b>
                <span class="pill ok" style="font-size:10px;">${cashShare}%</span>
              </div>
              <div style="font-size:18px; font-weight:800; margin:6px 0;">${fmt(cashMethod.Total)}</div>
              <small class="muted">${cashMethod.Bills} transactions</small>
            </div>

            <div style="flex:1; padding:14px; background:var(--bg-input); border-radius:14px; border:1px solid var(--border-card);">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <b style="font-size:12px; color:var(--brand);">💳 CARD</b>
                <span class="pill info" style="font-size:10px;">${cardShare}%</span>
              </div>
              <div style="font-size:18px; font-weight:800; margin:6px 0;">${fmt(cardMethod.Total)}</div>
              <small class="muted">${cardMethod.Bills} transactions</small>
            </div>
          </div>

          <!-- Staff Performance Leaderboard -->
          <div style="display:flex; flex-direction:column; gap:8px;">
            <b style="font-size:12.5px; color:var(--text-muted);">${t('staffLeaderboard')}</b>
            ${data.cashiers?.length ? data.cashiers.map(c => `
              <div style="display:flex; justify-content:space-between; align-items:center; padding:6px 10px; background:var(--bg-input); border-radius:8px; font-size:12px;">
                <span>${esc(c.Cashier)}</span>
                <b>${fmt(c.Total)} <span class="muted small">(${c.Bills} bills)</span></b>
              </div>
            `).join('') : '<div class="muted small">No staff sales yet</div>'}
          </div>
        </div>
      </div>

      ${me && me.role === A ? `
      <!-- Super Admin Birthday Surprise & 3 PM Banner Preview -->
      <div class="panel-card" style="display:flex; flex-direction:column; gap:14px; border-left:4px solid #f43f5e;">
        <div class="panel-header-row" style="flex-wrap:wrap; gap:10px;">
          <div>
            <h3 class="panel-heading" style="display:flex; align-items:center; gap:8px;">
              <span>🎂 Staff Birthday Experience Preview</span>
              <span class="pill info" style="font-size:10px;">Super Admin</span>
            </h3>
            <p class="small muted" style="margin:2px 0 0;">Preview the animated login birthday surprise and the 3:00 PM afternoon cake message shown over all tabs.</p>
          </div>
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <input type="text" id="dashBdayNameInp" value="${esc(me.fullName || 'Dilini')}" placeholder="Test staff name..." style="width:160px; padding:7px 10px; font-size:12.5px;">
            <select id="dashBdayGenderSel" style="width:155px; padding:7px 10px; font-size:12.5px;">
              <option value="Female">Birthday Girl</option>
              <option value="Male">Birthday Boy</option>
            </select>
            <button type="button" class="btn btn-sm btn-primary" id="dashBdayPreviewModalBtn">🎉 Preview Login Wish</button>
            <button type="button" class="btn btn-sm btn-outline" id="dashBdayPreviewBannerBtn">🍰 Show 3 PM Banner</button>
          </div>
        </div>

        <div id="dashBdayInlinePreview" style="display:flex; align-items:center; gap:10px; padding:10px 14px; border-radius:10px; background:linear-gradient(135deg, rgba(244,63,94,0.08) 0%, rgba(245,158,11,0.08) 100%); border:1px dashed rgba(244,63,94,0.35); font-size:13px; color:var(--text-main);">
          <span style="font-size:18px;">🎂</span>
          <span id="dashBdayInlineText">Hi <b>Birthday Girl ${esc((me.fullName || 'Dilini').split(/\s+/)[0])}</b>! Did you cut the cake yet? 🍰 Hope your afternoon is super sweet!</span>
        </div>
      </div>
      ` : ''}
    </div>
  `;

  // Attach Dashboard events (guarded when subscription is off)
  const bdayNameInp = $('#dashBdayNameInp');
  const bdayGenSel = $('#dashBdayGenderSel');
  const bdayInlineTxt = $('#dashBdayInlineText');
  const getPreviewUser = () => ({
    id: me?.id || 0,
    fullName: (bdayNameInp?.value || me?.fullName || 'Friend').trim(),
    username: me?.username || 'staff',
    gender: bdayGenSel?.value || 'Female'
  });
  const syncInlineBdayPreview = () => {
    if (!bdayInlineTxt) return;
    const pu = getPreviewUser();
    const fn = esc(pu.fullName.split(/\s+/)[0] || 'Friend');
    const title = pu.gender === 'Male' ? 'Birthday Boy' : 'Birthday Girl';
    bdayInlineTxt.innerHTML = `Hi <b>${title} ${fn}</b>! Did you cut the cake yet? 🍰 Hope your afternoon is super sweet!`;
  };
  if (bdayNameInp) bdayNameInp.oninput = syncInlineBdayPreview;
  if (bdayGenSel) bdayGenSel.onchange = syncInlineBdayPreview;
  const bdayModalBtn = $('#dashBdayPreviewModalBtn');
  if (bdayModalBtn) bdayModalBtn.onclick = () => showBirthdaySurpriseModal(getPreviewUser());
  const bdayBannerBtn = $('#dashBdayPreviewBannerBtn');
  if (bdayBannerBtn) bdayBannerBtn.onclick = () => renderAfternoonBirthdayBanner(getPreviewUser(), true);

  const dashBankBtn = $('#dashViewBankBtn');
  if (dashBankBtn) dashBankBtn.onclick = showBankModal;
  const dashCopyBtn = $('#dashCardCopyBtn');
  if (dashCopyBtn) {
    dashCopyBtn.onclick = () => {
      navigator.clipboard.writeText((b.accNumber || '8030194935').replace(/\s+/g, ''));
      toast(t('copied'));
    };
  }

  const dashCodeForm = $('#dashActivationForm');
  if (dashCodeForm) {
    const dInp = $('#dashCodeInput');
    const dBtn = $('#dashCodeSubmitBtn');
    const dCnt = $('#dashCodeCount');
    if (dInp) {
      dInp.oninput = () => {
        const raw = dInp.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
        dInp.value = raw;
        if (dCnt) dCnt.textContent = `${raw.length} / 10 keys`;
        if (raw.length === 10) {
          dBtn.disabled = false;
          if (dCnt) dCnt.style.color = 'var(--accent-lime)';
        } else {
          dBtn.disabled = true;
          if (dCnt) dCnt.style.color = 'var(--text-dim)';
        }
      };
    }
    dashCodeForm.onsubmit = async e => {
      e.preventDefault();
      const code = (dInp.value || '').trim();
      if (code.length !== 10) {
        toast('Please enter all 10 characters before submitting.', 1);
        return;
      }
      dBtn.disabled = true;
      dBtn.textContent = 'Verifying…';
      try {
        const res = await call('sub:redeemCode', { code });
        toast(t('codeSuccess', { p: res.period }));
        dInp.value = '';
        await refreshSub();
        vDashboard();
      } catch (err) {
        toast(err.message, 1);
        dBtn.disabled = (dInp.value || '').length !== 10;
        dBtn.textContent = t('activateCode');
        if (err.message.includes('TERMINAL SECURITY LOCKOUT') || err.message.includes('permanently locked')) {
          boot();
        }
      }
    };
  }

  $('#histSearch').oninput = e => {
    const q = e.target.value.toLowerCase();
    const rows = data.recentSales.filter(s => (s.InvoiceNo + s.Cashier).toLowerCase().includes(q));
    $('#histStream').innerHTML = rows.map(s => `
      <div class="history-item-row">
        <div>
          <h5 class="history-item-title">${esc(s.InvoiceNo)}</h5>
          <p class="history-item-time">${esc(s.Cashier)} · ${new Date(s.CreatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
        </div>
        <div style="text-align:right;">
          <span class="pill ${s.PaymentMethod === 'Card' ? 'info' : 'ok'}" style="font-size:9.5px; padding:1px 6px;">${esc(s.PaymentMethod || 'Cash')}</span>
          <div class="history-amount-badge">+${fmt(s.Total).replace('LKR ', '')}</div>
        </div>
      </div>
    `).join('') || `<div class="muted small" style="text-align:center; padding:16px;">${t('noData')}</div>`;
  };

  const btnDashSwitchShop = $('#btnDashSwitchShop');
  if (btnDashSwitchShop) btnDashSwitchShop.onclick = () => openShopProfileModal();
}

