/* ==========================================================================
   VIEW 5: COMPREHENSIVE REPORTS & BUSINESS INTELLIGENCE
   ========================================================================== */
const REPORT_CATALOG = {
  // --- 1. SALES & REVENUE REPORTS ---
  daily: {
    group: 'Sales & Revenue',
    icon: '📊',
    name: 'Daily Sales Breakdown',
    desc: 'Daily turnover, bills count, discounts given and average order value',
    sumCol: 'Total',
    qtyCol: 'Bills',
    cols: [
      ['Date', r => r.Day],
      ['Bills Count', r => `<b>${r.Bills}</b>`],
      ['Gross Sales', r => fmt(r.GrossTotal)],
      ['Discounts', r => r.Discount > 0 ? fmt(r.Discount) : '—'],
      ['Net Revenue', r => `<b style="color:var(--brand);">${fmt(r.Total)}</b>`],
      ['Avg Ticket (AOV)', r => fmt(r.Aov)]
    ]
  },
  items: {
    group: 'Sales & Revenue',
    icon: '🍔',
    name: 'Item-wise Sales Report',
    desc: 'Volume, average price, and revenue ranking per product sold',
    sumCol: 'Total',
    qtyCol: 'Qty',
    cols: [
      ['Product Name', r => `<b>${esc(r.Item)}</b>`],
      ['Category', r => `<span class="pill info">${esc(r.Category || 'General')}</span>`],
      ['Barcode', r => `<code class="muted">${esc(r.Barcode || '—')}</code>`],
      ['Units Sold', r => `<b style="font-size:14px;">${r.Qty}</b>`],
      ['Avg Price', r => fmt(r.AvgPrice)],
      ['Total Revenue', r => `<b style="color:var(--brand);">${fmt(r.Total)}</b>`]
    ]
  },
  categories: {
    group: 'Sales & Revenue',
    icon: '📂',
    name: 'Category-wise Sales Report',
    desc: 'Revenue and sales quantity aggregated by product department',
    sumCol: 'Total',
    qtyCol: 'Qty',
    cols: [
      ['Category Name', r => `<b>${esc(r.Category)}</b>`],
      ['Transactions', r => `${r.Bills} bills`],
      ['Units Sold', r => `<b>${r.Qty} units</b>`],
      ['Total Sales', r => `<b style="color:var(--brand);">${fmt(r.Total)}</b>`]
    ]
  },
  invoices: {
    group: 'Sales & Revenue',
    icon: '🧾',
    name: 'Detailed Invoices Register',
    desc: 'Comprehensive transaction log with invoice numbers and payment details',
    sumCol: 'Total',
    qtyCol: 'ItemsCount',
    cols: [
      ['Invoice No', r => `<b style="color:var(--brand);">${esc(r.InvoiceNo || '#' + r.Id)}</b>`],
      ['Timestamp', r => `<small class="muted">${esc(r.CreatedAt)}</small>`],
      ['Cashier', r => esc(r.Cashier)],
      ['Method', r => `<span class="pill ${r.PaymentMethod === 'Card' ? 'info' : 'ok'}">${esc(r.PaymentMethod || 'Cash')}</span>`],
      ['Items', r => `${r.ItemsCount} item(s)`],
      ['Gross Total', r => fmt(r.GrossTotal)],
      ['Discount', r => r.Discount > 0 ? fmt(r.Discount) : '—'],
      ['Grand Total', r => `<b>${fmt(r.Total)}</b>`]
    ]
  },
  cashiers: {
    group: 'Sales & Revenue',
    icon: '👤',
    name: 'Cashier Sales Performance',
    desc: 'Staff register efficiency, total bills processed and revenue generated',
    sumCol: 'Total',
    qtyCol: 'Bills',
    cols: [
      ['Cashier Name', r => `<b>${esc(r.Cashier)}</b>`],
      ['Bills Handled', r => `<b>${r.Bills}</b>`],
      ['Total Discount', r => fmt(r.Discount)],
      ['Total Revenue', r => `<b style="color:var(--brand);">${fmt(r.Total)}</b>`],
      ['Avg Ticket (AOV)', r => fmt(r.Aov)]
    ]
  },
  payments: {
    group: 'Sales & Revenue',
    icon: '💳',
    name: 'Payment Methods Breakdown',
    desc: 'Cash vs Card collections and settlement reconciliation',
    sumCol: 'Total',
    qtyCol: 'Bills',
    cols: [
      ['Payment Method', r => `<span class="pill ${r.Method === 'Card' ? 'info' : 'ok'}"><b>${esc(r.Method || 'Cash')}</b></span>`],
      ['Transactions', r => `<b>${r.Bills}</b> bills`],
      ['Total Discounts', r => fmt(r.Discount)],
      ['Total Amount Collected', r => `<b style="color:var(--accent-lime);">${fmt(r.Total)}</b>`]
    ]
  },
  hourly: {
    group: 'Sales & Revenue',
    icon: '⏰',
    name: 'Hourly Peak Sales Trend',
    desc: 'Turnover distribution by hour of day for staffing & peak hour analysis',
    sumCol: 'Total',
    qtyCol: 'Bills',
    cols: [
      ['Time Slot', r => `<b>${String(r.Hour).padStart(2, '0')}:00 – ${String(r.Hour).padStart(2, '0')}:59</b>`],
      ['Customer Transactions', r => `<b>${r.Bills}</b> bills`],
      ['Total Sales Generated', r => `<b style="color:var(--brand);">${fmt(r.Total)}</b>`]
    ]
  },

  // --- 2. GRN & INVENTORY INWARD REPORTS ---
  grnSummary: {
    group: 'GRN & Purchases',
    icon: '📦',
    name: 'GRN Inward Receipts Summary',
    desc: 'Completed inward shipments from vendors with invoice references',
    sumCol: 'Total',
    qtyCol: 'TotalQty',
    cols: [
      ['GRN Number', r => `<b style="color:var(--brand);">${esc(r.GrnNo)}</b>`],
      ['Inward Date', r => esc(r.CreatedDate)],
      ['Supplier', r => `<b>${esc(r.Supplier)}</b>`],
      ['Invoice Ref', r => `<code class="muted">${esc(r.InvoiceRef)}</code>`],
      ['Product Types', r => `${r.ItemTypes} types`],
      ['Total Units Received', r => `<b>${r.TotalQty} units</b>`],
      ['Total Inward Cost', r => `<b style="color:var(--accent-pink);">${fmt(r.Total)}</b>`],
      ['Received By', r => `<small class="muted">${esc(r.ReceivedBy)}</small>`]
    ]
  },
  grnItems: {
    group: 'GRN & Purchases',
    icon: '📋',
    name: 'GRN Item-wise Purchases',
    desc: 'Individual inventory line receipts with batch tracking and expiry dates',
    sumCol: 'Total',
    qtyCol: 'Qty',
    cols: [
      ['Product Name', r => `<b>${esc(r.Item)}</b>`],
      ['GRN #', r => `<code class="muted">${esc(r.GrnNo)}</code>`],
      ['Received Date', r => esc(r.CreatedDate)],
      ['Supplier', r => esc(r.Supplier)],
      ['Batch No', r => `<code>${esc(r.BatchNo)}</code>`],
      ['Expiry Date', r => r.ExpiryDate !== '—' ? `<span class="pill warn">${esc(r.ExpiryDate)}</span>` : '<span class="muted">—</span>'],
      ['Qty Received', r => `<b>${r.Qty}</b>`],
      ['Unit Cost', r => fmt(r.UnitCost)],
      ['Line Total', r => `<b style="color:var(--accent-pink);">${fmt(r.Total)}</b>`]
    ]
  },
  suppliers: {
    group: 'GRN & Purchases',
    icon: '🏭',
    name: 'Supplier Purchases Breakdown',
    desc: 'Purchase volumes, shipment counts and total expenses per vendor',
    sumCol: 'Total',
    qtyCol: 'TotalQty',
    cols: [
      ['Supplier / Vendor', r => `<b>${esc(r.Supplier)}</b>`],
      ['GRN Shipments', r => `${r.GrnCount} deliveries`],
      ['Total Units Received', r => `<b>${r.TotalQty} units</b>`],
      ['Total Purchases Spent', r => `<b style="color:var(--accent-pink);">${fmt(r.Total)}</b>`]
    ]
  },
  supplierReturns: {
    group: 'GRN & Purchases',
    icon: '↩️',
    name: 'Supplier Returns Summary (Debit Notes)',
    desc: 'Returned goods to vendors with debit note totals and credit values',
    sumCol: 'Total',
    qtyCol: 'TotalQty',
    cols: [
      ['Return Note #', r => `<b style="color:var(--bad);">${esc(r.ReturnNo)}</b>`],
      ['Return Date', r => esc(r.CreatedDate)],
      ['Supplier', r => `<b>${esc(r.Supplier)}</b>`],
      ['GRN Ref', r => `<code class="muted">${esc(r.GrnRef)}</code>`],
      ['Return Reason', r => `<span class="pill warn">${esc(r.Reason)}</span>`],
      ['Items Returned', r => `<b>${r.TotalQty} units</b> (${r.ItemTypes} types)`],
      ['Total Credit Value', r => `<b style="color:var(--bad);">${fmt(r.Total)}</b>`],
      ['Returned By', r => `<small class="muted">${esc(r.ReturnedBy)}</small>`]
    ]
  },
  supplierReturnItems: {
    group: 'GRN & Purchases',
    icon: '📦',
    name: 'Supplier Return Line Items',
    desc: 'Itemized products returned to vendors with defect/expiry reasons and batch #',
    sumCol: 'Total',
    qtyCol: 'Qty',
    cols: [
      ['Product Name', r => `<b>${esc(r.Item)}</b>`],
      ['Return #', r => `<code class="muted">${esc(r.ReturnNo)}</code>`],
      ['Date', r => esc(r.CreatedDate)],
      ['Supplier', r => esc(r.Supplier)],
      ['Batch No', r => `<code>${esc(r.BatchNo)}</code>`],
      ['Defect / Reason', r => `<span class="pill warn">${esc(r.Reason || 'Return')}</span>`],
      ['Qty Returned', r => `<b>${Number.isInteger(+r.Qty) ? r.Qty : (+r.Qty).toFixed(3)} ${esc(r.Unit || 'pcs')}</b>`],
      ['Unit Cost', r => fmt(r.UnitCost)],
      ['Debit Total', r => `<b style="color:var(--bad);">${fmt(r.Total)}</b>`]
    ]
  },

  // --- 3. INVENTORY & STOCK REPORTS ---
  stockValuation: {
    group: 'Inventory & Stock',
    icon: '🏷️',
    name: 'Current Stock & Valuation',
    desc: 'Live stock inventory levels, selling prices, and total inventory asset worth',
    isCurrentSnapshot: true,
    sumCol: 'Total',
    qtyCol: 'Qty',
    cols: [
      ['Product Name', r => `<b>${esc(r.Item)}</b>`],
      ['Category', r => `<span class="pill info">${esc(r.Category)}</span>`],
      ['Barcode', r => `<code class="muted">${esc(r.Barcode)}</code>`],
      ['Selling Price', r => fmt(r.Price)],
      ['On-Hand Stock', r => `<b style="font-size:14px;">${r.Qty}</b>`],
      ['Stock Valuation', r => `<b style="color:var(--brand);">${fmt(r.Total)}</b>`],
      ['Status', r => `<span class="pill ${r.Qty <= 0 ? 'no' : r.Qty <= 5 ? 'warn' : 'ok'}">${esc(r.Status)}</span>`]
    ]
  },
  lowStock: {
    group: 'Inventory & Stock',
    icon: '⚠️',
    name: 'Low Stock Reorder Alert',
    desc: 'Critical inventory products with 5 or fewer items remaining in stock',
    isCurrentSnapshot: true,
    sumCol: 'Total',
    qtyCol: 'Qty',
    cols: [
      ['Product Name', r => `<b>${esc(r.Item)}</b>`],
      ['Category', r => `<span class="pill info">${esc(r.Category)}</span>`],
      ['Barcode', r => `<code class="muted">${esc(r.Barcode)}</code>`],
      ['Selling Price', r => fmt(r.Price)],
      ['Stock Remaining', r => `<span class="pill no" style="font-weight:800;">${r.Qty} left</span>`],
      ['Stock Value', r => fmt(r.Total)]
    ]
  },
  expiring: {
    group: 'Inventory & Stock',
    icon: '⏳',
    name: 'Perishable Batches & Expiry Dates',
    desc: 'Active inventory batches sorted by earliest expiration date',
    isCurrentSnapshot: true,
    sumCol: 'Total',
    qtyCol: 'Qty',
    cols: [
      ['Product Name', r => `<b>${esc(r.Item)}</b>`],
      ['Supplier', r => esc(r.Supplier)],
      ['GRN #', r => `<code>${esc(r.GrnNo)}</code>`],
      ['Batch No', r => `<code>${esc(r.BatchNo)}</code>`],
      ['Expiry Date', r => `<span class="pill warn"><b>${esc(r.ExpiryDate)}</b></span>`],
      ['Qty Received', r => `<b>${r.Qty}</b>`],
      ['Unit Cost', r => fmt(r.UnitCost)],
      ['Total Value', r => fmt(r.Total)],
      ['Received Date', r => esc(r.ReceivedDate)]
    ]
  },

  // --- 4. MOBILE RELOADS & AIRTIME REPORTS ---
  reloads: {
    group: 'Sales & Revenue',
    icon: '📱',
    name: 'Mobile Reloads & Commission Summary',
    desc: 'Daily reload volumes by operator (Dialog, Mobitel, Airtel, Hutch) and 4% retail commission',
    sumCol: 'TotalAmount',
    qtyCol: 'TransactionsCount',
    cols: [
      ['Date', r => r.Date],
      ['Network Operator', r => `<span class="provider-badge ${String(r.Provider).toLowerCase()}">${esc(r.Provider)}</span>`],
      ['Transactions', r => `<b>${r.TransactionsCount}</b>`],
      ['Total Reloads', r => `<b style="color:var(--brand);">${fmt(r.TotalAmount)}</b>`],
      ['Retail Commission (4%)', r => `<b style="color:var(--good);">${fmt(r.EstCommission)}</b>`]
    ]
  },
  reloadItems: {
    group: 'Sales & Revenue',
    icon: '🧾',
    name: 'Mobile Reloads Transaction Log',
    desc: 'Itemized mobile reload sales with phone numbers, package details, and cashier invoices',
    sumCol: 'Amount',
    qtyCol: null,
    cols: [
      ['Reload #', r => `<code>${esc(r.ReloadNo)}</code>`],
      ['Date & Time', r => esc(r.DateTime)],
      ['Network', r => `<span class="provider-badge ${String(r.Provider).toLowerCase()}">${esc(r.Provider)}</span>`],
      ['Mobile Number', r => `<b style="font-family:monospace; font-size:13px;">${esc(r.MobileNo)}</b>`],
      ['Reload Type & Details', r => `<span>${esc(r.ReloadType)}${r.PackageDetails && r.PackageDetails !== '—' ? ` · <small class="muted">${esc(r.PackageDetails)}</small>` : ''}</span>`],
      ['Amount', r => `<b style="color:var(--brand);">${fmt(r.Amount)}</b>`],
      ['Cashier', r => esc(r.Cashier || '—')],
      ['Invoice #', r => r.InvoiceNo && r.InvoiceNo !== '—' ? `<code>${esc(r.InvoiceNo)}</code>` : '<span class="muted">—</span>'],
      ['Payment Method', r => `<span class="pill info">${esc(r.PaymentMethod || 'Cash')}</span>`]
    ]
  },

  // --- 5. PROFIT & COST ANALYTICS + SECURITY AUDIT TRAIL ---
  profitSummary: {
    group: 'Profit & Security',
    icon: '💰',
    name: 'Daily Net Profit & Margin',
    desc: 'Daily revenue minus Cost of Goods Sold (COGS) and Petty Cash expenses',
    sumCol: 'NetProfit',
    qtyCol: 'Bills',
    cols: [
      ['Date', r => `<b>${esc(r.Date)}</b>`],
      ['Bills', r => r.Bills],
      ['Revenue', r => fmt(r.Revenue)],
      ['Cost (COGS)', r => fmt(r.COGS)],
      ['Gross Profit', r => `<b style="color:#10b981;">${fmt(r.GrossProfit)}</b>`],
      ['Expenses', r => r.Expenses > 0 ? `<span style="color:#ef4444;">- ${fmt(r.Expenses)}</span>` : '—'],
      ['Net Profit', r => `<b style="color:var(--brand);">${fmt(r.NetProfit)}</b>`],
      ['Margin %', r => `<span class="pill ${r.MarginPct >= 15 ? 'ok' : 'warn'}">${r.MarginPct}%</span>`]
    ]
  },
  topProfitable: {
    group: 'Profit & Security',
    icon: '📈',
    name: 'Top Profitable Items',
    desc: 'Products ranked by actual gross profit earned (Revenue minus Cost Price)',
    sumCol: 'GrossProfit',
    qtyCol: 'QtySold',
    cols: [
      ['Product Name', r => `<b>${esc(r.Item)}</b>`],
      ['Category', r => `<span class="pill info">${esc(r.Category)}</span>`],
      ['Qty Sold', r => `<b>${r.QtySold}</b>`],
      ['Revenue', r => fmt(r.Revenue)],
      ['Total Cost', r => fmt(r.TotalCost)],
      ['Gross Profit', r => `<b style="color:#10b981;">${fmt(r.GrossProfit)}</b>`],
      ['Margin %', r => `<span class="pill ${r.MarginPct >= 15 ? 'ok' : 'warn'}">${r.MarginPct}%</span>`]
    ]
  },
  auditLogs: {
    group: 'Profit & Security',
    icon: '🔐',
    name: 'Cashier Audit Trail & Void/Refund Log',
    desc: 'Security log of price/stock edits, high discounts, cleared carts, and customer refunds',
    cols: [
      ['Date & Time', r => `<small class="muted">${esc(r.DateTime)}</small>`],
      ['Staff', r => `<b>${esc(r.UserName)}</b> <small class="muted">(${esc(r.UserRole)})</small>`],
      ['Action', r => `<span class="pill ${r.Severity === 'CRITICAL' ? 'no' : r.Severity === 'WARN' ? 'warn' : 'info'}">${esc(r.Action)}</span>`],
      ['Target', r => `<b>${esc(r.Target)}</b>`],
      ['Details', r => `<small>${esc(r.Details)}</small>`],
      ['Approved By', r => esc(r.ApprovedBy)]
    ]
  }
};

