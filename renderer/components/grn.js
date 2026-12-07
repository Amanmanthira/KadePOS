/* ==========================================================================
   VIEW 4: GRN RECEIVING (GOODS RECEIVED NOTE) & SUPPLIER RETURNS
   ========================================================================== */
let grnSubTab = 'inward'; // 'inward' | 'returns'

async function vGrn() {
  const [grns, supplierReturns] = await Promise.all([
    call('grn:list'),
    call('supplierReturns:list')
  ]);

  const totalReceived = grns.reduce((s, g) => s + Number(g.TotalCost || 0), 0);
  const totalReturned = supplierReturns.reduce((s, r) => s + Number(r.TotalAmount || 0), 0);
  const totalReturnedUnits = supplierReturns.reduce((s, r) => s + Number(r.TotalQty || 0), 0);

  $('#view').innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; flex-wrap:wrap; gap:12px;">
      <div>
        <h2 style="margin:0; font-size:22px; font-weight:800; display:flex; align-items:center; gap:8px;">
          <span>📦 Procurement & Supplier Hub</span>
        </h2>
        <span class="muted small">Goods Inward Receipts (GRN) & Return to Vendor (Supplier Debit Notes)</span>
      </div>

      <!-- Segmented Sub-Tab Switcher -->
      <div class="theme-switch-pill" style="height:36px; padding:3px; background:var(--bg-input);">
        <button type="button" class="theme-switch-btn ${grnSubTab === 'inward' ? 'active' : ''}" id="tabGrnInward" style="font-weight:700; padding:0 14px; font-size:12px;">
          📦 Goods Received (${grns.length})
        </button>
        <button type="button" class="theme-switch-btn ${grnSubTab === 'returns' ? 'active' : ''}" id="tabGrnReturns" style="font-weight:700; padding:0 14px; font-size:12px;">
          ↩️ Supplier Returns (${supplierReturns.length})
        </button>
      </div>

      <div style="display:flex; gap:10px;">
        <input id="procSearch" placeholder="${grnSubTab === 'inward' ? 'Search supplier or GRN #…' : 'Search supplier or Return #…'}" style="width:230px;">
        ${grnSubTab === 'inward' 
          ? `<button class="btn btn-primary" id="btnNewGrn">${t('newGrn')}</button>` 
          : `<button class="btn btn-danger" id="btnNewSupplierReturn" style="font-weight:700;">+ New Supplier Return</button>`}
      </div>
    </div>

    <!-- Stats Row -->
    <div class="top-stats-row" style="margin-bottom:20px;">
      ${grnSubTab === 'inward' ? `
        <div class="fin-stat-card">
          <div class="stat-text-col">
            <span class="stat-label-title">Total GRN Receipts</span>
            <div class="stat-main-number purple">${grns.length}</div>
            <span class="stat-trend-sub">Completed inward shipments</span>
          </div>
        </div>
        <div class="fin-stat-card">
          <div class="stat-text-col">
            <span class="stat-label-title">Total Purchases Value</span>
            <div class="stat-main-number green">${fmt(totalReceived)}</div>
            <span class="stat-trend-sub">Inventory purchases recorded</span>
          </div>
        </div>
      ` : `
        <div class="fin-stat-card">
          <div class="stat-text-col">
            <span class="stat-label-title">Total Return Notes</span>
            <div class="stat-main-number purple">${supplierReturns.length}</div>
            <span class="stat-trend-sub">Processed vendor debit notes</span>
          </div>
        </div>
        <div class="fin-stat-card">
          <div class="stat-text-col">
            <span class="stat-label-title">Total Return Value (Debit)</span>
            <div class="stat-main-number red" style="color:var(--bad);">${fmt(totalReturned)}</div>
            <span class="stat-trend-sub">Vendor refund & credit total</span>
          </div>
        </div>
        <div class="fin-stat-card">
          <div class="stat-text-col">
            <span class="stat-label-title">Total Returned Stock</span>
            <div class="stat-main-number brand">${Number.isInteger(totalReturnedUnits) ? totalReturnedUnits : totalReturnedUnits.toFixed(2)} units</div>
            <span class="stat-trend-sub">Deducted from active inventory</span>
          </div>
        </div>
      `}
    </div>

    <div class="table-card" id="procTbl"></div>
  `;

  const drawTable = () => {
    const q = ($('#procSearch')?.value || '').toLowerCase();

    if (grnSubTab === 'inward') {
      const rows = grns.filter(g => (g.GrnNo + g.Supplier + (g.InvoiceRef || '')).toLowerCase().includes(q));
      $('#procTbl').innerHTML = `
        <table>
          <thead>
            <tr>
              <th>${t('grnNo')}</th>
              <th>${t('supplier')}</th>
              <th>${t('invoiceRef')}</th>
              <th>${t('totalCost')}</th>
              <th>${t('itemsCount')}</th>
              <th>${t('receivedBy')}</th>
              <th>${t('createdAt')}</th>
              <th style="text-align:right;">Action</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(g => `
              <tr>
                <td><b>${esc(g.GrnNo)}</b></td>
                <td><span class="pill info">${esc(g.Supplier)}</span></td>
                <td><code class="muted">${esc(g.InvoiceRef || '—')}</code></td>
                <td><b>${fmt(g.TotalCost)}</b></td>
                <td>${g.ItemCount} items (${g.TotalQty} units)</td>
                <td><small class="muted">${esc(g.ReceivedBy)}</small></td>
                <td><small class="muted">${fd(g.CreatedAt)}</small></td>
                <td style="text-align:right;">
                  <button class="btn btn-sm btn-ghost" data-view-grn="${g.Id}">${t('viewGrn')}</button>
                </td>
              </tr>
            `).join('') || `<tr><td colspan="8" class="muted" style="text-align:center; padding:30px;">${t('noData')}</td></tr>`}
          </tbody>
        </table>
      `;
    } else {
      const rows = supplierReturns.filter(r => (r.ReturnNo + r.Supplier + (r.GrnRef || '') + (r.Reason || '')).toLowerCase().includes(q));
      $('#procTbl').innerHTML = `
        <table>
          <thead>
            <tr>
              <th>Return Note #</th>
              <th>Supplier</th>
              <th>GRN Ref</th>
              <th>Return Reason</th>
              <th>Total Credit Value</th>
              <th>Items Returned</th>
              <th>Returned By</th>
              <th>Date & Time</th>
              <th style="text-align:right;">Action</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(r => `
              <tr>
                <td><b style="color:var(--bad);">${esc(r.ReturnNo)}</b></td>
                <td><span class="pill info">${esc(r.Supplier)}</span></td>
                <td><code class="muted">${esc(r.GrnRef || '—')}</code></td>
                <td><span class="pill warn">${esc(r.Reason || 'General Return')}</span></td>
                <td><b style="color:var(--bad);">${fmt(r.TotalAmount)}</b></td>
                <td>${r.ItemCount} items (${r.TotalQty} units)</td>
                <td><small class="muted">${esc(r.ReturnedBy)}</small></td>
                <td><small class="muted">${fd(r.CreatedAt)}</small></td>
                <td style="text-align:right;">
                  <button class="btn btn-sm btn-ghost" data-view-return="${r.Id}">View & Print Voucher</button>
                </td>
              </tr>
            `).join('') || `<tr><td colspan="9" class="muted" style="text-align:center; padding:30px;">No supplier returns recorded yet. Click "+ New Supplier Return" to return damaged/expired stock.</td></tr>`}
          </tbody>
        </table>
      `;
    }
  };

  drawTable();

  $('#tabGrnInward').onclick = () => { grnSubTab = 'inward'; vGrn(); };
  $('#tabGrnReturns').onclick = () => { grnSubTab = 'returns'; vGrn(); };
  $('#procSearch').oninput = drawTable;

  const btnGrn = $('#btnNewGrn');
  if (btnGrn) btnGrn.onclick = () => showNewGrnModal();

  const btnRet = $('#btnNewSupplierReturn');
  if (btnRet) btnRet.onclick = () => showNewSupplierReturnModal();

  $('#procTbl').onclick = async e => {
    const grnBtn = e.target.closest('[data-view-grn]');
    if (grnBtn) return showGrnDetailsModal(+grnBtn.dataset.viewGrn);

    const retBtn = e.target.closest('[data-view-return]');
    if (retBtn) return showSupplierReturnModal(+retBtn.dataset.viewReturn);
  };
}

async function showGrnDetailsModal(grnId) {
  try {
    const { grn, items } = await call('grn:get', { id: grnId });
    modal(`
      <div class="modal-header">
        <div>
          <h3 class="modal-title">${esc(grn.GrnNo)}</h3>
          <small class="muted">${esc(grn.Supplier)} · ${fd(grn.CreatedAt)}</small>
        </div>
        <button class="modal-close-x" data-x>✕</button>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; font-size:12.5px; margin: 10px 0;">
        <div><b>${t('supplier')}:</b> ${esc(grn.Supplier)}</div>
        <div><b>${t('invoiceRef')}:</b> ${esc(grn.InvoiceRef || '—')}</div>
        <div><b>${t('receivedBy')}:</b> ${esc(grn.ReceivedBy)}</div>
        <div><b>${t('totalCost')}:</b> <span style="color:var(--brand); font-weight:800;">${fmt(grn.TotalCost)}</span></div>
        ${grn.Notes ? `<div style="grid-column:1/-1;"><b>${t('notes')}:</b> ${esc(grn.Notes)}</div>` : ''}
      </div>

      <table style="width:100%; border:1px solid var(--border-card); border-radius:12px; margin-top:8px;">
        <thead>
          <tr>
            <th>${t('item')}</th>
            <th>Qty</th>
            <th>${t('unitCost')}</th>
            <th>${t('batchNo')}</th>
            <th>${t('expiryDate')}</th>
            <th style="text-align:right;">Total</th>
          </tr>
        </thead>
        <tbody>
          ${items.map(it => `
            <tr>
              <td><b>${esc(it.ItemName)}</b></td>
              <td>${Number.isInteger(+it.Qty) ? it.Qty : (+it.Qty).toFixed(3)} ${esc(it.Unit || 'pcs')}</td>
              <td>${fmt(it.UnitCost)}</td>
              <td><code>${esc(it.BatchNo || '—')}</code></td>
              <td><small>${esc(it.ExpiryDate || '—')}</small></td>
              <td style="text-align:right;"><b>${fmt(it.LineTotal)}</b></td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div class="modal-actions" style="margin-top:16px;">
        <button class="btn btn-ghost" data-x>${t('close')}</button>
        <button class="btn btn-primary" onclick="window.print()">${t('print')}</button>
      </div>
    `, true).querySelectorAll('[data-x]').forEach(el => el.onclick = () => el.closest('.modal-backdrop').remove());
  } catch (err) {
    toast(err.message, 1);
  }
}

