/* ==========================================================================
   VIEW: CUSTOMER CREDIT & STORE ACCOUNTS (NAYA LEDGER)
   ========================================================================== */
async function vCustomers() {
  const customers = await call('customers:list').catch(() => []);
  const totalBalance = customers.reduce((s, c) => s + (+(c.CreditBalance || 0)), 0);
  const totalLimit = customers.reduce((s, c) => s + (+(c.CreditLimit || 0)), 0);
  const activeDebtors = customers.filter(c => (+(c.CreditBalance || 0)) > 0).length;

  $('#view').innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; flex-wrap:wrap; gap:12px;">
      <div>
        <h2 style="margin:0; font-size:22px; font-weight:800;">Customer Accounts & Credit Ledger (ණය පොත)</h2>
        <span class="muted small">${customers.length} registered customer accounts · ${activeDebtors} with outstanding balance</span>
      </div>
      <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
        <input id="custSearchInput" placeholder="Search customer, phone, address…" style="width:260px;">
        <button class="btn btn-primary" id="btnNewCustomer">+ New Customer</button>
      </div>
    </div>

    <!-- Summary KPI Cards -->
    <div class="kpi-grid" style="grid-template-columns: repeat(3, 1fr); margin-bottom:16px;">
      <div class="kpi-card">
        <span class="kpi-label">TOTAL OUTSTANDING CREDIT</span>
        <div class="kpi-value" style="color:#ef4444;">LKR ${totalBalance.toFixed(2)}</div>
        <small class="muted">Amount owed across ${activeDebtors} active accounts</small>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">TOTAL CREDIT LIMIT GRANTED</span>
        <div class="kpi-value">LKR ${totalLimit.toFixed(2)}</div>
        <small class="muted">Total authorized credit facility</small>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">ACTIVE CUSTOMER ACCOUNTS</span>
        <div class="kpi-value" style="color:var(--brand);">${customers.length}</div>
        <small class="muted">${customers.length - activeDebtors} accounts fully settled</small>
      </div>
    </div>

    <div class="table-card" id="custTableCard"></div>
  `;

  const drawTable = () => {
    const q = ($('#custSearchInput')?.value || '').toLowerCase().trim();
    const rows = customers.filter(c => 
      (c.Name || '').toLowerCase().includes(q) || 
      (c.Phone || '').toLowerCase().includes(q) || 
      (c.Address || '').toLowerCase().includes(q)
    );

    $('#custTableCard').innerHTML = `
      <table>
        <thead>
          <tr>
            <th>Customer Name</th>
            <th>Phone & Address</th>
            <th style="text-align:right;">Credit Limit</th>
            <th style="text-align:right;">Outstanding Balance</th>
            <th style="text-align:right;">Available Credit</th>
            <th style="text-align:right;">Actions</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map(c => {
            const bal = +(c.CreditBalance || 0);
            const lim = +(c.CreditLimit || 0);
            const avail = Math.max(0, lim - bal);
            return `
              <tr>
                <td>
                  <div style="font-weight:800; font-size:14px; color:var(--text-main);">${esc(c.Name)}</div>
                  <small class="muted">ID: #${c.Id}</small>
                </td>
                <td>
                  <div><b>${esc(c.Phone || '—')}</b></div>
                  <small class="muted">${esc(c.Address || 'No address on file')}</small>
                </td>
                <td style="text-align:right; font-weight:700;">LKR ${lim.toFixed(2)}</td>
                <td style="text-align:right;">
                  <span class="pill ${bal > 0 ? (bal > lim ? 'no' : 'warn') : 'ok'}" style="font-size:13px; font-weight:800;">
                    LKR ${bal.toFixed(2)}
                  </span>
                </td>
                <td style="text-align:right; font-weight:700; color:#10b981;">LKR ${avail.toFixed(2)}</td>
                <td style="text-align:right;">
                  <div style="display:flex; justify-content:flex-end; gap:6px;">
                    <button type="button" class="btn btn-sm btn-primary" data-pay-cust="${c.Id}" title="Collect repayment">💵 Pay</button>
                    <button type="button" class="btn btn-sm btn-ghost" data-ledger-cust="${c.Id}" title="View ledger & statement">📜 Ledger</button>
                    <button type="button" class="btn btn-sm btn-ghost" data-edit-cust="${c.Id}">✏️</button>
                  </div>
                </td>
              </tr>
            `;
          }).join('') || `<tr><td colspan="6" class="muted" style="text-align:center; padding:30px;">No customers found</td></tr>`}
        </tbody>
      </table>
    `;
  };

  drawTable();
  $('#custSearchInput').oninput = drawTable;
  $('#btnNewCustomer').onclick = () => showCustomerEditModal(null, () => vCustomers());

  $('#custTableCard').onclick = e => {
    const payBtn = e.target.closest('[data-pay-cust]');
    if (payBtn) {
      const c = customers.find(x => x.Id === +payBtn.dataset.payCust);
      if (c) showCustomerPaymentModal(c, () => vCustomers());
      return;
    }
    const ledBtn = e.target.closest('[data-ledger-cust]');
    if (ledBtn) {
      const c = customers.find(x => x.Id === +ledBtn.dataset.ledgerCust);
      if (c) showCustomerLedgerModal(c);
      return;
    }
    const editBtn = e.target.closest('[data-edit-cust]');
    if (editBtn) {
      const c = customers.find(x => x.Id === +editBtn.dataset.editCust);
      if (c) showCustomerEditModal(c, () => vCustomers());
    }
  };
}

function showCustomerEditModal(c = null, onSaved = null) {
  const isEdit = Boolean(c && c.Id);
  const m = modal(`
    <div class="modal-header">
      <h3 class="modal-title">${isEdit ? 'Edit Customer Account' : 'Register New Customer Account'}</h3>
      <button class="modal-close-x" data-x>✕</button>
    </div>
    <form id="custEditForm" class="auth-form" style="gap:12px;">
      <label class="field-wrap">
        <span class="field-label">Customer Full Name *</span>
        <input id="ceName" type="text" value="${esc(c?.Name || '')}" placeholder="e.g. Nimal Perera" required autofocus>
      </label>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
        <label class="field-wrap" style="margin:0;">
          <span class="field-label">Phone Number</span>
          <input id="cePhone" type="tel" value="${esc(c?.Phone || '')}" placeholder="077 123 4567">
        </label>
        <label class="field-wrap" style="margin:0;">
          <span class="field-label">Credit Limit (LKR) *</span>
          <input id="ceLimit" type="number" min="0" step="100" value="${c ? c.CreditLimit : '10000'}" required>
        </label>
      </div>
      <label class="field-wrap">
        <span class="field-label">Address / Location</span>
        <input id="ceAddress" type="text" value="${esc(c?.Address || '')}" placeholder="e.g. No 45, Temple Road, Colombo">
      </label>
      <div class="modal-actions" style="margin-top:10px;">
        <button type="button" class="btn btn-ghost" data-x>Cancel</button>
        <button type="submit" class="btn btn-primary">${t('save')}</button>
      </div>
    </form>
  `);
  m.querySelectorAll('[data-x]').forEach(el => el.onclick = m.close);
  m.querySelector('#custEditForm').onsubmit = async e => {
    e.preventDefault();
    const name = m.querySelector('#ceName').value.trim();
    const phone = m.querySelector('#cePhone').value.trim();
    const address = m.querySelector('#ceAddress').value.trim();
    const creditLimit = parseFloat(m.querySelector('#ceLimit').value) || 0;
    if (!name) return toast('Customer name is required', 1);

    try {
      await call('customers:save', {
        id: isEdit ? c.Id : null,
        name,
        phone,
        address,
        creditLimit
      });
      m.close();
      toast(isEdit ? 'Customer updated' : 'Customer created successfully');
      if (onSaved) onSaved();
    } catch (err) {
      toast(err.message, 1);
    }
  };
}

function showCustomerPaymentModal(c, onComplete = null) {
  const bal = +(c.CreditBalance || 0);
  const m = modal(`
    <div class="modal-header">
      <div style="display:flex; align-items:center; gap:8px;">
        <span style="font-size:22px;">💵</span>
        <div>
          <h3 class="modal-title" style="margin:0;">Record Customer Repayment</h3>
          <small class="muted">${esc(c.Name)} · Tel: ${esc(c.Phone || '—')}</small>
        </div>
      </div>
      <button class="modal-close-x" data-x>✕</button>
    </div>

    <form id="custPaymentForm" class="auth-form" style="gap:12px;">
      <div style="background:var(--bg-input); padding:10px 14px; border-radius:10px; display:flex; justify-content:space-between; align-items:center;">
        <div>
          <span class="muted" style="font-size:11px;">CURRENT OUTSTANDING BALANCE:</span>
          <div style="font-weight:900; font-size:18px; color:#ef4444;">LKR ${bal.toFixed(2)}</div>
        </div>
        <button type="button" class="btn btn-sm btn-ghost" id="btnPayFull" style="font-weight:700;">Pay Full Balance</button>
      </div>

      <label class="field-wrap">
        <span class="field-label">Payment Amount (LKR) *</span>
        <input id="cpAmount" type="number" min="0.01" step="any" value="${bal > 0 ? bal.toFixed(2) : ''}" placeholder="0.00" required autofocus style="font-size:16px; font-weight:800;">
      </label>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
        <label class="field-wrap" style="margin:0;">
          <span class="field-label">Payment Method</span>
          <select id="cpMethod">
            <option value="Cash">Cash</option>
            <option value="Card">Bank Card</option>
            <option value="Bank Transfer">Bank Transfer / Online</option>
          </select>
        </label>
        <label class="field-wrap" style="margin:0;">
          <span class="field-label">Receipt / Note</span>
          <input id="cpNote" type="text" placeholder="e.g. Settlement slip #">
        </label>
      </div>

      <div class="modal-actions" style="margin-top:10px;">
        <button type="button" class="btn btn-ghost" data-x>Cancel</button>
        <button type="submit" class="btn btn-primary" style="font-weight:800;">✓ Record Payment</button>
      </div>
    </form>
  `);

  m.querySelectorAll('[data-x]').forEach(el => el.onclick = m.close);

  m.querySelector('#btnPayFull').onclick = () => {
    m.querySelector('#cpAmount').value = bal.toFixed(2);
  };

  m.querySelector('#custPaymentForm').onsubmit = async e => {
    e.preventDefault();
    const amt = parseFloat(m.querySelector('#cpAmount').value);
    const method = m.querySelector('#cpMethod').value;
    const note = m.querySelector('#cpNote').value.trim();
    if (!amt || amt <= 0) return toast('Please enter a valid amount', 1);

    try {
      const res = await call('customers:payment', {
        customerId: c.Id,
        amount: amt,
        paymentMethod: method,
        note
      });
      m.close();
      toast(`Payment of LKR ${amt.toFixed(2)} recorded for ${c.Name}`);

      // Optional: offer print payment slip
      const printArea = document.getElementById('printableReceiptArea');
      if (printArea) {
        printArea.className = '';
        printArea.innerHTML = `
          <div class="thermal-receipt-paper">
            <div class="tr-header">
              <h2 class="tr-shop-name">${esc(currentShopProfile?.defaultShopName || 'KADE POS')}</h2>
              <div style="font-weight:900; font-size:12px; margin: 4px 0;">CUSTOMER PAYMENT RECEIPT</div>
              <div class="tr-contact">Settlement Voucher</div>
            </div>
            <hr class="tr-divider-double">
            <div class="tr-meta-row"><span>CUSTOMER:</span><b>${esc(c.Name)}</b></div>
            <div class="tr-meta-row"><span>DATE:</span><span>${new Date().toLocaleString()}</span></div>
            <div class="tr-meta-row"><span>METHOD:</span><span>${esc(method).toUpperCase()}</span></div>
            ${note ? `<div class="tr-meta-row"><span>NOTE:</span><span>${esc(note)}</span></div>` : ''}
            <hr class="tr-divider-dashed">
            <div class="tr-sum-row tr-total-row"><span>AMOUNT PAID:</span><span>LKR ${amt.toFixed(2)}</span></div>
            <div class="tr-sum-row"><span>REMAINING BALANCE:</span><b>LKR ${(+(res.remainingBalance || 0)).toFixed(2)}</b></div>
            <hr class="tr-divider-dashed">
            <div class="tr-footer" style="margin-top:14px;">
              <p>Thank you for your payment!</p>
              <p>Cashier Signature: __________________</p>
            </div>
          </div>
        `;
      }
      window.print();

      if (onComplete) onComplete();
    } catch (err) {
      toast(err.message, 1);
    }
  };
}

async function showCustomerLedgerModal(c) {
  let data;
  try {
    data = await call('customers:ledger', { customerId: c.Id });
  } catch (err) {
    return toast(err.message, 1);
  }

  const { customer, sales, payments } = data;

  const txs = [
    ...(sales || []).map(s => ({
      date: s.Date,
      type: 'Purchase',
      ref: s.InvoiceNo,
      method: s.PaymentMethod,
      debit: +s.Total,
      credit: 0
    })),
    ...(payments || []).map(p => ({
      date: p.Date,
      type: 'Payment',
      ref: p.Note || 'Payment',
      method: p.PaymentMethod,
      debit: 0,
      credit: +p.Total
    }))
  ].sort((a, b) => new Date(a.date) - new Date(b.date));

  let running = 0;
  txs.forEach(t => {
    running += (t.debit - t.credit);
    t.balance = running;
  });

  const m = modal(`
    <div class="modal-header">
      <div style="display:flex; align-items:center; gap:8px;">
        <span style="font-size:22px;">📜</span>
        <div>
          <h3 class="modal-title" style="margin:0;">Account Statement: ${esc(customer.Name)}</h3>
          <small class="muted">Phone: ${esc(customer.Phone || '—')} · Credit Limit: LKR ${(+(customer.CreditLimit || 0)).toFixed(2)}</small>
        </div>
      </div>
      <button class="modal-close-x" data-x>✕</button>
    </div>

    <div style="max-height:480px; overflow-y:auto; padding:4px;">
      <div style="display:flex; justify-content:space-between; background:var(--bg-input); padding:10px 14px; border-radius:10px; margin-bottom:12px;">
        <div>Outstanding Balance: <b style="color:#ef4444; font-size:15px;">LKR ${(+(customer.CreditBalance || 0)).toFixed(2)}</b></div>
        <div>Total Purchases: <b>${(sales || []).length}</b> · Payments: <b>${(payments || []).length}</b></div>
      </div>

      <table style="width:100%; font-size:11.5px; border:1px solid var(--border-card); border-radius:8px; overflow:hidden;">
        <thead>
          <tr style="background:var(--bg-input); text-align:left;">
            <th style="padding:6px 8px;">Date</th>
            <th style="padding:6px 8px;">Type</th>
            <th style="padding:6px 8px;">Reference / Note</th>
            <th style="padding:6px 8px; text-align:right;">Charge (+)</th>
            <th style="padding:6px 8px; text-align:right;">Payment (-)</th>
            <th style="padding:6px 8px; text-align:right;">Balance</th>
          </tr>
        </thead>
        <tbody>
          ${txs.map(t => `
            <tr style="border-bottom:1px solid var(--border-card);">
              <td style="padding:6px 8px;">${t.date}</td>
              <td style="padding:6px 8px;"><span class="pill ${t.type === 'Payment' ? 'ok' : 'info'}">${t.type}</span></td>
              <td style="padding:6px 8px;"><b>${esc(t.ref)}</b> <small class="muted">(${esc(t.method)})</small></td>
              <td style="padding:6px 8px; text-align:right; font-weight:700;">${t.debit > 0 ? t.debit.toFixed(2) : '—'}</td>
              <td style="padding:6px 8px; text-align:right; font-weight:700; color:#10b981;">${t.credit > 0 ? t.credit.toFixed(2) : '—'}</td>
              <td style="padding:6px 8px; text-align:right; font-weight:800; color:${t.balance > 0 ? '#ef4444' : '#10b981'};">
                LKR ${t.balance.toFixed(2)}
              </td>
            </tr>
          `).join('') || `<tr><td colspan="6" class="muted" style="text-align:center; padding:30px;">No transaction history yet</td></tr>`}
        </tbody>
      </table>
    </div>

    <div class="modal-actions" style="margin-top:14px; display:flex; justify-content:space-between; align-items:center;">
      <button type="button" class="btn btn-ghost" data-x>${t('close')}</button>
      <button type="button" class="btn btn-primary" id="btnPrintStatement">🖨️ Print Statement Slip</button>
    </div>
  `, true);

  m.querySelectorAll('[data-x]').forEach(el => el.onclick = m.close);

  m.querySelector('#btnPrintStatement').onclick = () => {
    const printArea = document.getElementById('printableReceiptArea');
    if (printArea) {
      printArea.className = '';
      printArea.innerHTML = `
        <div class="thermal-receipt-paper">
          <div class="tr-header">
            <h2 class="tr-shop-name">${esc(currentShopProfile?.defaultShopName || 'KADE POS')}</h2>
            <div style="font-weight:900; font-size:12px; margin: 4px 0;">CUSTOMER STATEMENT / ණය ලෙජරය</div>
            <div class="tr-contact">Customer: ${esc(customer.Name)} (Tel: ${esc(customer.Phone || '—')})</div>
          </div>
          <hr class="tr-divider-double">
          <div class="tr-sum-row"><span>CREDIT LIMIT:</span><b>LKR ${(+(customer.CreditLimit || 0)).toFixed(2)}</b></div>
          <div class="tr-sum-row tr-total-row"><span>OUTSTANDING BALANCE:</span><span>LKR ${(+(customer.CreditBalance || 0)).toFixed(2)}</span></div>
          <hr class="tr-divider-dashed">
          <div style="font-size:10px; font-weight:800; margin-bottom:4px;">LAST TRANSACTIONS:</div>
          ${txs.slice(-10).map(t => `
            <div style="display:flex; justify-content:space-between; font-size:10px; margin-bottom:2px;">
              <span>${t.date.slice(0, 10)} ${t.type} (${esc(t.ref)}):</span>
              <b>${t.debit > 0 ? `+${t.debit.toFixed(2)}` : `-${t.credit.toFixed(2)}`}</b>
            </div>
          `).join('')}
          <div class="tr-footer" style="margin-top:14px;">
            <p>Printed: ${new Date().toLocaleString()}</p>
          </div>
        </div>
      `;
    }
    window.print();
  };
}

