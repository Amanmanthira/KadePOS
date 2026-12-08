/* ==========================================================================
   HELD / PARKED BILLS PERSISTENCE HELPERS
   ========================================================================== */
function getHeldBills() {
  try {
    return JSON.parse(localStorage.getItem('kade_pos_held_bills') || '[]');
  } catch {
    return [];
  }
}

function saveHeldBills(list) {
  localStorage.setItem('kade_pos_held_bills', JSON.stringify(list));
}

/* ==========================================================================
   LOOSE / FRACTIONAL MEASURE PROMPT DIALOG
   Supports fast entry by Weight (kg, g), Length (m), Volume (L), or Rupee target
   ========================================================================== */
function promptLooseItemQty(it, onConfirm, initialQty = 1) {
  const unit = (it.Unit || 'kg').trim();
  const unitLower = unit.toLowerCase();
  const price = +it.Price || 0;
  const stock = +it.Stock || 0;
  const initQ = Math.max(0.001, parseFloat(initialQty) || 1.0);

  // Preset definition depending on unit
  let presets = [];
  if (['kg', 'g'].includes(unitLower)) {
    presets = [
      { label: '100g (0.1)', val: 0.1 },
      { label: '250g (0.25)', val: 0.25 },
      { label: '500g (0.5)', val: 0.5 },
      { label: '750g (0.75)', val: 0.75 },
      { label: '1 kg', val: 1.0 },
      { label: '1.5 kg', val: 1.5 },
      { label: '2 kg', val: 2.0 },
      { label: '5 kg', val: 5.0 }
    ];
  } else if (['m', 'meter', 'meters'].includes(unitLower)) {
    presets = [
      { label: '0.5 m', val: 0.5 },
      { label: '1 m', val: 1.0 },
      { label: '1.5 m', val: 1.5 },
      { label: '2 m', val: 2.0 },
      { label: '3 m', val: 3.0 },
      { label: '5 m', val: 5.0 },
      { label: '10 m', val: 10.0 }
    ];
  } else if (['l', 'liter', 'liters', 'ml'].includes(unitLower)) {
    presets = [
      { label: '250 ml (0.25)', val: 0.25 },
      { label: '500 ml (0.5)', val: 0.5 },
      { label: '750 ml (0.75)', val: 0.75 },
      { label: '1 L', val: 1.0 },
      { label: '1.5 L', val: 1.5 },
      { label: '2 L', val: 2.0 },
      { label: '5 L', val: 5.0 }
    ];
  } else {
    presets = [
      { label: '0.25', val: 0.25 },
      { label: '0.50', val: 0.5 },
      { label: '1.00', val: 1.0 },
      { label: '2.00', val: 2.0 },
      { label: '5.00', val: 5.0 }
    ];
  }

  const rupeePresets = [50, 100, 150, 200, 500, 1000];

  const m = modal(`
    <div class="modal-header">
      <div>
        <h3 class="modal-title" style="display:flex; align-items:center; gap:8px;">
          <span>⚖️</span>
          <span>${esc(it.Name)}</span>
        </h3>
        <small class="muted">Loose / Sold by Measure · LKR ${price.toFixed(2)} per ${esc(unit)}</small>
      </div>
      <button class="modal-close-x" data-x>✕</button>
    </div>

    <form id="looseMeasureForm" class="loose-modal-wrap" style="padding-top:4px;">
      <!-- Stock availability badge -->
      <div style="display:flex; justify-content:space-between; align-items:center; background:var(--bg-input); padding:8px 12px; border-radius:10px; font-size:12px;">
        <span class="muted">Available Stock:</span>
        <b style="color:${stock <= 5 ? 'var(--bad)' : 'var(--good)'};">${Number.isInteger(stock) ? stock : stock.toFixed(3)} ${esc(unit)}</b>
      </div>

      <!-- Quantity / Weight Input -->
      <div class="field-wrap">
        <label class="field-label" style="font-weight:800; font-size:13px; display:flex; justify-content:space-between;">
          <span>Enter Quantity / Measure (${esc(unit)}) *</span>
          <small class="muted">Press Enter to Confirm ↵</small>
        </label>
        <div style="display:flex; align-items:center; gap:8px;">
          <input id="looseQtyInput" type="number" step="0.001" min="0.001" max="${stock}" value="${initQ}" required autofocus autocomplete="off" style="font-size:20px; font-weight:800; text-align:center; padding:10px;">
          <span style="font-weight:800; font-size:15px; color:var(--text-muted); min-width:32px;">${esc(unit)}</span>
        </div>
      </div>

      <!-- Measure Presets -->
      <div>
        <small class="muted" style="font-weight:700; font-size:11px; text-transform:uppercase; letter-spacing:0.5px;">Quick ${esc(unit)} Presets</small>
        <div class="loose-preset-group">
          ${presets.map(p => `
            <button type="button" class="loose-preset-btn ${Math.abs(p.val - initQ) < 0.001 ? 'active' : ''}" data-qval="${p.val}">
              ${esc(p.label)}
            </button>
          `).join('')}
        </div>
      </div>

      <!-- Rupee Target Value Calculator -->
      <div style="background:var(--bg-subtle, rgba(99,102,241,0.04)); border:1px dashed var(--border-card); border-radius:12px; padding:10px 12px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
          <span style="font-size:12px; font-weight:700; color:var(--text-main);">Or Buy by Cash Amount (LKR)</span>
          <small class="muted" style="font-size:10.5px;">Calculates exact measure automatically</small>
        </div>
        <div style="display:flex; align-items:center; gap:8px;">
          <span style="font-size:13px; font-weight:800; color:var(--text-muted);">LKR</span>
          <input id="looseRupeeInput" type="number" step="1" min="1" placeholder="e.g. 100" style="padding:8px 10px; font-weight:700;" autocomplete="off">
        </div>
        <div class="loose-preset-group" style="margin-top:8px;">
          ${rupeePresets.map(r => `
            <button type="button" class="loose-preset-btn" data-rval="${r}">
              Rs. ${r}
            </button>
          `).join('')}
        </div>
      </div>

      <!-- Live Calculation Banner -->
      <div class="loose-calc-banner">
        <div>
          <div class="loose-calc-formula" id="looseFormula">${initQ.toFixed(3)} ${esc(unit)} × LKR ${price.toFixed(2)}</div>
          <small id="looseStockWarn" style="display:none; color:#fecaca; font-weight:700; font-size:11px;">⚠️ Exceeds current stock</small>
        </div>
        <div class="loose-calc-total" id="looseTotal">LKR ${(initQ * price).toFixed(2)}</div>
      </div>

      <div class="modal-actions" style="margin-top:6px;">
        <button type="button" class="btn btn-ghost" data-x>${t('cancel')}</button>
        <button type="submit" class="btn btn-primary btn-lg" id="btnConfirmLoose" style="flex:1;">✓ Add to Bill (Enter)</button>
      </div>
    </form>
  `, true);

  const qtyInput = m.querySelector('#looseQtyInput');
  const rupeeInput = m.querySelector('#looseRupeeInput');
  const formulaEl = m.querySelector('#looseFormula');
  const totalEl = m.querySelector('#looseTotal');
  const stockWarnEl = m.querySelector('#looseStockWarn');
  const confirmBtn = m.querySelector('#btnConfirmLoose');

  const updateDisplay = (q) => {
    const validQ = Math.max(0, Math.round((parseFloat(q) || 0) * 1000) / 1000);
    const lineTotal = Math.round(validQ * price * 100) / 100;
    formulaEl.textContent = `${validQ.toFixed(3)} ${unit} × LKR ${price.toFixed(2)}`;
    totalEl.textContent = `LKR ${lineTotal.toFixed(2)}`;

    if (validQ > stock) {
      stockWarnEl.style.display = 'block';
      confirmBtn.disabled = true;
    } else {
      stockWarnEl.style.display = 'none';
      confirmBtn.disabled = validQ <= 0;
    }

    m.querySelectorAll('.loose-preset-btn[data-qval]').forEach(btn => {
      const val = parseFloat(btn.dataset.qval);
      btn.classList.toggle('active', Math.abs(val - validQ) < 0.001);
    });
  };

  qtyInput.oninput = () => {
    const q = parseFloat(qtyInput.value) || 0;
    const rupee = Math.round(q * price * 100) / 100;
    rupeeInput.value = rupee > 0 ? rupee : '';
    updateDisplay(q);
  };

  rupeeInput.oninput = () => {
    const rup = parseFloat(rupeeInput.value) || 0;
    if (rup > 0 && price > 0) {
      const q = Math.round((rup / price) * 1000) / 1000;
      qtyInput.value = q;
      updateDisplay(q);
    } else {
      qtyInput.value = '';
      updateDisplay(0);
    }
  };

  m.querySelectorAll('.loose-preset-btn[data-qval]').forEach(btn => {
    btn.onclick = () => {
      const val = parseFloat(btn.dataset.qval);
      qtyInput.value = val;
      const rupee = Math.round(val * price * 100) / 100;
      rupeeInput.value = rupee > 0 ? rupee : '';
      updateDisplay(val);
      qtyInput.focus();
    };
  });

  m.querySelectorAll('.loose-preset-btn[data-rval]').forEach(btn => {
    btn.onclick = () => {
      const rup = parseFloat(btn.dataset.rval);
      rupeeInput.value = rup;
      if (rup > 0 && price > 0) {
        const q = Math.round((rup / price) * 1000) / 1000;
        qtyInput.value = q;
        updateDisplay(q);
      }
      qtyInput.focus();
    };
  });

  m.querySelectorAll('[data-x]').forEach(el => el.onclick = m.close);

  m.querySelector('#looseMeasureForm').onsubmit = e => {
    e.preventDefault();
    const finalQ = Math.round((parseFloat(qtyInput.value) || 0) * 1000) / 1000;
    if (finalQ <= 0) return toast('Please enter a valid quantity', 1);
    if (finalQ > stock) return toast(`Available stock is only ${stock} ${unit}`, 1);
    m.close();
    onConfirm(finalQ);
  };

  updateDisplay(initQ);
  setTimeout(() => {
    qtyInput.focus();
    qtyInput.select();
  }, 50);
}

/* ==========================================================================
   HOLD / PARK BILLS ENGINE
   ========================================================================== */
function holdCurrentBill(autoConfirmRef = null) {
  if (!cart || !cart.length) return toast(t('cartEmpty'), 1);
  const existing = getHeldBills();
  if (existing.length >= 30) return toast('Maximum 30 held bills reached. Please recall or clear some first.', 1);

  const subtotal = Math.round(cart.reduce((s, l) => s + l.price * l.qty * (1 - (l.disc || 0) / 100), 0) * 100) / 100;
  const discount = Math.max(0, parseFloat($('#posDiscount')?.value) || 0);
  const total = Math.max(0, Math.round((subtotal - discount) * 100) / 100);
  const totalQty = cart.reduce((s, l) => s + (+l.qty || 0), 0);

  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const defaultRef = `Customer #${existing.length + 1} (${timeStr})`;

  const commitHold = (labelText) => {
    const heldRecord = {
      id: 'HB-' + Date.now(),
      ref: (labelText || '').trim() || defaultRef,
      time: now.toISOString(),
      cart: [...cart],
      discount,
      subtotal,
      total,
      totalQty,
      kotNote: $('#posKotNote')?.value?.trim() || '',
      customerId: $('#posCreditCustomer')?.value || null
    };
    const latest = getHeldBills();
    latest.unshift(heldRecord);
    saveHeldBills(latest);
    cart = [];
    toast(`⏸️ Bill held: ${heldRecord.ref}`);
    vPos();
  };

  if (autoConfirmRef !== null) {
    commitHold(autoConfirmRef);
    return;
  }

  const m = modal(`
    <div class="modal-header">
      <div style="display:flex; align-items:center; gap:8px;">
        <span style="font-size:22px;">⏸️</span>
        <div>
          <h3 class="modal-title" style="margin:0;">Hold / Park Current Bill</h3>
          <small class="muted">${cart.length} item(s) · Total ${fmt(total)} — Serve next customer &amp; resume later</small>
        </div>
      </div>
      <button class="modal-close-x" data-x>✕</button>
    </div>

    <form id="holdBillForm" class="auth-form" style="gap:14px;">
      <label class="field-wrap">
        <span class="field-label">Customer / Reference Label</span>
        <input id="holdRefInput" type="text" value="${esc(defaultRef)}" placeholder="e.g. Blue Shirt Guy, Table 4, Auntie" autofocus style="height:42px; font-size:14px; font-weight:700;">
      </label>

      <div>
        <span class="muted small" style="display:block; margin-bottom:6px; font-weight:700;">Quick Touch Labels:</span>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button type="button" class="btn btn-sm btn-ghost btn-hold-tag" data-tag="Customer Fetching Item (${timeStr})">🛒 Fetching Item</button>
          <button type="button" class="btn btn-sm btn-ghost btn-hold-tag" data-tag="Waiting Customer (${timeStr})">⏳ Waiting</button>
          <button type="button" class="btn btn-sm btn-ghost btn-hold-tag" data-tag="Table 1">🍽️ Table 1</button>
          <button type="button" class="btn btn-sm btn-ghost btn-hold-tag" data-tag="Table 2">🍽️ Table 2</button>
          <button type="button" class="btn btn-sm btn-ghost btn-hold-tag" data-tag="Counter Hold (${timeStr})">🏪 Counter</button>
        </div>
      </div>

      <div class="modal-actions" style="margin-top:6px;">
        <button type="button" class="btn btn-ghost" data-x>${t('cancel')}</button>
        <button type="submit" class="btn btn-primary" style="font-weight:800; padding:10px 20px;">⏸️ Hold Bill &amp; Start Next</button>
      </div>
    </form>
  `);

  m.querySelectorAll('[data-x]').forEach(el => el.onclick = m.close);
  const refInp = m.querySelector('#holdRefInput');
  setTimeout(() => { if (refInp) { refInp.focus(); refInp.select(); } }, 40);

  m.querySelectorAll('.btn-hold-tag').forEach(btn => {
    btn.onclick = () => {
      refInp.value = btn.dataset.tag;
    };
  });

  m.querySelector('#holdBillForm').onsubmit = e => {
    e.preventDefault();
    const label = refInp.value.trim();
    m.close();
    commitHold(label);
  };
}