async function showNewGrnModal() {
  const catalog = await call('items:list');
  if (!catalog.length) return toast('Please add products to inventory before receiving GRN', 1);

  const categories = ['All', ...new Set(catalog.map(c => c.Category).filter(Boolean))];
  const pad = n => String(n).padStart(2, '0');
  const d = new Date();
  const defaultGrnNo = `GRN-${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}-${Math.floor(100 + Math.random()*900)}`;

  let rows = [];

  const m = modal(`
    <div class="modal-header">
      <div>
        <h3 class="modal-title" style="font-size:20px;">${t('newGrn')}</h3>
        <small class="muted">Receive stock using Barcode Scanner or Product Search across all categories</small>
      </div>
      <button class="modal-close-x" data-x>✕</button>
    </div>

    <form id="grnForm" class="auth-form" style="gap:16px;">
      <!-- Top GRN Details (Spacious 2x2 Grid) -->
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">
        <label class="field-wrap">
          <span class="field-label" style="font-weight:700;">${t('grnNo')} *</span>
          <input name="grnNo" value="${defaultGrnNo}" required style="height:42px; font-size:14px; font-weight:700; font-family:monospace;">
        </label>
        <label class="field-wrap">
          <span class="field-label" style="font-weight:700;">${t('supplier')} *</span>
          <input name="supplier" placeholder="e.g. Ceylon Cold Stores / Elephant House / Distributor" required style="height:42px; font-size:14px;">
        </label>
        <label class="field-wrap">
          <span class="field-label" style="font-weight:700;">${t('invoiceRef')}</span>
          <input name="invoiceRef" placeholder="e.g. INV-99201" style="height:42px; font-size:14px;">
        </label>
        <label class="field-wrap">
          <span class="field-label" style="font-weight:700;">${t('notes')}</span>
          <input name="notes" placeholder="Delivery notes / Vehicle No / Batch info" style="height:42px; font-size:14px;">
        </label>
      </div>

      <!-- Barcode Scanner & Searchable Product Selector -->
      <div style="background:var(--bg-input); padding:14px 16px; border-radius:14px; border:1.5px solid var(--border-card); display:flex; flex-direction:column; gap:10px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <b style="font-size:13.5px; display:flex; align-items:center; gap:6px;">
            <span>🔍 Scan Barcode or Search Products</span>
            <span class="pill ok" style="font-size:10.5px;">📷 Barcode Scanner Ready</span>
          </b>
          <span class="muted small">Scan barcode &amp; press <b>Enter ↵</b> to add or increment qty</span>
        </div>
        <div class="grn-product-search-box" style="display:flex; gap:10px; align-items:center;">
          <select id="grnCatFilter" style="width:190px; height:42px; padding:8px 12px; font-weight:700; font-size:13.5px;">
            ${categories.map(c => `<option value="${esc(c)}">${c === 'All' ? t('allCategories') : esc(c)}</option>`).join('')}
          </select>
          <div style="position:relative; flex:1;">
            <input id="grnItemSearch" placeholder="Scan barcode or type product name to add…" autocomplete="off" autofocus style="width:100%; height:42px; padding:10px 14px; font-size:14px; font-weight:600;">
            <div id="grnSuggestList" class="grn-suggest-dropdown hide"></div>
          </div>
        </div>
      </div>

      <!-- Spacious Inward Items Table -->
      <div style="overflow-x:auto; max-height:320px; border:1px solid var(--border-card); border-radius:14px; background:var(--bg-card);">
        <table style="width:100%; font-size:13px; border-collapse:collapse;">
          <thead>
            <tr style="background:var(--bg-input); text-align:left; position:sticky; top:0; z-index:2;">
              <th style="padding:11px 12px; min-width:210px;">Item &amp; Category</th>
              <th style="padding:11px 8px; text-align:center; width:95px;">Current</th>
              <th style="padding:11px 8px; width:100px; text-align:center;">Inward Qty</th>
              <th style="padding:11px 8px; width:115px;">Cost Price</th>
              <th style="padding:11px 8px; width:115px;">Selling Price</th>
              <th style="padding:11px 8px; width:120px;">Batch #</th>
              <th style="padding:11px 8px; width:140px;">Expiry Date</th>
              <th style="padding:11px 10px; text-align:right; width:120px;">Line Total</th>
              <th style="padding:11px 8px; width:40px;"></th>
            </tr>
          </thead>
          <tbody id="grnTbody"></tbody>
        </table>
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; padding:14px 18px; background:var(--bg-input); border-radius:12px; border:1px solid var(--border-card);">
        <div>
          <span style="font-weight:800; font-size:14px;">${t('totalCost')}:</span>
          <span class="muted small" id="grnItemsSummary" style="margin-left:8px;">0 items</span>
        </div>
        <b id="grnTotalCost" style="font-size:22px; color:var(--brand); font-family:monospace;">LKR 0.00</b>
      </div>

      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" data-x>${t('cancel')}</button>
        <button type="submit" class="btn btn-primary" style="font-weight:800; padding:10px 22px; font-size:14px;">✓ ${t('saveGrn')}</button>
      </div>
    </form>
  `, true);

  const modalCard = m.querySelector('.modal-card');
  if (modalCard) modalCard.classList.add('modal-xl');

  const updateTotalBar = () => {
    const tot = rows.reduce((s, r) => s + (Number(r.qty) || 0) * (Number(r.unitCost) || 0), 0);
    m.querySelector('#grnTotalCost').textContent = fmt(tot);
    const sumEl = m.querySelector('#grnItemsSummary');
    if (sumEl) sumEl.textContent = `${rows.length} item line(s)`;
  };

  const renderRows = () => {
    const tbody = m.querySelector('#grnTbody');
    if (!tbody) return;

    tbody.innerHTML = rows.map((r, i) => `
      <tr style="border-bottom:1px solid var(--border-card);" data-row-idx="${i}">
        <td style="padding:10px 12px;">
          <b style="font-size:13.5px;">${esc(r.name)}</b>
          <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">
            ${esc(r.category || 'General')}${r.barcode ? ` · <code>${esc(r.barcode)}</code>` : ''}
          </div>
        </td>
        <td style="padding:10px 8px; text-align:center; color:var(--text-muted); font-size:12px; font-weight:700;">
          ${Number.isInteger(+r.currentStock) ? r.currentStock : (+r.currentStock).toFixed(3)} ${esc(r.unit || 'pcs')}
        </td>
        <td style="padding:10px 8px;">
          <input type="number" min="0.001" step="${r.isLoose ? '0.001' : '1'}" value="${r.qty}" data-idx="${i}" data-f="qty" style="height:38px; padding:6px 8px; text-align:center; width:100%; font-size:14px; font-weight:800;">
          ${r.unit && r.unit !== 'pcs' ? `<div style="font-size:10.5px; color:var(--text-muted); text-align:center; margin-top:2px;">${esc(r.unit)}</div>` : ''}
        </td>
        <td style="padding:10px 8px;">
          <input type="number" min="0" step="0.01" value="${r.unitCost}" data-idx="${i}" data-f="unitCost" style="height:38px; padding:6px 10px; width:100%; font-size:14px; font-weight:700; text-align:right;">
        </td>
        <td style="padding:10px 8px;">
          <input type="number" min="0" step="0.01" value="${r.sellingPrice}" data-idx="${i}" data-f="sellingPrice" style="height:38px; padding:6px 10px; width:100%; font-size:14px; font-weight:800; text-align:right; color:var(--brand);">
        </td>
        <td style="padding:10px 8px;">
          <input type="text" value="${esc(r.batchNo)}" placeholder="Batch #" data-idx="${i}" data-f="batchNo" style="height:38px; padding:6px 10px; width:100%; font-size:13px;">
        </td>
        <td style="padding:10px 8px;">
          <input type="date" value="${esc(r.expiryDate)}" data-idx="${i}" data-f="expiryDate" style="height:38px; padding:6px 8px; width:100%; font-size:13px;">
        </td>
        <td class="grn-row-total" style="padding:10px 10px; text-align:right; font-weight:800; font-size:14px; color:var(--brand); font-family:monospace;">
          ${fmt((+r.qty || 0) * (+r.unitCost || 0))}
        </td>
        <td style="padding:10px 8px; text-align:center;">
          <button type="button" class="btn-ghost" data-delrow="${i}" title="Remove row" style="color:var(--bad); font-size:16px; cursor:pointer; border:0; padding:4px 6px;">✕</button>
        </td>
      </tr>
    `).join('') || `
      <tr>
        <td colspan="9" class="muted" style="text-align:center; padding:34px; font-size:13.5px;">
          📷 Scan a barcode or search a product above to add items to this GRN.
        </td>
      </tr>
    `;

    updateTotalBar();
  };

  renderRows();

  const addItemToGrn = (it, fromBarcode = false) => {
    const existing = rows.find(r => r.itemId === it.Id);
    if (existing && fromBarcode) {
      existing.qty = Math.round(((+existing.qty || 0) + 1) * 1000) / 1000;
      renderRows();
      toast(`✓ +1 ${it.Name} (Qty: ${existing.qty})`);
      return;
    }

    rows.push({
      itemId: it.Id,
      name: it.Name,
      category: it.Category,
      barcode: it.Barcode || '',
      currentStock: it.Stock,
      unit: it.Unit || 'pcs',
      isLoose: Boolean(it.IsLoose),
      qty: fromBarcode ? 1 : (it.IsLoose ? 1.0 : 10),
      unitCost: +(it.CostPrice || 0) > 0 ? +it.CostPrice : Math.round(it.Price * 0.75),
      sellingPrice: +it.Price || 0,
      batchNo: `BCH-${d.getFullYear()}${pad(d.getMonth()+1)}-${String(rows.length + 1).padStart(2, '0')}`,
      expiryDate: ''
    });
    renderRows();
    if (fromBarcode) {
      toast(`✓ Added ${it.Name} via barcode`);
    } else {
      const lastQty = m.querySelector(`input[data-idx="${rows.length - 1}"][data-f="qty"]`);
      if (lastQty) { lastQty.focus(); lastQty.select(); }
    }
  };

  // Search, Barcode Scan & Autocomplete Logic
  const searchInput = m.querySelector('#grnItemSearch');
  const catFilter = m.querySelector('#grnCatFilter');
  const suggestList = m.querySelector('#grnSuggestList');

  const updateSuggestions = () => {
    const selCat = catFilter.value;
    const q = searchInput.value.toLowerCase().trim();
    if (!q && selCat === 'All') {
      suggestList.classList.add('hide');
      return;
    }

    const matches = catalog.filter(it => 
      (selCat === 'All' || it.Category === selCat) &&
      (it.Name + ' ' + (it.Barcode || '') + ' ' + it.Category).toLowerCase().includes(q)
    );

    if (!matches.length) {
      suggestList.innerHTML = `<div class="muted small" style="padding:12px 14px;">No products found matching "${esc(q)}"</div>`;
      suggestList.classList.remove('hide');
      return;
    }

    suggestList.innerHTML = matches.slice(0, 15).map(it => `
      <div class="grn-suggest-item" data-item-id="${it.Id}" style="padding:10px 14px;">
        <div>
          <b style="font-size:13.5px;">${esc(it.Name)}</b>
          <div style="font-size:11.5px; color:var(--text-muted);">${esc(it.Category)} · Stock: ${it.Stock} ${esc(it.Unit || 'pcs')}${it.Barcode ? ` · Barcode: <code>${esc(it.Barcode)}</code>` : ''}</div>
        </div>
        <div style="text-align:right;">
          <b style="color:var(--brand);">${fmt(it.Price)}</b>
          <span class="pill ok" style="font-size:10.5px; margin-left:6px;">+ Add</span>
        </div>
      </div>
    `).join('');
    suggestList.classList.remove('hide');
  };

  searchInput.oninput = updateSuggestions;
  searchInput.onfocus = updateSuggestions;
  catFilter.onchange = updateSuggestions;

  // Instant Barcode Scan on Enter
  searchInput.onkeydown = e => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const q = searchInput.value.trim().toLowerCase();
    if (!q) return;

    // 1. Exact barcode match
    let match = catalog.find(it => it.Barcode && it.Barcode.trim().toLowerCase() === q);
    let isBarcode = Boolean(match);

    // 2. Fallback: single filtered search match
    if (!match) {
      const selCat = catFilter.value;
      const matches = catalog.filter(it =>
        (selCat === 'All' || it.Category === selCat) &&
        (it.Name + ' ' + (it.Barcode || '') + ' ' + it.Category).toLowerCase().includes(q)
      );
      if (matches.length === 1) match = matches[0];
    }

    if (match) {
      addItemToGrn(match, isBarcode);
      searchInput.value = '';
      suggestList.classList.add('hide');
      searchInput.focus();
    } else {
      toast('No exact barcode match — pick a product from the list below', 1);
    }
  };

  // Add selected item from autocomplete
  suggestList.onclick = e => {
    const itemEl = e.target.closest('[data-item-id]');
    if (!itemEl) return;
    const itId = +itemEl.dataset.itemId;
    const it = catalog.find(c => c.Id === itId);
    if (it) {
      addItemToGrn(it, false);
      searchInput.value = '';
      suggestList.classList.add('hide');
    }
  };

  // Close suggestions when clicking outside
  m.onclick = e => {
    if (!e.target.closest('.grn-product-search-box')) {
      suggestList.classList.add('hide');
    }
  };

  m.querySelector('#grnTbody').oninput = e => {
    const { idx, f } = e.target.dataset;
    if (idx != null && f && rows[idx]) {
      rows[idx][f] = e.target.value;
      const tr = e.target.closest('tr');
      const rowTotalEl = tr?.querySelector('.grn-row-total');
      if (rowTotalEl) {
        rowTotalEl.textContent = fmt((Number(rows[idx].qty) || 0) * (Number(rows[idx].unitCost) || 0));
      }
      updateTotalBar();
    }
  };

  m.querySelector('#grnTbody').onclick = e => {
    const del = e.target.closest('[data-delrow]');
    if (del) {
      rows.splice(+del.dataset.delrow, 1);
      renderRows();
    }
  };

  m.querySelectorAll('[data-x]').forEach(el => el.onclick = m.close);

  m.querySelector('#grnForm').onsubmit = async e => {
    e.preventDefault();
    if (!rows.length) return toast('Please add at least one product row to receive', 1);

    const fd = new FormData(e.target);
    try {
      await call('grn:create', {
        grnNo: fd.get('grnNo'),
        supplier: fd.get('supplier'),
        invoiceRef: fd.get('invoiceRef'),
        notes: fd.get('notes'),
        items: rows.map(r => ({
          itemId: +r.itemId,
          qty: Math.round((parseFloat(r.qty) || 0) * 1000) / 1000,
          unitCost: +r.unitCost || 0,
          sellingPrice: +r.sellingPrice || 0,
          batchNo: r.batchNo,
          expiryDate: r.expiryDate
        }))
      });
      m.close();
      toast(t('grnSaved'));
      vGrn();
    } catch (err) {
      toast(err.message, 1);
    }
  };
}

