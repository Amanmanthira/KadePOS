/* ==========================================================================
   VIEW: HELP & USER GUIDE (SIMPLE, FRIENDLY CASHIER & MANAGER MANUAL)
   ========================================================================== */
async function vHelp() {
  const HELP_TOPICS = {
    sell: {
      icon: '🛒',
      title: 'How to Sell an Item (Billing)',
      sub: '3 simple steps to ring up a bill, take money, and print a receipt.',
      tip: '💡 <strong>Good to know:</strong> Keep <strong>Print: ON</strong> turned on at the top right of the bill so receipts print automatically without clicking anything!',
      steps: [
        {
          num: 1,
          title: 'Put Items in the Bill',
          body: 'Type any letter or number to start searching immediately, or scan the barcode with your scanner. Press <span class="kbd-shortcut-pill">Enter</span> to add it to the bill.'
        },
        {
          num: 2,
          title: 'Choose Cash or Card',
          body: 'Press <span class="kbd-shortcut-pill">Enter</span> to move to payment. Use <span class="kbd-shortcut-pill">←</span> <span class="kbd-shortcut-pill">→</span> Arrow keys to pick Cash, Card, or Split. If cash: Type money received to see exact change!'
        },
        {
          num: 3,
          title: 'Finish & Print Receipt',
          body: 'Press <span class="kbd-shortcut-pill">Enter</span> to complete the sale.<br>The cash drawer pops open and the receipt prints out immediately for your customer!'
        }
      ]
    },
    weight: {
      icon: '⚖️',
      title: 'Selling Loose / Weight Items',
      sub: 'For goods sold by weight or measurement (Rice, Sugar, Vegetables, Meat, Sand, Cement, or Nails).',
      tip: '⚖️ <strong>Good to know:</strong> The printed receipt clearly prints the unit and weight (e.g. <code>0.500 kg @ Rs. 300 = Rs. 150.00</code>) so customers have 100% confidence.',
      steps: [
        {
          num: 1,
          title: 'Put Item in the Bill',
          body: 'Click or scan the item (like Rice, Vegetables, or Sugar) to put it into the current bill.'
        },
        {
          num: 2,
          title: 'Type the Weight Number',
          body: 'Click directly on the <strong>Quantity</strong> number in the bill and type:<br><br>• 250 grams → Type <code>0.25</code><br>• 500 grams (Half Kilo) → Type <code>0.5</code><br>• 750 grams → Type <code>0.75</code><br>• 1 Kilo and 500g → Type <code>1.5</code>'
        },
        {
          num: 3,
          title: 'Price Calculates Automatically!',
          body: 'The system calculates the exact price for that weight automatically. Now choose Cash or Card and click Complete Sale!'
        }
      ]
    },
    hold: {
      icon: '⏸️',
      title: 'Customer Forgot Money? (Hold Bill)',
      sub: 'How to save their bill and serve waiting people without losing any items.',
      tip: '📋 <strong>Good to know:</strong> You can hold multiple bills at the same time. None of them will be lost!',
      steps: [
        {
          num: 1,
          title: 'Click Hold Bill',
          body: 'Click the <strong>⏸️ Hold</strong> button at the top of the bill. The bill is saved safely and the screen is cleared.'
        },
        {
          num: 2,
          title: 'Serve the Next Customer',
          body: 'Ring up the next customer in line immediately so other people don\'t have to wait in a queue!'
        },
        {
          num: 3,
          title: 'Bring the Bill Back',
          body: 'When the first customer returns with their money, click <strong>📋 Held</strong> and click <strong>Restore Bill</strong>. All their items come right back!'
        }
      ]
    },
    credit: {
      icon: '💳',
      title: 'Customer Credit (Naya Book)',
      sub: 'Keep track of regular customers who take items now and pay later.',
      tip: '🤝 <strong>Good to know:</strong> You can set a Credit Limit for any customer so they cannot take more credit than you want.',
      steps: [
        {
          num: 1,
          title: 'Sell on Credit',
          body: 'In the bill payment method, click <strong>Credit / Account</strong>. Choose the customer\'s name and click Complete Sale. The bill is saved under their name.'
        },
        {
          num: 2,
          title: 'Check How Much They Owe',
          body: 'Click <strong>Customer Accounts</strong> in the left sidebar to see all customer balances and see who has unpaid debt.'
        },
        {
          num: 3,
          title: 'When They Pay Money',
          body: 'Click the customer\'s name, click <strong>Receive Payment</strong>, type how much they gave you, and save. Click <strong>Print Statement</strong> to give them a receipt slip!'
        }
      ]
    },
    morning: {
      icon: '🌞',
      title: 'Morning: Start Your Day (Open Shift)',
      sub: 'What to do first thing when you arrive at the shop in the morning.',
      tip: '💵 <strong>Good to know:</strong> If you take money out during the day for shop tea or delivery, click Shift Active and choose <strong>Cash Out</strong> so your cash drawer balances at night.',
      steps: [
        {
          num: 1,
          title: 'Click Shift Closed',
          body: 'Click the grey <strong>⚪ Shift Closed</strong> button at the top of the bill.'
        },
        {
          num: 2,
          title: 'Count Starting Change',
          body: 'Count the money already inside your drawer (for example Rs. 5,000 for giving change to customers) and type it in.'
        },
        {
          num: 3,
          title: 'Click Open Shift',
          body: 'Click <strong>Open Shift</strong>. The button turns green <strong>🟢 Shift Active</strong>. Your register is ready to sell all day!'
        }
      ]
    },
    evening: {
      icon: '🌙',
      title: 'Evening: End Your Day (Daily Total)',
      sub: 'What to do at the end of the day or when finishing your shift.',
      tip: '🧾 <strong>Good to know:</strong> Compare the printed slip with your drawer money. If anything is short or over, the slip tells you exactly.',
      steps: [
        {
          num: 1,
          title: 'Click Shift Active',
          body: 'At the end of your day, click the green <strong>🟢 Shift Active</strong> button at the top of the bill.'
        },
        {
          num: 2,
          title: 'Count Your Drawer Cash',
          body: 'Count all the cash physically inside your drawer and type the total amount.'
        },
        {
          num: 3,
          title: 'Print Z-Report Closing Slip',
          body: 'Click <strong>Close Shift & Print Z-Report</strong>. A full closing slip prints out showing total sales, cash, card, and your drawer balance.'
        }
      ]
    },
    supplierReturn: {
      icon: '↩️',
      title: 'Returning Damaged / Expired Items to Supplier',
      sub: 'How to send damaged, expired, or defective goods back to your distributor or vendor.',
      tip: '📦 <strong>Good to know:</strong> When you record a supplier return, the stock is automatically deducted from inventory and you can print a Supplier Debit Voucher for the delivery driver to sign.',
      steps: [
        {
          num: 1,
          title: 'Open Supplier Returns',
          body: 'Click <strong>Goods Received (GRN)</strong> in the left sidebar, then click the <strong>↩️ Supplier Returns</strong> tab at the top.'
        },
        {
          num: 2,
          title: 'Add Damaged or Expired Items',
          body: 'Click <strong>+ New Supplier Return</strong>. Choose the supplier name and return reason (like Damaged Packaging or Expired). Search and select the items to return and type the quantity.'
        },
        {
          num: 3,
          title: 'Approve & Print Debit Note',
          body: 'Click <strong>Approve & Deduct Stock</strong>. The items are removed from inventory and a Supplier Return Voucher opens with signature spaces for you and the vendor rep!'
        }
      ]
    },
    reloads: {
      icon: '📱',
      title: 'Mobile Reloads (Call, Data, Bills)',
      sub: 'How to do Dialog, Mobitel, Airtel, and Hutch reloads in seconds.',
      tip: '💡 <strong>Good to know:</strong> When you start typing the phone number (e.g. <code>077...</code> or <code>071...</code>), the system automatically detects the operator for you!',
      steps: [
        {
          num: 1,
          title: 'Click 📱 Reload or Press F6',
          body: 'In the POS billing screen, click the <strong>📱 Reload</strong> button or press <span class="kbd-shortcut-pill">F6</span>.'
        },
        {
          num: 2,
          title: 'Select Operator & Type Phone Number',
          body: 'Select the telco (Dialog, Mobitel, Airtel, Hutch) or type the mobile number.'
        },
        {
          num: 3,
          title: 'Choose Call or Data, Type Amount & Bill!',
          body: 'Select whether it is <strong>Call Reload</strong>, <strong>Data Reload</strong>, or <strong>Bill</strong>, click or type the amount, and click <strong>Add to Bill</strong> or <strong>Instant Reload Sale</strong>!'
        }
      ]
    },
    keys: {
      icon: '⌨️',
      title: 'Easy Keyboard Keys (No F-Keys Needed)',
      sub: 'Everything can be done quickly using simple standard keys on any laptop or desktop keyboard.',
      tip: '⚡ <strong>Good to know:</strong> Pressing <strong>Esc</strong> on your keyboard will always close any open popup window or cancel an action.',
      shortcuts: [
        { key: 'Any Letter', name: 'Instant Search & Scan', desc: 'Type any letter or number to start searching immediately. Barcode scanners type here automatically.' },
        { key: '↑ / ↓ Arrows', name: 'Select Products', desc: 'Move highlight up and down through matching products.' },
        { key: '← / → Arrows', name: 'Choose Payment Method', desc: 'Select Cash, Card, Split, or Credit without touching the mouse.' },
        { key: 'Enter', name: 'Add / Next / Complete', desc: 'Adds selected item, moves to discount, then payment, then completes sale & prints receipt.' },
        { key: 'Esc', name: 'Cancel / Go Back', desc: 'Closes open dialogs, clears selection, or returns focus to search.' }
      ]
    }
  };

  let activeTopic = 'sell';

  function renderTopic(key) {
    const topic = HELP_TOPICS[key] || HELP_TOPICS.sell;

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
    `;
  }

  $('#view').innerHTML = `
    <div class="p-6 help-wrap">
      <!-- Friendly Simple Header -->
      <div class="help-simple-header">
        <div>
          <h1 class="help-simple-title">
            <span>💡 Simple User Guide</span>
          </h1>
          <p class="help-simple-sub">Choose any topic below to see 3 easy steps on how to do it.</p>
        </div>
      </div>

      <!-- Topic Selection Buttons -->
      <div class="help-topic-tabs">
        <button class="help-topic-btn active" data-topic="sell">🛒 1. How to Sell</button>
        <button class="help-topic-btn" data-topic="weight">⚖️ 2. Weight Items</button>
        <button class="help-topic-btn" data-topic="hold">⏸️ 3. Hold Bill</button>
        <button class="help-topic-btn" data-topic="credit">💳 4. Credit (Naya)</button>
        <button class="help-topic-btn" data-topic="morning">🌞 5. Morning Start</button>
        <button class="help-topic-btn" data-topic="evening">🌙 6. Evening Close</button>
        <button class="help-topic-btn" data-topic="keys">⌨️ 7. Keyboard Keys</button>
      </div>

      <!-- Active Topic Card Panel -->
      <div class="help-topic-panel" id="helpTopicPanel">
        ${renderTopic(activeTopic)}
      </div>

      <!-- Quick Hardware Troubleshooting -->
      <div class="help-faq-bar">
        <h3 class="help-faq-title">
          <span>⚡ Quick Help with Hardware</span>
        </h3>
        <div class="help-faq-items">
          <div class="help-faq-pill">
            <strong>🖨️ Printer not printing?</strong>
            Check printer power light is green. Make sure paper roll feeds from bottom. Make sure <em>Print: ON</em> is toggled in bill header.
          </div>
          <div class="help-faq-pill">
            <strong>💰 Cash drawer won't open?</strong>
            Make sure the small phone-style wire is plugged into the back of your printer. The drawer opens automatically on Cash sales.
          </div>
          <div class="help-faq-pill">
            <strong>🔍 Scanner not reading?</strong>
            Click the search box so your cursor is active. Wipe the scanner glass lens with a clean cloth.
          </div>
        </div>
      </div>
    </div>
  `;

  // Attach button click handlers
  const tabBtns = document.querySelectorAll('.help-topic-btn');
  const panel = $('#helpTopicPanel');

  tabBtns.forEach(btn => {
    btn.onclick = () => {
      tabBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeTopic = btn.getAttribute('data-topic');
      if (panel) {
        panel.innerHTML = renderTopic(activeTopic);
      }
    };
  });
}