let currentReportKey = 'daily';
let currentCategoryFilter = 'all';
let currentLoadedReportRows = [];

async function vReports() {
  const pad = n => String(n).padStart(2, '0');
  const dNow = new Date();
  const todayStr = today();
  
  // Date Helpers for presets
  const dYest = new Date(Date.now() - 864e5);
  const yestStr = `${dYest.getFullYear()}-${pad(dYest.getMonth() + 1)}-${pad(dYest.getDate())}`;

  const d7 = new Date(Date.now() - 6 * 864e5);
  const weekStartStr = `${d7.getFullYear()}-${pad(d7.getMonth() + 1)}-${pad(d7.getDate())}`;

  const monthStartStr = `${dNow.getFullYear()}-${pad(dNow.getMonth() + 1)}-01`;

  $('#view').innerHTML = `
    <!-- Top Header & Controls Panel -->
    <div class="report-header-panel">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:14px;">
        <div>
          <h2 style="margin:0; font-size:22px; font-weight:800; display:flex; align-items:center; gap:8px;">
            <span>📈 ${t('reports')} & Business Intelligence</span>
          </h2>
          <span class="muted small" id="reportDescText">Sales performance, GRN procurement receipts, and inventory valuation</span>
        </div>

        <!-- Action Buttons: Print & CSV Export -->
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <button class="btn btn-sm btn-ghost" id="btnPrintReport" style="display:flex; align-items:center; gap:6px;">
            <svg viewBox="0 0 24 24" width="16" height="16"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
            <span>${t('printRep')}</span>
          </button>
          <button class="btn btn-sm btn-outline" id="btnExportCsv" style="display:flex; align-items:center; gap:6px;">
            <svg viewBox="0 0 24 24" width="16" height="16"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            <span>${t('exportCsv')}</span>
          </button>
          <button class="btn btn-sm btn-primary" id="run" style="display:flex; align-items:center; gap:6px; padding:0 18px;">
            <svg viewBox="0 0 24 24" width="16" height="16"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
            <span>${t('run')}</span>
          </button>
        </div>
      </div>

      <!-- Category Filter Tabs & Selector Dropdown -->
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; padding-top:14px; border-top:1px solid var(--border-card);">
        <!-- Category Tabs -->
        <div class="report-date-filters" id="reportCatTabs">
          <button type="button" class="report-preset-chip active" data-cat="all">All Reports</button>
          <button type="button" class="report-preset-chip" data-cat="Sales & Revenue">📊 Sales & Revenue</button>
          <button type="button" class="report-preset-chip" data-cat="GRN & Purchases">📦 GRN & Purchases</button>
          <button type="button" class="report-preset-chip" data-cat="Inventory & Stock">🏷️ Inventory & Stock</button>
        </div>

        <!-- Grouped Report Dropdown -->
        <div style="display:flex; align-items:center; gap:8px;">
          <span class="muted small" style="font-weight:700;">Select Report:</span>
          <select id="rt" style="min-width:270px; font-weight:800; font-size:13.5px; border-radius:10px;">
            <optgroup label="📊 Sales & Revenue">
              <option value="daily" selected>Daily Sales Breakdown</option>
              <option value="items">Item-wise Sales Report</option>
              <option value="categories">Category-wise Sales Report</option>
              <option value="invoices">Detailed Invoices Register</option>
              <option value="cashiers">Cashier Sales Performance</option>
              <option value="payments">Payment Methods (Cash vs Card)</option>
              <option value="hourly">Hourly Peak Sales Trend</option>
            </optgroup>
            <optgroup label="📦 GRN & Purchases">
              <option value="grnSummary">GRN Inward Receipts Summary</option>
              <option value="grnItems">GRN Item-wise Purchases</option>
              <option value="suppliers">Supplier Purchases Breakdown</option>
              <option value="supplierReturns">↩️ Supplier Returns Summary (Debit Notes)</option>
              <option value="supplierReturnItems">📋 Supplier Return Line Items</option>
            </optgroup>
            <optgroup label="🏷️ Inventory & Stock">
              <option value="stockValuation">Current Stock & Valuation</option>
              <option value="lowStock">Low Stock Reorder Alert</option>
              <option value="expiring">Perishable Batches & Expiry Dates</option>
            </optgroup>
          </select>
        </div>
      </div>

      <!-- Date Presets & Inputs Bar -->
      <div class="report-presets-row" id="reportDateBar" style="padding-top:10px;">
        <div class="report-date-filters" id="datePresetChips">
          <span class="muted small" style="font-weight:700; margin-right:4px;">Date Range:</span>
          <button type="button" class="report-preset-chip active" data-f="${todayStr}" data-t="${todayStr}">Today</button>
          <button type="button" class="report-preset-chip" data-f="${yestStr}" data-t="${yestStr}">Yesterday</button>
          <button type="button" class="report-preset-chip" data-f="${weekStartStr}" data-t="${todayStr}">Last 7 Days</button>
          <button type="button" class="report-preset-chip" data-f="${monthStartStr}" data-t="${todayStr}">This Month</button>
          <button type="button" class="report-preset-chip" data-f="2020-01-01" data-t="${todayStr}">All Time</button>
        </div>

        <div style="display:flex; align-items:center; gap:8px;">
          <span class="muted small">${t('from')}</span>
          <input id="f" type="date" value="${todayStr}" style="width:135px; padding:6px 10px; font-size:12.5px; border-radius:8px;">
          <span class="muted small">${t('to')}</span>
          <input id="t" type="date" value="${todayStr}" style="width:135px; padding:6px 10px; font-size:12.5px; border-radius:8px;">
        </div>
      </div>
    </div>

    <!-- Top 4 Summary Metric KPI Cards -->
    <div class="report-summary-kpis" id="reportSummaryCards">
      <div class="rep-kpi-card">
        <span class="rep-kpi-label">Total Records</span>
        <div class="rep-kpi-val" id="kpiRecords">0</div>
        <span class="rep-kpi-sub" id="kpiRecordsSub">Matching items</span>
      </div>
      <div class="rep-kpi-card">
        <span class="rep-kpi-label">Total Units / Count</span>
        <div class="rep-kpi-val" style="color:var(--brand);" id="kpiUnits">0</div>
        <span class="rep-kpi-sub" id="kpiUnitsSub">Total volume</span>
      </div>
      <div class="rep-kpi-card">
        <span class="rep-kpi-label">Total Amount / Value</span>
        <div class="rep-kpi-val" style="color:var(--accent-lime);" id="kpiTotal">LKR 0.00</div>
        <span class="rep-kpi-sub" id="kpiTotalSub">Net financial sum</span>
      </div>
      <div class="rep-kpi-card">
        <span class="rep-kpi-label">Average / Secondary</span>
        <div class="rep-kpi-val" style="color:var(--accent-pink);" id="kpiAvg">LKR 0.00</div>
        <span class="rep-kpi-sub" id="kpiAvgSub">Performance metric</span>
      </div>
    </div>

    <!-- Data Table Card with Live In-Memory Search -->
    <div class="table-card">
      <div class="report-table-toolbar">
        <div style="display:flex; align-items:center; gap:10px;">
          <h3 style="margin:0; font-size:16px; font-weight:800;" id="tableReportTitle">Report Output</h3>
          <span class="pill info" id="tableRowCountPill">0 rows</span>
        </div>
        <div style="display:flex; align-items:center; gap:8px;">
          <input id="repFilter" placeholder="${t('filterResults')}" style="width:260px; height:36px; padding:0 12px; font-size:12.5px; border-radius:10px;">
        </div>
      </div>
      <div id="out" style="overflow-x:auto;"></div>
    </div>
  `;

  // Render Table & KPI calculation
  const renderTableRows = (rows, def) => {
    const filterVal = ($('#repFilter')?.value || '').trim().toLowerCase();
    const filteredRows = filterVal 
      ? rows.filter(r => Object.values(r).some(val => String(val || '').toLowerCase().includes(filterVal)))
      : rows;

    const rowCountEl = $('#tableRowCountPill');
    if (rowCountEl) rowCountEl.textContent = `${filteredRows.length} ${filteredRows.length === 1 ? 'row' : 'rows'}`;

    // Update KPI cards
    const totalRecords = filteredRows.length;
    const totalQty = filteredRows.reduce((acc, r) => acc + (Number(r[def.qtyCol || 'Qty'] || r.Bills || 0)), 0);
    const totalSum = filteredRows.reduce((acc, r) => acc + (Number(r[def.sumCol || 'Total'] || 0)), 0);
    const avgVal = totalRecords > 0 ? (totalSum / totalRecords) : 0;

    $('#kpiRecords').textContent = totalRecords.toLocaleString();
    $('#kpiUnits').textContent = totalQty.toLocaleString();
    $('#kpiTotal').textContent = fmt(totalSum);
    $('#kpiAvg').textContent = fmt(avgVal);

    if (def.isCurrentSnapshot) {
      $('#kpiRecordsSub').textContent = 'Catalog items on record';
      $('#kpiUnitsSub').textContent = 'Current on-hand inventory units';
      $('#kpiTotalSub').textContent = 'Total inventory valuation';
      $('#kpiAvgSub').textContent = 'Average value per item';
    } else if (def.group === 'GRN & Purchases') {
      const isReturn = currentReportKey.startsWith('supplierReturn');
      $('#kpiRecordsSub').textContent = isReturn ? 'Return Notes / Shipments' : 'Purchases / Deliveries';
      $('#kpiUnitsSub').textContent = isReturn ? 'Total units returned to vendors' : 'Total units received in stock';
      $('#kpiTotalSub').textContent = isReturn ? 'Total debit note credit value' : 'Total inward procurement cost';
      $('#kpiAvgSub').textContent = isReturn ? 'Average value per return' : 'Average cost per shipment';
    } else {
      $('#kpiRecordsSub').textContent = 'Sales turnover entries';
      $('#kpiUnitsSub').textContent = 'Total volume / customer transactions';
      $('#kpiTotalSub').textContent = 'Net sales revenue generated';
      $('#kpiAvgSub').textContent = 'Average ticket value (AOV)';
    }

    if (!filteredRows.length) {
      $('#out').innerHTML = `
        <div class="muted" style="text-align:center; padding:45px 20px;">
          <div style="font-size:32px; margin-bottom:8px;">🔍</div>
          <b>${t('noData')}</b>
          <p class="small muted" style="margin:4px 0 0;">No matching records found for this period or filter.</p>
        </div>
      `;
      return;
    }

    $('#out').innerHTML = `
      <table>
        <thead>
          <tr>
            ${def.cols.map(c => `<th>${c[0]}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${filteredRows.map(r => `
            <tr>
              ${def.cols.map(c => `<td>${c[1](r)}</td>`).join('')}
            </tr>
          `).join('')}
        </tbody>
        <tfoot>
          <tr>
            <td colspan="${Math.max(1, def.cols.length - 2)}"><b>${t('grand')} (${filteredRows.length} items)</b></td>
            ${def.cols.length > 2 ? `<td><b>${totalQty.toLocaleString()} units</b></td>` : ''}
            <td><b style="font-size:14.5px; color:var(--brand);">${fmt(totalSum)}</b></td>
          </tr>
        </tfoot>
      </table>
    `;
  };

  const run = async () => {
    const k = $('#rt').value;
    const def = REPORT_CATALOG[k] || REPORT_CATALOG.daily;
    currentReportKey = k;

    $('#reportDescText').textContent = def.desc;
    $('#tableReportTitle').textContent = `${def.icon} ${def.name}`;

    // If it's a current snapshot (e.g. stockValuation, lowStock), date picker is irrelevant
    const dateBar = $('#reportDateBar');
    if (dateBar) {
      dateBar.style.opacity = def.isCurrentSnapshot ? '0.45' : '1';
      dateBar.style.pointerEvents = def.isCurrentSnapshot ? 'none' : 'auto';
    }

    try {
      $('#out').innerHTML = `<div class="muted small" style="text-align:center; padding:30px;">Loading report data…</div>`;
      const rows = await call('reports:' + k, { from: $('#f').value, to: $('#t').value });
      currentLoadedReportRows = rows || [];
      renderTableRows(currentLoadedReportRows, def);
    } catch (e) {
      toast(e.message, 1);
      $('#out').innerHTML = `<div class="muted small" style="text-align:center; padding:20px; color:var(--bad);">${esc(e.message)}</div>`;
    }
  };

  // Live filter inside table
  $('#repFilter').oninput = () => {
    const def = REPORT_CATALOG[currentReportKey] || REPORT_CATALOG.daily;
    renderTableRows(currentLoadedReportRows, def);
  };

  // Dropdown change triggers immediate report refresh
  $('#rt').onchange = run;
  $('#run').onclick = run;

  // Category Tabs Filter
  $('#reportCatTabs').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    $('#reportCatTabs').querySelectorAll('.report-preset-chip').forEach(c => c.classList.remove('active'));
    b.classList.add('active');

    const cat = b.dataset.cat;
    currentCategoryFilter = cat;

    // Filter the dropdown optgroups or pick first report in that group
    const sel = $('#rt');
    const optgroups = sel.querySelectorAll('optgroup');
    optgroups.forEach(og => {
      if (cat === 'all' || og.label.includes(cat)) {
        og.style.display = '';
      } else {
        og.style.display = 'none';
      }
    });

    if (cat !== 'all') {
      const firstOpt = Array.from(sel.options).find(o => o.parentElement.label.includes(cat));
      if (firstOpt) {
        sel.value = firstOpt.value;
      }
    }
    run();
  };

  // Date Preset Chips
  $('#datePresetChips').onclick = e => {
    const b = e.target.closest('.report-preset-chip');
    if (!b || !b.dataset.f) return;
    $('#datePresetChips').querySelectorAll('.report-preset-chip').forEach(c => c.classList.remove('active'));
    b.classList.add('active');
    $('#f').value = b.dataset.f;
    $('#t').value = b.dataset.t;
    run();
  };

  // Export to CSV
  $('#btnExportCsv').onclick = () => {
    if (!currentLoadedReportRows.length) {
      toast('No report rows to export!', 1);
      return;
    }
    const def = REPORT_CATALOG[currentReportKey] || REPORT_CATALOG.daily;
    const headers = def.cols.map(c => c[0]);

    // Strip HTML tags for clean CSV export
    const cleanCell = html => {
      const tmp = document.createElement('div');
      tmp.innerHTML = String(html ?? '');
      return `"${(tmp.textContent || tmp.innerText || '').replace(/"/g, '""').trim()}"`;
    };

    const csvLines = [
      `"KadePOS Report: ${def.name}"`,
      `"Generated: ${new Date().toLocaleString()}","Period: ${$('#f').value} to ${$('#t').value}"`,
      '',
      headers.map(h => `"${h}"`).join(',')
    ];

    currentLoadedReportRows.forEach(row => {
      const cells = def.cols.map(col => cleanCell(col[1](row)));
      csvLines.push(cells.join(','));
    });

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + encodeURIComponent(csvLines.join('\r\n'));
    const link = document.createElement('a');
    link.setAttribute('href', csvContent);
    link.setAttribute('download', `kade_pos_${currentReportKey}_${today()}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    toast(`Report exported as CSV!`);
  };

  // Print Report Window
  $('#btnPrintReport').onclick = () => {
    if (!currentLoadedReportRows.length) {
      toast('No report data to print!', 1);
      return;
    }
    const def = REPORT_CATALOG[currentReportKey] || REPORT_CATALOG.daily;
    const settings = cachedReceiptSettings || {};
    const shopName = settings.shopName || 'KADE POS ENTERPRISE';
    const totalSum = currentLoadedReportRows.reduce((acc, r) => acc + (Number(r[def.sumCol || 'Total'] || 0)), 0);

    const printWin = window.open('', '_blank', 'width=950,height=750');
    if (!printWin) {
      toast('Pop-up window blocked. Please allow pop-ups to print reports.', 1);
      return;
    }

    printWin.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>${esc(def.name)} - ${esc(shopName)}</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; font-size: 12px; color: #111; margin: 24px; }
          .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 12px; margin-bottom: 16px; }
          .shop-title { font-size: 18px; font-weight: 800; text-transform: uppercase; margin: 0; }
          .report-title { font-size: 15px; font-weight: 700; color: #333; margin: 4px 0 0; }
          .meta-row { display: flex; justify-content: space-between; font-size: 11px; color: #666; margin-top: 6px; }
          table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 11.5px; }
          th { background: #f3f4f6; border-bottom: 1.5px solid #000; padding: 8px 10px; text-align: left; text-transform: uppercase; font-size: 10.5px; }
          td { border-bottom: 1px solid #e5e7eb; padding: 7px 10px; }
          tfoot td { font-weight: 800; border-top: 2px solid #000; border-bottom: 2px solid #000; padding: 9px 10px; }
          .pill { display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: 700; border: 1px solid #ccc; }
          @media print {
            body { margin: 10mm; }
            button { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1 class="shop-title">${esc(shopName)}</h1>
          <div class="report-title">${def.icon} ${esc(def.name)}</div>
          <div class="meta-row">
            <span>Period: <b>${esc($('#f').value)}</b> to <b>${esc($('#t').value)}</b></span>
            <span>Printed on: <b>${new Date().toLocaleString()}</b></span>
            <span>Total Records: <b>${currentLoadedReportRows.length}</b></span>
          </div>
        </div>

        <table>
          <thead>
            <tr>${def.cols.map(c => `<th>${c[0]}</th>`).join('')}</tr>
          </thead>
          <tbody>
            ${currentLoadedReportRows.map(r => `
              <tr>${def.cols.map(c => `<td>${c[1](r)}</td>`).join('')}</tr>
            `).join('')}
          </tbody>
          <tfoot>
            <tr>
              <td colspan="${Math.max(1, def.cols.length - 1)}"><b>GRAND TOTAL (${currentLoadedReportRows.length} entries)</b></td>
              <td><b>${fmt(totalSum)}</b></td>
            </tr>
          </tfoot>
        </table>

        <div style="margin-top:20px; text-align:center; font-size:11px; color:#888;">
          Powered by Amectar · Contact: 0741800901
        </div>

        <script>
          window.onload = function() {
            window.print();
          };
        </script>
      </body>
      </html>
    `);
    printWin.document.close();
  };

  run();
}

