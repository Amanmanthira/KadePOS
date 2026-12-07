/* ==========================================================================
   STANDARD THERMAL RECEIPT GENERATOR & LIVE PREVIEW SYSTEM
   ========================================================================== */
function renderStandardReceiptHtml(r, cfg = {}) {
  const shopName = cfg.shopName || 'KADE POS SUPERMARKET & CAFE';
  const shopTagline = cfg.shopTagline || 'Quality Groceries & Dining';
  const shopAddress = cfg.shopAddress || 'No 124, High Level Road, Colombo 03';
  const shopPhone = cfg.shopPhone || 'Tel: 071 234 5678 / 011 234 5678';
  const shopTaxNo = cfg.shopTaxNo ? `BR/VAT: ${cfg.shopTaxNo}` : '';
  const headerNote = cfg.receiptHeader || 'TAX INVOICE / OFFICIAL RECEIPT';
  const footerNote = cfg.receiptFooter || 'Thank you for shopping with us! Please come again.';
  const paperWidth = cfg.receiptPaperWidth === '58mm' ? '280px' : '320px';

  const sub = +(r.subtotal || r.total || 0);
  const disc = +(r.discount || 0);
  const tot = +(r.total || 0);
  const paid = +(r.paid || 0);
  const bal = +(r.balance || 0);
  const lines = Array.isArray(r.lines) ? r.lines : [];

  return `
    <div class="thermal-receipt-paper" style="width:${paperWidth};">
      <div class="tr-header">
        <h2 class="tr-shop-name">${esc(shopName)}</h2>
        ${shopTagline ? `<div class="tr-tagline">${esc(shopTagline)}</div>` : ''}
        ${shopAddress ? `<div class="tr-contact">${esc(shopAddress)}</div>` : ''}
        ${shopPhone ? `<div class="tr-contact">${esc(shopPhone)}</div>` : ''}
        ${shopTaxNo ? `<div class="tr-tax">${esc(shopTaxNo)}</div>` : ''}
        <div style="font-weight:800; font-size:11px; margin-top:5px; letter-spacing:0.8px;">${esc(headerNote)}</div>
      </div>

      <hr class="tr-divider-double">

      <div class="tr-meta-row">
        <span><b>INV:</b> ${esc(r.invoiceNo || 'INV-000000')}</span>
        <span><b>METH:</b> ${esc(r.paymentMethod || 'Cash').toUpperCase()}</span>
      </div>
      <div class="tr-meta-row">
        <span><b>DATE:</b> ${new Date(r.createdAt || Date.now()).toLocaleDateString()}</span>
        <span><b>TIME:</b> ${new Date(r.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
      </div>
      <div class="tr-meta-row">
        <span><b>CASHIER:</b> ${esc(r.cashier || me?.fullName || 'Cashier')}</span>
      </div>

      ${r.reload ? `
      <div style="background:#f4f4f5; border:1px dashed #000; padding:6px 8px; margin:6px 0; font-size:11px; text-align:left; color:#000;">
        <div style="font-weight:900; text-align:center; font-size:11.5px; margin-bottom:3px; letter-spacing:0.5px;">*** MOBILE RELOAD SLIP ***</div>
        <div style="display:flex; justify-content:space-between;"><span>NETWORK:</span><b>${esc(r.reload.Provider).toUpperCase()}</b></div>
        <div style="display:flex; justify-content:space-between;"><span>MOBILE NO:</span><b style="font-family:monospace; font-size:12px;">${esc(r.reload.MobileNo)}</b></div>
        <div style="display:flex; justify-content:space-between;"><span>TYPE:</span><b>${esc(r.reload.ReloadType)}${r.reload.PackageDetails ? ` (${esc(r.reload.PackageDetails)})` : ''}</b></div>
        <div style="display:flex; justify-content:space-between;"><span>RELOAD REF:</span><code>${esc(r.reload.ReloadNo)}</code></div>
      </div>
      ` : ''}

      <hr class="tr-divider-dashed">

      <table class="tr-table">
        <thead>
          <tr>
            <th style="width:46%;">ITEM</th>
            <th style="text-align:center; width:18%;">QTY</th>
            <th style="text-align:right; width:16%;">PRICE</th>
            <th style="text-align:right; width:20%;">TOTAL</th>
          </tr>
        </thead>
        <tbody>
          ${lines.map(l => {
            const unit = l.unit && l.unit !== 'pcs' ? ` ${l.unit}` : '';
            const qtyStr = typeof l.qty === 'number' ? (Number.isInteger(l.qty) ? l.qty : l.qty.toFixed(3)) : l.qty;
            return `
            <tr>
              <td>
                <b>${esc(l.name)}</b>
                ${l.disc ? `<br><small style="color:#000000;">Disc -${l.disc}%</small>` : ''}
              </td>
              <td style="text-align:center;">${qtyStr}${unit}</td>
              <td style="text-align:right;">${(+l.price).toFixed(2)}</td>
              <td style="text-align:right;"><b>${(+l.total).toFixed(2)}</b></td>
            </tr>
          `}).join('')}
        </tbody>
      </table>

      <hr class="tr-divider-dashed">

      <div class="tr-sum-row">
        <span>SUBTOTAL:</span>
        <b>LKR ${sub.toFixed(2)}</b>
      </div>
      ${disc > 0 ? `
        <div class="tr-sum-row" style="color:#000000;">
          <span>BILL DISCOUNT:</span>
          <b>- LKR ${disc.toFixed(2)}</b>
        </div>
      ` : ''}

      <div class="tr-sum-row tr-total-row">
        <span>NET TOTAL PAYABLE:</span>
        <span>LKR ${tot.toFixed(2)}</span>
      </div>

      ${r.paymentMethod === 'Split' ? `
        <div class="tr-sum-row">
          <span>CASH PAID:</span>
          <b>LKR ${(+(r.cashAmount || 0)).toFixed(2)}</b>
        </div>
        <div class="tr-sum-row">
          <span>CARD CHARGED:</span>
          <b>LKR ${(+(r.cardAmount || 0)).toFixed(2)}</b>
        </div>
      ` : (r.paymentMethod === 'Credit' ? `
        <div class="tr-sum-row">
          <span>PAYMENT:</span>
          <b>STORE CREDIT (ACCOUNT)</b>
        </div>
        ${r.customerName ? `
          <div class="tr-sum-row">
            <span>CUSTOMER:</span>
            <b>${esc(r.customerName)}</b>
          </div>
        ` : ''}
      ` : `
        <div class="tr-sum-row">
          <span>PAYMENT (${esc(r.paymentMethod || 'Cash').toUpperCase()}):</span>
          <b>LKR ${paid.toFixed(2)}</b>
        </div>
        <div class="tr-sum-row">
          <span>CHANGE / BALANCE:</span>
          <b>LKR ${bal.toFixed(2)}</b>
        </div>
      `)}

      <hr class="tr-divider-dashed">

      <div class="tr-meta-row" style="justify-content:center; gap:16px; font-weight:700;">
        <span>ITEMS: ${lines.length}</span>
        <span>TOTAL QTY: ${(() => {
          const totQ = lines.reduce((s, l) => s + (+l.qty || 0), 0);
          return Number.isInteger(totQ) ? totQ : totQ.toFixed(3);
        })()}</span>
      </div>

      <div class="tr-footer">
        <p style="margin:6px 0 3px;">${esc(footerNote)}</p>
        <p style="margin:2px 0 0; font-size:10px; font-weight:700; color:#000000;">Powered by amectar</p>
        <p style="margin:1px 0 3px; font-size:9.5px; color:#000000; font-family:monospace; letter-spacing:0.5px;">0741800901</p>
        <div style="letter-spacing:3px; font-weight:800; margin-top:6px; font-size:11px;">*${esc(r.invoiceNo || 'INV-000000')}*</div>
      </div>
    </div>
  `;
}