/* ==========================================================================
   SUPPLIER RETURNS (RETURN TO VENDOR / DEBIT NOTES) MODALS
   ========================================================================== */
async function showSupplierReturnModal(returnId) {
  try {
    const { returnNote, items } = await call('supplierReturns:get', { id: returnId });
    const shopSettings = await call('settings:getReceipt');
    const m = modal(`
      <div class="modal-header">
        <div>
          <h3 class="modal-title" style="color:var(--bad);">↩️ ${esc(returnNote.ReturnNo)}</h3>
          <small class="muted">${esc(returnNote.Supplier)} · ${fd(returnNote.CreatedAt)}</small>
        </div>
        <button class="modal-close-x" data-x>✕</button>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; font-size:12.5px; margin: 10px 0; background:var(--bg-input); padding:12px; border-radius:12px;">
        <div><b>Supplier:</b> <span class="pill info">${esc(returnNote.Supplier)}</span></div>
        <div><b>Ref GRN #:</b> <code>${esc(returnNote.GrnRef || '—')}</code></div>
        <div><b>Returned By:</b> <span class="muted">${esc(returnNote.ReturnedBy)}</span></div>
        <div><b>Total Return Credit:</b> <span style="color:var(--bad); font-weight:800; font-size:14px;">${fmt(returnNote.TotalAmount)}</span></div>
        <div style="grid-column:1/-1;"><b>Primary Reason:</b> <span class="pill warn">${esc(returnNote.Reason || 'Supplier Return')}</span></div>
      </div>

      <table style="width:100%; border:1px solid var(--border-card); border-radius:12px; margin-top:8px;">
        <thead>
          <tr>
            <th>Item & Batch</th>
            <th style="text-align:center;">Return Qty</th>
            <th>Unit Cost</th>
            <th>Item Reason</th>
            <th style="text-align:right;">Debit Total</th>
          </tr>
        </thead>
        <tbody>
          ${items.map(it => `
            <tr>
              <td>
                <b>${esc(it.ItemName)}</b>
                ${it.BatchNo ? `<br><small class="muted">Batch: <code>${esc(it.BatchNo)}</code></small>` : ''}
              </td>
              <td style="text-align:center;"><b>${Number.isInteger(+it.Qty) ? it.Qty : (+it.Qty).toFixed(3)} ${esc(it.Unit || 'pcs')}</b></td>
              <td>${fmt(it.UnitCost)}</td>
              <td><small class="muted">${esc(it.Reason || returnNote.Reason || 'Return')}</small></td>
              <td style="text-align:right;"><b>${fmt(it.LineTotal)}</b></td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div class="modal-actions" style="margin-top:16px;">
        <button class="btn btn-ghost" data-x>${t('close')}</button>
        <button class="btn btn-primary" id="btnPrintReturnVoucher">🖨️ Print Return Voucher</button>
      </div>
    `, true);

    m.querySelectorAll('[data-x]').forEach(el => el.onclick = () => el.closest('.modal-backdrop').remove());
    m.querySelector('#btnPrintReturnVoucher').onclick = () => {
      const printArea = document.getElementById('printableReceiptArea');
      if (printArea) {
        printArea.className = '';
        printArea.innerHTML = renderThermalSupplierReturnSlipHtml(returnNote, items, shopSettings);
      }
      window.print();
    };
  } catch (err) {
    toast(err.message, 1);
  }
}

async function showNewSupplierReturnModal() {
  const [catalog, suppliersList] = await Promise.all([
    call('items:list'),
    call('supplierReturns:suppliersList')
  ]);

  if (!catalog.length) return toast('No items in inventory to return', 1);

  const categories = ['All', ...new Set(catalog.map(c => c.Category).filter(Boolean))];
  const pad = n => String(n).padStart(2, '0');
  const d = new Date();
  const defaultReturnNo = `SRN-${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}-${Math.floor(100 + Math.random()*900)}`;

  let rows = [];

  const m = modal(`
    <div class="modal-header">
      <div>
        <h3 class="modal-title" style="color:var(--bad);">↩️ ${t('newSupplierReturn')}</h3>
        <small class="muted">Deduct damaged, expired, or defective goods from inventory and return back to vendor</small>
      </div>
      <button class="modal-close-x" data-x>✕</button>
    </div>

    <form id="supplierReturnForm" class="auth-form" style="gap:14px;">
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
        <label class="field-wrap">
          <span class="field-label">${t('returnNo')}</span>
          <input name="returnNo" value="${defaultReturnNo}" required>
        </label>
        <label class="field-wrap">
          <span class="field-label">${t('supplier')}</span>
          <input name="supplier" list="supplierNamesList" placeholder="Select or type supplier name" required autocomplete="off">
          <datalist id="supplierNamesList">
            ${suppliersList.map(s => `<option value="${esc(s)}"></option>`).join('')}
          </datalist>
        </label>
        <label class="field-wrap">
          <span class="field-label">${t('grnRef')} (Optional)</span>
          <input name="grnRef" placeholder="e.g. GRN-20261028-1024">
        </label>
        <label class="field-wrap">
          <span class="field-label">${t('returnReason')}</span>
          <select name="reason" id="retMainReason" style="padding:9px; font-weight:700;">
            <option value="Damaged / Broken Packaging">Damaged / Broken Packaging</option>
            <option value="Expired Stock / Past Expiry">Expired Stock / Past Expiry</option>
            <option value="Near Expiry / Short Shelf Life">Near Expiry / Short Shelf Life</option>
            <option value="Wrong Item / Incorrect Shipment">Wrong Item / Incorrect Shipment</option>
            <option value="Quality / Texture / Defect Issue">Quality / Texture / Defect Issue</option>
            <option value="Over-Delivered Excess Goods">Over-Delivered Excess Goods</option>
            <option value="Customer Return to Supplier">Customer Return to Supplier</option>
            <option value="Other / General Return">Other / General Return</option>
          </select>
        </label>
      </div>

      <!-- Searchable Product Selector with Category Filter -->
      <div style="background:var(--bg-input); padding:12px; border-radius:12px; border:1px solid var(--border-card); display:flex; flex-direction:column; gap:8px;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <b style="font-size:13px;">🔍 Select Products to Return (Deducts Stock)</b>
          <span class="pill warn" style="font-size:10px;">Stock Deduction Active</span>
        </div>
        <div class="grn-product-search-box">
          <select id="retCatFilter" style="width:160px; padding:8px 10px; font-weight:700;">
            ${categories.map(c => `<option value="${esc(c)}">${c === 'All' ? t('allCategories') : esc(c)}</option>`).join('')}
          </select>
          <div style="position:relative; flex:1;">
            <input id="retItemSearch" placeholder="Search product by name or barcode to return…" autocomplete="off" style="width:100%; padding:8px 12px;">
            <div id="retSuggestList" class="grn-suggest-dropdown hide"></div>
          </div>
        </div>
      </div>

      <!-- Return Items Table -->
      <div style="overflow-x:auto; max-height:260px; border:1px solid var(--border-card); border-radius:12px;">
        <table style="width:100%; font-size:12.5px; border-collapse:collapse;">
          <thead>
            <tr style="background:var(--bg-input); text-align:left;">
              <th style="padding:8px 10px;">Item & Category</th>
              <th style="padding:8px 6px; text-align:center;">On-Hand Stock</th>
              <th style="padding:8px 6px; width:85px; text-align:center;">Return Qty</th>
              <th style="padding:8px 6px; width:95px;">Unit Cost</th>
              <th style="padding:8px 6px; width:100px;">Batch #</th>
              <th style="padding:8px 6px; width:130px;">Item Reason</th>
              <th style="padding:8px 6px; text-align:right;">Debit Total</th>
              <th style="padding:8px 6px; width:30px;"></th>
            </tr>
          </thead>
          <tbody id="retTbody"></tbody>
        </table>
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; padding:12px; background:var(--bg-input); border-radius:12px;">
        <div>
          <span style="font-weight:700;">Total Return Credit Value:</span>
          <div style="font-size:11px; color:var(--text-muted);">Amount vendor owes store / debit note total</div>
        </div>
        <b id="retTotalCost" style="font-size:20px; color:var(--bad);">LKR 0.00</b>
      </div>

      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" data-x>${t('cancel')}</button>
        <button type="submit" class="btn btn-danger" style="font-weight:800;">Approve & Deduct Stock</button>
      </div>
    </form>
  `, true);

  const renderRows = () => {
    const tbody = m.querySelector('#retTbody');
    if (!tbody) return;

    tbody.innerHTML = rows.map((r, i) => {
      const isExceeded = (+r.qty > +r.currentStock);
      return `
        <tr style="border-bottom:1px solid var(--border-card); ${isExceeded ? 'background:rgba(239,68,68,0.06);' : ''}">
          <td style="padding:8px 10px;">
            <b>${esc(r.name)}</b>
            <div style="font-size:10.5px; color:var(--text-muted);">${esc(r.category || 'General')}</div>
            ${isExceeded ? `<div style="font-size:10px; color:var(--bad); font-weight:700;">⚠️ Return qty exceeds stock (${r.currentStock})</div>` : ''}
          </td>
          <td style="padding:8px 6px; text-align:center; color:var(--text-muted); font-size:11.5px;">
            ${Number.isInteger(+r.currentStock) ? r.currentStock : (+r.currentStock).toFixed(3)} ${esc(r.unit || 'pcs')}
          </td>
          <td style="padding:8px 6px;">
            <input type="number" min="0.001" max="${r.currentStock}" step="${r.isLoose ? '0.001' : '1'}" value="${r.qty}" data-idx="${i}" data-f="qty" style="padding:5px; text-align:center; width:100%; ${isExceeded ? 'border-color:var(--bad);' : ''}">
            ${r.unit && r.unit !== 'pcs' ? `<div style="font-size:10px; color:var(--text-muted); text-align:center;">${esc(r.unit)}</div>` : ''}
          </td>
          <td style="padding:8px 6px;">
            <input type="number" min="0" step="0.01" value="${r.unitCost}" data-idx="${i}" data-f="unitCost" style="padding:5px; width:100%;">
          </td>
          <td style="padding:8px 6px;">
            <input type="text" value="${esc(r.batchNo)}" placeholder="Batch" data-idx="${i}" data-f="batchNo" style="padding:5px; width:100%;">
          </td>
          <td style="padding:8px 6px;">
            <input type="text" value="${esc(r.reason)}" placeholder="Reason" data-idx="${i}" data-f="reason" style="padding:5px; width:100%;">
          </td>
          <td style="padding:8px 6px; text-align:right; font-weight:800; color:var(--bad);">
            ${fmt((+r.qty || 0) * (+r.unitCost || 0))}
          </td>
          <td style="padding:8px 6px; text-align:center;">
            <button type="button" class="btn-ghost" data-delret="${i}" style="color:var(--bad); font-size:14px; cursor:pointer; border:0; padding:2px;">✕</button>
          </td>
        </tr>
      `;
    }).join('') || `<tr><td colspan="8" class="muted" style="text-align:center; padding:20px;">No return items added yet. Search and select products above.</td></tr>`;

    const tot = rows.reduce((s, r) => s + (Number(r.qty) || 0) * (Number(r.unitCost) || 0), 0);
    m.querySelector('#retTotalCost').textContent = fmt(tot);
  };

  renderRows();

  const searchInput = m.querySelector('#retItemSearch');
  const catFilter = m.querySelector('#retCatFilter');
  const suggestList = m.querySelector('#retSuggestList');
  const mainReason = m.querySelector('#retMainReason');

  const updateSuggestions = () => {
    const selCat = catFilter.value;
    const q = searchInput.value.toLowerCase().trim();

    const matches = catalog.filter(it => 
      (selCat === 'All' || it.Category === selCat) &&
      (it.Name + ' ' + (it.Barcode || '') + ' ' + it.Category).toLowerCase().includes(q)
    );

    if (!matches.length) {
      suggestList.innerHTML = `<div class="muted small" style="padding:10px 14px;">No products found</div>`;
      suggestList.classList.remove('hide');
      return;
    }

    suggestList.innerHTML = matches.slice(0, 15).map(it => `
      <div class="grn-suggest-item" data-item-id="${it.Id}">
        <div>
          <b>${esc(it.Name)}</b>
          <div style="font-size:11px; color:var(--text-muted);">${esc(it.Category)} · Current Stock: <b>${it.Stock} ${it.Unit || 'pcs'}</b></div>
        </div>
        <div style="text-align:right;">
          <b style="color:var(--brand);">${fmt(it.Price)}</b>
          <span class="pill ${it.Stock <= 0 ? 'no' : 'warn'}" style="font-size:10px; margin-left:6px;">
            ${it.Stock <= 0 ? 'No Stock' : '+ Return'}
          </span>
        </div>
      </div>
    `).join('');
    suggestList.classList.remove('hide');
  };

  searchInput.oninput = updateSuggestions;
  searchInput.onfocus = updateSuggestions;
  catFilter.onchange = updateSuggestions;

  suggestList.onclick = e => {
    const itemEl = e.target.closest('[data-item-id]');
    if (!itemEl) return;
    const itId = +itemEl.dataset.itemId;
    const it = catalog.find(c => c.Id === itId);
    if (it) {
      if (+it.Stock <= 0) {
        return toast(`Cannot return "${it.Name}" because current stock is 0.`, 1);
      }
      const existing = rows.find(r => r.itemId === it.Id);
      if (existing) {
        return toast(`"${it.Name}" is already added to return items.`, 1);
      }
      rows.push({
        itemId: it.Id,
        name: it.Name,
        category: it.Category,
        currentStock: it.Stock,
        unit: it.Unit || 'pcs',
        isLoose: Boolean(it.IsLoose),
        qty: it.IsLoose ? Math.min(1.0, it.Stock) : Math.min(1, it.Stock),
        unitCost: Math.round(it.Price * 0.75),
        batchNo: '',
        reason: mainReason.value
      });
      searchInput.value = '';
      suggestList.classList.add('hide');
      renderRows();
    }
  };

  m.onclick = e => {
    if (!e.target.closest('.grn-product-search-box')) {
      suggestList.classList.add('hide');
    }
  };

  m.querySelector('#retTbody').oninput = e => {
    const { idx, f } = e.target.dataset;
    if (idx != null && f && rows[idx]) {
      rows[idx][f] = e.target.value;
      const tot = rows.reduce((s, r) => s + (Number(r.qty) || 0) * (Number(r.unitCost) || 0), 0);
      m.querySelector('#retTotalCost').textContent = fmt(tot);
    }
  };

  m.querySelector('#retTbody').onclick = e => {
    const del = e.target.closest('[data-delret]');
    if (del) {
      rows.splice(+del.dataset.delret, 1);
      renderRows();
    }
  };

  m.querySelectorAll('[data-x]').forEach(el => el.onclick = m.close);

  m.querySelector('#supplierReturnForm').onsubmit = async e => {
    e.preventDefault();
    if (!rows.length) return toast('Please add at least one item to return', 1);

    for (const r of rows) {
      const q = parseFloat(r.qty) || 0;
      if (q <= 0) return toast(`Please enter a valid return quantity for "${r.name}"`, 1);
      if (q > r.currentStock) {
        return toast(`Cannot return ${q} of "${r.name}". Only ${r.currentStock} in stock.`, 1);
      }
    }

    const fd = new FormData(e.target);
    try {
      const res = await call('supplierReturns:create', {
        returnNo: fd.get('returnNo'),
        supplier: fd.get('supplier'),
        grnRef: fd.get('grnRef'),
        reason: fd.get('reason'),
        items: rows.map(r => ({
          itemId: +r.itemId,
          qty: Math.round((parseFloat(r.qty) || 0) * 1000) / 1000,
          unitCost: +r.unitCost || 0,
          batchNo: r.batchNo,
          reason: r.reason
        }))
      });

      m.close();
      toast(`Supplier return note ${res.returnNo} recorded and stock deducted!`);
      vGrn();
      showSupplierReturnModal(res.id);
    } catch (err) {
      toast(err.message, 1);
    }
  };
}

