/* ==========================================================================
   VIEW: RECEIPT CUSTOMIZATION & LIVE THERMAL PREVIEW
   ========================================================================== */
async function vReceiptSettings() {
  const [s, printers] = await Promise.all([
    call('settings:getReceipt'),
    call('printers:list').catch(() => [])
  ]);
  cachedReceiptSettings = s;
  let printerList = Array.isArray(printers) ? printers : [];
  let previewShopType = s.shopType || currentShopType || 'restaurant';
  const isFoodShopInit = ['restaurant', 'bakery'].includes(previewShopType);

  $('#view').innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px;">
      <div>
        <h2 style="margin:0; font-size:22px; font-weight:800;">${t('receiptSettings')}</h2>
        <span class="muted small">Customize store branding, address, phone numbers & live thermal preview</span>
      </div>
      <div style="display:flex; gap:10px;">
        <button class="btn btn-ghost" id="btnTestPrint">🖨️ ${t('printTest')}</button>
        <button class="btn btn-primary" id="btnSaveReceipt">${t('saveReceiptSettings')}</button>
      </div>
    </div>

    <!-- Shop Branding Presets Quick Bar (Super Admin Only) -->
    ${me.role === A ? `
    <div class="panel-card" style="margin-bottom:16px; padding:14px 18px;">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
        <div>
          <b style="font-size:13px; color:var(--text-main);">⚡ Instant Shop Branding Presets</b>
          <p style="margin:2px 0 0; font-size:11.5px; color:var(--text-dim);">
            Click any shop profile below to autofill Store Name, Tagline, Receipt Header, and Footer:
          </p>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:6px;" id="receiptPresetButtons">
          ${Object.values(SHOP_TEMPLATES).map(tpl => `
            <button type="button" class="btn btn-sm ${tpl.id === currentShopType ? 'btn-primary' : 'btn-ghost'}" data-shop="${tpl.id}" style="font-size:11.5px; padding:4px 10px; border-radius:8px;">
              ${tpl.icon} ${tpl.shortName}
            </button>
          `).join('')}
        </div>
      </div>
    </div>
    ` : ''}

    <div class="receipt-editor-layout">
      <!-- Left: Configuration Form -->
      <div class="panel-card" style="display:flex; flex-direction:column; gap:14px;">
        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px;">
          <label class="field-wrap">
            <span class="field-label">${t('shopName')}</span>
            <input id="rShopName" value="${esc(s.shopName)}">
          </label>
          <label class="field-wrap">
            <span class="field-label">${t('shopTagline')}</span>
            <input id="rShopTagline" value="${esc(s.shopTagline)}">
          </label>
          <label class="field-wrap" style="grid-column: 1 / -1;">
            <span class="field-label">${t('shopAddress')}</span>
            <input id="rShopAddress" value="${esc(s.shopAddress)}">
          </label>
          <label class="field-wrap">
            <span class="field-label">${t('shopPhone')}</span>
            <input id="rShopPhone" value="${esc(s.shopPhone)}">
          </label>
          <label class="field-wrap">
            <span class="field-label">${t('shopTaxNo')}</span>
            <input id="rShopTaxNo" value="${esc(s.shopTaxNo)}">
          </label>
          <label class="field-wrap">
            <span class="field-label">${t('receiptHeader')}</span>
            <input id="rReceiptHeader" value="${esc(s.receiptHeader)}">
          </label>
          <label class="field-wrap">
            <span class="field-label">${t('paperWidth')}</span>
            <select id="rPaperWidth">
              <option value="80mm" ${s.receiptPaperWidth === '80mm' ? 'selected' : ''}>80mm Standard Thermal Roll</option>
              <option value="58mm" ${s.receiptPaperWidth === '58mm' ? 'selected' : ''}>58mm Compact Thermal Roll</option>
            </select>
          </label>
          <label class="field-wrap" style="grid-column: 1 / -1;">
            <span class="field-label">${t('receiptFooter')}</span>
            <textarea id="rReceiptFooter" rows="2">${esc(s.receiptFooter)}</textarea>
          </label>
        </div>

        <label style="display:flex; align-items:center; gap:10px; cursor:pointer; padding:8px 0; border-top:1px solid var(--border-card);">
          <input type="checkbox" id="rAutoPrint" ${s.receiptAutoPrint === '1' ? 'checked' : ''} style="width:18px; height:18px;">
          <span style="font-weight:700; font-size:13px;">${t('autoPrintReceipt')}</span>
        </label>

        <!-- Kitchen Order Ticket (KOT) Dual-Printer Settings (Restaurant & Bakery Mode Only) -->
        <div id="kotSettingsSection" style="background:rgba(245,158,11,0.06); border:1px solid rgba(245,158,11,0.3); border-radius:12px; padding:14px; display:${isFoodShopInit ? 'flex' : 'none'}; flex-direction:column; gap:10px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <div>
              <b style="font-size:13.5px; color:var(--text-main);">🍳 Kitchen Order Ticket (KOT) Printer</b>
              <div class="muted small">When a bill has KOT items (e.g. Fried Rice, Kottu), automatically print a Kitchen Ticket to this 2nd printer.</div>
            </div>
            <label style="display:flex; align-items:center; gap:6px; cursor:pointer; font-weight:700; font-size:12.5px;">
              <input type="checkbox" id="rKotEnabled" ${s.kotEnabled !== '0' ? 'checked' : ''} style="width:16px; height:16px; accent-color:var(--brand);">
              <span>Auto-Print KOT</span>
            </label>
          </div>

          <div style="display:grid; grid-template-columns:1.5fr 1fr; gap:10px; align-items:end;">
            <label class="field-wrap">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <span class="field-label">Select Kitchen KOT Printer</span>
                <button type="button" id="btnRefreshPrinters" class="btn btn-ghost btn-sm" style="font-size:11px; padding:1px 6px; height:auto;">🔄 Refresh</button>
              </div>
              <select id="rKotPrinter">
                <option value="">-- System Default Printer --</option>
                ${printerList.map(p => `<option value="${esc(p.name)}" ${s.kotPrinter === p.name ? 'selected' : ''}>${esc(p.displayName || p.name)}${p.isDefault ? ' (Default)' : ''}</option>`).join('')}
                ${s.kotPrinter && !printerList.some(p => p.name === s.kotPrinter) ? `<option value="${esc(s.kotPrinter)}" selected>${esc(s.kotPrinter)} (Saved)</option>` : ''}
              </select>
            </label>

            <label class="field-wrap">
              <span class="field-label">KOT Paper Width</span>
              <select id="rKotPaperWidth">
                <option value="80mm" ${(s.kotPaperWidth || '80mm') === '80mm' ? 'selected' : ''}>80mm Kitchen Roll</option>
                <option value="58mm" ${s.kotPaperWidth === '58mm' ? 'selected' : ''}>58mm Compact Roll</option>
              </select>
            </label>
          </div>

          <div style="display:flex; justify-content:flex-end;">
            <button type="button" class="btn btn-sm btn-outline" id="btnTestKotPrint">🧪 Test Print KOT</button>
          </div>
        </div>
      </div>

      <!-- Right: Live Simulated Thermal Receipt & KOT Preview -->
      <div style="display:flex; flex-direction:column; align-items:center; gap:10px;">
        <span class="small muted" style="font-weight:800; text-transform:uppercase; letter-spacing:0.5px;">${t('livePreview')}</span>
        <div style="display:${isFoodShopInit ? 'flex' : 'none'}; gap:8px;" id="settingsPreviewTabs">
          <button type="button" class="btn btn-sm btn-primary" data-ptab="customer">🧾 Customer Bill</button>
          <button type="button" class="btn btn-sm btn-outline" data-ptab="kot">🍳 Kitchen KOT</button>
        </div>
        <div id="liveThermalPreviewWrap"></div>
      </div>
    </div>
  `;

  const getFormCfg = () => ({
    shopName: $('#rShopName').value,
    shopTagline: $('#rShopTagline').value,
    shopAddress: $('#rShopAddress').value,
    shopPhone: $('#rShopPhone').value,
    shopTaxNo: $('#rShopTaxNo').value,
    receiptHeader: $('#rReceiptHeader').value,
    receiptFooter: $('#rReceiptFooter').value,
    receiptPaperWidth: $('#rPaperWidth').value,
    receiptAutoPrint: $('#rAutoPrint').checked ? '1' : '0',
    kotEnabled: $('#rKotEnabled')?.checked ? '1' : '0',
    kotPrinter: $('#rKotPrinter')?.value || '',
    kotPaperWidth: $('#rKotPaperWidth')?.value || '80mm'
  });

  const buildSampleReceipt = shopKey => {
    const tpl = (typeof SHOP_TEMPLATES !== 'undefined' && SHOP_TEMPLATES[shopKey]) || (typeof SHOP_TEMPLATES !== 'undefined' && SHOP_TEMPLATES.restaurant);
    const tplItems = (tpl && Array.isArray(tpl.sampleItems) && tpl.sampleItems.length >= 2)
      ? tpl.sampleItems.slice(0, 3).map((it, idx) => {
          const qty = idx === 1 ? 1 : 2;
          return { name: it.name, qty, price: it.price, disc: 0, total: it.price * qty, unit: it.unit || 'pcs' };
        })
      : [
          { name: 'Sample Item 1', qty: 2, price: 500, disc: 0, total: 1000 },
          { name: 'Sample Item 2', qty: 1, price: 250, disc: 0, total: 250 }
        ];
    const subtotal = tplItems.reduce((sum, l) => sum + l.total, 0);
    const discount = subtotal >= 500 ? 50 : 0;
    const total = subtotal - discount;
    const paid = Math.ceil(total / 500) * 500;
    return {
      invoiceNo: 'INV-000042',
      createdAt: new Date().toISOString(),
      cashier: me?.fullName || 'Cashier User',
      lines: tplItems,
      subtotal,
      discount,
      total,
      paid,
      balance: paid - total,
      paymentMethod: 'Cash'
    };
  };

  let sampleReceiptData = buildSampleReceipt(previewShopType);

  let previewMode = 'customer';
  const sampleKotPreviewData = {
    invoiceNo: 'INV-000042',
    createdAt: new Date().toISOString(),
    cashier: me?.fullName || 'Cashier User',
    kotNote: 'Table 4 · Less Spicy',
    lines: [
      { name: 'Chicken Kottu', qty: 2, unit: 'pcs', isKot: true },
      { name: 'Chicken Fried Rice', qty: 1, unit: 'pcs', isKot: true }
    ]
  };

  const updatePreview = () => {
    const cfg = getFormCfg();
    $('#liveThermalPreviewWrap').innerHTML = previewMode === 'kot'
      ? renderKotReceiptHtml(sampleKotPreviewData, cfg)
      : renderStandardReceiptHtml(sampleReceiptData, cfg);
  };

  updatePreview();

  const pTabs = $('#settingsPreviewTabs');
  if (pTabs) {
    pTabs.onclick = e => {
      const btn = e.target.closest('[data-ptab]');
      if (!btn) return;
      previewMode = btn.dataset.ptab;
      pTabs.querySelectorAll('[data-ptab]').forEach(b => {
        b.className = `btn btn-sm ${b.dataset.ptab === previewMode ? 'btn-primary' : 'btn-outline'}`;
      });
      updatePreview();
    };
  }

  $('#rShopName').oninput = updatePreview;
  $('#rShopTagline').oninput = updatePreview;
  $('#rShopAddress').oninput = updatePreview;
  $('#rShopPhone').oninput = updatePreview;
  $('#rShopTaxNo').oninput = updatePreview;
  $('#rReceiptHeader').oninput = updatePreview;
  $('#rReceiptFooter').oninput = updatePreview;
  $('#rPaperWidth').onchange = updatePreview;
  $('#rAutoPrint').onchange = updatePreview;
  if ($('#rKotPaperWidth')) $('#rKotPaperWidth').onchange = updatePreview;

  const presetButtons = $('#receiptPresetButtons');
  if (presetButtons) {
    presetButtons.onclick = e => {
      const btn = e.target.closest('button[data-shop]');
      if (!btn) return;
      const tpl = (typeof SHOP_TEMPLATES !== 'undefined' ? SHOP_TEMPLATES[btn.dataset.shop] : null);
      if (!tpl) return;
      $('#rShopName').value = tpl.defaultShopName;
      $('#rShopTagline').value = tpl.defaultTagline;
      $('#rReceiptHeader').value = tpl.defaultReceiptHeader;
      $('#rReceiptFooter').value = tpl.defaultReceiptFooter;
      previewShopType = tpl.id;
      const isFood = ['restaurant', 'bakery'].includes(previewShopType);
      const kotSec = $('#kotSettingsSection');
      const pTabsEl = $('#settingsPreviewTabs');
      if (kotSec) kotSec.style.display = isFood ? 'flex' : 'none';
      if (pTabsEl) pTabsEl.style.display = isFood ? 'flex' : 'none';
      if (!isFood) {
        previewMode = 'customer';
        if (pTabsEl) {
          pTabsEl.querySelectorAll('[data-ptab]').forEach(b => {
            b.className = `btn btn-sm ${b.dataset.ptab === 'customer' ? 'btn-primary' : 'btn-outline'}`;
          });
        }
      }
      sampleReceiptData = buildSampleReceipt(previewShopType);
      presetButtons.querySelectorAll('button').forEach(b => b.className = 'btn btn-sm btn-ghost');
      btn.className = 'btn btn-sm btn-primary';
      updatePreview();
      toast(`Autofilled presets for ${tpl.name}! Click Save to apply.`);
    };
  }

  $('#btnTestPrint').onclick = () => {
    const cfg = getFormCfg();
    const container = document.getElementById('printableReceiptArea');
    if (container) {
      container.innerHTML = renderStandardReceiptHtml(sampleReceiptData, cfg);
      window.print();
    }
  };

  const refreshPrintersBtn = $('#btnRefreshPrinters');
  if (refreshPrintersBtn) {
    refreshPrintersBtn.onclick = async () => {
      try {
        printerList = await call('printers:list');
        const sel = $('#rKotPrinter');
        const curVal = sel.value;
        sel.innerHTML = `<option value="">-- System Default Printer --</option>` +
          printerList.map(p => `<option value="${esc(p.name)}" ${curVal === p.name ? 'selected' : ''}>${esc(p.displayName || p.name)}${p.isDefault ? ' (Default)' : ''}</option>`).join('');
        toast(`Found ${printerList.length} printer(s)`);
      } catch (err) {
        toast(err.message, 1);
      }
    };
  }

  const testKotBtn = $('#btnTestKotPrint');
  if (testKotBtn) {
    testKotBtn.onclick = async () => {
      const cfg = getFormCfg();
      const sampleKotData = {
        invoiceNo: 'INV-TEST-01',
        createdAt: new Date().toISOString(),
        cashier: me?.fullName || 'Cashier',
        kotNote: 'Table 4 · Less Spicy',
        lines: [
          { name: 'Chicken Fried Rice', qty: 2, unit: 'pcs', isKot: true },
          { name: 'Chicken Kottu', qty: 1, unit: 'pcs', isKot: true }
        ]
      };
      const kotHtml = renderKotReceiptHtml(sampleKotData, cfg);
      try {
        const res = await call('kot:print', { html: wrapKotPrintHtml(kotHtml), deviceName: cfg.kotPrinter || '' });
        if (res && res.ok) toast(`Test KOT sent to ${cfg.kotPrinter || 'Default Printer'}!`);
        else toast(`Test KOT failed: ${res?.error || 'Check printer connection'}`, 1);
      } catch (err) {
        toast(err.message, 1);
      }
    };
  }

  $('#btnSaveReceipt').onclick = async () => {
    try {
      const cfg = getFormCfg();
      await call('settings:saveReceipt', cfg);
      cachedReceiptSettings = cfg;
      posAutoPrint = cfg.receiptAutoPrint === '1';
      localStorage.setItem('kade_pos_autoprint', posAutoPrint ? '1' : '0');
      toast(t('saved'));
    } catch (err) {
      toast(err.message, 1);
    }
  };
}