/* ==========================================================================
   KITCHEN ORDER TICKET (KOT) THERMAL GENERATOR
   ========================================================================== */
function renderKotReceiptHtml(r, cfg = {}) {
  const kotLines = (Array.isArray(r.lines) ? r.lines : []).filter(l => l.isKot);
  if (!kotLines.length) return '';
  const shopName = cfg.shopName || 'KADE POS KITCHEN';
  const paperWidth = (cfg.kotPaperWidth || cfg.receiptPaperWidth) === '58mm' ? '260px' : '300px';
  const totalQty = kotLines.reduce((s, l) => s + (+l.qty || 0), 0);

  return `
    <div class="thermal-receipt-paper" style="width:${paperWidth}; color:#000; font-family:monospace;">
      <div class="tr-header" style="text-align:center;">
        <div style="font-size:11px; font-weight:700;">${esc(shopName)}</div>
        <div style="font-weight:900; font-size:16px; margin:4px 0; padding:4px; border:2px solid #000; letter-spacing:1px;">
          *** KITCHEN ORDER (KOT) ***
        </div>
      </div>

      <div class="tr-meta-row" style="font-size:12px;">
        <span><b>ORDER:</b> ${esc(r.invoiceNo || 'INV-000000')}</span>
        <span><b>TIME:</b> ${new Date(r.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
      </div>
      <div class="tr-meta-row" style="font-size:11px;">
        <span><b>DATE:</b> ${new Date(r.createdAt || Date.now()).toLocaleDateString()}</span>
        <span><b>CASHIER:</b> ${esc(r.cashier || me?.fullName || 'Cashier')}</span>
      </div>

      ${r.kotNote ? `
        <div style="margin:6px 0; padding:6px 8px; border:1.5px dashed #000; font-size:12.5px; font-weight:900; text-align:left;">
          NOTE / TABLE: ${esc(r.kotNote)}
        </div>
      ` : ''}

      <hr class="tr-divider-double">

      <table class="tr-table" style="width:100%; border-collapse:collapse;">
        <thead>
          <tr style="border-bottom:1.5px solid #000;">
            <th style="text-align:left; font-size:12px; padding:4px 0;">KITCHEN ITEM</th>
            <th style="text-align:right; font-size:12px; padding:4px 0; width:26%;">QTY</th>
          </tr>
        </thead>
        <tbody>
          ${kotLines.map(l => {
            const unit = l.unit && l.unit !== 'pcs' ? ` ${l.unit}` : '';
            const qtyStr = typeof l.qty === 'number' ? (Number.isInteger(l.qty) ? l.qty : l.qty.toFixed(3)) : l.qty;
            return `
              <tr style="border-bottom:1px dashed #999;">
                <td style="padding:6px 0; font-size:14px; font-weight:900;">${esc(l.name)}</td>
                <td style="padding:6px 0; text-align:right; font-size:16px; font-weight:900;">x ${qtyStr}${unit}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>

      <hr class="tr-divider-dashed">
      <div class="tr-sum-row" style="font-size:12px; font-weight:900;">
        <span>TOTAL KOT ITEMS (${kotLines.length} lines):</span>
        <span>${Number.isInteger(totalQty) ? totalQty : totalQty.toFixed(3)}</span>
      </div>
      <div style="text-align:center; font-size:10px; margin-top:10px; font-weight:700;">
        --- PREPARE IMMEDIATELY ---
      </div>
    </div>
  `;
}

function wrapKotPrintHtml(innerHtml) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    @page { margin: 2mm; }
    body { margin: 0; padding: 4px; font-family: monospace; color: #000; background: #fff; }
    .thermal-receipt-paper { margin: 0 auto; color: #000; }
    .tr-meta-row, .tr-sum-row { display: flex; justify-content: space-between; margin: 2px 0; }
    .tr-divider-double { border: 0; border-top: 2px double #000; margin: 6px 0; }
    .tr-divider-dashed { border: 0; border-top: 1px dashed #000; margin: 6px 0; }
  </style></head><body>${innerHtml}</body></html>`;
}

