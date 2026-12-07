/* ==========================================================================
   CASH DRAWER & BALANCING ENGINE (DAY OPEN/CLOSE & DENOMINATION TALLY)
   ========================================================================== */
function promptOpeningFloat(onComplete) {
  const m = modal(`
    <div class="modal-header">
      <div style="display:flex; align-items:center; gap:8px;">
        <span style="font-size:22px;">🟢</span>
        <div>
          <h3 class="modal-title" style="margin:0;">Open Cash Drawer & Register</h3>
          <small class="muted">Cashier: ${esc(me?.fullName || 'Cashier')} · Starting Float Setup</small>
        </div>
      </div>
      <button class="modal-close-x" data-x>✕</button>
    </div>

    <form id="openDrawerForm" class="auth-form" style="gap:14px;">
      <div style="background:rgba(16,185,129,0.08); padding:12px; border-radius:10px; border:1px solid rgba(16,185,129,0.2); font-size:12.5px; color:var(--text-main); line-height:1.4;">
        <b>Good Day!</b> Count the physical cash notes and coins in the cash drawer this morning before starting sales. This will be your starting float for today's balancing.
      </div>

      <label class="field-wrap">
        <span class="field-label" style="font-weight:800;">Starting Cash Float (LKR) *</span>
        <input id="startFloatInput" type="number" min="0" step="any" value="5000" required autofocus style="font-size:20px; font-weight:900; padding:10px 14px; text-align:right; font-family:monospace;">
      </label>

      <!-- Preset Float Buttons -->
      <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:-4px;">
        <button type="button" class="btn btn-sm btn-ghost btn-float-preset" data-val="1000">+1,000</button>
        <button type="button" class="btn btn-sm btn-ghost btn-float-preset" data-val="2000">+2,000</button>
        <button type="button" class="btn btn-sm btn-ghost btn-float-preset" data-val="5000">+5,000</button>
        <button type="button" class="btn btn-sm btn-ghost btn-float-preset" data-val="10000">+10,000</button>
        <button type="button" class="btn btn-sm btn-ghost btn-float-preset" data-val="0" style="color:var(--text-muted);">Exact 0</button>
      </div>

      <label class="field-wrap">
        <span class="field-label">Shift Notes / Register ID (Optional)</span>
        <input id="startNotesInput" type="text" placeholder="e.g. Morning Shift, Drawer #1, Counted with Manager">
      </label>

      <div class="modal-actions" style="margin-top:10px;">
        <button type="button" class="btn btn-ghost" data-x>Cancel</button>
        <button type="submit" class="btn btn-primary" style="font-weight:800; font-size:14px; padding:10px 18px;">
          🟢 Open Drawer & Start Register
        </button>
      </div>
    </form>
  `);

  m.querySelectorAll('[data-x]').forEach(el => el.onclick = m.close);
  const fltInput = m.querySelector('#startFloatInput');

  m.querySelectorAll('.btn-float-preset').forEach(btn => {
    btn.onclick = () => {
      const v = parseFloat(btn.dataset.val);
      if (v === 0) {
        fltInput.value = 0;
      } else {
        const cur = parseFloat(fltInput.value) || 0;
        fltInput.value = cur + v;
      }
      fltInput.focus();
    };
  });

  m.querySelector('#openDrawerForm').onsubmit = async e => {
    e.preventDefault();
    const startingFloat = parseFloat(fltInput.value) || 0;
    const notes = m.querySelector('#startNotesInput').value.trim();
    try {
      await call('shifts:open', { startingFloat, notes });
      m.close();
      toast(`Cash Drawer opened with starting float: LKR ${startingFloat.toLocaleString('en-LK', { minimumFractionDigits: 2 })}`);
      if (typeof onComplete === 'function') onComplete();
    } catch (err) {
      toast(err.message, 1);
    }
  };
}

function promptAddCash(shiftId, onComplete) {
  const m = modal(`
    <div class="modal-header">
      <div style="display:flex; align-items:center; gap:8px;">
        <span style="font-size:22px;">➕</span>
        <div>
          <h3 class="modal-title" style="margin:0;">Add Cash / Top-Up Float (Drawer In)</h3>
          <small class="muted">Add extra coins or cash into the drawer during the day</small>
        </div>
      </div>
      <button class="modal-close-x" data-x>✕</button>
    </div>

    <form id="addCashForm" class="auth-form" style="gap:14px;">
      <div style="background:rgba(59,130,246,0.08); padding:10px 12px; border-radius:10px; border:1px solid rgba(59,130,246,0.2); font-size:12px; color:var(--text-main);">
        Use this when the store owner or manager adds more cash or change into the till (e.g. Bank change deposit, mid-day float increase).
      </div>

      <label class="field-wrap">
        <span class="field-label" style="font-weight:800;">Amount to Add (LKR) *</span>
        <input id="addCashAmount" type="number" min="0.01" step="any" placeholder="0.00" required autofocus style="font-size:18px; font-weight:800; padding:10px; text-align:right; font-family:monospace;">
      </label>

      <!-- Preset Add Reasons -->
      <div>
        <span class="muted small" style="display:block; margin-bottom:4px; font-weight:700;">Common Reasons:</span>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button type="button" class="btn btn-sm btn-ghost btn-cash-reason" data-r="Bank Change Deposit">Bank Change Deposit</button>
          <button type="button" class="btn btn-sm btn-ghost btn-cash-reason" data-r="Float Top-Up">Float Top-Up</button>
          <button type="button" class="btn btn-sm btn-ghost btn-cash-reason" data-r="Coins Addition">Coins Addition</button>
          <button type="button" class="btn btn-sm btn-ghost btn-cash-reason" data-r="Manager Cash Injection">Manager Cash Injection</button>
        </div>
      </div>

      <label class="field-wrap">
        <span class="field-label">Reason / Reference Description *</span>
        <input id="addCashReason" type="text" placeholder="e.g. Added 5,000 LKR coin change from Bank of Ceylon" required>
      </label>

      <div class="modal-actions" style="margin-top:10px;">
        <button type="button" class="btn btn-ghost" data-x>Cancel</button>
        <button type="submit" class="btn btn-primary" style="font-weight:800;">➕ Add Cash into Drawer</button>
      </div>
    </form>
  `);

  m.querySelectorAll('[data-x]').forEach(el => el.onclick = m.close);
  const reasonInp = m.querySelector('#addCashReason');
  m.querySelectorAll('.btn-cash-reason').forEach(b => {
    b.onclick = () => { reasonInp.value = b.dataset.r; };
  });

  m.querySelector('#addCashForm').onsubmit = async e => {
    e.preventDefault();
    const amt = parseFloat(m.querySelector('#addCashAmount').value);
    const reason = reasonInp.value.trim();
    if (!amt || amt <= 0) return toast('Please enter a valid amount', 1);
    if (!reason) return toast('Please enter a reason', 1);
    try {
      await call('shifts:pettyCash', { shiftId, type: 'IN', amount: amt, reason });
      m.close();
      toast(`Added LKR ${amt.toFixed(2)} to cash drawer successfully!`);
      if (typeof onComplete === 'function') onComplete();
    } catch (err) {
      toast(err.message, 1);
    }
  };
}