function showHeldBillsModal() {
  const held = getHeldBills();
  const m = modal(`
    <div class="modal-header">
      <div style="display:flex; align-items:center; gap:8px;">
        <span style="font-size:22px;">📋</span>
        <div>
          <h3 class="modal-title" style="margin:0;">Parked &amp; Held Bills (${held.length})</h3>
          <small class="muted">Resume a held bill to add more items or complete payment</small>
        </div>
      </div>
      <button class="modal-close-x" data-x>✕</button>
    </div>

    <div style="max-height:500px; overflow-y:auto; padding:8px 0;">
      ${!held.length ? `
        <div class="cart-empty-state" style="padding:40px 20px;">
          <svg viewBox="0 0 24 24" width="48" height="48" stroke="currentColor" fill="none"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
          <div style="font-weight:800; font-size:15px; margin-top:8px;">No Parked Bills</div>
          <small class="muted">Tap "Hold" in POS to park an active customer bill.</small>
        </div>
      ` : `
        <div class="held-bills-grid">
          ${held.map(b => `
            <div class="held-bill-card">
              <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:8px;">
                <div>
                  <div style="font-weight:800; font-size:14.5px; color:var(--text-main);">${esc(b.ref)}</div>
                  <small class="muted" style="font-size:11px;">Parked at ${new Date(b.time).toLocaleTimeString()} (${new Date(b.time).toLocaleDateString()})</small>
                </div>
                <span class="badge-mini" style="background:rgba(99,102,241,0.12); color:var(--brand); font-weight:800;">
                  ${b.cart.length} items (${Number.isInteger(b.totalQty) ? b.totalQty : (+b.totalQty).toFixed(2)})
                </span>
              </div>

              <div style="font-size:12px; color:var(--text-muted); margin-bottom:10px; max-height:60px; overflow-y:auto; background:var(--bg-input); padding:6px 10px; border-radius:6px;">
                ${b.cart.map(i => `${esc(i.name)} × ${i.qty}`).join(', ')}
              </div>

              <div style="display:flex; justify-content:space-between; align-items:center; border-top:1px dashed var(--border-card); padding-top:8px;">
                <div>
                  <span class="muted" style="font-size:11px;">Total Payable:</span>
                  <div style="font-weight:900; font-size:15px; color:var(--text-main);">LKR ${(+(b.total || 0)).toFixed(2)}</div>
                </div>

                <div style="display:flex; gap:8px;">
                  <button type="button" class="btn btn-sm btn-danger" data-del-held="${b.id}" title="Discard parked bill">🗑️ Discard</button>
                  <button type="button" class="btn btn-sm btn-primary" data-resume-held="${b.id}" style="font-weight:800;">▶️ Resume Bill</button>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      `}
    </div>

    <div class="modal-actions" style="margin-top:14px; display:flex; justify-content:space-between; align-items:center;">
      ${held.length > 0 ? `
        <button type="button" class="btn btn-ghost text-danger" id="btnClearAllHeld" style="font-size:12px;">Clear All (${held.length})</button>
      ` : `<div></div>`}
      <button type="button" class="btn btn-primary" data-x>${t('close')}</button>
    </div>
  `, true);

  m.querySelectorAll('[data-x]').forEach(el => el.onclick = m.close);

  m.querySelectorAll('[data-del-held]').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.delHeld;
      const list = getHeldBills().filter(h => h.id !== id);
      saveHeldBills(list);
      m.close();
      showHeldBillsModal();
      vPos();
    };
  });

  m.querySelectorAll('[data-resume-held]').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.resumeHeld;
      let list = getHeldBills();
      const target = list.find(h => h.id === id);
      if (!target) return;

      // If current cart also has items, automatically park/hold the current cart so nothing is lost!
      if (cart.length > 0) {
        const curSub = Math.round(cart.reduce((s, l) => s + l.price * l.qty * (1 - (l.disc || 0) / 100), 0) * 100) / 100;
        const curDisc = Math.max(0, parseFloat($('#posDiscount')?.value) || 0);
        const curTot = Math.max(0, Math.round((curSub - curDisc) * 100) / 100);
        const curQty = cart.reduce((s, l) => s + (+l.qty || 0), 0);
        const now = new Date();
        const tStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        list = list.filter(h => h.id !== id);
        list.unshift({
          id: 'HB-' + Date.now(),
          ref: `Swapped Cart (${tStr})`,
          time: now.toISOString(),
          cart: [...cart],
          discount: curDisc,
          subtotal: curSub,
          total: curTot,
          totalQty: curQty,
          kotNote: $('#posKotNote')?.value?.trim() || '',
          customerId: $('#posCreditCustomer')?.value || null
        });
        toast(`Active cart auto-held as "Swapped Cart" & resumed "${target.ref}"`);
      } else {
        list = list.filter(h => h.id !== id);
        toast(`▶️ Resumed "${target.ref}" — add items or complete payment`);
      }

      cart = [...target.cart];
      saveHeldBills(list);
      m.close();
      vPos();
      setTimeout(() => {
        if ($('#posDiscount') && target.discount) {
          $('#posDiscount').value = target.discount;
          $('#posDiscount').dispatchEvent(new Event('input'));
        }
        if ($('#posKotNote') && target.kotNote) {
          $('#posKotNote').value = target.kotNote;
        }
      }, 100);
    };
  });

  const clearAllBtn = m.querySelector('#btnClearAllHeld');
  if (clearAllBtn) {
    clearAllBtn.onclick = () => {
      if (confirm('Are you sure you want to discard all parked bills?')) {
        saveHeldBills([]);
        m.close();
        toast('All parked bills cleared');
        vPos();
      }
    };
  }
}


/* ==========================================================================
   RECENT BILLS, INVOICE REPRINT & RETURNS / REFUNDS
   ========================================================================== */
async function showRecentBillsModal() {
  const recentSales = await call('sales:recent').catch(() => []);
  const m = modal(`
    <div class="modal-header">
      <div style="display:flex; align-items:center; gap:8px;">
        <span style="font-size:22px;">🔍</span>
        <div>
          <h3 class="modal-title" style="margin:0;">Recent Bills & Returns</h3>
          <small class="muted">Search invoices, reprint thermal bills, or process item returns</small>
        </div>
      </div>
      <button class="modal-close-x" data-x>✕</button>
    </div>

    <div style="margin-bottom:12px; display:flex; gap:10px;">
      <input id="recentSearchInput" placeholder="Enter invoice number (e.g. INV-000012) and press Enter ↵" style="flex:1; font-weight:700;" autofocus>
      <button type="button" class="btn btn-primary" id="btnSearchInv">Search</button>
    </div>

    <div style="max-height:420px; overflow-y:auto; border:1px solid var(--border-card); border-radius:10px;">
      <table style="width:100%; font-size:12px;">
        <thead>
          <tr style="background:var(--bg-input); text-align:left;">
            <th style="padding:8px 10px;">Invoice #</th>
            <th style="padding:8px 10px;">Date & Time</th>
            <th style="padding:8px 10px;">Cashier</th>
            <th style="padding:8px 10px;">Method</th>
            <th style="padding:8px 10px; text-align:right;">Total</th>
            <th style="padding:8px 10px;">Status</th>
            <th style="padding:8px 10px; text-align:right;">Action</th>
          </tr>
        </thead>
        <tbody id="recentSalesTbody">
          ${recentSales.map(s => `
            <tr style="border-bottom:1px solid var(--border-card);">
              <td style="padding:8px 10px; font-weight:800; font-family:monospace;">${esc(s.InvoiceNo)}</td>
              <td style="padding:8px 10px; color:var(--text-muted);">${s.CreatedAt}</td>
              <td style="padding:8px 10px;">${esc(s.Cashier || 'Cashier')}</td>
              <td style="padding:8px 10px;"><span class="pill info">${esc(s.PaymentMethod)}</span></td>
              <td style="padding:8px 10px; text-align:right; font-weight:800;">LKR ${(+(s.Total || 0)).toFixed(2)}</td>
              <td style="padding:8px 10px;">
                <span class="pill ${s.Status === 'Refunded' ? 'no' : 'ok'}">${esc(s.Status || 'Completed')}</span>
              </td>
              <td style="padding:8px 10px; text-align:right;">
                <button type="button" class="btn btn-sm btn-ghost" data-view-inv="${s.InvoiceNo}">View / Reprint</button>
              </td>
            </tr>
          `).join('') || `<tr><td colspan="7" class="muted" style="text-align:center; padding:30px;">No sales recorded yet</td></tr>`}
        </tbody>
      </table>
    </div>

    <div class="modal-actions" style="margin-top:14px;">
      <button type="button" class="btn btn-primary" data-x>${t('close')}</button>
    </div>
  `, true);

  m.querySelectorAll('[data-x]').forEach(el => el.onclick = m.close);

  const doSearch = () => {
    const inv = m.querySelector('#recentSearchInput').value.trim();
    if (!inv) return;
    m.close();
    showInvoiceActionModal(inv);
  };

  m.querySelector('#btnSearchInv').onclick = doSearch;
  m.querySelector('#recentSearchInput').onkeydown = e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      doSearch();
    }
  };

  m.querySelectorAll('[data-view-inv]').forEach(btn => {
    btn.onclick = () => {
      m.close();
      showInvoiceActionModal(btn.dataset.viewInv);
    };
  });
}

async function showInvoiceActionModal(invoiceNo) {
  let data;
  try {
    data = await call('sales:getByInvoice', { invoiceNo });
  } catch (err) {
    return toast(err.message, 1);
  }

  const { sale, items, shopSettings } = data;

  const m = modal(`
    <div class="modal-header">
      <div style="display:flex; align-items:center; gap:8px;">
        <span style="font-size:22px;">🧾</span>
        <div>
          <h3 class="modal-title" style="margin:0;">Invoice ${esc(sale.InvoiceNo)}</h3>
          <small class="muted">${new Date(sale.CreatedAt).toLocaleString()} · Cashier: ${esc(sale.Cashier || 'Cashier')}</small>
        </div>
      </div>
      <button class="modal-close-x" data-x>✕</button>
    </div>

    <div style="max-height:480px; overflow-y:auto; padding:4px;">
      <div style="display:flex; justify-content:space-between; background:var(--bg-input); padding:10px 14px; border-radius:10px; margin-bottom:12px; font-size:12.5px;">
        <div>Payment Method: <b>${esc(sale.PaymentMethod)}</b> ${sale.CustomerName ? `· Customer: <b>${esc(sale.CustomerName)}</b>` : ''}</div>
        <div>Status: <span class="pill ${sale.Status === 'Refunded' ? 'no' : 'ok'}">${esc(sale.Status || 'Completed')}</span></div>
      </div>

      <table style="width:100%; font-size:12px; border:1px solid var(--border-card); border-radius:8px; overflow:hidden; margin-bottom:12px;">
        <thead>
          <tr style="background:var(--bg-input); text-align:left;">
            <th style="padding:6px 10px;">Item Description</th>
            <th style="padding:6px 10px; text-align:center;">Qty</th>
            <th style="padding:6px 10px; text-align:right;">Price</th>
            <th style="padding:6px 10px; text-align:right;">Line Total</th>
          </tr>
        </thead>
        <tbody>
          ${items.map(it => `
            <tr style="border-bottom:1px solid var(--border-card);">
              <td style="padding:6px 10px;"><b>${esc(it.ItemName)}</b></td>
              <td style="padding:6px 10px; text-align:center;">${it.Qty} ${esc(it.Unit || 'pcs')}</td>
              <td style="padding:6px 10px; text-align:right;">${(+it.UnitPrice).toFixed(2)}</td>
              <td style="padding:6px 10px; text-align:right; font-weight:800;">LKR ${(+it.LineTotal).toFixed(2)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div style="display:flex; flex-direction:column; gap:4px; font-size:12.5px; background:var(--bg-panel); padding:10px 14px; border-radius:8px; border:1px solid var(--border-card);">
        <div style="display:flex; justify-content:space-between;"><span class="muted">Subtotal:</span><span>LKR ${((+sale.Total) + (+sale.Discount)).toFixed(2)}</span></div>
        ${sale.Discount > 0 ? `<div style="display:flex; justify-content:space-between;"><span class="muted">Discount:</span><span style="color:#ef4444;">- LKR ${(+(sale.Discount)).toFixed(2)}</span></div>` : ''}
        <div style="display:flex; justify-content:space-between; font-weight:900; font-size:15px; border-top:1px dashed var(--border-card); padding-top:4px;">
          <span>Grand Total:</span><span>LKR ${(+(sale.Total)).toFixed(2)}</span>
        </div>
        <div style="display:flex; justify-content:space-between;"><span class="muted">Paid:</span><span>LKR ${(+(sale.Paid)).toFixed(2)}</span></div>
        <div style="display:flex; justify-content:space-between;"><span class="muted">Balance / Change:</span><span>LKR ${(+(sale.Balance)).toFixed(2)}</span></div>
      </div>
    </div>

    <div class="modal-actions" style="margin-top:14px; display:flex; justify-content:space-between; align-items:center;">
      <button type="button" class="btn btn-ghost" data-x>${t('close')}</button>
      <div style="display:flex; gap:8px;">
        <button type="button" class="btn btn-danger" id="btnStartRefund">↩️ Process Return / Refund</button>
        <button type="button" class="btn btn-primary" id="btnReprintInv">🖨️ Reprint Thermal Bill</button>
      </div>
    </div>
  `, true);

  m.querySelectorAll('[data-x]').forEach(el => el.onclick = m.close);

  m.querySelector('#btnReprintInv').onclick = () => {
    const printArea = document.getElementById('printableReceiptArea');
    if (printArea) {
      printArea.className = '';
      printArea.innerHTML = renderStandardReceiptHtml({
        invoiceNo: sale.InvoiceNo,
        createdAt: sale.CreatedAt,
        cashier: sale.Cashier,
        lines: items.map(i => ({ name: i.ItemName, price: i.UnitPrice, qty: i.Qty, disc: i.DiscountPct || 0, unit: i.Unit })),
        subtotal: (+sale.Total) + (+sale.Discount),
        discount: sale.Discount,
        total: sale.Total,
        paid: sale.Paid,
        balance: sale.Balance,
        paymentMethod: sale.PaymentMethod,
        cashAmount: sale.CashAmount,
        cardAmount: sale.CardAmount,
        customerName: sale.CustomerName
      }, shopSettings);
    }
    window.print();
    toast(`Reprinting invoice ${sale.InvoiceNo}`);
  };

  m.querySelector('#btnStartRefund').onclick = () => {
    m.close();
    showReturnItemModal(data);
  };
}

function promptManagerPinModal(reasonText) {
  return new Promise(resolve => {
    const m = modal(`
      <div class="modal-header">
        <div style="display:flex; align-items:center; gap:8px;">
          <span style="font-size:22px;">🔐</span>
          <div>
            <h3 class="modal-title" style="margin:0;">Manager PIN Approval Required</h3>
            <small class="muted">${esc(reasonText)}</small>
          </div>
        </div>
        <button class="modal-close-x" data-x>✕</button>
      </div>
      <form id="mgrPinForm" class="auth-form" style="gap:14px;">
        <label class="field-wrap">
          <span class="field-label">Enter Manager PIN / Password *</span>
          <input id="mgrPinInput" type="password" inputmode="numeric" placeholder="••••" required autofocus style="font-size:20px; text-align:center; letter-spacing:4px; font-weight:800; height:46px;">
        </label>
        <div class="modal-actions">
          <button type="button" class="btn btn-ghost" data-x>${t('cancel')}</button>
          <button type="submit" class="btn btn-primary" style="font-weight:800;">🔓 Approve &amp; Continue</button>
        </div>
      </form>
    `);
    const cancel = () => { m.close(); resolve(null); };
    m.querySelectorAll('[data-x]').forEach(el => el.onclick = cancel);
    const inp = m.querySelector('#mgrPinInput');
    setTimeout(() => { if (inp) inp.focus(); }, 40);
    m.querySelector('#mgrPinForm').onsubmit = async e => {
      e.preventDefault();
      const pin = inp.value.trim();
      if (!pin) return;
      try {
        await call('audit:verifyPin', { pin });
        m.close();
        resolve(pin);
      } catch (err) {
        toast(err.message, 1);
        inp.value = '';
        inp.focus();
      }
    };
  });
}

function showReturnItemModal({ sale, items, shopSettings }) {
  const m = modal(`
    <div class="modal-header">
      <div style="display:flex; align-items:center; gap:8px;">
        <span style="font-size:22px;">↩️</span>
        <div>
          <h3 class="modal-title" style="margin:0;">Item Return & Refund: ${esc(sale.InvoiceNo)}</h3>
          <small class="muted">Select items to return and restore to inventory</small>
        </div>
      </div>
      <button class="modal-close-x" data-x>✕</button>
    </div>

    <form id="refundForm">
      <div style="max-height:420px; overflow-y:auto; padding:4px;">
        <table style="width:100%; font-size:12px; border:1px solid var(--border-card); border-radius:8px; margin-bottom:12px;">
          <thead>
            <tr style="background:var(--bg-input); text-align:left;">
              <th style="padding:6px 8px; width:40px;">Return</th>
              <th style="padding:6px 8px;">Item Description</th>
              <th style="padding:6px 8px; text-align:right;">Price</th>
              <th style="padding:6px 8px; text-align:center;">Sold Qty</th>
              <th style="padding:6px 8px; text-align:center; width:100px;">Return Qty</th>
              <th style="padding:6px 8px; text-align:right;">Refund (LKR)</th>
            </tr>
          </thead>
          <tbody>
            ${items.map((it, idx) => `
              <tr style="border-bottom:1px solid var(--border-card);">
                <td style="padding:6px 8px; text-align:center;">
                  <input type="checkbox" class="refund-chk" data-idx="${idx}" checked>
                </td>
                <td style="padding:6px 8px;"><b>${esc(it.ItemName)}</b></td>
                <td style="padding:6px 8px; text-align:right;">${(+it.UnitPrice).toFixed(2)}</td>
                <td style="padding:6px 8px; text-align:center;">${it.Qty} ${esc(it.Unit || 'pcs')}</td>
                <td style="padding:6px 8px; text-align:center;">
                  <input type="number" min="0.001" max="${it.Qty}" step="any" value="${it.Qty}" class="refund-qty-input" data-idx="${idx}" style="width:80px; padding:4px 6px; font-weight:700; text-align:center;">
                </td>
                <td style="padding:6px 8px; text-align:right; font-weight:800;" class="refund-line-val" data-idx="${idx}">
                  LKR ${(+it.LineTotal).toFixed(2)}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:12px;">
          <label class="field-wrap" style="margin:0;">
            <span class="field-label">Refund Method</span>
            <select id="refundMethodSelect">
              <option value="Cash">Cash Refund</option>
              <option value="Card">Card Reversal</option>
              <option value="Credit">Store Credit / Customer Account</option>
            </select>
          </label>
          <label class="field-wrap" style="margin:0;">
            <span class="field-label">Reason for Return *</span>
            <select id="refundReasonSelect">
              <option value="Customer Changed Mind">Customer Changed Mind</option>
              <option value="Damaged / Defective">Damaged / Defective Item</option>
              <option value="Wrong Item Given">Wrong Item Given</option>
              <option value="Expired / Spoiled">Expired / Quality Issue</option>
              <option value="Other">Other Reason</option>
            </select>
          </label>
        </div>

        <div class="total-payable-banner" style="background:#ef4444; margin-bottom:10px;">
          <div>
            <div class="total-banner-label">TOTAL REFUND AMOUNT</div>
            <small style="font-size:10.5px; opacity:0.9;">Stock will be automatically added back to inventory</small>
          </div>
          <div class="total-banner-amount" id="totalRefundBanner">LKR 0.00</div>
        </div>
      </div>

      <div class="modal-actions" style="margin-top:10px;">
        <button type="button" class="btn btn-ghost" data-x>${t('cancel')}</button>
        <button type="submit" class="btn btn-danger" style="font-weight:800;">✓ Confirm Refund & Restock</button>
      </div>
    </form>
  `, true);

  m.querySelectorAll('[data-x]').forEach(el => el.onclick = m.close);

  const calcRefundTotal = () => {
    let tot = 0;
    m.querySelectorAll('.refund-chk').forEach(chk => {
      const idx = +chk.dataset.idx;
      const qtyInput = m.querySelector(`.refund-qty-input[data-idx="${idx}"]`);
      const valEl = m.querySelector(`.refund-line-val[data-idx="${idx}"]`);
      if (chk.checked) {
        const q = parseFloat(qtyInput.value) || 0;
        const line = Math.round((items[idx].UnitPrice * q * (1 - (items[idx].DiscountPct || 0) / 100)) * 100) / 100;
        valEl.textContent = 'LKR ' + line.toFixed(2);
        tot += line;
      } else {
        valEl.textContent = '—';
      }
    });
    m.querySelector('#totalRefundBanner').textContent = 'LKR ' + tot.toFixed(2);
    return tot;
  };

  m.querySelectorAll('.refund-chk').forEach(c => c.onchange = calcRefundTotal);
  m.querySelectorAll('.refund-qty-input').forEach(i => i.oninput = calcRefundTotal);
  calcRefundTotal();

  m.querySelector('#refundForm').onsubmit = async e => {
    e.preventDefault();
    const returnItems = [];
    m.querySelectorAll('.refund-chk').forEach(chk => {
      if (chk.checked) {
        const idx = +chk.dataset.idx;
        const q = parseFloat(m.querySelector(`.refund-qty-input[data-idx="${idx}"]`).value) || 0;
        if (q > 0) {
          returnItems.push({ itemId: items[idx].ItemId, qty: q });
        }
      }
    });

    if (!returnItems.length) return toast('Please select at least one item to return', 1);
    const refundMethod = m.querySelector('#refundMethodSelect').value;
    const reason = m.querySelector('#refundReasonSelect').value;

    let managerPin = null;
    if (me?.role === C) {
      const sec = await call('audit:getSecurityConfig').catch(() => ({}));
      if (sec.managerPinEnabled && sec.requirePinForRefund) {
        managerPin = await promptManagerPinModal(`Approve refund for ${sale.InvoiceNo}`);
        if (!managerPin) return;
      }
    }

    try {
      const res = await call('sales:refund', {
        saleId: sale.Id,
        items: returnItems,
        reason,
        refundMethod,
        managerPin
      });
      m.close();
      toast('Refund processed & stock restored!');

      const printArea = document.getElementById('printableReceiptArea');
      if (printArea) {
        printArea.className = '';
        printArea.innerHTML = renderThermalRefundSlipHtml(res, shopSettings);
      }
      window.print();
      vPos();
    } catch (err) {
      toast(err.message, 1);
    }
  };
}


/* ==========================================================================
   VIEW 2: POS TERMINAL (RAPID KEYBOARD WORKFLOW & ENTERPRISE REGISTER)
   ========================================================================== */
function getBestItemDiscount(it, activeDiscounts) {
  if (!it || !Array.isArray(activeDiscounts) || !activeDiscounts.length) return null;
  const price = +it.Price || 0;
  let best = null;
  let bestPct = 0;

  for (const d of activeDiscounts) {
    let matches = false;
    if (d.Scope === 'All') {
      matches = true;
    } else if (d.Scope === 'Category') {
      const cats = Array.isArray(d.targets) ? d.targets : [];
      matches = cats.some(c => String(c).toLowerCase() === String(it.Category || '').toLowerCase());
    } else if (d.Scope === 'Item') {
      const ids = Array.isArray(d.targets) ? d.targets.map(Number) : [];
      matches = ids.includes(Number(it.Id));
    }
    if (!matches) continue;

    let pct = 0;
    if (d.DiscountType === 'Percent') {
      pct = Math.min(100, Math.max(0, +d.DiscountValue || 0));
    } else if (d.DiscountType === 'Fixed' && price > 0) {
      pct = Math.min(100, Math.max(0, Math.round(((+d.DiscountValue || 0) / price) * 10000) / 100));
    }
    if (pct > bestPct) {
      bestPct = pct;
      best = d;
    }
  }

  if (!best || bestPct <= 0) return null;
  const finalPrice = Math.max(0, Math.round(price * (1 - bestPct / 100) * 100) / 100);
  const badgeText = best.DiscountType === 'Percent'
    ? `-${Number(best.DiscountValue)}%`
    : `-LKR ${Number(best.DiscountValue).toFixed(0)}`;
  return { discount: best, pct: bestPct, finalPrice, badgeText };
}

async function vPos() {
  let activeShift = null;
  let customerList = [];
  let activeDiscounts = [];
  try {
    [items, activeShift, customerList, cachedReceiptSettings, activeDiscounts] = await Promise.all([
      call('items:list'),
      call('shifts:current').catch(() => null),
      call('customers:list').catch(() => []),
      call('settings:getReceipt').catch(() => ({})),
      call('discounts:active').catch(() => [])
    ]);
  } catch (err) {
    items = await call('items:list').catch(() => []);
  }

  const heldCount = getHeldBills().length;
  posPaymentMethod = 'Cash';
  posBillDiscount = 0;

  let selectedTileIndex = 0;
  let isNavigatingGrid = false;

  const getSubtotal = () => Math.round(cart.reduce((s, l) => s + l.price * l.qty * (1 - (l.disc || 0) / 100), 0) * 100) / 100;
  const getDiscount = () => Math.max(0, parseFloat($('#posDiscount')?.value) || 0);
  const getTotal = () => Math.max(0, Math.round((getSubtotal() - getDiscount()) * 100) / 100);

  const viewEl = $('#view');
  if (viewEl) viewEl.classList.add('pos-view-mode');

  $('#view').innerHTML = `
    <div class="pos-layout">
      <!-- Left: Fast Catalog & Search Section -->
      <section class="pos-catalog">
        ${!activeShift ? `
          <!-- Morning Drawer Open Warning Banner -->
          <div id="posOpenDrawerBanner" style="background:linear-gradient(135deg, rgba(239,68,68,0.12) 0%, rgba(245,158,11,0.08) 100%); border:1px solid rgba(239,68,68,0.35); border-radius:12px; padding:10px 16px; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; cursor:pointer;">
            <div style="display:flex; align-items:center; gap:10px;">
              <span style="font-size:22px;">💵</span>
              <div>
                <b style="color:#b91c1c; font-size:13.5px;">Cash Drawer is Currently Closed for Today!</b>
                <div class="muted small" style="color:var(--text-main); font-size:12px;">Click here to enter your morning starting float (e.g. LKR 5,000) so day-end sales and cash tally perfectly.</div>
              </div>
            </div>
            <button type="button" class="btn btn-sm btn-danger" style="font-weight:800; white-space:nowrap;">🟢 Open Drawer (F9)</button>
          </div>
        ` : ''}

        <!-- Search Bar with Instant Type / Scan Hint & Mobile Reload Shortcut -->
        <div class="pos-search-bar">
          <div class="pos-search-bar-wrap">
            <svg class="pos-search-icon" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input id="q" placeholder="${esc(currentShopProfile?.searchPlaceholder || t('searchPos'))}" autofocus autocomplete="off">
            <span class="pos-shortcut-hint-pill">Type / Scan</span>
          </div>
          <button type="button" class="pos-reload-quick-btn" id="posTopReloadBtn" title="Mobile Reloads & Airtime (Dialog, Mobitel, Airtel, Hutch) · Shortcut: F6">
            <span>📱</span>
            <span>Reload (F6)</span>
          </button>
        </div>

        <!-- Category Chips -->
        <div id="cats" class="category-chips"></div>

        <!-- Product Grid (5 Items Per Line) with Arrow Key Navigation -->
        <div id="grid" class="pos-grid"></div>
      </section>

      <!-- Right: Enterprise Cart & Cash Register Panel (Prominent & Spacious) -->
      <aside class="pos-cart-panel">
        <div class="cart-header">
          <div class="cart-title-wrap">
            <div class="cart-title-icon">🧾</div>
            <div>
              <h3 class="cart-title">${t('currentBill')}</h3>
              <span class="cart-count-pill" id="cartCountPill">0 items (0 pcs)</span>
            </div>
          </div>

          <div class="cart-header-actions">
            <!-- Touch Keypad Toggle -->
            <button type="button" class="print-toggle-btn ${localStorage.getItem('kade_touch_pad') === '1' ? 'active' : ''}" id="posTouchPadToggle" title="Show/Hide On-Screen Touch Keypad">
              <span>🔢</span>
              <span>Pad</span>
            </button>

            <!-- Print Receipt ON/OFF Toggle -->
            <button type="button" class="print-toggle-btn ${posAutoPrint ? 'active' : ''}" id="posPrintToggle" title="Toggle Auto Receipt Printing">
              <span>🖨️</span>
              <span id="posPrintToggleText">${posAutoPrint ? t('printOn') : t('printOff')}</span>
            </button>

            <!-- Clear Bill -->
            <button id="clr" class="cart-clear-btn" title="Clear Bill">
              <span>✕</span>
              <span>${t('clearBill')}</span>
            </button>
          </div>
        </div>

        <!-- POS Register Quick Toolbar (Shift, Reload, Hold, Held, Bills) in a dedicated modern 5-button strip -->
        <div class="pos-register-toolbar">
          <button type="button" class="reg-tool-btn ${activeShift ? 'active-shift' : 'offline-shift'}" id="posShiftBtn" title="Cash Drawer & Balancing (F9)" style="${!activeShift ? 'background:rgba(239,68,68,0.1); border-color:#ef4444; color:#dc2626;' : ''}">
            <span class="rt-status-dot ${activeShift ? 'online' : 'offline'}" style="${!activeShift ? 'background:#ef4444; box-shadow:0 0 6px #ef4444;' : ''}"></span>
            <span class="rt-label" style="font-weight:800;">${activeShift ? `Till: LKR ${Math.round(+(activeShift.ExpectedCash || activeShift.StartingFloat || 0)).toLocaleString('en-LK')}` : '🔴 Open Drawer'}</span>
          </button>

          <button type="button" class="reg-tool-btn" id="posReloadBtn" title="Mobile Reloads & Airtime (Dialog, Mobitel, Airtel, Hutch) · F6">
            <span class="rt-icon">📱</span>
            <span class="rt-label">Reload</span>
          </button>

          <button type="button" class="reg-tool-btn" id="posHoldBtn" title="Park current customer cart">
            <span class="rt-icon">⏸️</span>
            <span class="rt-label">Hold</span>
          </button>

          <button type="button" class="reg-tool-btn" id="posHeldBillsBtn" title="View & recall parked bills">
            <span class="rt-icon">📋</span>
            <span class="rt-label">Held</span>
            <span class="rt-badge" id="heldBillsCountBadge" style="${heldCount > 0 ? '' : 'display:none;'}">${heldCount}</span>
          </button>

          <button type="button" class="reg-tool-btn" id="posRecentBillsBtn" title="Search recent invoices, reprint & returns">
            <span class="rt-icon">🔍</span>
            <span class="rt-label">Bills</span>
          </button>
        </div>

        <!-- Cart Lines Stream -->
        <div id="lines" class="cart-lines"></div>

        <!-- Checkout Summary -->
        <div class="cart-summary">
          <!-- Kitchen / Table Note (shown when KOT items are in cart) -->
          <div id="posKotNoteWrap" style="display:none; margin-bottom:8px;">
            <input id="posKotNote" type="text" placeholder="🍳 Kitchen / Table Note (e.g. Table 4, Less Spicy, Takeaway)" style="width:100%; font-size:12px; padding:7px 10px; border:1px dashed var(--brand); border-radius:8px; background:rgba(99,102,241,0.05); font-weight:700;">
          </div>

          <!-- Subtotal -->
          <div class="cart-sum-row">
            <span class="cart-sum-label">${t('subtotal')}</span>
            <b id="posSubtot" class="cart-sum-value">LKR 0.00</b>
          </div>

          <!-- Bill Discount Input Field -->
          <div class="discount-field-row">
            <div class="disc-label-col">
              <span class="disc-title">${t('billDiscount')} (LKR)</span>
              <small class="disc-hint">Enter moves to Payment Method ↵</small>
            </div>
            <input id="posDiscount" type="number" min="0" step="1" value="0" placeholder="0">
          </div>

          <!-- Massive High-Contrast Grand Total Banner -->
          <div class="total-payable-banner">
            <div>
              <div class="total-banner-label">TOTAL PAYABLE</div>
              <small class="total-banner-sub">Net Payable Amount</small>
            </div>
            <div class="total-banner-amount" id="tot">LKR 0.00</div>
          </div>

          <!-- Payment Method Selector: Cash vs Card vs Split vs Credit -->
          <div class="pay-method-section">
            <div class="pay-method-header-row">
              <span class="pay-method-section-title">PAYMENT METHOD</span>
              <small class="pay-method-section-hint">Use ← / → Arrow keys · Enter to confirm</small>
            </div>
            <div class="pay-method-toggle">
              <button type="button" class="pay-method-btn active" data-meth="Cash">
                💵 ${t('cash')}
              </button>
              <button type="button" class="pay-method-btn" data-meth="Card">
                💳 ${t('card')}
              </button>
              <button type="button" class="pay-method-btn" data-meth="Split" title="Combined Cash and Card payment">
                ⚡ Split
              </button>
              <button type="button" class="pay-method-btn" data-meth="Credit" title="Store Credit / Naya Account">
                📒 Credit
              </button>
            </div>
          </div>

          <!-- Cash Received Inputs (Only visible in Cash mode) -->
          <div id="cashFieldsWrap" class="cash-fields-wrap">
            <div class="cash-received-box">
              <div class="cash-received-header">
                <span class="cash-received-label">${t('cashReceived')} (LKR) *</span>
                <small class="cash-received-hint">Press Enter to Complete ↵</small>
              </div>
              <input id="paid" type="text" inputmode="decimal" placeholder="0.00" autocomplete="off">
            </div>

            <div class="quick-cash-row">
              <button type="button" class="quick-cash-btn" data-add="500">+500</button>
              <button type="button" class="quick-cash-btn" data-add="1000">+1,000</button>
              <button type="button" class="quick-cash-btn" data-add="5000">+5,000</button>
              <button type="button" class="quick-cash-btn" id="qcExact">${t('exact')}</button>
            </div>

            <!-- Dynamic Balance / Change Status -->
            <div id="balanceBadge" class="balance-status-badge exact-or-change">
              <span class="balance-badge-label">${t('balance')}</span>
              <b id="bal" class="balance-badge-val">LKR 0.00</b>
            </div>
          </div>

          <!-- Card Ready Notification (Only visible in Card mode) -->
          <div id="cardFieldWrap" class="pay-card-indicator hide">
            <svg viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" fill="none"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>
            <div>
              <div style="font-weight:800;">${t('cardReady')}</div>
              <small style="font-size:10.5px; opacity:0.85;">Charge exact total on card terminal and press Complete Sale.</small>
            </div>
          </div>

          <!-- Split Payment Fields (Only visible in Split mode) -->
          <div id="splitFieldsWrap" class="hide" style="display:flex; flex-direction:column; gap:8px; background:var(--bg-input); padding:10px 12px; border-radius:10px; border:1px solid var(--border-card);">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span style="font-size:12px; font-weight:800; color:var(--text-main);">⚡ Dual Tender Split</span>
              <button type="button" class="btn btn-sm btn-ghost" id="btnSplit50" style="padding:2px 8px; font-size:11px;">50 / 50 Split</button>
            </div>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
              <label class="field-wrap" style="margin:0;">
                <span class="field-label" style="font-size:11px;">💵 Cash Portion (LKR)</span>
                <input id="splitCashAmt" type="number" min="0" step="any" placeholder="0.00" style="padding:8px 10px; font-size:13px; font-weight:700;">
              </label>
              <label class="field-wrap" style="margin:0;">
                <span class="field-label" style="font-size:11px;">💳 Card Portion (LKR)</span>
                <input id="splitCardAmt" type="number" min="0" step="any" placeholder="0.00" style="padding:8px 10px; font-size:13px; font-weight:700;">
              </label>
            </div>

            <div style="display:flex; flex-direction:column; gap:4px; margin-top:2px;">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <span class="field-label" style="font-size:11px;">Cash Received from Customer:</span>
                <small class="muted" style="font-size:10.5px;">For cash portion</small>
              </div>
              <input id="splitCashPaid" type="text" inputmode="decimal" placeholder="0.00" style="padding:8px 10px; font-size:14px; font-weight:800;">
            </div>

            <div id="splitBalanceBadge" class="balance-status-badge exact-or-change" style="padding:6px 10px; font-size:12px;">
              <span>Cash Change:</span>
              <b id="splitBal" style="font-size:14px;">LKR 0.00</b>
            </div>
          </div>

          <!-- Customer Credit Fields (Only visible in Credit mode) -->
          <div id="creditFieldsWrap" class="hide" style="display:flex; flex-direction:column; gap:8px; background:var(--bg-input); padding:10px 12px; border-radius:10px; border:1px solid var(--border-card);">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span style="font-size:12px; font-weight:800; color:var(--text-main);">📒 Store Credit (Naya)</span>
              <button type="button" class="btn btn-sm btn-ghost" id="btnAddCreditCust" style="padding:2px 8px; font-size:11px;">+ New Customer</button>
            </div>

            <label class="field-wrap" style="margin:0;">
              <span class="field-label" style="font-size:11px;">Select Customer Account *</span>
              <select id="posCreditCustomer" style="padding:8px 10px; font-size:13px; font-weight:700;">
                <option value="">-- Choose Customer --</option>
                ${(customerList || []).map(c => `
                  <option value="${c.Id}" data-limit="${c.CreditLimit}" data-bal="${c.CreditBalance}" data-name="${esc(c.Name)}">
                    ${esc(c.Name)} (${c.Phone || 'No phone'}) · Bal: LKR ${(+(c.CreditBalance || 0)).toFixed(2)}
                  </option>
                `).join('')}
              </select>
            </label>

            <div id="custCreditStatusBox" class="hide" style="background:var(--bg-panel); padding:8px 10px; border-radius:8px; border:1px solid var(--border-card); font-size:11.5px; display:flex; flex-direction:column; gap:3px;">
              <div style="display:flex; justify-content:space-between;">
                <span class="muted">Credit Limit:</span>
                <b id="ccLimit">LKR 0.00</b>
              </div>
              <div style="display:flex; justify-content:space-between;">
                <span class="muted">Current Balance:</span>
                <b id="ccBal" style="color:#ef4444;">LKR 0.00</b>
              </div>
              <div style="display:flex; justify-content:space-between;">
                <span class="muted">Available Credit:</span>
                <b id="ccAvail" style="color:#10b981;">LKR 0.00</b>
              </div>
              <div id="ccOverLimitWarn" class="hide" style="color:#ef4444; font-weight:800; margin-top:4px; font-size:11px; background:rgba(239,68,68,0.1); padding:4px 6px; border-radius:4px;">
                ⚠️ Sale total exceeds customer's credit limit!
              </div>
            </div>
          </div>

          <!-- On-Screen Touch POS Keypad (Toggleable via 🔢 Pad) -->
          <div id="posTouchPad" class="touch-keypad-wrap ${localStorage.getItem('kade_touch_pad') === '1' ? '' : 'hide'}">
            <div class="touch-keypad-bar">
              <span>Target: <b id="touchPadTargetLabel" style="color:var(--brand);">Cash Received</b></span>
              <span>Touch POS Keypad</span>
            </div>
            <div class="touch-keypad-grid">
              <button type="button" class="touch-key-btn" data-tkey="7">7</button>
              <button type="button" class="touch-key-btn" data-tkey="8">8</button>
              <button type="button" class="touch-key-btn" data-tkey="9">9</button>
              <button type="button" class="touch-key-btn danger-key" data-tkey="BACK">⌫</button>
              <button type="button" class="touch-key-btn" data-tkey="4">4</button>
              <button type="button" class="touch-key-btn" data-tkey="5">5</button>
              <button type="button" class="touch-key-btn" data-tkey="6">6</button>
              <button type="button" class="touch-key-btn action-key" data-tkey="CLR">Clear</button>
              <button type="button" class="touch-key-btn" data-tkey="1">1</button>
              <button type="button" class="touch-key-btn" data-tkey="2">2</button>
              <button type="button" class="touch-key-btn" data-tkey="3">3</button>
              <button type="button" class="touch-key-btn action-key" data-tkey="EXACT">Exact</button>
              <button type="button" class="touch-key-btn" data-tkey="0">0</button>
              <button type="button" class="touch-key-btn" data-tkey="00">00</button>
              <button type="button" class="touch-key-btn" data-tkey=".">.</button>
              <button type="button" class="touch-key-btn enter-key" data-tkey="ENTER">✓ Pay</button>
            </div>
          </div>

          <!-- Complete Sale Button -->
          <button id="pay" class="btn btn-primary btn-lg btn-block pos-checkout-btn">
            ✓ ${t('checkout')} (Enter)
          </button>
        </div>
      </aside>
    </div>
  `;

  const getVisibleItems = () => {
    const q = ($('#q')?.value || '').toLowerCase().trim();
    return items.filter(i => (cat === 'All' || i.Category === cat) && (i.Name + ' ' + (i.Barcode || '') + ' ' + i.Category).toLowerCase().includes(q));
  };

  const updateTileFocus = () => {
    const tiles = document.querySelectorAll('.item-tile');
    tiles.forEach((el, idx) => {
      if (isNavigatingGrid && idx === selectedTileIndex) {
        el.classList.add('active-keyboard-tile');
        el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      } else {
        el.classList.remove('active-keyboard-tile');
      }
    });
  };

  const drawGrid = () => {
    const registeredCatNames = (categories || []).map(c => c.Name);
    const templateCats = currentShopProfile?.categories || [];
    const cats = ['All', ...new Set([...registeredCatNames, ...items.map(i => i.Category).filter(Boolean), ...templateCats])];
    $('#cats').innerHTML = cats.map(c => `
      <button class="cat-chip ${c === cat ? 'on' : ''}" data-c="${esc(c)}">
        ${c === 'All' ? t('all') : esc(c)}
      </button>
    `).join('');

    const visible = getVisibleItems();
    if (selectedTileIndex >= visible.length) selectedTileIndex = Math.max(0, visible.length - 1);

    $('#grid').innerHTML = visible.map((i, idx) => {
      const promo = getBestItemDiscount(i, activeDiscounts);
      const isKot = Boolean(i.IsKOT);
      const batches = Array.isArray(i.batches) ? i.batches.filter(b => +b.Qty > 0) : [];
      const uniqPrices = [...new Set(batches.map(b => +b.SellingPrice))].sort((a, b) => a - b);
      const hasMultiPrice = !isKot && uniqPrices.length > 1;
      const priceLabel = hasMultiPrice
        ? `${fmt(uniqPrices[0])} – ${Number(uniqPrices[uniqPrices.length - 1]).toLocaleString('en-LK', { minimumFractionDigits: 0 })}`
        : (promo ? `<s class="muted" style="font-size:10px; font-weight:600; margin-right:4px;">${fmt(i.Price)}</s><span style="color:#10b981;">${fmt(promo.finalPrice)}</span>` : fmt(i.Price));
      return `
      <div class="item-tile ${(!isKot && i.Stock <= 0) ? 'out-of-stock' : ''} ${isNavigatingGrid && idx === selectedTileIndex ? 'active-keyboard-tile' : ''}" 
           style="--cat-hue:${hue(i.Category)}" 
           data-id="${i.Id}" 
           data-idx="${idx}">
        <span class="tile-enter-badge">↵ Add</span>
        ${promo ? `<span class="tile-promo-badge" title="${esc(promo.discount.Name)}">${esc(promo.badgeText)}</span>` : ''}
        ${isKot ? `<span class="tile-kot-badge" title="Kitchen Order Ticket (Made to Order)">🍳 KOT</span>` : ''}
        ${hasMultiPrice ? `<span class="tile-kot-badge" style="background:var(--brand);" title="Multiple selling prices available">${uniqPrices.length} Prices</span>` : ''}

        <div class="tile-img-box">
          ${i.ImageUrl ? `
            <img src="${esc(i.ImageUrl)}" class="tile-food-img" alt="${esc(i.Name)}" loading="lazy" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
            <div class="tile-img-fallback hide" style="background:hsl(${hue(i.Category)}, 70%, 93%); color:hsl(${hue(i.Category)}, 80%, 40%);">
              <span>${esc(i.Name.slice(0, 2).toUpperCase())}</span>
            </div>
          ` : `
            <div class="tile-img-fallback" style="background:hsl(${hue(i.Category)}, 70%, 93%); color:hsl(${hue(i.Category)}, 80%, 40%);">
              <span>${esc(i.Name.slice(0, 2).toUpperCase())}</span>
            </div>
          `}
        </div>

        <div>
          <div class="tile-name">
            ${esc(i.Name)}
            ${i.IsLoose ? `<span class="tile-loose-indicator" title="Loose / Sold by weight or measure">⚖️</span>` : ''}
          </div>
          <div class="tile-cat-badge">${esc(i.Category || 'General')}</div>
        </div>
        <div class="tile-bottom">
          <span class="tile-price">
            ${priceLabel}<small class="muted" style="font-size:10px; font-weight:600;">/${esc(i.Unit || 'pcs')}</small>
          </span>
          ${isKot
            ? `<span class="tile-stock" style="color:#d97706; background:rgba(245,158,11,0.12); padding:1px 6px; border-radius:6px; font-weight:800;">🍳 Made to Order</span>`
            : `<span class="tile-stock ${i.Stock <= 5 ? 'low' : ''}">${t('stock')}: ${Number.isInteger(+i.Stock) ? i.Stock : (+i.Stock).toFixed(3)} ${esc(i.Unit || 'pcs')}</span>`
          }
        </div>
      </div>
    `;
    }).join('') || `
      <div class="muted" style="grid-column:1/-1; text-align:center; padding:40px;">
        No products found matching your search.
      </div>
    `;
  };

  const calcBal = () => {
    const tot = getTotal();
    const paidInput = $('#paid');
    const badge = $('#balanceBadge');

    if (posPaymentMethod === 'Card') {
      paidInput.value = tot.toFixed(2);
      $('#bal').textContent = 'LKR 0.00';
      badge.className = 'balance-status-badge exact-or-change';
      return;
    }

    if (posPaymentMethod === 'Credit') {
      return;
    }

    if (posPaymentMethod === 'Split') {
      const cashAmt = Math.max(0, parseFloat($('#splitCashAmt')?.value) || 0);
      const splitPaid = parseFloat($('#splitCashPaid')?.value);
      const sBadge = $('#splitBalanceBadge');
      if (isNaN(splitPaid) || !$('#splitCashPaid')?.value.trim()) {
        $('#splitBal').textContent = '—';
        sBadge.className = 'balance-status-badge exact-or-change';
      } else if (splitPaid >= cashAmt) {
        $('#splitBal').textContent = fmt(splitPaid - cashAmt);
        sBadge.className = 'balance-status-badge exact-or-change';
      } else {
        $('#splitBal').textContent = t('shortBy') + ' ' + fmt(cashAmt - splitPaid);
        sBadge.className = 'balance-status-badge short';
      }
      return;
    }

    const p = parseFloat(paidInput.value);
    if (isNaN(p) || !paidInput.value.trim()) {
      $('#bal').textContent = '—';
      badge.className = 'balance-status-badge exact-or-change';
    } else if (p >= tot) {
      $('#bal').textContent = fmt(p - tot);
      badge.className = 'balance-status-badge exact-or-change';
    } else {
      $('#bal').textContent = t('shortBy') + ' ' + fmt(tot - p);
      badge.className = 'balance-status-badge short';
    }
  };

  const drawCart = (lastAddedId = null) => {
    const sub = getSubtotal();
    const tot = getTotal();
    const totalQtyCount = cart.reduce((s, l) => s + (+l.qty || 0), 0);
    const qtyStr = Number.isInteger(totalQtyCount) ? totalQtyCount : totalQtyCount.toFixed(3);

    $('#cartCountPill').textContent = `${cart.length} items (${qtyStr} pcs)`;

    $('#lines').innerHTML = cart.map((l, i) => `
      <div class="cart-line-card ${l.id === lastAddedId ? 'newly-added' : ''}" data-idx="${i}">
        <div class="cart-line-top">
          <div>
            <div class="cart-line-name">
              ${l.isReload ? `
                <span class="provider-badge ${String(l.reloadProvider || '').toLowerCase()}">📱 ${esc(l.reloadProvider || 'RELOAD')}</span>
                ${esc(l.name)}
              ` : `
                ${esc(l.name)}
                ${l.isKot ? `<span class="pill warn" style="font-size:9.5px; padding:1px 5px; margin-left:4px;">🍳 KOT</span>` : ''}
                ${l.isLoose ? `<span class="tile-loose-indicator" title="Loose item">⚖️</span>` : ''}
              `}
            </div>
            <div class="cart-line-meta">
              ${l.isReload ? `
                Mobile: <b style="font-family:monospace; color:var(--text-main); font-size:12px;">${esc(l.reloadMobile)}</b> · ${esc(l.reloadType || 'Reload')}${l.reloadPackage ? ` (${esc(l.reloadPackage)})` : ''}
              ` : `
                @ LKR ${l.price.toFixed(2)} / ${esc(l.unit || 'pcs')} · ${l.isKot ? `<span style="color:#d97706; font-weight:700;">Made to Order (KOT)</span>` : `In Stock: ${Number.isInteger(+l.stock) ? l.stock : (+l.stock).toFixed(3)} ${esc(l.unit || 'pcs')}`}
                ${l.promoName ? `<span class="pill ok" style="margin-left:6px; font-size:10px; padding:1px 6px;">🏷️ ${esc(l.promoName)}</span>` : ''}
              `}
            </div>
          </div>
          <button type="button" class="cart-line-del" data-rm="${i}" title="Remove item">✕</button>
        </div>

        <div class="cart-line-controls">
          ${l.isReload ? `
            <div style="font-size:12px; font-weight:800; color:var(--text-muted); display:flex; align-items:center; gap:4px; padding:4px 8px; background:var(--bg-card); border-radius:8px; border:1px solid var(--border-card);">
              <span>QTY: 1 reload</span>
            </div>
          ` : `
            <div class="qty-stepper">
              <button type="button" class="qty-step-btn" data-step="${l.isLoose ? '-0.1' : '-1'}" data-i="${i}">−</button>
              <input type="number" min="0.001" step="${l.isLoose ? '0.001' : '1'}" ${l.isKot ? '' : `max="${l.stock}"`} value="${l.isLoose ? (Number.isInteger(+l.qty) ? l.qty : (+l.qty).toFixed(3)) : l.qty}" class="qty-input-box" data-i="${i}" data-f="qty">
              <button type="button" class="qty-step-btn" data-step="${l.isLoose ? '0.1' : '1'}" data-i="${i}">+</button>
              <span class="cart-unit-tag ${l.isLoose ? 'loose-tag' : ''}" data-measure-idx="${i}" title="${l.isLoose ? 'Click to adjust weight/measure' : ''}">
                ${esc(l.unit || 'pcs')}
              </span>
            </div>
          `}

          <div class="cart-line-disc-wrap">
            <span>Disc %:</span>
            <input type="number" min="0" max="100" value="${l.disc || 0}" class="cart-line-disc-input" data-i="${i}" data-f="disc">
          </div>

          <div class="cart-line-total">LKR ${(l.price * l.qty * (1 - (l.disc || 0) / 100)).toFixed(2)}</div>
        </div>
      </div>
    `).join('') || `
      <div class="cart-empty-state">
        <div class="cart-empty-icon-box">
          <svg viewBox="0 0 24 24" width="34" height="34" stroke="currentColor" fill="none"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/></svg>
        </div>
        <div class="cart-empty-title">Bill is currently empty</div>
        <div class="cart-empty-subtitle">Type any letter to search · Use Arrow Keys & Enter to add items</div>
      </div>
    `;

    $('#posSubtot').textContent = fmt(sub);
    $('#tot').textContent = fmt(tot);

    const kotWrap = $('#posKotNoteWrap');
    if (kotWrap) {
      kotWrap.style.display = cart.some(l => l.isKot) ? 'block' : 'none';
    }

    if (posPaymentMethod === 'Split') {
      const half = Math.round((tot / 2) * 100) / 100;
      if (!$('#splitCashAmt').value || +$('#splitCashAmt').value <= 0) {
        $('#splitCashAmt').value = half.toFixed(2);
        $('#splitCardAmt').value = (tot - half).toFixed(2);
      }
    }

    calcBal();

    if (lastAddedId) {
      const addedEl = $('#lines .cart-line-card.newly-added');
      if (addedEl) addedEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  };

  const promptBatchPricePicker = (it, activeBatches, onPick) => {
    const isLoose = Boolean(it.IsLoose || (it.Unit && ['kg', 'g', 'm', 'l', 'ml', 'meter', 'liter'].includes(it.Unit.toLowerCase())));
    const unitLabel = esc(it.Unit || 'pcs');
    let selectedIdx = 0;

    const getBatchMaxAddable = (b) => {
      if (!b) return 0;
      const inCart = cart.find(c => c.id === it.Id && (c.batchId || null) === b.Id);
      const already = inCart ? (+inCart.qty || 0) : 0;
      return Math.max(0, Math.round(((+b.Qty || 0) - already) * 1000) / 1000);
    };

    const m = modal(`
      <div class="modal-header">
        <div>
          <h3 class="modal-title" style="margin:0;">📦 Select Stock Price Batch</h3>
          <small class="muted">${esc(it.Name)} has ${activeBatches.length} active stock batches with different prices</small>
        </div>
        <button class="modal-close-x" data-x>✕</button>
      </div>
      <div id="batchPickerList" style="display:flex; flex-direction:column; gap:8px; max-height:280px; overflow-y:auto; padding-right:2px;">
        ${activeBatches.map((b, idx) => {
          const maxAdd = getBatchMaxAddable(b);
          const inCart = Math.max(0, Math.round(((+b.Qty || 0) - maxAdd) * 1000) / 1000);
          return `
            <button type="button" class="btn btn-outline btn-pick-batch ${idx === 0 ? 'active' : ''}" data-bidx="${idx}" style="display:flex; justify-content:space-between; align-items:center; padding:11px 14px; text-align:left; border-radius:10px; ${idx === 0 ? 'border:2px solid var(--brand); background:var(--brand-light);' : ''} ${maxAdd <= 0 ? 'opacity:0.55;' : ''}">
              <div style="display:flex; align-items:center; gap:11px;">
                <span class="kbd-shortcut-pill" style="min-width:26px; height:26px; font-weight:800;">${idx + 1}</span>
                <div>
                  <b style="font-size:14px; color:var(--text-main);">${esc(b.BatchNo || 'Opening Stock')}</b>
                  <div class="muted small" style="margin-top:2px;">
                    ${b.Supplier ? `Supplier: ${esc(b.Supplier)} · ` : ''}${b.CostPrice != null ? `Cost: ${fmt(b.CostPrice)} · ` : ''}Available: <b>${Number.isInteger(+b.Qty) ? b.Qty : (+b.Qty).toFixed(3)} ${unitLabel}</b>${inCart > 0 ? ` · <span style="color:#d97706; font-weight:700;">In cart: ${inCart}</span>` : ''}${b.ExpiryDate ? ` · Exp: ${esc(b.ExpiryDate)}` : ''}
                  </div>
                </div>
              </div>
              <div style="text-align:right; flex-shrink:0; margin-left:12px;">
                <div style="font-size:17px; font-weight:900; color:var(--brand);">${fmt(b.SellingPrice)}</div>
                <small class="muted batch-pick-hint">${maxAdd <= 0 ? 'Max reached in cart' : (idx === 0 ? 'Selected' : `Press ${idx + 1} or ↑↓`)}</small>
              </div>
            </button>
          `;
        }).join('')}
      </div>

      <!-- Quantity & Confirm Bar -->
      <div style="margin-top:14px; padding:14px; border-radius:12px; background:var(--bg-input); border:1px solid var(--border-card); display:flex; flex-direction:column; gap:10px;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap;">
          <div>
            <div style="font-size:12px; font-weight:800; color:var(--text-main);">Quantity to Add (${unitLabel})</div>
            <div class="small muted" id="batchStockRemainInfo">Max addable: <b>0 ${unitLabel}</b></div>
          </div>
          <div style="display:flex; align-items:center; gap:8px;">
            <button type="button" class="btn btn-outline btn-sm" id="batchQtyMinus" style="width:36px; height:36px; font-size:16px; padding:0;">−</button>
            <input type="number" id="batchQtyInp" min="${isLoose ? '0.001' : '1'}" step="${isLoose ? '0.1' : '1'}" value="1" style="width:92px; text-align:center; font-size:16px; font-weight:800; padding:6px 8px;">
            <button type="button" class="btn btn-outline btn-sm" id="batchQtyPlus" style="width:36px; height:36px; font-size:16px; padding:0;">+</button>
          </div>
        </div>

        <div id="batchQtyWarn" class="small" style="display:none; color:#dc2626; font-weight:700;"></div>

        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; padding-top:8px; border-top:1px solid var(--border-card);">
          <div>
            <span class="muted small">Line Total:</span>
            <b id="batchLineTotalPreview" style="font-size:16px; color:var(--brand); margin-left:6px;">LKR 0.00</b>
          </div>
          <div style="display:flex; gap:8px;">
            <button type="button" class="btn btn-ghost btn-sm" data-x>Cancel (Esc)</button>
            <button type="button" class="btn btn-primary" id="batchConfirmBtn">Add to Bill (Enter)</button>
          </div>
        </div>
      </div>

      <div class="muted small" style="margin-top:10px; text-align:center;">
        Use <span class="kbd-shortcut-pill">↑</span> <span class="kbd-shortcut-pill">↓</span> Arrows to switch batch · Type Qty · Press <span class="kbd-shortcut-pill">Enter</span> to add
      </div>
    `);

    const btns = [...m.querySelectorAll('.btn-pick-batch')];
    const qtyInp = m.querySelector('#batchQtyInp');
    const qtyMinus = m.querySelector('#batchQtyMinus');
    const qtyPlus = m.querySelector('#batchQtyPlus');
    const remainInfo = m.querySelector('#batchStockRemainInfo');
    const warnEl = m.querySelector('#batchQtyWarn');
    const totalPreview = m.querySelector('#batchLineTotalPreview');
    const confirmBtn = m.querySelector('#batchConfirmBtn');

    const updateQtySummary = (clampToMax = false) => {
      const b = activeBatches[selectedIdx];
      const maxAdd = getBatchMaxAddable(b);
      let raw = parseFloat(qtyInp.value);
      if (isNaN(raw)) raw = 0;

      if (maxAdd <= 0) {
        qtyInp.value = 0;
        qtyInp.max = 0;
        qtyInp.disabled = true;
        qtyMinus.disabled = true;
        qtyPlus.disabled = true;
        confirmBtn.disabled = true;
        remainInfo.innerHTML = `<span style="color:#dc2626; font-weight:700;">All available stock is already in the cart (0 ${unitLabel} left)</span>`;
        warnEl.style.display = 'none';
        totalPreview.textContent = fmt(0);
        return;
      }

      qtyInp.disabled = false;
      qtyMinus.disabled = false;
      qtyPlus.disabled = false;
      confirmBtn.disabled = false;
      qtyInp.max = maxAdd;
      remainInfo.innerHTML = `Max you can add: <b>${Number.isInteger(maxAdd) ? maxAdd : maxAdd.toFixed(3)} ${unitLabel}</b>`;

      if (clampToMax && raw > maxAdd) {
        raw = isLoose ? maxAdd : Math.floor(maxAdd);
        qtyInp.value = raw;
      }

      if (raw > maxAdd) {
        warnEl.textContent = `Cannot add more than available stock! Maximum addable for this batch is ${maxAdd} ${unitLabel}.`;
        warnEl.style.display = 'block';
      } else {
        warnEl.style.display = 'none';
      }

      const effectiveQty = Math.max(0, Math.min(raw, maxAdd));
      totalPreview.textContent = fmt(effectiveQty * (+b.SellingPrice || 0));
    };

    const highlightBatch = (nextIdx) => {
      if (!btns.length) return;
      selectedIdx = (nextIdx + btns.length) % btns.length;
      btns.forEach((btn, i) => {
        const isSel = i === selectedIdx;
        const maxAdd = getBatchMaxAddable(activeBatches[i]);
        btn.classList.toggle('active', isSel);
        btn.style.border = isSel ? '2px solid var(--brand)' : '';
        btn.style.background = isSel ? 'var(--brand-light)' : '';
        const hintEl = btn.querySelector('.batch-pick-hint');
        if (hintEl) {
          hintEl.textContent = maxAdd <= 0
            ? 'Max reached in cart'
            : (isSel ? 'Selected' : `Press ${i + 1} or ↑↓`);
        }
      });
      if (btns[selectedIdx]) {
        btns[selectedIdx].scrollIntoView({ block: 'nearest' });
      }
      const maxAdd = getBatchMaxAddable(activeBatches[selectedIdx]);
      if (maxAdd > 0 && (+qtyInp.value <= 0 || +qtyInp.value > maxAdd)) {
        qtyInp.value = isLoose ? Math.min(1, maxAdd) : Math.min(1, Math.floor(maxAdd) || 1);
      }
      updateQtySummary(true);
    };

    const origClose = m.close;
    const cleanupAndClose = () => {
      document.removeEventListener('keydown', onKeyDown, true);
      origClose();
      const qEl = $('#q');
      if (qEl) setTimeout(() => qEl.focus(), 10);
    };
    m.close = cleanupAndClose;

    const confirmIdx = (idx) => {
      const chosen = activeBatches[idx];
      if (!chosen) return;
      const maxAdd = getBatchMaxAddable(chosen);
      if (maxAdd <= 0) {
        toast(t('notEnough'), 1);
        return;
      }
      let qVal = parseFloat(qtyInp.value) || 0;
      qVal = isLoose ? Math.round(qVal * 1000) / 1000 : Math.round(qVal);
      if (qVal <= 0) {
        toast('Please enter a valid quantity', 1);
        qtyInp.focus();
        qtyInp.select();
        return;
      }
      if (qVal > maxAdd) {
        warnEl.textContent = `Cannot add ${qVal} ${unitLabel}. Only ${maxAdd} ${unitLabel} available in this batch!`;
        warnEl.style.display = 'block';
        qtyInp.value = isLoose ? maxAdd : Math.floor(maxAdd);
        qtyInp.focus();
        qtyInp.select();
        toast(`${t('notEnough')} (Max: ${maxAdd})`, 1);
        return;
      }
      cleanupAndClose();
      if (onPick) onPick(chosen, qVal);
    };

    const stepQty = (delta) => {
      const maxAdd = getBatchMaxAddable(activeBatches[selectedIdx]);
      if (maxAdd <= 0) return;
      const cur = parseFloat(qtyInp.value) || 0;
      const next = Math.round((cur + delta) * 1000) / 1000;
      const minVal = isLoose ? 0.001 : 1;
      if (next > maxAdd) {
        qtyInp.value = isLoose ? maxAdd : Math.floor(maxAdd);
        toast(`${t('notEnough')} (Max: ${maxAdd})`, 1);
      } else {
        qtyInp.value = Math.max(minVal, next);
      }
      updateQtySummary(false);
    };

    qtyMinus.onclick = () => stepQty(isLoose ? -0.5 : -1);
    qtyPlus.onclick = () => stepQty(isLoose ? 0.5 : 1);
    qtyInp.oninput = () => updateQtySummary(false);
    confirmBtn.onclick = () => confirmIdx(selectedIdx);

    const onKeyDown = (e) => {
      if (!document.body.contains(m)) {
        document.removeEventListener('keydown', onKeyDown, true);
        return;
      }
      const inQtyInput = document.activeElement === qtyInp;
      if (e.key === 'ArrowDown' || (!inQtyInput && e.key === 'ArrowRight')) {
        e.preventDefault();
        e.stopPropagation();
        highlightBatch(selectedIdx + 1);
      } else if (e.key === 'ArrowUp' || (!inQtyInput && e.key === 'ArrowLeft')) {
        e.preventDefault();
        e.stopPropagation();
        highlightBatch(selectedIdx - 1);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        confirmIdx(selectedIdx);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        cleanupAndClose();
      } else if (!inQtyInput && /^[1-9]$/.test(e.key)) {
        const numIdx = parseInt(e.key, 10) - 1;
        if (numIdx >= 0 && numIdx < activeBatches.length) {
          e.preventDefault();
          e.stopPropagation();
          highlightBatch(numIdx);
          qtyInp.focus();
          qtyInp.select();
        }
      }
    };

    document.addEventListener('keydown', onKeyDown, true);
    m.querySelectorAll('[data-x]').forEach(el => el.onclick = cleanupAndClose);
    btns.forEach(btn => {
      btn.onclick = () => {
        highlightBatch(+btn.dataset.bidx);
        qtyInp.focus();
        qtyInp.select();
      };
      btn.ondblclick = () => confirmIdx(+btn.dataset.bidx);
    });

    highlightBatch(0);
    setTimeout(() => {
      if (!qtyInp.disabled) {
        qtyInp.focus();
        qtyInp.select();
      }
    }, 30);
  };

  const addWithBatch = (it, chosenBatch = null, addQty = null) => {
    const id = it.Id;
    const isLoose = Boolean(it.IsLoose || (it.Unit && ['kg', 'g', 'm', 'l', 'ml', 'meter', 'liter'].includes(it.Unit.toLowerCase())));
    const isKot = Boolean(it.IsKOT);
    const unitPrice = chosenBatch ? +chosenBatch.SellingPrice : +it.Price;
    const availStock = chosenBatch ? +chosenBatch.Qty : +it.Stock;
    const batchId = chosenBatch ? chosenBatch.Id : null;
    const batchNo = chosenBatch ? chosenBatch.BatchNo : null;
    const promo = getBestItemDiscount({ ...it, Price: unitPrice }, activeDiscounts);
    const autoDisc = promo ? promo.pct : 0;
    const promoName = promo ? promo.discount.Name : null;

    if (isLoose && addQty == null) {
      const existing = cart.find(c => c.id === id && (c.batchId || null) === batchId);
      promptLooseItemQty({ ...it, Price: unitPrice, Stock: availStock }, qty => {
        if (!(qty > 0)) return;
        const cleanQty = Math.round(qty * 1000) / 1000;
        if (!isKot && cleanQty > availStock) {
          toast(`${t('notEnough')} (Max: ${availStock})`, 1);
          return;
        }
        if (existing) {
          existing.qty = cleanQty;
        } else {
          cart.push({
            id,
            batchId,
            name: batchNo ? `${it.Name} (${batchNo})` : it.Name,
            price: unitPrice,
            qty: cleanQty,
            disc: autoDisc,
            promoName,
            stock: availStock,
            unit: it.Unit || 'kg',
            isLoose: true,
            isKot
          });
        }
        drawCart(id);
      }, existing ? existing.qty : Math.min(1.0, availStock || 1.0));
      return;
    }

    const qtyToAdd = addQty != null ? addQty : 1;
    const l = cart.find(c => c.id === id && (c.batchId || null) === batchId);
    const nextTotal = Math.round((((l ? l.qty : 0) + qtyToAdd)) * 1000) / 1000;
    if (!isKot && nextTotal > availStock) {
      return toast(`${t('notEnough')} (Max: ${availStock})`, 1);
    }

    if (l) {
      l.qty = nextTotal;
    } else {
      cart.push({
        id,
        batchId,
        name: batchNo ? `${it.Name} (${batchNo})` : it.Name,
        price: unitPrice,
        qty: qtyToAdd,
        disc: autoDisc,
        promoName,
        stock: availStock,
        unit: it.Unit || (isLoose ? 'kg' : 'pcs'),
        isLoose,
        isKot
      });
    }
    drawCart(id);
  };

  const add = id => {
    const it = items.find(i => i.Id === id);
    if (!it) return;
    const activeBatches = (!it.IsKOT && Array.isArray(it.batches)) ? it.batches.filter(b => +b.Qty > 0) : [];
    const uniqPrices = [...new Set(activeBatches.map(b => +b.SellingPrice))];

    if (uniqPrices.length > 1) {
      promptBatchPricePicker(it, activeBatches, (chosen, chosenQty) => addWithBatch(it, chosen, chosenQty));
      return;
    }
    addWithBatch(it, activeBatches.length === 1 ? activeBatches[0] : null);
  };

  const togglePrint = () => {
    posAutoPrint = !posAutoPrint;
    localStorage.setItem('kade_pos_autoprint', posAutoPrint ? '1' : '0');
    const btn = $('#posPrintToggle');
    const txt = $('#posPrintToggleText');
    if (btn && txt) {
      btn.className = `print-toggle-btn ${posAutoPrint ? 'active' : ''}`;
      txt.textContent = posAutoPrint ? t('printOn') : t('printOff');
    }
    toast(posAutoPrint ? 'Receipt Auto-Print Enabled' : 'Receipt Auto-Print Disabled');
  };

  $('#posPrintToggle').onclick = togglePrint;

  // Touch POS Keypad Logic (works seamlessly alongside physical keyboard + mouse)
  let touchTargetInput = $('#paid');
  const setTouchTarget = (el, label) => {
    if (!el) return;
    touchTargetInput = el;
    const lbl = $('#touchPadTargetLabel');
    if (lbl) lbl.textContent = label || 'Amount';
  };
  ['#paid', '#posDiscount', '#splitCashAmt', '#splitCardAmt', '#splitCashPaid'].forEach(sel => {
    const el = $(sel);
    if (el) {
      el.addEventListener('focus', () => {
        const map = {
          '#paid': 'Cash Received',
          '#posDiscount': 'Bill Discount',
          '#splitCashAmt': 'Split Cash',
          '#splitCardAmt': 'Split Card',
          '#splitCashPaid': 'Split Cash Received'
        };
        setTouchTarget(el, map[sel]);
      });
    }
  });
  $('#lines').addEventListener('focusin', e => {
    const inp = e.target.closest('.qty-input-box, .cart-line-disc-input');
    if (inp) {
      setTouchTarget(inp, inp.dataset.f === 'disc' ? 'Line Discount %' : 'Item Quantity');
    }
  });
  const padToggleBtn = $('#posTouchPadToggle');
  const padWrap = $('#posTouchPad');
  if (padToggleBtn && padWrap) {
    padToggleBtn.onclick = () => {
      const show = padWrap.classList.contains('hide');
      padWrap.classList.toggle('hide', !show);
      padToggleBtn.classList.toggle('active', show);
      try { localStorage.setItem('kade_touch_pad', show ? '1' : '0'); } catch {}
    };
    padWrap.onclick = e => {
      const keyBtn = e.target.closest('[data-tkey]');
      if (!keyBtn) return;
      const k = keyBtn.dataset.tkey;
      if (k === 'ENTER') return checkout();
      const target = touchTargetInput && document.body.contains(touchTargetInput) ? touchTargetInput : $('#paid');
      if (!target) return;
      if (k === 'EXACT') {
        target.value = getTotal().toFixed(2);
      } else if (k === 'CLR') {
        target.value = '';
      } else if (k === 'BACK') {
        target.value = String(target.value || '').slice(0, -1);
      } else {
        if (k === '.' && String(target.value).includes('.')) return;
        target.value = (target.value === '0' && k !== '.') ? k : (String(target.value || '') + k);
      }
      target.dispatchEvent(new Event('input', { bubbles: true }));
      target.dispatchEvent(new Event('change', { bubbles: true }));
    };
  }

  $('#posShiftBtn').onclick = () => showShiftModal();
  const drawerBanner = $('#posOpenDrawerBanner');
  if (drawerBanner) drawerBanner.onclick = () => promptOpeningFloat(() => vPos());
  if ($('#posReloadBtn')) $('#posReloadBtn').onclick = () => showReloadModal('', () => drawCart());
  if ($('#posTopReloadBtn')) $('#posTopReloadBtn').onclick = () => showReloadModal('', () => drawCart());
  $('#posHoldBtn').onclick = () => holdCurrentBill();
  $('#posHeldBillsBtn').onclick = () => showHeldBillsModal();
  $('#posRecentBillsBtn').onclick = () => showRecentBillsModal();

  $('#btnAddCreditCust').onclick = () => {
    showCustomerEditModal(null, async () => {
      customerList = await call('customers:list').catch(() => []);
      const sel = $('#posCreditCustomer');
      if (sel) {
        sel.innerHTML = `
          <option value="">-- Choose Customer --</option>
          ${customerList.map(c => `
            <option value="${c.Id}" data-limit="${c.CreditLimit}" data-bal="${c.CreditBalance}" data-name="${esc(c.Name)}">
              ${esc(c.Name)} (${c.Phone || 'No phone'}) · Bal: LKR ${(+(c.CreditBalance || 0)).toFixed(2)}
            </option>
          `).join('')}
        `;
      }
    });
  };

  const PAY_METHODS = ['Cash', 'Card', 'Split', 'Credit'];

  const setPaymentMethod = (meth, shouldFocus = false) => {
    posPaymentMethod = meth;
    document.querySelectorAll('.pay-method-btn').forEach(btn => {
      const active = btn.dataset.meth === meth;
      btn.classList.toggle('active', active);
      if (active && shouldFocus) {
        btn.focus();
      }
    });

    $('#cashFieldsWrap').classList.toggle('hide', posPaymentMethod !== 'Cash');
    $('#cardFieldWrap').classList.toggle('hide', posPaymentMethod !== 'Card');
    $('#splitFieldsWrap').classList.toggle('hide', posPaymentMethod !== 'Split');
    $('#creditFieldsWrap').classList.toggle('hide', posPaymentMethod !== 'Credit');

    if (posPaymentMethod === 'Split') {
      const tot = getTotal();
      const half = Math.round((tot / 2) * 100) / 100;
      $('#splitCashAmt').value = half.toFixed(2);
      $('#splitCardAmt').value = (tot - half).toFixed(2);
      $('#splitCashPaid').value = half.toFixed(2);
    }
    calcBal();
  };

  // Payment Method Switcher (Cash vs Card vs Split vs Credit)
  document.querySelectorAll('.pay-method-btn').forEach(btn => {
    btn.onclick = () => setPaymentMethod(btn.dataset.meth, false);
  });

  // Split calculations
  $('#btnSplit50').onclick = () => {
    const tot = getTotal();
    const half = Math.round((tot / 2) * 100) / 100;
    $('#splitCashAmt').value = half.toFixed(2);
    $('#splitCardAmt').value = (tot - half).toFixed(2);
    $('#splitCashPaid').value = half.toFixed(2);
    calcBal();
  };

  $('#splitCashAmt').oninput = () => {
    const tot = getTotal();
    const c = Math.max(0, parseFloat($('#splitCashAmt').value) || 0);
    $('#splitCardAmt').value = Math.max(0, Math.round((tot - c) * 100) / 100).toFixed(2);
    calcBal();
  };

  $('#splitCardAmt').oninput = () => {
    const tot = getTotal();
    const cd = Math.max(0, parseFloat($('#splitCardAmt').value) || 0);
    $('#splitCashAmt').value = Math.max(0, Math.round((tot - cd) * 100) / 100).toFixed(2);
    calcBal();
  };

  $('#splitCashPaid').oninput = e => {
    e.target.value = e.target.value.replace(/[^0-9.]/g, '');
    const parts = e.target.value.split('.');
    if (parts.length > 2) e.target.value = parts[0] + '.' + parts.slice(1).join('');
    calcBal();
  };

  // Credit Customer selection
  $('#posCreditCustomer').onchange = () => {
    const sel = $('#posCreditCustomer');
    const opt = sel.selectedOptions[0];
    const box = $('#custCreditStatusBox');
    if (!sel.value || !opt) {
      box.classList.add('hide');
      return;
    }
    box.classList.remove('hide');
    const limit = parseFloat(opt.dataset.limit) || 0;
    const bal = parseFloat(opt.dataset.bal) || 0;
    const tot = getTotal();
    const avail = Math.max(0, limit - bal);

    $('#ccLimit').textContent = 'LKR ' + limit.toFixed(2);
    $('#ccBal').textContent = 'LKR ' + bal.toFixed(2);
    $('#ccAvail').textContent = 'LKR ' + avail.toFixed(2);

    const warn = $('#ccOverLimitWarn');
    if (bal + tot > limit) {
      warn.classList.remove('hide');
    } else {
      warn.classList.add('hide');
    }
  };

  // Filter numeric cash input
  $('#paid').oninput = e => {
    e.target.value = e.target.value.replace(/[^0-9.]/g, '');
    const parts = e.target.value.split('.');
    if (parts.length > 2) e.target.value = parts[0] + '.' + parts.slice(1).join('');
    calcBal();
  };

  $('#posDiscount').oninput = () => {
    $('#tot').textContent = fmt(getTotal());
    calcBal();
  };

  const checkout = async () => {
    if (!cart.length) return toast(t('cartEmpty'), 1);
    const tot = getTotal();
    const disc = getDiscount();
    const paidInput = $('#paid');
    const rawPaid = paidInput.value.trim();

    let finalPaid = tot;
    let cashAmt = 0;
    let cardAmt = 0;
    let selectedCustId = null;

    if (posPaymentMethod === 'Cash') {
      const p = parseFloat(rawPaid);
      if (!rawPaid || isNaN(p) || p < tot) {
        paidInput.classList.remove('input-shake-error');
        void paidInput.offsetWidth;
        paidInput.classList.add('input-shake-error');
        paidInput.focus();
        paidInput.select();
        toast(t('cashRequiredAlert') + ` (LKR ${tot.toFixed(2)})`, 1);
        return;
      }
      finalPaid = p;
      cashAmt = tot;
    } else if (posPaymentMethod === 'Card') {
      finalPaid = tot;
      cardAmt = tot;
    } else if (posPaymentMethod === 'Split') {
      const cPortion = parseFloat($('#splitCashAmt').value) || 0;
      const cdPortion = parseFloat($('#splitCardAmt').value) || 0;
      if (Math.abs((cPortion + cdPortion) - tot) > 0.05) {
        return toast('Split Cash + Card amounts must equal Net Payable (LKR ' + tot.toFixed(2) + ')', 1);
      }
      const cPaid = parseFloat($('#splitCashPaid').value);
      if (isNaN(cPaid) || cPaid < cPortion) {
        return toast('Cash received must be at least the Cash portion (LKR ' + cPortion.toFixed(2) + ')', 1);
      }
      cashAmt = cPortion;
      cardAmt = cdPortion;
      finalPaid = cPaid + cdPortion;
    } else if (posPaymentMethod === 'Credit') {
      selectedCustId = $('#posCreditCustomer').value;
      if (!selectedCustId) {
        return toast('Please select a customer account for Store Credit sale', 1);
      }
      finalPaid = 0;
    }

    let managerPin = null;
    if (me?.role === C) {
      const sub = getSubtotal();
      const billDiscPct = sub > 0 ? (disc / sub) * 100 : 0;
      const sec = await call('audit:getSecurityConfig').catch(() => ({}));
      const maxPct = sec.maxCashierDiscountPct ?? 10;
      const hasHighLine = cart.some(l => (+l.disc || 0) > maxPct);
      if (sec.managerPinEnabled && sec.requirePinForHighDisc && (billDiscPct > maxPct || hasHighLine)) {
        managerPin = await promptManagerPinModal(`Discount exceeds ${maxPct}% cashier limit`);
        if (!managerPin) return;
      }
    }

    try {
      const r = await call('sales:checkout', {
        lines: cart.map(l => ({
          id: l.id,
          batchId: l.batchId || null,
          qty: l.qty,
          disc: l.disc,
          price: l.price,
          name: l.name,
          isReload: Boolean(l.isReload),
          provider: l.reloadProvider,
          mobileNo: l.reloadMobile,
          reloadType: l.reloadType,
          packageDetails: l.reloadPackage,
          notes: l.reloadNotes
        })),
        paid: finalPaid,
        paymentMethod: posPaymentMethod,
        billDiscount: disc,
        cashAmount: cashAmt,
        cardAmount: cardAmt,
        customerId: selectedCustId ? +selectedCustId : null,
        shiftId: activeShift ? activeShift.Id : null,
        kotNote: $('#posKotNote')?.value?.trim() || '',
        managerPin
      });
      cart = [];
      receipt(r);
      vPos();
    } catch (e) {
      toast(e.message, 1);
    }
  };

  $('#q').oninput = () => {
    selectedTileIndex = 0;
    drawGrid();
  };

  $('#cats').onclick = e => {
    const b = e.target.closest('button');
    if (b) {
      cat = b.dataset.c;
      selectedTileIndex = 0;
      drawGrid();
    }
  };

  $('#grid').onclick = e => {
    const b = e.target.closest('.item-tile');
    if (b) add(+b.dataset.id);
  };

  // Cart event delegation (Steppers, quantity input, discount, deletion, measure adjustments)
  $('#lines').onclick = e => {
    const measureBtn = e.target.closest('[data-measure-idx]');
    if (measureBtn) {
      const idx = +measureBtn.dataset.measureIdx;
      const l = cart[idx];
      const it = items.find(item => item.Id === l.id);
      if (it && (l.isLoose || it.IsLoose)) {
        promptLooseItemQty({ ...it, Price: l.price, Stock: l.stock }, newQty => {
          if (newQty > 0) {
            const cleanQty = Math.round(newQty * 1000) / 1000;
            if (!l.isKot && cleanQty > l.stock) {
              l.qty = l.stock;
              toast(`${t('notEnough')} (Max: ${l.stock})`, 1);
            } else {
              l.qty = cleanQty;
            }
            drawCart();
          }
        }, l.qty);
        return;
      }
    }

    const stepBtn = e.target.closest('[data-step]');
    if (stepBtn) {
      const idx = +stepBtn.dataset.i;
      const step = +stepBtn.dataset.step;
      const l = cart[idx];
      if (l) {
        const nextQty = Math.round((l.qty + step) * 1000) / 1000;
        if (nextQty <= 0) {
          cart.splice(idx, 1);
        } else if (l.isKot || nextQty <= l.stock) {
          l.qty = nextQty;
        } else {
          toast(t('notEnough'), 1);
        }
        drawCart();
      }
      return;
    }

    const delBtn = e.target.closest('[data-rm]');
    if (delBtn) {
      cart.splice(+delBtn.dataset.rm, 1);
      drawCart();
    }
  };

  $('#lines').onchange = e => {
    const { i, f } = e.target.dataset;
    if (i == null) return;
    const l = cart[i];
    if (!l) return;
    if (f === 'qty') {
      const v = parseFloat(e.target.value) || 0;
      if (v <= 0) {
        cart.splice(i, 1);
      } else {
        const val = l.isLoose ? (Math.round(v * 1000) / 1000) : Math.max(1, Math.round(v));
        if (!l.isKot && val > l.stock) {
          l.qty = l.stock;
          toast(`${t('notEnough')} (Max: ${l.stock})`, 1);
        } else {
          l.qty = val;
        }
      }
    } else {
      const v = Math.max(0, Math.min(100, parseFloat(e.target.value) || 0));
      l.disc = v;
    }
    drawCart();
  };

  $('#pay').onclick = checkout;
  $('#clr').onclick = () => {
    if (cart.length > 0) {
      const tot = getTotal();
      call('audit:log', {
        action: 'CART_CLEARED',
        target: `${cart.length} item(s)`,
        details: `Cleared active cart worth LKR ${tot.toFixed(2)}`,
        severity: 'INFO'
      }).catch(() => {});
    }
    cart = [];
    drawCart();
  };

  document.querySelectorAll('.quick-cash-btn[data-add]').forEach(btn => {
    btn.onclick = () => {
      const addVal = +btn.dataset.add;
      const curr = parseFloat($('#paid').value) || 0;
      $('#paid').value = (curr + addVal).toFixed(2);
      calcBal();
    };
  });

  $('#qcExact').onclick = () => {
    $('#paid').value = getTotal().toFixed(2);
    calcBal();
  };

  // Keyboard Navigation Handler: Seamless typing, arrow navigation, discount & payment flow (No F-keys required)
  window.onkeydown = e => {
    if (tab !== 'pos' || $('.modal-backdrop')) return;

    const activeEl = document.activeElement;
    const isInput = activeEl && ['INPUT', 'SELECT', 'TEXTAREA'].includes(activeEl.tagName);
    const isPayBtn = activeEl && activeEl.classList.contains('pay-method-btn');

    // 1. Always-On Letter & Barcode Search:
    // If user presses any letter, number, or symbol while NOT inside an input or pay button,
    // automatically focus the search bar and type the character!
    if (!isInput && !isPayBtn) {
      if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
        const qEl = $('#q');
        if (qEl) {
          e.preventDefault();
          qEl.focus();
          qEl.value += e.key;
          qEl.dispatchEvent(new Event('input', { bubbles: true }));
          isNavigatingGrid = false;
          updateTileFocus();
          return;
        }
      }
      if (e.key === 'Backspace') {
        const qEl = $('#q');
        if (qEl) {
          e.preventDefault();
          qEl.focus();
          qEl.value = qEl.value.slice(0, -1);
          qEl.dispatchEvent(new Event('input', { bubbles: true }));
          isNavigatingGrid = false;
          updateTileFocus();
          return;
        }
      }
    }

    // 2. Focus is in Search Input (#q):
    if (activeEl === $('#q')) {
      const qVal = $('#q').value.trim();

      if (e.key === 'Enter') {
        e.preventDefault();
        // 2a. Exact barcode match
        const exactBarcode = items.find(it => it.Barcode && it.Barcode === qVal);
        if (exactBarcode) {
          add(exactBarcode.Id);
          $('#q').value = '';
          drawGrid();
          return;
        }

        // 2b. Matching search items
        const visible = getVisibleItems();
        if (qVal && visible.length) {
          const pickedItem = isNavigatingGrid && visible[selectedTileIndex] ? visible[selectedTileIndex] : visible[0];
          add(pickedItem.Id);
          $('#q').value = '';
          isNavigatingGrid = false;
          updateTileFocus();
          drawGrid();
          return;
        }

        // 2c. Search is empty -> Advance directly to Bill Discount!
        if (!qVal) {
          if (cart.length > 0) {
            const discEl = $('#posDiscount');
            if (discEl) {
              discEl.focus();
              discEl.select();
            }
          } else {
            toast(t('cartEmpty'), 1);
          }
          return;
        }
      }

      // Arrow Down or Right enters product grid selection
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        const visible = getVisibleItems();
        if (visible.length) {
          e.preventDefault();
          $('#q').blur();
          isNavigatingGrid = true;
          selectedTileIndex = 0;
          updateTileFocus();
        }
        return;
      }
    }

    // 3. Navigating Product Grid with Arrow Keys:
    if (isNavigatingGrid && !isInput && !isPayBtn) {
      const visible = getVisibleItems();
      if (!visible.length) return;

      const cols = 5; // Exactly 5 items per line in POS product catalog grid

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        selectedTileIndex = Math.min(selectedTileIndex + 1, visible.length - 1);
        updateTileFocus();
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        selectedTileIndex = Math.max(selectedTileIndex - 1, 0);
        updateTileFocus();
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        selectedTileIndex = Math.min(selectedTileIndex + cols, visible.length - 1);
        updateTileFocus();
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (selectedTileIndex < cols) {
          isNavigatingGrid = false;
          const qEl = $('#q');
          if (qEl) { qEl.focus(); qEl.select(); }
          updateTileFocus();
        } else {
          selectedTileIndex = Math.max(selectedTileIndex - cols, 0);
          updateTileFocus();
        }
        return;
      }

      if (e.key === 'Enter') {
        e.preventDefault();
        const it = visible[selectedTileIndex];
        if (it) {
          add(it.Id);
          // Return focus to search input ready for next scan/type or Enter checkout
          const qEl = $('#q');
          if (qEl) {
            qEl.value = '';
            qEl.focus();
          }
          isNavigatingGrid = false;
          updateTileFocus();
          drawGrid();
        }
        return;
      }

      if (e.key === 'Escape') {
        isNavigatingGrid = false;
        const qEl = $('#q');
        if (qEl) qEl.focus();
        updateTileFocus();
        return;
      }
    }

    // 4. Focus is in Bill Discount (#posDiscount):
    if (activeEl === $('#posDiscount')) {
      if (e.key === 'Enter') {
        e.preventDefault();
        posBillDiscount = Math.max(0, parseFloat($('#posDiscount').value) || 0);
        drawCart();
        // Advance to Payment Method selection
        setPaymentMethod(posPaymentMethod, true);
        return;
      }
      if (e.key === 'ArrowUp' || e.key === 'Escape') {
        e.preventDefault();
        const qEl = $('#q');
        if (qEl) { qEl.focus(); qEl.select(); }
        return;
      }
    }

    // 5. Focus is on Payment Method Buttons (Cash vs Card vs Split vs Credit):
    if (isPayBtn) {
      // Left or Right Arrow: Switch Payment Method
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        const curIdx = PAY_METHODS.indexOf(posPaymentMethod);
        const nextMeth = PAY_METHODS[(curIdx + 1) % PAY_METHODS.length];
        setPaymentMethod(nextMeth, true);
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        const curIdx = PAY_METHODS.indexOf(posPaymentMethod);
        const prevMeth = PAY_METHODS[(curIdx - 1 + PAY_METHODS.length) % PAY_METHODS.length];
        setPaymentMethod(prevMeth, true);
        return;
      }

      // Enter on Payment Method:
      if (e.key === 'Enter') {
        e.preventDefault();
        if (posPaymentMethod === 'Cash') {
          const paidEl = $('#paid');
          if (paidEl) { paidEl.focus(); paidEl.select(); }
        } else if (posPaymentMethod === 'Card') {
          // Card requires no cash input -> proceed directly to complete sale!
          checkout();
        } else if (posPaymentMethod === 'Split') {
          const splitPaid = $('#splitCashPaid');
          if (splitPaid) { splitPaid.focus(); splitPaid.select(); }
        } else if (posPaymentMethod === 'Credit') {
          const custSel = $('#posCreditCustomer');
          if (custSel) custSel.focus();
        }
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        const discEl = $('#posDiscount');
        if (discEl) { discEl.focus(); discEl.select(); }
        return;
      }
    }

    // 6. Focus is in Cash Received (#paid):
    if (activeEl === $('#paid')) {
      if (e.key === 'Enter') {
        e.preventDefault();
        checkout();
        return;
      }
      if (e.key === 'ArrowUp' || e.key === 'Escape') {
        e.preventDefault();
        setPaymentMethod('Cash', true);
        return;
      }
    }

    // 7. Focus is in Split Cash Received (#splitCashPaid):
    if (activeEl === $('#splitCashPaid')) {
      if (e.key === 'Enter') {
        e.preventDefault();
        checkout();
        return;
      }
      if (e.key === 'ArrowUp' || e.key === 'Escape') {
        e.preventDefault();
        setPaymentMethod('Split', true);
        return;
      }
    }

    // 8. Focus is in Credit Customer (#posCreditCustomer):
    if (activeEl === $('#posCreditCustomer')) {
      if (e.key === 'Enter') {
        e.preventDefault();
        if ($('#posCreditCustomer').value) {
          checkout();
        } else {
          toast('Please choose a customer for credit account', 1);
        }
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setPaymentMethod('Credit', true);
        return;
      }
    }

    // Optional background support for desktop keyboards (not required in UI)
    if (e.key === 'F1') { e.preventDefault(); const qEl = $('#q'); if (qEl) { qEl.focus(); qEl.select(); isNavigatingGrid = false; updateTileFocus(); } return; }
    if (e.key === 'F3') { e.preventDefault(); showRecentBillsModal(); return; }
    if (e.key === 'F4') { e.preventDefault(); holdCurrentBill(); return; }
    if (e.key === 'F6') { e.preventDefault(); showReloadModal('', () => drawCart()); return; }
    if (e.key === 'F8') { e.preventDefault(); togglePrint(); return; }
    if (e.key === 'F9') { e.preventDefault(); showShiftModal(); return; }
  };

  drawGrid();
  drawCart();
}

function receipt(r) {
  const settings = r.shopSettings || cachedReceiptSettings || {};
  const isFoodShop = ['restaurant', 'bakery'].includes(settings.shopType || currentShopType);
  const kotLines = (Array.isArray(r.lines) ? r.lines : []).filter(l => l.isKot);
  const hasKot = isFoodShop && kotLines.length > 0 && settings.kotEnabled !== '0';

  // Update dedicated thermal print container (Customer Bill)
  const printArea = document.getElementById('printableReceiptArea');
  if (printArea) {
    printArea.innerHTML = renderStandardReceiptHtml(r, settings);
  }

  // If Auto-Print is enabled, trigger Customer Bill printer immediately
  if (posAutoPrint) {
    window.print();
  }

  // If bill has KOT items, automatically print Kitchen Order Ticket (KOT) to the selected KOT printer
  const sendKotToPrinter = async (showFeedback = false) => {
    const kotHtml = renderKotReceiptHtml(r, settings);
    if (!kotHtml) return;
    try {
      const res = await call('kot:print', {
        html: wrapKotPrintHtml(kotHtml),
        deviceName: settings.kotPrinter || ''
      });
      if (res && res.ok) {
        toast(`🍳 Kitchen KOT sent to ${settings.kotPrinter || 'Default Kitchen Printer'}!`);
      } else if (showFeedback) {
        toast(`KOT printer notice: ${res?.error || 'Could not print silently'}`, 1);
      }
    } catch (err) {
      if (showFeedback) toast(`KOT print error: ${err.message}`, 1);
    }
  };

  if (hasKot) {
    sendKotToPrinter(false);
  }

  // Display receipt modal with live thermal layout (and KOT preview tab when KOT items exist)
  const m = modal(`
    <div style="display:flex; flex-direction:column; align-items:center;">
      <div style="display:flex; justify-content:space-between; align-items:center; width:100%; margin-bottom:12px;">
        <div style="display:flex; align-items:center; gap:8px;">
          <h3 class="modal-title" style="margin:0;">🧾 ${t('checkout')} Completed</h3>
          ${hasKot ? `<span class="pill ok" style="font-size:11px;">🍳 KOT Sent (${kotLines.length})</span>` : ''}
        </div>
        <button class="modal-close-x" id="rc">✕</button>
      </div>

      ${hasKot ? `
        <div style="display:flex; gap:8px; width:100%; justify-content:center; margin-bottom:10px;" id="modalReceiptTabs">
          <button type="button" class="btn btn-sm btn-primary" data-rtab="customer">🧾 Customer Bill</button>
          <button type="button" class="btn btn-sm btn-outline" data-rtab="kot">🍳 Kitchen KOT (${kotLines.length})</button>
        </div>
      ` : ''}

      <div id="modalReceiptPreviewWrap" style="width:100%; max-height:480px; overflow-y:auto; padding:4px;">
        ${renderStandardReceiptHtml(r, settings)}
      </div>

      <div class="modal-actions" style="margin-top:16px; width:100%;">
        <button class="btn btn-ghost" id="rcBtn">${t('close')} (Enter)</button>
        ${hasKot ? `<button class="btn btn-outline" id="rkotBtn">🍳 Reprint KOT</button>` : ''}
        <button class="btn btn-primary" id="rpBtn">🖨️ ${t('print')}</button>
      </div>
    </div>
  `, true);

  const tabsEl = m.querySelector('#modalReceiptTabs');
  const previewWrap = m.querySelector('#modalReceiptPreviewWrap');
  if (tabsEl && previewWrap) {
    tabsEl.onclick = e => {
      const btn = e.target.closest('[data-rtab]');
      if (!btn) return;
      const mode = btn.dataset.rtab;
      tabsEl.querySelectorAll('[data-rtab]').forEach(b => {
        b.className = `btn btn-sm ${b.dataset.rtab === mode ? 'btn-primary' : 'btn-outline'}`;
      });
      previewWrap.innerHTML = mode === 'kot'
        ? renderKotReceiptHtml(r, settings)
        : renderStandardReceiptHtml(r, settings);
    };
  }

  const closeIt = () => {
    m.close();
    const qEl = $('#q');
    if (qEl) qEl.focus();
  };

  m.querySelector('#rc').onclick = closeIt;
  m.querySelector('#rcBtn').onclick = closeIt;
  m.querySelector('#rpBtn').onclick = () => window.print();
  const rkotBtn = m.querySelector('#rkotBtn');
  if (rkotBtn) rkotBtn.onclick = () => sendKotToPrinter(true);

  const onKey = e => {
    if (e.key === 'Enter' || e.key === 'Escape') {
      window.removeEventListener('keydown', onKey);
      closeIt();
    }
  };
  window.addEventListener('keydown', onKey);
}