/* ==========================================================================
   OFFLINE CODE 128 BARCODE SVG GENERATOR
   Renders crisp, standard retail scannable Code 128 barcodes without dependencies
   ========================================================================== */
function generateCode128Svg(code, width = 220, height = 48) {
  const patterns = [
    "212222","222122","222221","121223","121322","131222","122213","122312","132212","221213",
    "221312","231212","112232","122132","122231","113222","123122","123221","223211","221132",
    "221231","213212","223112","312131","311222","321122","321221","312212","322112","322211",
    "212123","212321","232121","111323","131123","131321","112313","132113","132311","211313",
    "231113","231311","112133","112331","132131","113123","113321","133121","313121","211331",
    "231131","213113","213311","213131","311123","311321","331121","312113","312311","332111",
    "314111","221411","431111","111224","111422","121124","121421","141122","141221","112214",
    "112412","122114","122411","142112","142211","241211","221114","413111","241112","134111",
    "111242","121142","121241","114212","124112","124211","411212","421112","421211","212141",
    "214121","412121","111143","111341","131141","114113","114311","411113","411311","113141",
    "114131","311141","411131","211412","211214","211232","2331112"
  ];
  const str = String(code || '000000').slice(0, 30);
  let checksum = 104; // Start B
  const indices = [104];
  for (let i = 0; i < str.length; i++) {
    const charCode = str.charCodeAt(i) - 32;
    const val = Math.max(0, Math.min(95, charCode));
    indices.push(val);
    checksum += val * (i + 1);
  }
  indices.push(checksum % 103);
  indices.push(106); // Stop

  let patternStr = "";
  indices.forEach(idx => {
    patternStr += patterns[idx] || patterns[0];
  });

  let totalModules = 0;
  for (let i = 0; i < patternStr.length; i++) totalModules += parseInt(patternStr[i]);

  const moduleWidth = width / (totalModules + 16);
  let x = moduleWidth * 8;
  let rects = "";

  for (let i = 0; i < patternStr.length; i++) {
    const modCount = parseInt(patternStr[i]);
    const w = modCount * moduleWidth;
    if (i % 2 === 0) {
      rects += `<rect x="${x.toFixed(2)}" y="0" width="${w.toFixed(2)}" height="${height}" fill="#000000"/>`;
    }
    x += w;
  }

  return `
    <svg viewBox="0 0 ${width} ${height + 16}" width="${width}" height="${height + 16}" xmlns="http://www.w3.org/2000/svg">
      ${rects}
      <text x="${width / 2}" y="${height + 13}" text-anchor="middle" font-family="monospace" font-size="11.5" font-weight="700" fill="#000000">${esc(str)}</text>
    </svg>
  `;
}