function promptCashPayout(shiftId, onComplete) {
  const m = modal(`
    <div class="modal-header">
      <div style="display:flex; align-items:center; gap:8px;">
        <span style="font-size:22px;">💸</span>
        <div>
          <h3 class="modal-title" style="margin:0;">Cash Payout / Expense (Drawer Out)</h3>
          <small class="muted">Record cash taken out of the drawer for shop expenses</small>
        </div>
      </div>
      <button class="modal-close-x" data-x>✕</button>
    </div>

    <form id="payoutForm" class="auth-form" style="gap:14px;">
      <div style="background:rgba(239,68,68,0.08); padding:10px 12px; border-radius:10px; border:1px solid rgba(239,68,68,0.2); font-size:12px; color:var(--text-main);">
        Record any cash paid out from the drawer (e.g. tea, cleaning, delivery fee, snacks, staff expenses).
      </div>

      <label class="field-wrap">
        <span class="field-label" style="font-weight:800;">Payout Amount (LKR) *</span>
        <input id="payoutAmount" type="number" min="0.01" step="any" placeholder="0.00" required autofocus style="font-size:18px; font-weight:800; padding:10px; text-align:right; font-family:monospace; color:#ef4444;">
      </label>

      <!-- Preset Payout Reasons -->
      <div>
        <span class="muted small" style="display:block; margin-bottom:4px; font-weight:700;">Common Expenses:</span>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button type="button" class="btn btn-sm btn-ghost btn-payout-reason" data-r="Tea & Refreshments">Tea & Refreshments</button>
          <button type="button" class="btn btn-sm btn-ghost btn-payout-reason" data-r="Shop Cleaning Supplies">Shop Cleaning</button>
          <button type="button" class="btn btn-sm btn-ghost btn-payout-reason" data-r="Transport / Delivery Fee">Delivery / Courier</button>
          <button type="button" class="btn btn-sm btn-ghost btn-payout-reason" data-r="Milk / Bread Vendor Cash">Vendor Cash</button>
          <button type="button" class="btn btn-sm btn-ghost btn-payout-reason" data-r="Staff Lunch / Snacks">Staff Lunch</button>
        </div>
      </div>

      <label class="field-wrap">
        <span class="field-label">Expense Description *</span>
        <input id="payoutReason" type="text" placeholder="e.g. Morning tea and buns for staff" required>
      </label>

      <div class="modal-actions" style="margin-top:10px;">
        <button type="button" class="btn btn-ghost" data-x>Cancel</button>
        <button type="submit" class="btn btn-danger" style="font-weight:800;">💸 Record Cash Payout</button>
      </div>
    </form>
  `);

  m.querySelectorAll('[data-x]').forEach(el => el.onclick = m.close);
  const reasonInp = m.querySelector('#payoutReason');
  m.querySelectorAll('.btn-payout-reason').forEach(b => {
    b.onclick = () => { reasonInp.value = b.dataset.r; };
  });

  m.querySelector('#payoutForm').onsubmit = async e => {
    e.preventDefault();
    const amt = parseFloat(m.querySelector('#payoutAmount').value);
    const reason = reasonInp.value.trim();
    if (!amt || amt <= 0) return toast('Please enter a valid amount', 1);
    if (!reason) return toast('Please enter a reason', 1);
    try {
      await call('shifts:pettyCash', { shiftId, type: 'OUT', amount: amt, reason });
      m.close();
      toast(`Cash payout of LKR ${amt.toFixed(2)} recorded.`);
      if (typeof onComplete === 'function') onComplete();
    } catch (err) {
      toast(err.message, 1);
    }
  };
}

function promptUpdateFloat(shiftId, currentFloat, onComplete) {
  const m = modal(`
    <div class="modal-header">
      <div style="display:flex; align-items:center; gap:8px;">
        <span style="font-size:22px;">✏️</span>
        <div>
          <h3 class="modal-title" style="margin:0;">Edit Opening Starting Float</h3>
          <small class="muted">Adjust morning float if miscounted at opening</small>
        </div>
      </div>
      <button class="modal-close-x" data-x>✕</button>
    </div>

    <form id="editFloatForm" class="auth-form" style="gap:14px;">
      <div style="background:var(--bg-input); padding:10px 12px; border-radius:10px; border:1px solid var(--border-card); font-size:12.5px;">
        Current recorded opening float: <b style="font-family:monospace; color:var(--brand);">LKR ${(+currentFloat || 0).toFixed(2)}</b>
      </div>

      <label class="field-wrap">
        <span class="field-label" style="font-weight:800;">Corrected Starting Float (LKR) *</span>
        <input id="editFloatVal" type="number" min="0" step="any" value="${(+currentFloat || 0)}" required autofocus style="font-size:18px; font-weight:800; padding:10px; text-align:right; font-family:monospace;">
      </label>

      <label class="field-wrap">
        <span class="field-label">Reason for Float Correction (Optional)</span>
        <input id="editFloatReason" type="text" placeholder="e.g. Recounted morning coins with store manager">
      </label>

      <div class="modal-actions" style="margin-top:10px;">
        <button type="button" class="btn btn-ghost" data-x>Cancel</button>
        <button type="submit" class="btn btn-primary" style="font-weight:800;">Update Starting Float</button>
      </div>
    </form>
  `);

  m.querySelectorAll('[data-x]').forEach(el => el.onclick = m.close);
  m.querySelector('#editFloatForm').onsubmit = async e => {
    e.preventDefault();
    const newFloat = parseFloat(m.querySelector('#editFloatVal').value) || 0;
    const reason = m.querySelector('#editFloatReason').value.trim();
    try {
      await call('shifts:updateFloat', { shiftId, startingFloat: newFloat, reason });
      m.close();
      toast(`Starting float updated to LKR ${newFloat.toFixed(2)}`);
      if (typeof onComplete === 'function') onComplete();
    } catch (err) {
      toast(err.message, 1);
    }
  };
}

