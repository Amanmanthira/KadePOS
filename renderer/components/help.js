/* ==========================================================================
   VIEW: HELP & USER GUIDE (SIMPLE, HUMANIZED FULL SYSTEM MANUAL)
   ========================================================================== */
async function vHelp() {
  const HELP_GROUPS = [
    {
      group: 'Daily Billing (POS)',
      items: ['sell', 'touch', 'weight', 'hold', 'refund', 'reloads', 'credit']
    },
    {
      group: 'Stock, Batches & Suppliers',
      items: ['grn', 'batches', 'inventory', 'supplierReturn', 'discounts']
    },
    {
      group: 'Cash Drawer, Profit & Reports',
      items: ['morning', 'evening', 'profit', 'reports']
    },
    {
      group: 'Settings, Security & Hardware',
      items: ['pin', 'receipts', 'backup', 'keys']
    }
  ];

  const HELP_TOPICS = {
    sell: {
      icon: '🛒',
      btnLabel: 'How to Sell (Billing)',
      title: 'How to Sell an Item (Normal Billing)',
      sub: '3 easy steps to put items in a bill, take payment, and print a receipt.',
      tip: '💡 <strong>Good to know:</strong> Keep <strong>Print: ON</strong> turned on at the top of the bill so receipts print automatically after every sale — no extra clicks needed!',
      steps: [
        {
          num: 1,
          title: 'Scan or Search the Item',
          body: 'Scan the barcode with your scanner, or simply type the item name on your keyboard and press <span class="kbd-shortcut-pill">Enter</span>. You can also tap items on the screen.'
        },
        {
          num: 2,
          title: 'Pick How the Customer Pays',
          body: 'Press <span class="kbd-shortcut-pill">Enter</span> (or click <strong>Pay</strong>) to choose <strong>Cash</strong>, <strong>Card</strong>, <strong>Split</strong> (part cash + part card), or <strong>Credit</strong>. For cash, type the amount they gave you to see exact balance change.'
        },
        {
          num: 3,
          title: 'Finish & Give Receipt',
          body: 'Click <strong>Complete Sale</strong> (or press <span class="kbd-shortcut-pill">Enter</span>). The cash drawer opens automatically on cash sales and the receipt prints right away!'
        }
      ]
    },
    touch: {
      icon: '👆',
      btnLabel: 'Touch Screen Mode',
      title: 'Using Touch POS Mode (Touchscreen & Mouse)',
      sub: 'Big, easy-to-tap buttons designed for touch monitors — works smoothly with keyboard and mouse too.',
      tip: '📱 <strong>Good to know:</strong> You can switch Touch Mode ON or OFF anytime at the top of the POS screen. Your choice is saved for next time!',
      steps: [
        {
          num: 1,
          title: 'Turn On Touch Mode',
          body: 'At the top of the <strong>POS Terminal</strong>, tap the <strong>Touch Mode</strong> button. Product tiles, cart rows, and payment buttons become bigger and easier to tap with your finger.'
        },
        {
          num: 2,
          title: 'Tap to Add & Change Quantity',
          body: 'Tap any category chip at the top to filter items, then tap a product card to add it. Inside the bill, tap <strong>+</strong> or <strong>−</strong> to change quantity, or tap the quantity number to use the big on-screen number pad.'
        },
        {
          num: 3,
          title: 'Fast Cash Buttons',
          body: 'When paying by Cash, tap quick note buttons (like exact amount, Rs. 500, Rs. 1,000, Rs. 5,000) or use the big on-screen keypad — no physical keyboard needed!'
        }
      ]
    },
    weight: {
      icon: '⚖️',
      btnLabel: 'Weight / Loose Items',
      title: 'Selling Loose / Weight Items (kg, g, Liters)',
      sub: 'For items sold by weight or measurement like Rice, Sugar, Vegetables, Meat, Nails, or Oil.',
      tip: '⚖️ <strong>Good to know:</strong> The receipt clearly shows the exact weight and unit price (for example: <code>0.500 kg × Rs. 300 = Rs. 150.00</code>) so customers can easily check their bill.',
      steps: [
        {
          num: 1,
          title: 'Add the Item to the Bill',
          body: 'Scan, search, or tap the loose item (such as Rice or Potatoes) to add it to the current bill.'
        },
        {
          num: 2,
          title: 'Enter the Weight',
          body: 'Click or tap the <strong>Quantity</strong> box on that line and type the decimal weight:<br>• <strong>250g</strong> → type <code>0.25</code><br>• <strong>500g (Half kilo)</strong> → type <code>0.5</code><br>• <strong>750g</strong> → type <code>0.75</code><br>• <strong>1 kg 500g</strong> → type <code>1.5</code>'
        },
        {
          num: 3,
          title: 'Price Updates Automatically',
          body: 'The total price for that weight is calculated right away. Now take Cash or Card and complete the bill!'
        }
      ]
    },
    hold: {
      icon: '⏸️',
      btnLabel: 'Hold & Resume Bill',
      title: 'Customer Forgot Something? (Hold Bill)',
      sub: 'Pause the current bill, serve the next customer in line, and bring the first bill back when they return.',
      tip: '📋 <strong>Good to know:</strong> You can hold more than one bill at a time. Everything in the cart (items, quantities, discounts) stays safely saved!',
      steps: [
        {
          num: 1,
          title: 'Put the Current Bill on Hold',
          body: 'Click the <strong>⏸️ Hold</strong> button at the top of the bill (you can add a quick note like "Red shirt guy" if you want). The screen clears cleanly.'
        },
        {
          num: 2,
          title: 'Serve Other Customers',
          body: 'Ring up the next waiting customers normally so nobody has to stand around waiting in a queue.'
        },
        {
          num: 3,
          title: 'Bring the Held Bill Back',
          body: 'When the customer comes back, click <strong>📋 Held</strong>, find their bill, and click <strong>Restore</strong>. All their items appear back on screen so you can add more items or finish paying!'
        }
      ]
    },
    refund: {
      icon: '🔁',
      btnLabel: 'Customer Returns / Refunds',
      title: 'Handling Customer Returns & Refunds',
      sub: 'How to take back an item a customer returned, return money, and put good stock back.',
      tip: '🔐 <strong>Good to know:</strong> If the owner turned on <strong>Manager PIN Protection</strong>, cashiers will be asked to enter the Manager PIN before a refund goes through.',
      steps: [
        {
          num: 1,
          title: 'Open Customer Return',
          body: 'In the <strong>POS Terminal</strong>, click the <strong>Return / Refund</strong> button and search or enter the customer\'s original receipt number (Bill #).'
        },
        {
          num: 2,
          title: 'Pick Items to Return',
          body: 'Select the item(s) and quantity the customer is bringing back. The system calculates the exact refund amount automatically.'
        },
        {
          num: 3,
          title: 'Approve & Record',
          body: 'Enter the Manager PIN if asked, then confirm the refund. The money returned is recorded in your shift report and the action is saved in the Audit Log.'
        }
      ]
    },
    reloads: {
      icon: '📱',
      btnLabel: 'Mobile Reloads & Bills',
      title: 'Mobile Reloads (Call, Data & Bill Pay)',
      sub: 'Sell Dialog, Mobitel, Airtel, and Hutch reloads in just a few seconds.',
      tip: '💡 <strong>Good to know:</strong> As soon as you type the phone number (like <code>077...</code> or <code>071...</code>), the system automatically knows which network it is!',
      steps: [
        {
          num: 1,
          title: 'Open the Reload Window',
          body: 'In the POS screen, click <strong>📱 Reload</strong> or press <span class="kbd-shortcut-pill">F6</span> (or open <strong>Mobile Reloads</strong> from the left menu).'
        },
        {
          num: 2,
          title: 'Type Phone Number & Amount',
          body: 'Type the customer\'s mobile number, choose <strong>Call Reload</strong>, <strong>Data</strong>, or <strong>Bill</strong>, and tap or type the reload amount.'
        },
        {
          num: 3,
          title: 'Add to Bill or Instant Sale',
          body: 'Click <strong>Add to Bill</strong> if they are also buying other shop items, or click <strong>Instant Reload Sale</strong> to finish it immediately!'
        }
      ]
    },
    credit: {
      icon: '💳',
      btnLabel: 'Customer Credit (Naya)',
      title: 'Customer Credit Accounts (Naya Book)',
      sub: 'Keep a clean record of regular customers who buy now and pay later.',
      tip: '🤝 <strong>Good to know:</strong> You can set a <strong>Credit Limit</strong> on any customer so the system warns you if their unpaid balance gets too high.',
      steps: [
        {
          num: 1,
          title: 'Bill an Item on Credit',
          body: 'At checkout, pick <strong>Credit / Account</strong> as the payment method, choose the customer\'s name, and complete the sale. Their balance updates automatically.'
        },
        {
          num: 2,
          title: 'Check Who Owes Money',
          body: 'Open <strong>Customer Accounts</strong> from the left menu to see every customer\'s total unpaid balance and past credit bills.'
        },
        {
          num: 3,
          title: 'Record When They Pay',
          body: 'Click the customer\'s name, click <strong>Receive Payment</strong>, type how much cash/card they paid today, and save. You can also click <strong>Print Statement</strong> to hand them a summary slip.'
        }
      ]
    },
    grn: {
      icon: '📥',
      btnLabel: 'Receiving Stock (GRN)',
      title: 'Receiving New Stock (GRN with Barcode)',
      sub: 'Add new stock from suppliers cleanly — including Cost Price, Selling Price, Batch #, and Expiry Date.',
      tip: '📦 <strong>Good to know:</strong> You can scan product barcodes directly inside the GRN search box to add items super fast without typing!',
      steps: [
        {
          num: 1,
          title: 'Start a New GRN',
          body: 'Open <strong>Goods Received (GRN)</strong> in the left menu and click <strong>+ Receive New GRN</strong>. Fill in the Supplier name and Invoice / Ref number.'
        },
        {
          num: 2,
          title: 'Scan or Search Products',
          body: 'Scan the barcode or type the item name in the search box. For each item, enter <strong>Inward Qty</strong> (how many arrived), <strong>Unit Cost</strong> (what you paid), <strong>Selling Price</strong>, Batch #, and Expiry Date if it has one.'
        },
        {
          num: 3,
          title: 'Save to Add Stock',
          body: 'Check the Total Goods Value at the bottom and click <strong>Save GRN</strong>. Your inventory count and batch prices update immediately!'
        }
      ]
    },
    batches: {
      icon: '🏷️',
      btnLabel: 'Multiple Prices / Batches',
      title: 'Same Product with Different Selling Prices (Batches)',
      sub: 'What to do when old stock has an old price (e.g. Rs. 200) and new stock arrives at a new price (e.g. Rs. 230).',
      tip: '💰 <strong>Good to know:</strong> Each batch remembers its own <strong>Cost Price</strong> and <strong>Selling Price</strong>, so your profit reports stay 100% accurate even when prices change!',
      steps: [
        {
          num: 1,
          title: 'Receive New Stock with Its Own Price',
          body: 'When new stock arrives at a different cost or selling price, enter it through <strong>GRN</strong> (or add a batch in Inventory). Give it the new Cost Price and Selling Price.'
        },
        {
          num: 2,
          title: 'Picking the Right Price at POS',
          body: 'When a product has multiple active batches with different prices, the cashier can simply pick which batch/price to sell from right inside the POS screen.'
        },
        {
          num: 3,
          title: 'Old Stock Finishes Cleanly',
          body: 'As each batch sells out, its batch quantity drops to zero automatically while the remaining batch keeps its exact price.'
        }
      ]
    },
    inventory: {
      icon: '📦',
      btnLabel: 'Products & Inventory',
      title: 'Managing Products, Prices & Low Stock',
      sub: 'Add new items, update barcodes, organize categories, and watch items running low.',
      tip: '⚠️ <strong>Good to know:</strong> Set a <strong>Low Stock Alert</strong> level on important items so the Dashboard warns you before they run out!',
      steps: [
        {
          num: 1,
          title: 'Add a New Product',
          body: 'Go to <strong>Inventory & Items</strong> and click <strong>+ Add Item</strong>. Enter the Name, Barcode, Category, Unit (pcs, kg, L, etc.), Cost Price, and Selling Price.'
        },
        {
          num: 2,
          title: 'Edit Price or Stock Anytime',
          body: 'Click <strong>Edit</strong> next to any item to update its price, barcode, or stock. Note: price or stock edits are automatically saved in the Audit Log for safety.'
        },
        {
          num: 3,
          title: 'Filter by Category or Low Stock',
          body: 'Use the search bar and category filter at the top of Inventory to quickly find items, check profit margins, or see what needs reordering.'
        }
      ]
    },
    supplierReturn: {
      icon: '↩️',
      btnLabel: 'Supplier Returns',
      title: 'Returning Damaged or Expired Goods to Supplier',
      sub: 'Send broken, expired, or wrong items back to your distributor and print a signed slip.',
      tip: '🧾 <strong>Good to know:</strong> Approving a supplier return automatically reduces your stock count and creates a printable Debit Note for the delivery driver to sign.',
      steps: [
        {
          num: 1,
          title: 'Open Supplier Returns',
          body: 'Click <strong>Goods Received (GRN)</strong> in the left menu, then click the <strong>↩️ Supplier Returns</strong> tab at the top.'
        },
        {
          num: 2,
          title: 'Select Supplier & Items',
          body: 'Click <strong>+ New Supplier Return</strong>, pick the supplier and reason (such as Damaged or Expired), then add the items and quantities going back.'
        },
        {
          num: 3,
          title: 'Approve & Print Debit Voucher',
          body: 'Click <strong>Approve & Deduct Stock</strong>. Your stock updates right away and a clean voucher opens so both you and the supplier driver can sign.'
        }
      ]
    },
    discounts: {
      icon: '🏷️',
      btnLabel: 'Discounts & Promos',
      title: 'Discounts & Seasonal Promotions',
      sub: 'Run special offers for Awurudu, Christmas, weekends, or specific categories and items.',
      tip: '✨ <strong>Good to know:</strong> You can set a start date and end date for any promo — once the dates pass, the discount stops automatically!',
      steps: [
        {
          num: 1,
          title: 'Open Discounts & Promos',
          body: 'Click <strong>Discounts & Promos</strong> in the left menu and click <strong>+ Create Discount</strong>.'
        },
        {
          num: 2,
          title: 'Choose What Gets the Offer',
          body: 'Pick whether the discount applies to a single item, a whole category, or all bills, and choose Percentage (%) or Fixed Amount (Rs.).'
        },
        {
          num: 3,
          title: 'Set Active Dates & Save',
          body: 'Choose when it starts and ends, then save. The POS terminal will apply active promos automatically!'
        }
      ]
    },
    morning: {
      icon: '🌞',
      btnLabel: 'Morning Start & Auto Shift',
      title: 'Morning: Opening Your Cash Drawer (Manual or Auto)',
      sub: 'Start your day with your opening float — or let the system renew shifts automatically at midnight.',
      tip: '⏰ <strong>Good to know:</strong> Shops that close before 12 AM can turn on <strong>Automatic Midnight Renewal</strong> in Cash Drawer settings. Shops open late (like 1 AM) should keep <strong>Manual</strong> mode so their night sales stay in one shift!',
      steps: [
        {
          num: 1,
          title: 'Click Shift Closed (Manual Mode)',
          body: 'When you arrive in the morning, click the grey <strong>⚪ Shift Closed</strong> button at the top of the POS (or go to <strong>Cash Drawer & Balancing</strong>).'
        },
        {
          num: 2,
          title: 'Enter Starting Change (Float)',
          body: 'Count the small change already inside your cash drawer (for example Rs. 5,000) and enter that number.'
        },
        {
          num: 3,
          title: 'Open Shift & Record Petty Cash',
          body: 'Click <strong>Open Shift</strong> — it turns green <strong>🟢 Shift Active</strong>. If you take cash out during the day (for tea, milk, or delivery), record it as <strong>Cash Out</strong> so your evening count matches!'
        }
      ]
    },
    evening: {
      icon: '🌙',
      btnLabel: 'Evening Close & Z-Report',
      title: 'Evening: Closing & Balancing Your Cash Drawer',
      sub: 'Count the cash in your drawer at the end of the day and print your daily closing Z-Report.',
      tip: '🧾 <strong>Good to know:</strong> If the counted cash is a little short or extra compared to what the system expects, the Z-Report shows the exact difference clearly.',
      steps: [
        {
          num: 1,
          title: 'Click Shift Active',
          body: 'At closing time (or handover), click the green <strong>🟢 Shift Active</strong> button in the POS header or open <strong>Cash Drawer & Balancing</strong>.'
        },
        {
          num: 2,
          title: 'Count Physical Cash',
          body: 'Count all notes and coins inside your cash drawer and type the real total into <strong>Actual Cash Counted</strong>.'
        },
        {
          num: 3,
          title: 'Close Shift & Print Z-Report',
          body: 'Click <strong>Close Shift & Print Z-Report</strong>. A summary prints showing Total Sales, Cash, Card, Credit, Petty Expenses, and your Drawer Balance.'
        }
      ]
    },
    profit: {
      icon: '💰',
      btnLabel: 'Profit & Cost Analytics',
      title: 'Understanding Your Real Profit (For Owners & Managers)',
      sub: 'See how much actual money your shop earned after subtracting Cost Price and Petty Cash Expenses.',
      tip: '📈 <strong>Good to know:</strong> Profit numbers are only visible to <strong>Store Managers</strong> and <strong>Super Admins</strong> — Cashiers cannot see your cost prices or profit margins.',
      steps: [
        {
          num: 1,
          title: 'Check the Dashboard Profit Strip',
          body: 'Open <strong>Dashboard</strong> to see <strong>Today\'s Gross Profit</strong>, <strong>Monthly Gross Profit</strong>, <strong>Monthly Petty Expenses</strong>, and <strong>Monthly Net Profit</strong> at a glance.'
        },
        {
          num: 2,
          title: 'How Profit is Calculated',
          body: '<strong>Gross Profit</strong> = Total Sales − Cost Price of items sold.<br><strong>Net Profit</strong> = Gross Profit − Petty Cash Expenses (like shop tea, electricity, or delivery fees).'
        },
        {
          num: 3,
          title: 'Find Top Profitable Items',
          body: 'Go to <strong>Reports & Analytics → Top Profitable Items</strong> to see which items bring you the most actual cash profit, not just high sales volume.'
        }
      ]
    },
    reports: {
      icon: '📊',
      btnLabel: 'Reports & Audit Trail',
      title: 'Reports & Cashier Audit Trail',
      sub: 'Check daily sales, stock value, profit reports, and see a security log of sensitive staff actions.',
      tip: '🔐 <strong>Good to know:</strong> Every time someone edits an item price/stock, deletes an item, clears a cart, gives a high discount, or processes a refund, it is recorded in the <strong>Audit Trail</strong>!',
      steps: [
        {
          num: 1,
          title: 'Open Reports & Analytics',
          body: 'Click <strong>Reports & Analytics</strong> in the left menu and pick any report card (Daily Sales, Profit Summary, Top Profitable Items, Stock Valuation, GRN History, or Audit Trail).'
        },
        {
          num: 2,
          title: 'Pick Your Date Range',
          body: 'Choose Today, This Week, This Month, or custom From/To dates to filter the report.'
        },
        {
          num: 3,
          title: 'Check the Cashier Audit Trail',
          body: 'Open <strong>Cashier Audit Trail & Void/Refund Log</strong> to see who changed prices, cleared bills, gave large discounts, or did refunds — along with the exact time and Manager approval.'
        }
      ]
    },
    pin: {
      icon: '🔐',
      btnLabel: 'Manager PIN & Users',
      title: 'Staff Accounts & Manager PIN Protection',
      sub: 'Control what cashiers can do and require a Manager PIN for refunds or large discounts.',
      tip: '🛡️ <strong>Good to know:</strong> Turning on Manager PIN stops unauthorized discounts and fake refunds while still letting honest cashiers serve customers fast.',
      steps: [
        {
          num: 1,
          title: 'Manage Staff Roles',
          body: 'As Super Admin, open <strong>Users & Staff</strong> to create accounts for <strong>Cashiers</strong>, <strong>Store Managers</strong>, or <strong>Admins</strong> and choose which screens each person can see.'
        },
        {
          num: 2,
          title: 'Set Up Manager PIN Rules',
          body: 'Inside <strong>Users & Staff</strong>, click <strong>🔐 Manager PIN & Audit Rules</strong>. Turn ON Manager PIN protection, set your secret PIN, and pick the max discount % a cashier can give on their own (e.g. 10%).'
        },
        {
          num: 3,
          title: 'How It Works at the Counter',
          body: 'If a cashier tries to give a discount above the limit or process a customer refund, a popup asks for the Manager PIN before allowing it.'
        }
      ]
    },
    receipts: {
      icon: '🧾',
      btnLabel: 'Receipt & Shop Type',
      title: 'Receipt Design & Shop Type (Retail vs Restaurant KOT)',
      sub: 'Customize your 58mm / 80mm thermal bill header, footer, logo, and choose whether KOT is shown.',
      tip: '🍽️ <strong>Good to know:</strong> <strong>KOT (Kitchen Order Ticket)</strong> options only appear if your shop type is set to Restaurant / Cafe / Bakery. Retail, Grocery, Hardware, and Pharmacy shops see clean customer bills only!',
      steps: [
        {
          num: 1,
          title: 'Choose Your Shop Type & Paper Size',
          body: 'Open <strong>Receipt Settings</strong> from the left menu. Select your Shop Type (e.g. Grocery, Pharmacy, Hardware, Restaurant) and printer width (<strong>58mm</strong> or <strong>80mm</strong>).'
        },
        {
          num: 2,
          title: 'Add Shop Name, Logo & Footer',
          body: 'Type your shop name, address, phone number, and a friendly footer message like <em>"Thank you! Come again!"</em>.'
        },
        {
          num: 3,
          title: 'Preview & Test Print',
          body: 'Check the live receipt preview on the right side and click <strong>Save Settings</strong> (and <strong>Test Print</strong> if your thermal printer is plugged in).'
        }
      ]
    },
    backup: {
      icon: '💾',
      btnLabel: 'Backups & Restore',
      title: 'Keeping Your Shop Data Safe (Backups)',
      sub: 'Automatic hourly backups protect your sales, inventory, and customer credit records.',
      tip: '🛡️ <strong>Good to know:</strong> Save your backup folder on a second drive, USB stick, or cloud-synced folder (like Google Drive / OneDrive) so your data stays safe even if your computer breaks!',
      steps: [
        {
          num: 1,
          title: 'Automatic Hourly Backups',
          body: 'Open <strong>Database Backups</strong> in the left menu. The system automatically saves snapshots of your entire shop database every hour.'
        },
        {
          num: 2,
          title: 'Take a Manual Backup Anytime',
          body: 'Click <strong>Create Backup Now</strong> before making big stock changes or at the end of the week for extra peace of mind.'
        },
        {
          num: 3,
          title: 'Restore If Needed',
          body: 'If something ever goes wrong, pick any saved backup from the list (or choose a backup file from your USB) and click <strong>Restore</strong>.'
        }
      ]
    },
    keys: {
      icon: '⌨️',
      btnLabel: 'Keyboard Shortcuts',
      title: 'Easy Keyboard Keys (Works Alongside Touch & Mouse)',
      sub: 'Quick keys for cashiers who love fast keyboard billing — no hard combinations to memorize.',
      tip: '⚡ <strong>Good to know:</strong> Pressing <span class="kbd-shortcut-pill">Esc</span> always closes any open popup window or brings your cursor back to the search box.',
      shortcuts: [
        { key: 'Any Letter', name: 'Instant Search & Barcode Scan', desc: 'Just start typing a name or scan a barcode anywhere on the POS screen — no need to click the search box first.' },
        { key: '↑ / ↓ Arrows', name: 'Move Up / Down in List', desc: 'Highlight the product you want in the search dropdown.' },
        { key: '← / → Arrows', name: 'Pick Payment Method', desc: 'Switch between Cash, Card, Split, or Credit without using the mouse.' },
        { key: 'Enter', name: 'Add Item / Next / Complete Sale', desc: 'Adds the highlighted item, moves to payment, and completes the bill & prints the receipt.' },
        { key: 'F6', name: 'Quick Mobile Reload', desc: 'Opens the Mobile Reload & Bill Payment popup immediately.' },
        { key: 'Esc', name: 'Cancel / Close Popup', desc: 'Closes any open modal, clears search, or returns to billing.' }
      ]
    }
  };

  const orderedKeys = HELP_GROUPS.flatMap(g => g.items);
  let activeTopic = 'sell';
  let searchQuery = '';

  function matchesSearch(key, q) {
    if (!q) return true;
    const t = HELP_TOPICS[key];
    if (!t) return false;
    const haystack = [
      t.title,
      t.btnLabel,
      t.sub,
      t.tip,
      ...(t.steps ? t.steps.map(s => `${s.title} ${s.body}`) : []),
      ...(t.shortcuts ? t.shortcuts.map(s => `${s.key} ${s.name} ${s.desc}`) : [])
    ].join(' ').toLowerCase();
    return haystack.includes(q);
  }

  function renderTopic(key) {
    const topic = HELP_TOPICS[key] || HELP_TOPICS.sell;
    const idx = orderedKeys.indexOf(key);
    const prevKey = idx > 0 ? orderedKeys[idx - 1] : null;
    const nextKey = idx >= 0 && idx < orderedKeys.length - 1 ? orderedKeys[idx + 1] : null;

    let bodyHtml = '';
    if (topic.shortcuts) {
      bodyHtml = `
        <div class="help-shortcut-grid">
          ${topic.shortcuts.map(s => `
            <div class="help-shortcut-card">
              <span class="kbd-shortcut-pill">${s.key}</span>
              <div class="help-shortcut-info">
                <span class="help-shortcut-name">${s.name}</span>
                <span class="help-shortcut-desc">${s.desc}</span>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    } else {
      bodyHtml = `
        <div class="help-steps-row">
          ${topic.steps.map(s => `
            <div class="help-step-box">
              <span class="help-step-num">${s.num}</span>
              <h4 class="help-step-title">${s.title}</h4>
              <p class="help-step-body">${s.body}</p>
            </div>
          `).join('')}
        </div>
      `;
    }

    return `
      <div class="help-panel-banner">
        <div class="help-panel-icon">${topic.icon}</div>
        <div>
          <h2 class="help-panel-heading">${topic.title}</h2>
          <p class="help-panel-desc">${topic.sub}</p>
        </div>
      </div>

      ${bodyHtml}

      <div class="help-tip-callout">
        ${topic.tip}
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; padding-top:8px; border-top:1px solid var(--border-card); flex-wrap:wrap;">
        <div>
          ${prevKey ? `<button type="button" class="btn btn-ghost btn-sm help-nav-jump" data-topic="${prevKey}">← ${HELP_TOPICS[prevKey].icon} ${HELP_TOPICS[prevKey].btnLabel}</button>` : ''}
        </div>
        <div>
          ${nextKey ? `<button type="button" class="btn btn-primary btn-sm help-nav-jump" data-topic="${nextKey}">Next: ${HELP_TOPICS[nextKey].icon} ${HELP_TOPICS[nextKey].btnLabel} →</button>` : ''}
        </div>
      </div>
    `;
  }

  function renderSidebar(q) {
    const cleanQ = (q || '').trim().toLowerCase();
    const groupsHtml = HELP_GROUPS.map(g => {
      const visibleItems = g.items.filter(k => matchesSearch(k, cleanQ));
      if (!visibleItems.length) return '';
      return `
        <div>
          <div class="help-group-label">${g.group}</div>
          <div class="help-group-list">
            ${visibleItems.map(k => {
              const t = HELP_TOPICS[k];
              return `<button type="button" class="help-topic-btn ${k === activeTopic ? 'active' : ''}" data-topic="${k}"><span>${t.icon}</span><span>${t.btnLabel}</span></button>`;
            }).join('')}
          </div>
        </div>
      `;
    }).filter(Boolean).join('');

    return groupsHtml || `<div class="muted small" style="padding:12px 8px; text-align:center;">No guide matches "<strong>${esc(q)}</strong>". Try words like <em>hold</em>, <em>weight</em>, <em>grn</em>, <em>pin</em>, or <em>profit</em>.</div>`;
  }

  $('#view').innerHTML = `
    <div class="p-6 help-wrap">
      <!-- Friendly Simple Header + Live Search -->
      <div class="help-simple-header">
        <div>
          <h1 class="help-simple-title">
            <span>💡 Kade POS — Complete User Guide</span>
          </h1>
          <p class="help-simple-sub">Everything in the system explained in plain, simple English. Pick any topic or search what you need.</p>
        </div>
        <div class="help-search-box">
          <span class="help-search-icon">🔍</span>
          <input type="text" id="helpSearchInput" placeholder="Search help (e.g. hold, weight, batch, pin, profit)..." autocomplete="off">
        </div>
      </div>

      <!-- Two-Column Manual Layout -->
      <div class="help-layout">
        <aside class="help-sidebar" id="helpSidebar">
          ${renderSidebar('')}
        </aside>

        <div class="help-topic-panel" id="helpTopicPanel">
          ${renderTopic(activeTopic)}
        </div>
      </div>

      <!-- Quick Hardware Troubleshooting -->
      <div class="help-faq-bar">
        <h3 class="help-faq-title">
          <span>⚡ Quick Help with Hardware (Printer, Drawer & Scanner)</span>
        </h3>
        <div class="help-faq-items">
          <div class="help-faq-pill">
            <strong>🖨️ Printer not printing?</strong>
            Check that the printer power light is green and the paper roll feeds from the bottom. Also check that <em>Print: ON</em> is turned on at the top of the POS bill.
          </div>
          <div class="help-faq-pill">
            <strong>💰 Cash drawer won't open?</strong>
            Make sure the small phone-style cable from the drawer is plugged into the back of your thermal printer. The drawer pops open automatically on Cash sales.
          </div>
          <div class="help-faq-pill">
            <strong>🔍 Barcode scanner not reading?</strong>
            Wipe the scanner glass gently with a clean cloth, hold the barcode a few inches away, and make sure the POS window is clicked/active on screen.
          </div>
        </div>
      </div>
    </div>
  `;

  const sidebar = $('#helpSidebar');
  const panel = $('#helpTopicPanel');
  const searchInput = $('#helpSearchInput');

  function bindTopicClicks() {
    document.querySelectorAll('.help-topic-btn, .help-nav-jump').forEach(btn => {
      btn.onclick = () => {
        const next = btn.getAttribute('data-topic');
        if (!next || !HELP_TOPICS[next]) return;
        activeTopic = next;
        if (sidebar) sidebar.innerHTML = renderSidebar(searchQuery);
        if (panel) panel.innerHTML = renderTopic(activeTopic);
        bindTopicClicks();
      };
    });
  }

  if (searchInput) {
    searchInput.oninput = () => {
      searchQuery = searchInput.value || '';
      const q = searchQuery.trim().toLowerCase();
      if (q && !matchesSearch(activeTopic, q)) {
        const firstMatch = orderedKeys.find(k => matchesSearch(k, q));
        if (firstMatch) activeTopic = firstMatch;
      }
      if (sidebar) sidebar.innerHTML = renderSidebar(searchQuery);
      if (panel) panel.innerHTML = renderTopic(activeTopic);
      bindTopicClicks();
    };
  }

  bindTopicClicks();
}