/* ==========================================================================
   THERMAL Z-REPORT SLIP (END OF SHIFT CASH RECONCILIATION)
   ========================================================================== */
function renderThermalZReportHtml(data, cfg = {}) {
  const s = (data && data.shift) ? data.shift : (data || {});
  const shopName = cfg.shopName || 'KADE POS SUPERMARKET & CAFE';
  const paperWidth = cfg.receiptPaperWidth === '58mm' ? '280px' : '320px';
  const diff = +(s.Difference || 0);

  return `
    <div class="thermal-receipt-paper" style="width:${paperWidth};">
      <div class="tr-header">
        <h2 class="tr-shop-name">${esc(shopName)}</h2>
        <div style="font-weight:900; font-size:12.5px; margin: 6px 0 2px; letter-spacing:1px;">*** END OF SHIFT (Z-REPORT) ***</div>
        <div class="tr-contact">Till Reconciliation & Cash Drawer Summary</div>
      </div>

      <hr class="tr-divider-double">

      <div class="tr-meta-row">
        <span><b>SHIFT ID:</b> #${s.Id}</span>
        <span><b>STATUS:</b> ${esc(s.Status || 'Closed').toUpperCase()}</span>
      </div>
      <div class="tr-meta-row">
        <span><b>CASHIER:</b> ${esc(s.CashierName || me?.fullName || 'Cashier')}</span>
      </div>
      <div class="tr-meta-row">
        <span><b>OPENED:</b> ${new Date(s.OpenedAt).toLocaleString('en-LK')}</span>
      </div>
      <div class="tr-meta-row">
        <span><b>CLOSED:</b> ${s.ClosedAt ? new Date(s.ClosedAt).toLocaleString('en-LK') : 'Still Open'}</span>
      </div>

      <hr class="tr-divider-dashed">

      <div class="tr-sum-row">
        <span>STARTING FLOAT:</span>
        <b>LKR ${(+(s.StartingFloat || 0)).toFixed(2)}</b>
      </div>
      <div class="tr-sum-row">
        <span>(+) CASH SALES:</span>
        <b>LKR ${(+(s.CashSales || 0)).toFixed(2)}</b>
      </div>
      ${s.CustomerDebtCash ? `
      <div class="tr-sum-row">
        <span>(+) CREDIT DEBT CASH:</span>
        <b>+ LKR ${(+(s.CustomerDebtCash || 0)).toFixed(2)}</b>
      </div>` : ''}
      <div class="tr-sum-row">
        <span>(+) FLOAT ADDITIONS (IN):</span>
        <b>+ LKR ${(+(s.PettyIn || 0)).toFixed(2)}</b>
      </div>
      ${s.CashRefunds ? `
      <div class="tr-sum-row">
        <span>(-) CASH REFUNDS (OUT):</span>
        <b>- LKR ${(+(s.CashRefunds || 0)).toFixed(2)}</b>
      </div>` : ''}
      <div class="tr-sum-row">
        <span>(-) CASH PAYOUTS / EXPENSES:</span>
        <b>- LKR ${(+(s.PettyOut || 0)).toFixed(2)}</b>
      </div>

      <hr class="tr-divider-dashed">

      <div class="tr-sum-row tr-total-row">
        <span>EXPECTED IN DRAWER:</span>
        <span>LKR ${(+(s.ExpectedCash || 0)).toFixed(2)}</span>
      </div>

      <div class="tr-sum-row" style="font-size:12px; margin-top:4px;">
        <span>ACTUAL COUNTED CASH:</span>
        <b>LKR ${(+(s.ActualCash || 0)).toFixed(2)}</b>
      </div>

      <div class="tr-sum-row" style="font-size:12px; font-weight:900; margin-top:2px;">
        <span>CASH DIFFERENCE:</span>
        <span>
          ${diff === 0 ? 'LKR 0.00 (BALANCED)' : (diff > 0 ? `+ LKR ${diff.toFixed(2)} (OVERAGE)` : `- LKR ${Math.abs(diff).toFixed(2)} (SHORTAGE)`)}
        </span>
      </div>

      <hr class="tr-divider-dashed">

      <div style="font-size:10.5px; font-weight:800; margin-bottom:4px;">NON-CASH TURNOVER:</div>
      <div class="tr-sum-row">
        <span>CARD SALES:</span>
        <b>LKR ${(+(s.CardSales || 0)).toFixed(2)}</b>
      </div>
      <div class="tr-sum-row">
        <span>STORE CREDIT (NAYA):</span>
        <b>LKR ${(+(s.CreditSales || 0)).toFixed(2)}</b>
      </div>
      <div class="tr-sum-row" style="font-weight:800; margin-top:4px;">
        <span>TOTAL SALES REVENUE:</span>
        <b>LKR ${(+(s.CashSales || 0) + +(s.CardSales || 0) + +(s.CreditSales || 0)).toFixed(2)}</b>
      </div>

      ${s.Notes ? `
        <hr class="tr-divider-dashed">
        <div style="font-size:11px; margin: 4px 0;"><b>Notes:</b> ${esc(s.Notes)}</div>
      ` : ''}

      <hr class="tr-divider-dashed">

      <div style="margin-top:20px; display:flex; justify-content:space-between; font-size:10px; font-weight:700;">
        <div style="text-align:center; width:45%;">
          <div style="border-bottom:1px solid #000; height:18px;"></div>
          <span>Cashier Signature</span>
        </div>
        <div style="text-align:center; width:45%;">
          <div style="border-bottom:1px solid #000; height:18px;"></div>
          <span>Manager Signature</span>
        </div>
      </div>

      <div class="tr-footer" style="margin-top:14px;">
        <p style="margin:2px 0;">Printed: ${new Date().toLocaleString()}</p>
        <p style="margin:2px 0; font-weight:800;">Kade POS Enterprise System</p>
      </div>
    </div>
  `;
}