function showZReportModal(shift, shopSettings) {
  const zModal = modal(`
    <div class="modal-header">
      <div style="display:flex; align-items:center; gap:8px;">
        <span style="font-size:22px;">📊</span>
        <div>
          <h3 class="modal-title" style="margin:0;">Shift #${shift.Id} Daily Cash Balancing & Z-Report</h3>
          <small class="muted">Closed: ${shift.ClosedAt ? new Date(shift.ClosedAt).toLocaleString() : 'Open'} · Cashier: ${esc(shift.CashierName || 'Cashier')}</small>
        </div>
      </div>
      <button class="modal-close-x" id="zCloseX">✕</button>
    </div>
    <div style="max-height:500px; overflow-y:auto; padding:10px; background:var(--bg-input); border-radius:10px; display:flex; justify-content:center;">
      ${renderThermalZReportHtml(shift, shopSettings)}
    </div>
    <div class="modal-actions" style="margin-top:14px; display:flex; justify-content:space-between; align-items:center;">
      <span class="muted small">Standard 80mm / 58mm Thermal Print Slip</span>
      <div style="display:flex; gap:10px;">
        <button type="button" class="btn btn-ghost" id="zCloseBtn">${t('close')}</button>
        <button type="button" class="btn btn-primary" id="zPrintBtn" style="font-weight:800;">🖨️ ${t('print')} Z-Report</button>
      </div>
    </div>
  `, true);

  zModal.querySelector('#zCloseX').onclick = zModal.close;
  zModal.querySelector('#zCloseBtn').onclick = zModal.close;
  zModal.querySelector('#zPrintBtn').onclick = () => {
    const printArea = document.getElementById('printableReceiptArea');
    if (printArea) {
      printArea.className = '';
      printArea.innerHTML = renderThermalZReportHtml(shift, shopSettings);
    }
    window.print();
  };
}

function promptCloseShiftWithTally(shift, onComplete) {
  const expectedCash = +(shift.ExpectedCash || 0);

  const m = modal(`
    <div class="modal-header">
      <div style="display:flex; align-items:center; gap:8px;">
        <span style="font-size:22px;">🔴</span>
        <div>
          <h3 class="modal-title" style="margin:0;">End of Day Cash Tally & Drawer Balancing</h3>
          <small class="muted">Shift #${shift.Id} · Cashier: ${esc(shift.CashierName || me?.fullName || 'Cashier')}</small>
        </div>
      </div>
      <button class="modal-close-x" data-x>✕</button>
    </div>

    <div style="max-height:540px; overflow-y:auto; padding-right:4px;">
      
      <!-- Summary Math Block -->
      <div style="background:var(--bg-input); border:1px solid var(--border-card); border-radius:10px; padding:12px 14px; margin-bottom:14px; font-size:12.5px;">
        <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
          <span>Opening Starting Float:</span>
          <b>LKR ${(+(shift.StartingFloat || 0)).toFixed(2)}</b>
        </div>
        <div style="display:flex; justify-content:space-between; margin-bottom:4px; color:#10b981;">
          <span>(+) Cash Sales:</span>
          <b>+ LKR ${(+(shift.CashSales || 0)).toFixed(2)}</b>
        </div>
        ${shift.CustomerDebtCash ? `
        <div style="display:flex; justify-content:space-between; margin-bottom:4px; color:#0ea5e9;">
          <span>(+) Credit Debt Collected in Cash:</span>
          <b>+ LKR ${(+(shift.CustomerDebtCash || 0)).toFixed(2)}</b>
        </div>` : ''}
        <div style="display:flex; justify-content:space-between; margin-bottom:4px; color:#0ea5e9;">
          <span>(+) Float Additions (Petty In):</span>
          <b>+ LKR ${(+(shift.PettyIn || 0)).toFixed(2)}</b>
        </div>
        ${shift.CashRefunds ? `
        <div style="display:flex; justify-content:space-between; margin-bottom:4px; color:#ef4444;">
          <span>(-) Cash Refunds (Returns):</span>
          <b>- LKR ${(+(shift.CashRefunds || 0)).toFixed(2)}</b>
        </div>` : ''}
        <div style="display:flex; justify-content:space-between; margin-bottom:6px; color:#ef4444;">
          <span>(-) Cash Payouts / Expenses (Petty Out):</span>
          <b>- LKR ${(+(shift.PettyOut || 0)).toFixed(2)}</b>
        </div>
        <div style="border-top:1px dashed var(--border-card); padding-top:6px; display:flex; justify-content:space-between; font-weight:800; font-size:14px; color:var(--brand);">
          <span>🎯 EXPECTED CASH IN DRAWER:</span>
          <span>LKR ${expectedCash.toFixed(2)}</span>
        </div>
      </div>

      <!-- Denomination Notes Counter -->
      <div class="denom-counter-card" style="padding:14px; margin-bottom:14px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <b style="font-size:13px; color:var(--text-main); display:flex; align-items:center; gap:6px;">
            💵 Cash Denomination Counter (Sri Lankan Rupee Notes)
          </b>
          <small class="muted">Enter count of each note</small>
        </div>

        <table class="denom-table">
          <tbody>
            <tr class="denom-row">
              <td><span class="denom-badge">Rs. 5,000</span></td>
              <td style="text-align:center;">✕ <input id="denom_5000" type="number" min="0" placeholder="0" class="denom-input"></td>
              <td class="denom-subtotal" id="sub_5000">LKR 0.00</td>
            </tr>
            <tr class="denom-row">
              <td><span class="denom-badge">Rs. 1,000</span></td>
              <td style="text-align:center;">✕ <input id="denom_1000" type="number" min="0" placeholder="0" class="denom-input"></td>
              <td class="denom-subtotal" id="sub_1000">LKR 0.00</td>
            </tr>
            <tr class="denom-row">
              <td><span class="denom-badge">Rs. 500</span></td>
              <td style="text-align:center;">✕ <input id="denom_500" type="number" min="0" placeholder="0" class="denom-input"></td>
              <td class="denom-subtotal" id="sub_500">LKR 0.00</td>
            </tr>
            <tr class="denom-row">
              <td><span class="denom-badge">Rs. 100</span></td>
              <td style="text-align:center;">✕ <input id="denom_100" type="number" min="0" placeholder="0" class="denom-input"></td>
              <td class="denom-subtotal" id="sub_100">LKR 0.00</td>
            </tr>
            <tr class="denom-row">
              <td><span class="denom-badge">Rs. 50</span></td>
              <td style="text-align:center;">✕ <input id="denom_50" type="number" min="0" placeholder="0" class="denom-input"></td>
              <td class="denom-subtotal" id="sub_50">LKR 0.00</td>
            </tr>
            <tr class="denom-row">
              <td><span class="denom-badge">Rs. 20</span></td>
              <td style="text-align:center;">✕ <input id="denom_20" type="number" min="0" placeholder="0" class="denom-input"></td>
              <td class="denom-subtotal" id="sub_20">LKR 0.00</td>
            </tr>
            <tr class="denom-row">
              <td><span class="denom-badge" style="background:rgba(245,158,11,0.1); color:#d97706; border-color:rgba(245,158,11,0.2);">Coins Total</span></td>
              <td style="text-align:center;">LKR <input id="denom_coins" type="number" min="0" step="any" placeholder="0.00" class="denom-input" style="width:110px;"></td>
              <td class="denom-subtotal">Rs. 10, 5, 2, 1</td>
            </tr>
          </tbody>
        </table>

        <!-- Direct Override -->
        <div style="border-top:1px dashed var(--border-card); margin-top:10px; padding-top:10px; display:flex; justify-content:space-between; align-items:center;">
          <small class="muted">Or enter total counted directly (Cash Machine count):</small>
          <input id="denom_direct" type="number" min="0" step="any" placeholder="Direct LKR Amount" style="width:160px; font-weight:800; text-align:right; padding:6px 10px; font-family:monospace;">
        </div>
      </div>

      <!-- Live Tally & Variance Status Banner -->
      <div id="denom_diff_banner" class="tally-diff-banner" style="margin-bottom:14px;">
        <div>
          <span style="font-size:12px; font-weight:700; text-transform:uppercase; display:block; opacity:0.8;">Tally Match & Variance</span>
          <span id="denom_diff_display" style="font-size:16px;">Count cash above to tally</span>
        </div>
        <div style="text-align:right;">
          <span style="font-size:11px; font-weight:700; text-transform:uppercase; display:block; opacity:0.8;">Total Counted</span>
          <b id="denom_total_display" style="font-size:18px; font-family:monospace;">LKR 0.00</b>
        </div>
      </div>

      <label class="field-wrap" style="margin-bottom:14px;">
        <span class="field-label">Closing Notes / Handover Signature Note</span>
        <input id="closeNotesInput" type="text" placeholder="e.g. Till perfectly balanced, counted with Store Manager">
      </label>

      <button type="button" class="btn btn-danger btn-block" id="btnExecuteCloseShift" style="font-weight:900; font-size:15px; padding:12px; border-radius:10px;">
        🔴 Complete Tally & Print Daily Z-Report
      </button>

    </div>
    <div class="modal-actions" style="margin-top:12px;">
      <button type="button" class="btn btn-ghost" data-x>${t('close')}</button>
    </div>
  `, true);

  m.querySelectorAll('[data-x]').forEach(el => el.onclick = m.close);

  let finalActual = 0;
  let finalDenomStr = '';

  const denoms = [5000, 1000, 500, 100, 50, 20];
  const inputs = {};
  denoms.forEach(d => { inputs[d] = m.querySelector(`#denom_${d}`); });
  const coinsInp = m.querySelector('#denom_coins');
  const directInp = m.querySelector('#denom_direct');
  const totalDisplay = m.querySelector('#denom_total_display');
  const diffDisplay = m.querySelector('#denom_diff_display');
  const diffBanner = m.querySelector('#denom_diff_banner');

  const recalculate = () => {
    let counted = 0;
    let countsStr = [];
    denoms.forEach(d => {
      const c = parseInt(inputs[d]?.value, 10) || 0;
      if (c > 0) {
        counted += (c * d);
        countsStr.push(`${d}x${c}`);
      }
      const subEl = m.querySelector(`#sub_${d}`);
      if (subEl) subEl.textContent = 'LKR ' + (c * d).toLocaleString('en-LK', { minimumFractionDigits: 2 });
    });
    const coins = parseFloat(coinsInp?.value) || 0;
    if (coins > 0) {
      counted += coins;
      countsStr.push(`Coins:${coins.toFixed(2)}`);
    }

    const directVal = parseFloat(directInp?.value);
    const finalCounted = !isNaN(directVal) && directVal > 0 && counted === 0 ? directVal : counted;
    finalActual = finalCounted;
    finalDenomStr = countsStr.join(', ');

    totalDisplay.textContent = 'LKR ' + finalCounted.toLocaleString('en-LK', { minimumFractionDigits: 2 });

    const diff = Math.round((finalCounted - expectedCash) * 100) / 100;
    if (finalCounted === 0 && isNaN(directVal)) {
      diffDisplay.textContent = 'Count cash or enter notes above';
      diffBanner.className = 'tally-diff-banner';
    } else if (diff === 0) {
      diffDisplay.innerHTML = '<span>LKR 0.00</span> <small style="font-weight:700;">(PERFECTLY BALANCED ✓)</small>';
      diffBanner.className = 'tally-diff-banner balanced';
    } else if (diff > 0) {
      diffDisplay.innerHTML = `<span>+ LKR ${diff.toFixed(2)}</span> <small style="font-weight:700;">(CASH OVERAGE - EXCESS)</small>`;
      diffBanner.className = 'tally-diff-banner over';
    } else {
      diffDisplay.innerHTML = `<span>- LKR ${Math.abs(diff).toFixed(2)}</span> <small style="font-weight:700;">(CASH SHORTAGE - SHORT)</small>`;
      diffBanner.className = 'tally-diff-banner short';
    }
  };

  denoms.forEach(d => { if (inputs[d]) inputs[d].oninput = recalculate; });
  if (coinsInp) coinsInp.oninput = recalculate;
  if (directInp) {
    directInp.oninput = () => {
      if (directInp.value) {
        denoms.forEach(d => { if (inputs[d]) inputs[d].value = ''; });
        if (coinsInp) coinsInp.value = '';
      }
      recalculate();
    };
  }

  m.querySelector('#btnExecuteCloseShift').onclick = async () => {
    if (finalActual <= 0 && !confirm('The counted cash is LKR 0.00. Are you sure you want to close this shift with zero cash?')) return;
    const notes = m.querySelector('#closeNotesInput').value.trim();
    if (!confirm(`Are you sure you want to close Shift #${shift.Id} and print the daily Z-Report?\n\nExpected Cash: LKR ${expectedCash.toFixed(2)}\nActual Counted: LKR ${finalActual.toFixed(2)}\nDifference: LKR ${(finalActual - expectedCash).toFixed(2)}`)) return;

    try {
      const res = await call('shifts:close', {
        shiftId: shift.Id,
        actualCash: finalActual,
        notes,
        denominations: finalDenomStr
      });
      m.close();
      toast('Shift closed successfully! Printing Daily Z-Report...');

      showZReportModal(res.shift, res.shopSettings);

      const printArea = document.getElementById('printableReceiptArea');
      if (printArea) {
        printArea.className = '';
        printArea.innerHTML = renderThermalZReportHtml(res.shift, res.shopSettings);
      }
      window.print();

      if (typeof onComplete === 'function') onComplete();
    } catch (err) {
      toast(err.message, 1);
    }
  };
}