/* ==========================================================================
   THERMAL RETURN / REFUND VOUCHER
   ========================================================================== */
function renderThermalRefundSlipHtml(ret, cfg = {}) {
  const shopName = cfg.shopName || 'KADE POS SUPERMARKET & CAFE';
  const paperWidth = cfg.receiptPaperWidth === '58mm' ? '280px' : '320px';

  return `
    <div class="thermal-receipt-paper" style="width:${paperWidth};">
      <div class="tr-header">
        <h2 class="tr-shop-name">${esc(shopName)}</h2>
        <div style="font-weight:900; font-size:12.5px; margin: 6px 0 2px; letter-spacing:1px;">*** RETURN / REFUND VOUCHER ***</div>
        <div class="tr-contact">Customer Credit & Stock Inward Adjustment</div>
      </div>

      <hr class="tr-divider-double">

      <div class="tr-meta-row">
        <span><b>RETURN NO:</b> ${esc(ret.returnNo)}</span>
      </div>
      <div class="tr-meta-row">
        <span><b>ORIGINAL INV:</b> ${esc(ret.invoiceNo)}</span>
        <span><b>METH:</b> ${esc(ret.refundMethod || 'Cash').toUpperCase()}</span>
      </div>
      <div class="tr-meta-row">
        <span><b>DATE:</b> ${new Date().toLocaleString('en-LK')}</span>
        <span><b>CASHIER:</b> ${esc(ret.cashier || me?.fullName || 'Cashier')}</span>
      </div>

      <hr class="tr-divider-dashed">

      <table class="tr-table">
        <thead>
          <tr>
            <th style="width:48%;">RETURNED ITEM</th>
            <th style="text-align:center; width:18%;">QTY</th>
            <th style="text-align:right; width:16%;">PRICE</th>
            <th style="text-align:right; width:18%;">TOTAL</th>
          </tr>
        </thead>
        <tbody>
          ${(ret.items || []).map(it => `
            <tr>
              <td><b>${esc(it.itemName)}</b></td>
              <td style="text-align:center;">${it.qty} ${esc(it.unit || '')}</td>
              <td style="text-align:right;">${(+it.unitPrice).toFixed(2)}</td>
              <td style="text-align:right;"><b>${(+it.lineTotal).toFixed(2)}</b></td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <hr class="tr-divider-dashed">

      <div class="tr-sum-row tr-total-row">
        <span>TOTAL REFUND PAID:</span>
        <span>LKR ${(+ret.refundTotal).toFixed(2)}</span>
      </div>

      <div class="tr-footer" style="margin-top:14px;">
        <p style="margin:2px 0;">Stock has been successfully returned to inventory.</p>
        <p style="margin:2px 0; font-weight:800;">Customer Signature: __________________</p>
      </div>
    </div>
  `;
}

/* ==========================================================================
   THERMAL SUPPLIER RETURN / DEBIT VOUCHER
   ========================================================================== */
function renderThermalSupplierReturnSlipHtml(ret, items = [], cfg = {}) {
  const shopName = cfg.shopName || 'KADE POS ENTERPRISE';
  const paperWidth = cfg.receiptPaperWidth === '58mm' ? '280px' : '320px';

  return `
    <div class="thermal-receipt-paper" style="width:${paperWidth};">
      <div class="tr-header">
        <h2 class="tr-shop-name">${esc(shopName)}</h2>
        <div style="font-weight:900; font-size:12.5px; margin: 6px 0 2px; letter-spacing:1px;">*** SUPPLIER DEBIT NOTE ***</div>
        <div class="tr-contact">Goods Returned to Vendor</div>
      </div>

      <hr class="tr-divider-double">

      <div class="tr-meta-row">
        <span><b>RETURN NO:</b> ${esc(ret.ReturnNo || ret.returnNo)}</span>
        <span><b>DATE:</b> ${new Date(ret.CreatedAt || Date.now()).toLocaleDateString('en-LK')}</span>
      </div>
      <div class="tr-meta-row">
        <span><b>SUPPLIER:</b> ${esc(ret.Supplier || ret.supplier)}</span>
      </div>
      ${(ret.GrnRef || ret.grnRef) ? `
        <div class="tr-meta-row">
          <span><b>REF GRN #:</b> ${esc(ret.GrnRef || ret.grnRef)}</span>
        </div>
      ` : ''}
      <div class="tr-meta-row">
        <span><b>REASON:</b> ${esc(ret.Reason || ret.reason || 'Supplier Return')}</span>
        <span><b>BY:</b> ${esc(ret.ReturnedBy || ret.returnedBy || 'Manager')}</span>
      </div>

      <hr class="tr-divider-dashed">

      <table class="tr-table">
        <thead>
          <tr>
            <th style="width:48%;">RETURNED ITEM</th>
            <th style="text-align:center; width:18%;">QTY</th>
            <th style="text-align:right; width:16%;">COST</th>
            <th style="text-align:right; width:18%;">TOTAL</th>
          </tr>
        </thead>
        <tbody>
          ${(items || []).map(it => `
            <tr>
              <td>
                <b>${esc(it.ItemName || it.name)}</b>
                ${it.BatchNo ? `<br><small style="font-size:9.5px; color:#555;">Bch: ${esc(it.BatchNo)}</small>` : ''}
                ${it.Reason && it.Reason !== ret.Reason ? `<br><small style="font-size:9.5px; color:#c00;">${esc(it.Reason)}</small>` : ''}
              </td>
              <td style="text-align:center;">${Number.isInteger(+it.Qty) ? it.Qty : (+it.Qty).toFixed(3)} ${esc(it.Unit || 'pcs')}</td>
              <td style="text-align:right;">${(+it.UnitCost).toFixed(2)}</td>
              <td style="text-align:right;"><b>${(+it.LineTotal).toFixed(2)}</b></td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <hr class="tr-divider-dashed">

      <div class="tr-sum-row tr-total-row">
        <span>TOTAL DEBIT AMOUNT:</span>
        <span>LKR ${(+ret.TotalAmount || +ret.totalAmount || 0).toFixed(2)}</span>
      </div>

      <div style="margin-top:20px; display:flex; justify-content:space-between; font-size:10px;">
        <div style="text-align:center; width:45%;">
          <div style="border-bottom:1px solid #000; height:18px;"></div>
          <span>Store Return Auth</span>
        </div>
        <div style="text-align:center; width:45%;">
          <div style="border-bottom:1px solid #000; height:18px;"></div>
          <span>Supplier Representative</span>
        </div>
      </div>

      <div class="tr-footer" style="margin-top:14px;">
        <p style="margin:2px 0;">Printed: ${new Date().toLocaleString()}</p>
        <p style="margin:2px 0; font-weight:800;">Kade POS Enterprise System</p>
      </div>
    </div>
  `;
}