function promptPettyCash(shiftId, type, onComplete) {
  if (type === 'IN') {
    promptAddCash(shiftId, onComplete);
  } else {
    promptCashPayout(shiftId, onComplete);
  }
}

async function showShiftModal() {
  const shift = await call('shifts:current').catch(() => null);
  if (!shift) {
    promptOpeningFloat(() => {
      if (tab === 'shifts') vShifts();
      else if (tab === 'pos') vPos();
    });
    return;
  }
  promptCloseShiftWithTally(shift, () => {
    if (tab === 'shifts') vShifts();
    else if (tab === 'pos') vPos();
  });
}

/* ==========================================================================
   VIEW: CASH DRAWER & DAILY BALANCING (TAB: SHIFTS)
   ========================================================================== */
async function showShiftConfigModal(cfg, onComplete) {
  const m = modal(`
    <div class="modal-header">
      <div style="display:flex; align-items:center; gap:8px;">
        <span style="font-size:22px;">⚙️</span>
        <div>
          <h3 class="modal-title" style="margin:0;">Cash Drawer Renewal Mode</h3>
          <small class="muted">Choose Manual control (for late-night shops open past 12 AM) or Automatic 12:00 AM renewal</small>
        </div>
      </div>
      <button class="modal-close-x" data-x>✕</button>
    </div>

    <form id="shiftConfigForm" class="auth-form" style="gap:14px;">
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
        <label style="display:flex; align-items:flex-start; gap:8px; background:var(--bg-input); border:1.5px solid ${cfg.shiftMode === 'manual' ? 'var(--brand)' : 'var(--border-card)'}; border-radius:10px; padding:12px; cursor:pointer;">
          <input type="radio" name="shiftMode" value="manual" ${cfg.shiftMode === 'manual' ? 'checked' : ''} style="margin-top:3px; accent-color:var(--brand);">
          <div>
            <b style="font-size:13px;">🖐️ Manual Mode</b>
            <small class="muted" style="display:block; font-size:11px; margin-top:3px; line-height:1.35;">
              Best for shops open past midnight (e.g. till 1:00 AM). Drawer stays open until you manually close & tally it.
            </small>
          </div>
        </label>

        <label style="display:flex; align-items:flex-start; gap:8px; background:var(--bg-input); border:1.5px solid ${cfg.shiftMode === 'auto_midnight' ? 'var(--brand)' : 'var(--border-card)'}; border-radius:10px; padding:12px; cursor:pointer;">
          <input type="radio" name="shiftMode" value="auto_midnight" ${cfg.shiftMode === 'auto_midnight' ? 'checked' : ''} style="margin-top:3px; accent-color:var(--brand);">
          <div>
            <b style="font-size:13px;">🕛 Auto-Renew at 12:00 AM</b>
            <small class="muted" style="display:block; font-size:11px; margin-top:3px; line-height:1.35;">
              Best for shops closing before midnight. Automatically balances the day & opens a fresh drawer at 12:00 AM.
            </small>
          </div>
        </label>
      </div>

      <div id="autoFloatSettingsBox" style="display:${cfg.shiftMode === 'auto_midnight' ? 'flex' : 'none'}; flex-direction:column; gap:10px; background:rgba(99,102,241,0.06); border:1px solid rgba(99,102,241,0.25); border-radius:10px; padding:12px;">
        <b style="font-size:12.5px; color:var(--brand);">🕛 12:00 AM Auto-Open Starting Float Rule</b>
        <label class="field-wrap">
          <span class="field-label">Starting Float Source</span>
          <select id="cfgAutoFloatType">
            <option value="fixed" ${cfg.autoFloatType === 'fixed' ? 'selected' : ''}>Fixed Daily Starting Float (Recommended)</option>
            <option value="carry_forward" ${cfg.autoFloatType === 'carry_forward' ? 'selected' : ''}>Carry Forward Previous Day's Expected Cash</option>
          </select>
        </label>
        <label class="field-wrap" id="cfgDefaultFloatWrap" style="display:${cfg.autoFloatType === 'fixed' ? 'flex' : 'none'};">
          <span class="field-label">Default Daily Starting Float (LKR)</span>
          <input id="cfgAutoDefaultFloat" type="number" min="0" step="100" value="${cfg.autoDefaultFloat ?? 5000}" style="font-weight:800;">
        </label>
      </div>

      <div class="modal-actions" style="margin-top:6px;">
        <button type="button" class="btn btn-ghost" data-x>Cancel</button>
        <button type="submit" class="btn btn-primary" style="font-weight:800;">💾 Save Drawer Mode</button>
      </div>
    </form>
  `);

  m.querySelectorAll('[data-x]').forEach(el => el.onclick = m.close);
  const autoBox = m.querySelector('#autoFloatSettingsBox');
  const floatTypeSel = m.querySelector('#cfgAutoFloatType');
  const defaultFloatWrap = m.querySelector('#cfgDefaultFloatWrap');

  m.querySelectorAll('input[name="shiftMode"]').forEach(r => {
    r.onchange = () => {
      autoBox.style.display = r.value === 'auto_midnight' && r.checked ? 'flex' : 'none';
    };
  });
  if (floatTypeSel) {
    floatTypeSel.onchange = () => {
      defaultFloatWrap.style.display = floatTypeSel.value === 'fixed' ? 'flex' : 'none';
    };
  }

  m.querySelector('#shiftConfigForm').onsubmit = async e => {
    e.preventDefault();
    const shiftMode = m.querySelector('input[name="shiftMode"]:checked')?.value || 'manual';
    const autoFloatType = floatTypeSel?.value || 'fixed';
    const autoDefaultFloat = parseFloat(m.querySelector('#cfgAutoDefaultFloat')?.value) || 0;
    try {
      await call('shifts:setConfig', { shiftMode, autoFloatType, autoDefaultFloat });
      m.close();
      toast(shiftMode === 'auto_midnight' ? 'Auto-Renew at 12:00 AM enabled!' : 'Manual Cash Drawer mode enabled!');
      if (typeof onComplete === 'function') onComplete();
    } catch (err) {
      toast(err.message, 1);
    }
  };
}

async function vShifts() {
  const [shift, history, shiftConfig] = await Promise.all([
    call('shifts:current').catch(() => null),
    call('shifts:history').catch(() => []),
    call('shifts:getConfig').catch(() => ({ shiftMode: 'manual', autoFloatType: 'fixed', autoDefaultFloat: 5000 }))
  ]);

  const expectedCash = shift ? +(shift.ExpectedCash || 0) : 0;
  const isAuto = shiftConfig.shiftMode === 'auto_midnight';

  $('#view').innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px; flex-wrap:wrap; gap:12px;">
      <div>
        <h2 style="margin:0; font-size:22px; font-weight:800; display:flex; align-items:center; gap:8px;">
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2">${ICON.shifts}</svg>
          <span>${t('shifts')}</span>
        </h2>
        <span class="muted small">${t('shiftsDesc')}</span>
      </div>
      <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
        <span class="pill ${isAuto ? 'ok' : 'info'}" style="font-size:11.5px; padding:5px 10px;">
          ${isAuto ? '🕛 Auto-Renew: 12:00 AM' : '🖐️ Manual Mode'}
        </span>
        ${me?.role === A || me?.role === M ? `
          <button class="btn btn-sm btn-outline" id="vbtnShiftConfig" style="display:flex; align-items:center; gap:6px;">
            <span>⚙️ Auto / Manual</span>
          </button>
        ` : ''}
        ${shift ? `
          <button class="btn btn-sm btn-ghost" id="vbtnEditFloat" style="display:flex; align-items:center; gap:6px;">
            <span>✏️ ${t('updateFloat')}</span>
          </button>
          <button class="btn btn-sm btn-outline" id="vbtnAddCash" style="display:flex; align-items:center; gap:6px;">
            <span>➕ ${t('addCash')}</span>
          </button>
          <button class="btn btn-sm btn-ghost" id="vbtnPayoutCash" style="display:flex; align-items:center; gap:6px; color:#ef4444;">
            <span>💸 ${t('payoutCash')}</span>
          </button>
          <button class="btn btn-sm btn-danger" id="vbtnCloseShift" style="display:flex; align-items:center; gap:6px; font-weight:800;">
            <span>🔴 ${t('closeDrawer')}</span>
          </button>
        ` : `
          <button class="btn btn-sm btn-primary" id="vbtnOpenShift" style="display:flex; align-items:center; gap:6px; font-weight:800;">
            <span>🟢 ${t('openDrawer')}</span>
          </button>
        `}
      </div>
    </div>

    ${shift ? `
      <!-- Active Drawer Status Banner -->
      <div style="background:linear-gradient(135deg, rgba(16,185,129,0.1) 0%, rgba(59,130,246,0.06) 100%); border:1px solid rgba(16,185,129,0.3); border-radius:14px; padding:16px 20px; margin-bottom:20px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:14px;">
        <div style="display:flex; align-items:center; gap:14px;">
          <div style="width:44px; height:44px; border-radius:12px; background:#10b981; color:#fff; display:flex; align-items:center; justify-content:center; font-size:22px; box-shadow:0 4px 12px rgba(16,185,129,0.35);">
            💵
          </div>
          <div>
            <div style="display:flex; align-items:center; gap:8px;">
              <h3 style="margin:0; font-size:17px; font-weight:800; color:var(--text-main);">Active Cash Drawer (Shift #${shift.Id})</h3>
              <span class="pill ok">● Live Open Till</span>
            </div>
            <div class="muted small" style="margin-top:2px;">
              Cashier: <b>${esc(shift.CashierName || me?.fullName || 'Cashier')}</b> · Opened at: <b>${new Date(shift.OpenedAt).toLocaleTimeString('en-LK')}</b> (${new Date(shift.OpenedAt).toLocaleDateString('en-LK')})
            </div>
          </div>
        </div>
        <div style="display:flex; gap:10px;">
          <button class="btn btn-sm btn-primary" id="btnQuickTallyBanner" style="font-weight:800;">
            ⚖️ Start Day-End Cash Tally
          </button>
        </div>
      </div>

      <!-- 4 Executive Real-Time Drawer KPI Cards -->
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(240px, 1fr)); gap:16px; margin-bottom:20px;">
        
        <!-- Card 1: Starting Cash Float -->
        <div class="shift-stat-box" style="border-left:5px solid var(--brand); padding:18px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start;">
            <span class="shift-stat-label">Opening Starting Float</span>
            <button class="btn btn-sm btn-ghost" id="cardEditFloatBtn" style="padding:2px 6px; font-size:11px; height:auto;">✏️ Edit</button>
          </div>
          <div class="shift-stat-val" style="color:var(--brand); margin-top:6px;">
            ${fmt(shift.StartingFloat)}
          </div>
          <div class="muted small" style="font-size:11px;">
            Counted at morning register opening
          </div>
        </div>

        <!-- Card 2: Cash Additions & Sales (In) -->
        <div class="shift-stat-box" style="border-left:5px solid #10b981; padding:18px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start;">
            <span class="shift-stat-label">Cash In (Sales + Top-Up)</span>
            <span class="pill ok">+ Cash In</span>
          </div>
          <div class="shift-stat-val" style="color:#10b981; margin-top:6px;">
            + ${fmt((+shift.CashSales || 0) + (+shift.PettyIn || 0) + (+shift.CustomerDebtCash || 0))}
          </div>
          <div class="muted small" style="font-size:11px; line-height:1.4;">
            Sales: <b>${fmt(shift.CashSales)}</b> · Float Top-Up: <b>${fmt(shift.PettyIn)}</b>
          </div>
        </div>

        <!-- Card 3: Cash Payouts & Refunds (Out) -->
        <div class="shift-stat-box" style="border-left:5px solid #ef4444; padding:18px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start;">
            <span class="shift-stat-label">Cash Out (Expenses + Returns)</span>
            <span class="pill warn">- Cash Out</span>
          </div>
          <div class="shift-stat-val" style="color:#ef4444; margin-top:6px;">
            - ${fmt((+shift.PettyOut || 0) + (+shift.CashRefunds || 0))}
          </div>
          <div class="muted small" style="font-size:11px; line-height:1.4;">
            Expenses: <b>${fmt(shift.PettyOut)}</b> · Refunds: <b>${fmt(shift.CashRefunds)}</b>
          </div>
        </div>

        <!-- Card 4: Expected Cash in Drawer -->
        <div class="shift-stat-box" style="border-left:5px solid #8b5cf6; background:rgba(139,92,246,0.06); padding:18px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start;">
            <span class="shift-stat-label" style="color:#7c3aed; font-weight:900;">EXPECTED IN DRAWER</span>
            <span class="pill ok" style="background:#8b5cf6; color:#fff;">Live Balance</span>
          </div>
          <div class="shift-stat-val" style="font-size:24px; color:#7c3aed; margin-top:6px;">
            ${fmt(expectedCash)}
          </div>
          <div class="muted small" style="font-size:11px; color:#6d28d9; font-weight:700;">
            Must match physical cash at closing
          </div>
        </div>

      </div>

      <!-- Live Shift Cash Ledger & Quick Action Drawer -->
      <div style="display:grid; grid-template-columns:1fr; gap:16px; margin-bottom:24px;">
        <div class="table-card">
          <div style="padding:14px 18px; border-bottom:1px solid var(--border-card); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <div>
              <h3 style="margin:0; font-size:15px; font-weight:800;">Today's Cash Drawer Movements & Log</h3>
              <span class="muted small">All cash top-ups, payouts, and recent sales for Shift #${shift.Id}</span>
            </div>
            <div style="display:flex; gap:8px;">
              <button class="btn btn-sm btn-outline" id="ledgerAddCashBtn">➕ Add Cash (Top-up)</button>
              <button class="btn btn-sm btn-outline" id="ledgerPayoutBtn" style="color:#ef4444;">💸 Record Expense</button>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>Time</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Reference / Description</th>
                <th>Recorded By</th>
              </tr>
            </thead>
            <tbody>
              <!-- Opening Float Row -->
              <tr style="background:rgba(99,102,241,0.03);">
                <td>${new Date(shift.OpenedAt).toLocaleTimeString('en-LK')}</td>
                <td><span class="pill info">Opening Float</span></td>
                <td style="font-weight:800; color:var(--brand);">${fmt(shift.StartingFloat)}</td>
                <td>Initial Morning Cash Float</td>
                <td>${esc(shift.CashierName || 'Cashier')}</td>
              </tr>
              ${shift.petty && shift.petty.length ? shift.petty.map(p => `
                <tr>
                  <td>${new Date(p.CreatedAt).toLocaleTimeString('en-LK')}</td>
                  <td><span class="pill ${p.Type === 'IN' ? 'ok' : 'warn'}">${p.Type === 'IN' ? '➕ Float Top-Up' : '💸 Cash Payout'}</span></td>
                  <td style="font-weight:800; color:${p.Type === 'IN' ? '#10b981' : '#ef4444'};">${p.Type === 'IN' ? '+' : '-'} ${fmt(p.Amount)}</td>
                  <td>${esc(p.Reason || '—')}</td>
                  <td>${esc(p.RecordedBy || 'Cashier')}</td>
                </tr>
              `).join('') : ''}
              ${shift.recentSales && shift.recentSales.length ? shift.recentSales.map(s => `
                <tr>
                  <td>${s.CreatedAt.slice(11, 19)}</td>
                  <td><span class="pill ok">🛒 Sale (${esc(s.PaymentMethod)})</span></td>
                  <td style="font-weight:800; color:#10b981;">+ ${fmt(s.CashAmount || s.Total)}</td>
                  <td>Invoice: <b>${esc(s.Ref)}</b></td>
                  <td>${esc(shift.CashierName || 'Cashier')}</td>
                </tr>
              `).join('') : ''}
            </tbody>
          </table>
        </div>
      </div>
    ` : `
      <!-- Closed Drawer Notice & Morning Opening Trigger -->
      <div style="background:var(--bg-card); border:1px solid var(--border-card); border-radius:16px; padding:36px; text-align:center; margin-bottom:28px; box-shadow:var(--shadow-card);">
        <div style="font-size:48px; margin-bottom:12px;">🔴</div>
        <h3 style="margin:0 0 8px; font-size:20px; font-weight:800; color:var(--text-main);">Cash Drawer is Currently Closed</h3>
        <p class="muted" style="max-width:540px; margin:0 auto 20px; font-size:13.5px; line-height:1.5;">
          There is no open register session currently running. Count the starting cash in your drawer this morning and click below to open your register.
        </p>
        <button class="btn btn-primary" id="btnBigOpenDrawer" style="font-size:15px; font-weight:800; padding:12px 24px; border-radius:10px;">
          🟢 Open Cash Drawer for Today
        </button>
      </div>
    `}

    <!-- Historical Daily Cash Balancing Archives (Past Z-Reports) -->
    <div class="table-card">
      <div style="padding:16px 20px; border-bottom:1px solid var(--border-card); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
        <div>
          <h3 style="margin:0; font-size:16px; font-weight:800;">Daily Cash Balancing & Shifts History Archive</h3>
          <span class="muted small">All past closed register shifts, expected vs counted cash, variances, and thermal Z-Reports</span>
        </div>
        <span class="pill info">${history.length} Closed Shifts</span>
      </div>

      <table>
        <thead>
          <tr>
            <th>Shift ID & Date</th>
            <th>Cashier</th>
            <th>Opening Float</th>
            <th>Cash Sales</th>
            <th>Expected Cash</th>
            <th>Actual Counted</th>
            <th>Variance (Tally)</th>
            <th>Status</th>
            <th style="text-align:right;">Actions</th>
          </tr>
        </thead>
        <tbody>
          ${history && history.length ? history.map(h => {
            const diff = +(h.Difference || 0);
            return `
              <tr>
                <td>
                  <div style="display:flex; align-items:center; gap:8px;">
                    <span style="font-size:18px;">📊</span>
                    <div>
                      <b>Shift #${h.Id}</b>
                      <div class="muted small">${new Date(h.OpenedAt).toLocaleDateString('en-LK')} · ${new Date(h.OpenedAt).toLocaleTimeString('en-LK', { hour: '2-digit', minute: '2-digit' })}</div>
                    </div>
                  </div>
                </td>
                <td><b>${esc(h.CashierName || 'Cashier')}</b></td>
                <td>${fmt(h.StartingFloat)}</td>
                <td><b style="color:#10b981;">${fmt(h.CashSales)}</b></td>
                <td><b>${fmt(h.ExpectedCash || 0)}</b></td>
                <td><b>${fmt(h.ActualCash || 0)}</b></td>
                <td>
                  ${h.Status === 'Closed' ? (
                    diff === 0 ?
                      `<span class="pill ok">✓ Balanced (0.00)</span>` :
                      (diff > 0 ?
                        `<span class="pill info">+${diff.toFixed(2)} (Overage)</span>` :
                        `<span class="pill warn">-${Math.abs(diff).toFixed(2)} (Shortage)</span>`)
                  ) : `<span class="pill ok">Open</span>`}
                </td>
                <td>
                  <span class="pill ${h.Status === 'Closed' ? 'info' : 'ok'}">${esc(h.Status || 'Closed')}</span>
                </td>
                <td style="text-align:right;">
                  <button class="btn btn-sm btn-outline btn-view-zreport" data-id="${h.Id}" style="display:inline-flex; align-items:center; gap:4px;">
                    <span>🖨️ Z-Report</span>
                  </button>
                </td>
              </tr>
            `;
          }).join('') : `
            <tr>
              <td colspan="9" style="text-align:center; padding:36px;" class="muted">
                No past closed shifts recorded yet. Complete your first day-end cash tally to archive records here!
              </td>
            </tr>
          `}
        </tbody>
      </table>
    </div>
  `;

  // Event handlers in vShifts
  const cfgBtn = $('#vbtnShiftConfig');
  if (cfgBtn) cfgBtn.onclick = () => showShiftConfigModal(shiftConfig, () => vShifts());

  const openShiftBtn = $('#vbtnOpenShift');
  if (openShiftBtn) openShiftBtn.onclick = () => promptOpeningFloat(() => vShifts());

  const bigOpenBtn = $('#btnBigOpenDrawer');
  if (bigOpenBtn) bigOpenBtn.onclick = () => promptOpeningFloat(() => vShifts());

  if (shift) {
    const editFlt = $('#vbtnEditFloat');
    if (editFlt) editFlt.onclick = () => promptUpdateFloat(shift.Id, shift.StartingFloat, () => vShifts());
    const cardEditFlt = $('#cardEditFloatBtn');
    if (cardEditFlt) cardEditFlt.onclick = () => promptUpdateFloat(shift.Id, shift.StartingFloat, () => vShifts());

    const addCashBtn = $('#vbtnAddCash');
    if (addCashBtn) addCashBtn.onclick = () => promptAddCash(shift.Id, () => vShifts());
    const ledgerAddBtn = $('#ledgerAddCashBtn');
    if (ledgerAddBtn) ledgerAddBtn.onclick = () => promptAddCash(shift.Id, () => vShifts());

    const payoutBtn = $('#vbtnPayoutCash');
    if (payoutBtn) payoutBtn.onclick = () => promptCashPayout(shift.Id, () => vShifts());
    const ledgerPayoutBtn = $('#ledgerPayoutBtn');
    if (ledgerPayoutBtn) ledgerPayoutBtn.onclick = () => promptCashPayout(shift.Id, () => vShifts());

    const closeBtn = $('#vbtnCloseShift');
    if (closeBtn) closeBtn.onclick = () => promptCloseShiftWithTally(shift, () => vShifts());
    const quickTallyBtn = $('#btnQuickTallyBanner');
    if (quickTallyBtn) quickTallyBtn.onclick = () => promptCloseShiftWithTally(shift, () => vShifts());
  }

  // View past Z-Report handler
  $('#view').onclick = async e => {
    const btn = e.target.closest('.btn-view-zreport');
    if (!btn) return;
    const sid = +btn.dataset.id;
    try {
      const data = await call('shifts:getDetails', { shiftId: sid });
      showZReportModal(data.shift, data.shopSettings);
    } catch (err) {
      toast(err.message, 1);
    }
  };
}

