/* ==========================================================================
   BARCODE LABEL & PRICE STICKER GENERATOR
   ========================================================================== */
async function showBarcodeGeneratorModal(selectedItem = null) {
  let allItems = items;
  if (!allItems || !allItems.length) {
    allItems = await call('items:list').catch(() => []);
  }

  let currItem = selectedItem || (allItems.length ? allItems[0] : null);

  const m = modal(`
    <div class="modal-header">
      <div style="display:flex; align-items:center; gap:8px;">
        <span style="font-size:22px;">🏷️</span>
        <div>
          <h3 class="modal-title" style="margin:0;">Barcode Label & Price Sticker Generator</h3>
          <small class="muted">Generate & print standard product sticker labels</small>
        </div>
      </div>
      <button class="modal-close-x" data-x>✕</button>
    </div>

    <div style="display:grid; grid-template-columns:1.2fr 1fr; gap:16px; padding:4px 0;">
      <form id="barcodeCfgForm" style="display:flex; flex-direction:column; gap:10px;">
        <label class="field-wrap">
          <span class="field-label">Select Product *</span>
          <select id="bgItemSelect" style="font-size:13px; font-weight:700;">
            ${allItems.map(it => `
              <option value="${it.Id}" ${currItem && currItem.Id === it.Id ? 'selected' : ''}>
                ${esc(it.Name)} · ${esc(it.Barcode || 'No Barcode')} · LKR ${(+it.Price).toFixed(2)}
              </option>
            `).join('')}
          </select>
        </label>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
          <label class="field-wrap" style="margin:0;">
            <span class="field-label">Label Sticker Format</span>
            <select id="bgLabelFormat">
              <option value="roll-50x30">50 × 30 mm Thermal Roll (Standard)</option>
              <option value="roll-40x25">40 × 25 mm Compact Roll</option>
              <option value="a4-sheet">A4 Sheet Grid (3 Columns)</option>
            </select>
          </label>

          <label class="field-wrap" style="margin:0;">
            <span class="field-label">Number of Copies</span>
            <input id="bgCopiesInput" type="number" min="1" max="200" value="10" style="font-weight:700;">
          </label>
        </div>

        <div style="display:flex; gap:6px; margin-top:-4px;">
          <button type="button" class="btn btn-sm btn-ghost bg-preset-copy" data-c="1">1</button>
          <button type="button" class="btn btn-sm btn-ghost bg-preset-copy" data-c="5">5</button>
          <button type="button" class="btn btn-sm btn-ghost bg-preset-copy" data-c="10">10</button>
          <button type="button" class="btn btn-sm btn-ghost bg-preset-copy" data-c="20">20</button>
          <button type="button" class="btn btn-sm btn-ghost bg-preset-copy" data-c="50">50</button>
          <button type="button" class="btn btn-sm btn-ghost bg-preset-copy" data-c="100">100</button>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
          <label class="field-wrap" style="margin:0;">
            <span class="field-label">Barcode Number</span>
            <input id="bgBarcodeInput" type="text" value="${esc(currItem?.Barcode || '')}" placeholder="e.g. 894512345678" style="font-weight:700;">
          </label>

          <label class="field-wrap" style="margin:0;">
            <span class="field-label">Display Price (LKR)</span>
            <input id="bgPriceInput" type="number" step="any" value="${currItem ? (+currItem.Price).toFixed(2) : '0.00'}" style="font-weight:700;">
          </label>
        </div>

        <div style="background:var(--bg-input); padding:8px 12px; border-radius:8px; display:flex; flex-direction:column; gap:6px; font-size:12px;">
          <span style="font-weight:800; font-size:11.5px; color:var(--text-main);">Included Label Elements:</span>
          <label style="display:flex; align-items:center; gap:8px;">
            <input type="checkbox" id="bgIncShop" checked> Show Store Name (${esc(currentShopProfile?.defaultShopName || 'Kade POS')})
          </label>
          <label style="display:flex; align-items:center; gap:8px;">
            <input type="checkbox" id="bgIncPrice" checked> Show Large Price Banner
          </label>
          <label style="display:flex; align-items:center; gap:8px;">
            <input type="checkbox" id="bgIncUnit" checked> Show Weight / Unit (${esc(currItem?.Unit || 'pcs')})
          </label>
        </div>
      </form>

      <div style="display:flex; flex-direction:column; align-items:center; justify-content:center;">
        <span class="muted" style="font-size:11px; margin-bottom:6px; font-weight:700;">LIVE THERMAL STICKER PREVIEW</span>
        <div class="barcode-preview-container" style="width:100%; min-height:220px;">
          <div id="barcodeLiveSticker" class="barcode-sticker">
          </div>
        </div>
        <small class="muted" style="font-size:10.5px; text-align:center;">
          Optimized for high-contrast thermal heads (Zebra, Xprinter, TSC, Bixolon, Gprinter)
        </small>
      </div>
    </div>

    <div class="modal-actions" style="margin-top:16px; display:flex; justify-content:space-between; align-items:center;">
      <button type="button" class="btn btn-ghost" data-x>${t('cancel')}</button>
      <button type="button" class="btn btn-primary" id="btnPrintBarcodeStickers" style="font-weight:800; display:flex; align-items:center; gap:6px;">
        <span>🖨️ Print Labels</span>
      </button>
    </div>
  `, true);

  m.querySelectorAll('[data-x]').forEach(el => el.onclick = m.close);

  const updatePreview = () => {
    const selId = +m.querySelector('#bgItemSelect').value;
    currItem = allItems.find(i => i.Id === selId) || currItem;

    const barcodeVal = m.querySelector('#bgBarcodeInput').value.trim() || (currItem ? (currItem.Barcode || `ITM${currItem.Id}`) : '100001');
    const priceVal = parseFloat(m.querySelector('#bgPriceInput').value) || (currItem ? +currItem.Price : 0);
    const incShop = m.querySelector('#bgIncShop').checked;
    const incPrice = m.querySelector('#bgIncPrice').checked;
    const incUnit = m.querySelector('#bgIncUnit').checked;
    const shopName = currentShopProfile?.defaultShopName || 'KADE POS';

    const svg = generateCode128Svg(barcodeVal, 200, 48);

    m.querySelector('#barcodeLiveSticker').innerHTML = `
      ${incShop ? `<div class="barcode-sticker-shop">${esc(shopName)}</div>` : ''}
      <div class="barcode-sticker-name">${esc(currItem?.Name || 'Product Name')}</div>
      <div class="barcode-sticker-svg">${svg}</div>
      ${incPrice ? `
        <div class="barcode-sticker-price">
          LKR ${priceVal.toFixed(2)} ${incUnit ? `<span style="font-size:11px; font-weight:700; color:#4b5563;">/ ${esc(currItem?.Unit || 'pcs')}</span>` : ''}
        </div>
      ` : ''}
    `;
  };

  m.querySelector('#bgItemSelect').onchange = () => {
    const selId = +m.querySelector('#bgItemSelect').value;
    currItem = allItems.find(i => i.Id === selId);
    if (currItem) {
      m.querySelector('#bgBarcodeInput').value = currItem.Barcode || `ITM${currItem.Id}`;
      m.querySelector('#bgPriceInput').value = (+currItem.Price).toFixed(2);
    }
    updatePreview();
  };

  m.querySelector('#bgBarcodeInput').oninput = updatePreview;
  m.querySelector('#bgPriceInput').oninput = updatePreview;
  m.querySelector('#bgIncShop').onchange = updatePreview;
  m.querySelector('#bgIncPrice').onchange = updatePreview;
  m.querySelector('#bgIncUnit').onchange = updatePreview;

  m.querySelectorAll('.bg-preset-copy').forEach(btn => {
    btn.onclick = () => {
      m.querySelector('#bgCopiesInput').value = btn.dataset.c;
    };
  });

  updatePreview();

  m.querySelector('#btnPrintBarcodeStickers').onclick = () => {
    const copies = Math.max(1, Math.min(200, parseInt(m.querySelector('#bgCopiesInput').value) || 1));
    const format = m.querySelector('#bgLabelFormat').value;
    const stickerHtml = m.querySelector('#barcodeLiveSticker').innerHTML;

    const printArea = document.getElementById('printableReceiptArea');
    if (printArea) {
      printArea.className = format === 'a4-sheet' ? 'labels-print-a4' : 'labels-print-roll';
      printArea.innerHTML = Array(copies).fill(0).map(() => `
        <div class="print-label-item">
          ${stickerHtml}
        </div>
      `).join('');
    }

    window.print();
    toast(`Printing ${copies} barcode label stickers`);
  };
}


/* ==========================================================================
   CATEGORY MANAGEMENT SYSTEM (MODAL & ACTIONS)
   ========================================================================== */
async function openCategoryManagerModal(onCategoryChange) {
  let catList = await call('categories:list');

  const m = modal(`
    <div class="modal-header">
      <div>
        <h3 class="modal-title" style="margin:0; display:flex; align-items:center; gap:8px;">
          <span>🏷️ Manage Product Categories</span>
        </h3>
        <span class="muted small">Add, rename, or delete categories across POS and inventory</span>
      </div>
      <button class="modal-close-x" data-x>✕</button>
    </div>

    <div style="margin-top:14px; display:flex; flex-direction:column; gap:16px;">
      <!-- Quick Add Category Card -->
      <form id="catManagerAddForm" style="display:flex; gap:10px; align-items:center; background:var(--bg-input); padding:12px 14px; border-radius:12px; border:1px solid var(--border-card); flex-wrap:wrap;">
        <input id="catManagerNewName" placeholder="New category name (e.g. Dog Food, Soft Toys, Biscuits)" required style="flex:1; min-width:200px; padding:8px 12px; border-radius:8px; border:1px solid var(--border-card); background:var(--bg-card); color:var(--text-main);">
        <input id="catManagerNewDesc" placeholder="Description (optional)" style="width:200px; padding:8px 12px; border-radius:8px; border:1px solid var(--border-card); background:var(--bg-card); color:var(--text-main);">
        <button type="submit" class="btn btn-primary btn-sm" id="btnSubmitAddCat" style="font-weight:800; padding:8px 16px; white-space:nowrap;">
          + Add Category
        </button>
      </form>

      <!-- Category List -->
      <div style="max-height:380px; overflow-y:auto; border:1px solid var(--border-card); border-radius:12px;">
        <table style="width:100%; border-collapse:collapse;" id="catManagerTable">
          <thead>
            <tr style="background:var(--bg-input); border-bottom:1px solid var(--border-card); text-align:left; font-size:12px; color:var(--text-dim);">
              <th style="padding:10px 14px;">Category Name</th>
              <th style="padding:10px 14px;">Description</th>
              <th style="padding:10px 14px; text-align:center;">Products</th>
              <th style="padding:10px 14px; text-align:right;">Actions</th>
            </tr>
          </thead>
          <tbody id="catManagerTableBody"></tbody>
        </table>
      </div>

      <div class="modal-actions" style="margin-top:4px;">
        <button type="button" class="btn btn-ghost" data-x>${t('close')}</button>
      </div>
    </div>
  `, true);

  const renderTable = () => {
    const tbody = m.querySelector('#catManagerTableBody');
    if (!tbody) return;
    if (!catList.length) {
      tbody.innerHTML = `<tr><td colspan="4" class="muted" style="text-align:center; padding:24px;">No categories found. Add one above!</td></tr>`;
      return;
    }
    tbody.innerHTML = catList.map(c => `
      <tr style="border-bottom:1px solid var(--border-card);">
        <td style="padding:10px 14px;">
          <div style="display:flex; align-items:center; gap:8px;">
            <span style="width:10px; height:10px; border-radius:50%; background:hsl(${hue(c.Name)}, 75%, 50%); display:inline-block; flex-shrink:0;"></span>
            <b style="font-size:13.5px; color:var(--text-main);">${esc(c.Name)}</b>
          </div>
        </td>
        <td style="padding:10px 14px; color:var(--text-dim); font-size:12px;">
          ${esc(c.Description || '—')}
        </td>
        <td style="padding:10px 14px; text-align:center;">
          <span class="pill ${c.ItemCount > 0 ? 'info' : 'muted'}" style="font-size:11px;">
            ${c.ItemCount} items
          </span>
        </td>
        <td style="padding:10px 14px; text-align:right;">
          <button type="button" class="btn btn-sm btn-ghost btn-edit-cat" data-id="${c.Id}" style="padding:4px 8px; font-size:11.5px;">✏️ Edit</button>
          <button type="button" class="btn btn-sm btn-danger btn-del-cat" data-id="${c.Id}" style="padding:4px 8px; font-size:11.5px; margin-left:4px;">🗑️ Delete</button>
        </td>
      </tr>
    `).join('');
  };

  renderTable();

  // Add form handler
  const addForm = m.querySelector('#catManagerAddForm');
  addForm.onsubmit = async e => {
    e.preventDefault();
    const nameInp = m.querySelector('#catManagerNewName');
    const descInp = m.querySelector('#catManagerNewDesc');
    const name = nameInp.value.trim();
    const desc = descInp.value.trim();
    if (!name) return;

    try {
      await call('categories:save', { name, description: desc });
      toast(`Category "${name}" added!`);
      nameInp.value = '';
      descInp.value = '';
      catList = await call('categories:list');
      categories = catList;
      renderTable();
      if (typeof onCategoryChange === 'function') onCategoryChange(name);
    } catch (err) {
      toast(err.message, 1);
    }
  };

  // Table click events (Edit / Delete)
  m.querySelector('#catManagerTableBody').onclick = async e => {
    const editBtn = e.target.closest('.btn-edit-cat');
    const delBtn = e.target.closest('.btn-del-cat');

    if (editBtn) {
      const id = +editBtn.dataset.id;
      const catItem = catList.find(c => c.Id === id);
      if (!catItem) return;
      const newName = prompt(`Rename category "${catItem.Name}":\n(All products in this category will be updated automatically)`, catItem.Name);
      if (newName === null) return;
      const cleanNew = newName.trim();
      if (!cleanNew) return toast('Category name cannot be empty', 1);

      try {
        await call('categories:save', { id, name: cleanNew, description: catItem.Description, color: catItem.Color });
        toast(`Category renamed to "${cleanNew}"!`);
        catList = await call('categories:list');
        categories = catList;
        renderTable();
        if (typeof onCategoryChange === 'function') onCategoryChange(cleanNew);
      } catch (err) {
        toast(err.message, 1);
      }
    }

    if (delBtn) {
      const id = +delBtn.dataset.id;
      const catItem = catList.find(c => c.Id === id);
      if (!catItem) return;
      let msg = `Are you sure you want to delete category "${catItem.Name}"?`;
      if (catItem.ItemCount > 0) {
        msg += `\n\n⚠️ NOTE: This category contains ${catItem.ItemCount} products. They will be safely reassigned to "General".`;
      }
      if (!confirm(msg)) return;

      try {
        await call('categories:delete', { id, reassignTo: 'General' });
        toast(`Category "${catItem.Name}" deleted!`);
        catList = await call('categories:list');
        categories = catList;
        renderTable();
        if (typeof onCategoryChange === 'function') onCategoryChange();
      } catch (err) {
        toast(err.message, 1);
      }
    }
  };
}

/* ==========================================================================
   VIEW 3: INVENTORY (ITEMS & CATEGORIES)
   ========================================================================== */
async function vItems() {
  [items, categories] = await Promise.all([call('items:list'), call('categories:list')]);
  let selectedCategoryFilter = 'All';

  $('#view').innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; flex-wrap:wrap; gap:12px;">
      <div>
        <h2 style="margin:0; font-size:22px; font-weight:800;">${t('items')}</h2>
        <span class="muted small">${items.length} products listed · ${categories.length} categories</span>
      </div>
      <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
        <input id="s" placeholder="${t('searchItems')}" style="width:230px;">
        <button class="btn btn-ghost" id="btnManageCats" style="font-weight:700; display:flex; align-items:center; gap:6px;">
          <span>🏷️ Manage Categories (${categories.length})</span>
        </button>
        <button class="btn btn-ghost" id="btnBarcodeLabels" style="font-weight:700; display:flex; align-items:center; gap:6px;">
          <span>🔖 Barcode Labels</span>
        </button>
        <button class="btn btn-primary" id="add">${t('addItem')}</button>
      </div>
    </div>

    <!-- Category Filter Chips Bar -->
    <div id="itemCatFilters" class="category-chips" style="margin-bottom:14px; overflow-x:auto; padding-bottom:4px; display:flex; flex-wrap:wrap; gap:8px;"></div>

    <div class="table-card" id="tbl"></div>
  `;

  const drawCatFilters = () => {
    const counts = {};
    items.forEach(i => {
      const c = i.Category || 'Uncategorized';
      counts[c] = (counts[c] || 0) + 1;
    });

    const registeredNames = categories.map(c => c.Name);
    const allUniqueCats = ['All', ...new Set([...registeredNames, ...Object.keys(counts)])];

    $('#itemCatFilters').innerHTML = `
      ${allUniqueCats.map(c => {
        const cnt = c === 'All' ? items.length : (counts[c] || 0);
        return `
          <button type="button" class="cat-chip ${c === selectedCategoryFilter ? 'on' : ''}" data-cat="${esc(c)}">
            ${c === 'All' ? 'All Products' : esc(c)}
            <span style="font-size:10.5px; opacity:0.85; margin-left:3px;">(${cnt})</span>
          </button>
        `;
      }).join('')}
      <button type="button" class="cat-chip" id="chipAddNewCat" style="border:1.5px dashed var(--brand); color:var(--brand); font-weight:700; background:rgba(99,102,241,0.06);">
        + New Category
      </button>
    `;
  };

  const draw = () => {
    const q = $('#s').value.toLowerCase();
    const rows = items.filter(i => {
      const matchesCat = selectedCategoryFilter === 'All' || i.Category === selectedCategoryFilter;
      const matchesQ = (i.Name + ' ' + (i.Category || '') + ' ' + (i.Barcode || '')).toLowerCase().includes(q);
      return matchesCat && matchesQ;
    });
    $('#tbl').innerHTML = `
      <table>
        <thead>
          <tr>
            <th>${t('name')}</th>
            <th>${t('category')}</th>
            <th>${t('price')}</th>
            <th>${t('stock')}</th>
            <th>${t('barcode')}</th>
            <th style="text-align:right;">Actions</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map(i => `
            <tr>
              <td>
                <div style="display:flex; align-items:center; gap:12px;">
                  ${i.ImageUrl ? `
                    <img src="${esc(i.ImageUrl)}" 
                         class="table-food-thumb" 
                         alt="${esc(i.Name)}" 
                         loading="lazy" 
                         onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                    <div class="table-prod-thumb hide" style="background:hsl(${hue(i.Category)}, 70%, 93%); color:hsl(${hue(i.Category)}, 80%, 35%);">
                      <span>${esc((i.Name || 'P').slice(0, 2).toUpperCase())}</span>
                    </div>
                  ` : (currentShopType === 'restaurant' ? `
                    <img src="assets/food/chicken-fried-rice.jpg" 
                         class="table-food-thumb" 
                         alt="${esc(i.Name)}" 
                         loading="lazy" 
                         onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                    <div class="table-prod-thumb hide" style="background:hsl(${hue(i.Category)}, 70%, 93%); color:hsl(${hue(i.Category)}, 80%, 35%);">
                      <span>${esc((i.Name || 'P').slice(0, 2).toUpperCase())}</span>
                    </div>
                  ` : `
                    <div class="table-prod-thumb" style="background:hsl(${hue(i.Category)}, 70%, 93%); color:hsl(${hue(i.Category)}, 80%, 35%);">
                      <span>${esc((i.Name || 'P').slice(0, 2).toUpperCase())}</span>
                    </div>
                  `)}
                  <div>
                    <b>${esc(i.Name)}</b>
                    ${i.IsKOT ? `<span class="pill warn" style="font-size:10px; padding:1px 6px; font-weight:800; margin-left:4px;">🍳 KOT</span>` : ''}
                    ${i.IsLoose ? `<span class="pill" style="font-size:10px; padding:1px 6px; background:rgba(99,102,241,0.12); color:var(--brand); font-weight:700; margin-left:4px;">Loose (${esc(i.Unit || 'kg')})</span>` : ''}
                    ${!i.IsKOT && Array.isArray(i.batches) && new Set(i.batches.map(b => +b.SellingPrice)).size > 1 ? `<span class="pill info" style="font-size:10px; padding:1px 6px; font-weight:800; margin-left:4px;">🏷️ ${new Set(i.batches.map(b => +b.SellingPrice)).size} Prices</span>` : ''}
                    ${i.ImageUrl ? `<small style="display:block; color:#10b981; font-size:10px; font-weight:700;">✓ Photo Set</small>` : ''}
                  </div>
                </div>
              </td>
              <td><span class="pill info">${esc(i.Category)}</span></td>
              <td>
                <b>${fmt(i.Price)}</b> <small class="muted" style="font-size:11px;">/ ${esc(i.Unit || 'pcs')}</small>
                ${+(i.CostPrice || 0) > 0 ? `<div class="muted" style="font-size:10.5px;">Cost: ${fmt(i.CostPrice)}</div>` : ''}
              </td>
              <td>${i.IsKOT ? `<span class="pill warn" style="font-weight:800;">🍳 Made to Order</span>` : `<span class="pill ${i.Stock <= 5 ? 'no' : 'ok'}">${Number.isInteger(+i.Stock) ? i.Stock : (+i.Stock).toFixed(3)} ${esc(i.Unit || 'pcs')}</span>`}</td>
              <td><code class="muted">${esc(i.Barcode || '—')}</code></td>
              <td style="text-align:right;">
                <button class="btn btn-sm btn-ghost" data-a="barcode" data-id="${i.Id}" title="Generate Barcode Sticker">🏷️ Label</button>
                <button class="btn btn-sm btn-ghost" data-a="e" data-id="${i.Id}">${t('edit')}</button>
                <button class="btn btn-sm btn-danger" data-a="d" data-id="${i.Id}">${t('del')}</button>
              </td>
            </tr>
          `).join('') || `<tr><td colspan="6" class="muted" style="text-align:center; padding:30px;">${t('noData')}</td></tr>`}
        </tbody>
      </table>
    `;
  };

  drawCatFilters();
  draw();
  $('#s').oninput = draw;
  $('#add').onclick = () => itemForm();
  $('#btnManageCats').onclick = () => openCategoryManagerModal(() => vItems());
  $('#btnBarcodeLabels').onclick = () => showBarcodeGeneratorModal(null);
  $('#itemCatFilters').onclick = e => {
    if (e.target.closest('#chipAddNewCat')) {
      return openCategoryManagerModal(() => vItems());
    }
    const b = e.target.closest('button[data-cat]');
    if (b) {
      selectedCategoryFilter = b.dataset.cat;
      drawCatFilters();
      draw();
    }
  };
  $('#tbl').onclick = async e => {
    const b = e.target.closest('button');
    if (!b) return;
    const id = +b.dataset.id;
    if (b.dataset.a === 'barcode') {
      const it = items.find(i => i.Id === id);
      if (it) showBarcodeGeneratorModal(it);
      return;
    }
    if (b.dataset.a === 'e') itemForm(items.find(i => i.Id === id));
    if (b.dataset.a === 'd' && confirm(t('confirmDel'))) {
      try {
        await call('items:delete', { id });
        toast(t('deleted'));
        vItems();
      } catch (x) {
        toast(x.message, 1);
      }
    }
  };
}

const itemForm = (it = {}) => {
  const isRestaurant = currentShopType === 'restaurant';
  const registeredCatNames = (categories || []).map(c => c.Name);
  const templateCats = currentShopProfile?.categories || [];
  const catNames = [...new Set([...registeredCatNames, ...items.map(i => i.Category).filter(Boolean), ...templateCats])];
  let currentImageUrl = it.ImageUrl || '';
  const namePlaceholder = currentShopProfile?.itemNamePlaceholder || (isRestaurant ? 'e.g. Paratha, Chicken Kottu, Milk Tea' : 'e.g. Product Name, Brand, Size');
  const catPlaceholder = (catNames[0] && catNames[1]) ? `e.g. ${catNames[0]}, ${catNames[1]}` : 'e.g. Category Name';

  const isFoodMode = ['restaurant', 'bakery'].includes(currentShopType) || Boolean(it.IsKOT);
  const initIsKot = it.Id ? Boolean(it.IsKOT) : isFoodMode;

  const m = modal(`
    <div class="modal-header">
      <h3 class="modal-title">${it.Id ? t('editItem') : t('newItem')}</h3>
      <button class="modal-close-x" data-x>✕</button>
    </div>

    <form id="itemFormModal" class="auth-form" style="gap:12px;">
      ${isFoodMode ? `
        <!-- Restaurant / Bakery Item Mode Selector (KOT Made-to-Order vs Retail Stocked) -->
        <div style="background:var(--bg-input); border:1px solid var(--border-card); border-radius:10px; padding:10px 12px;">
          <span class="field-label" style="display:block; margin-bottom:6px; font-weight:800;">Item Preparation Type *</span>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <label style="display:flex; align-items:flex-start; gap:8px; background:var(--bg-card); border:1.5px solid ${initIsKot ? 'var(--brand)' : 'var(--border-card)'}; border-radius:8px; padding:8px 10px; cursor:pointer;">
              <input type="radio" name="itemKotType" value="kot" ${initIsKot ? 'checked' : ''} style="margin-top:3px; accent-color:var(--brand);">
              <div>
                <b style="font-size:12.5px;">🍳 Kitchen / Made-to-Order (KOT)</b>
                <small class="muted" style="display:block; font-size:10.5px;">No stock qty needed (e.g. Fried Rice, Kottu). Prints Kitchen KOT.</small>
              </div>
            </label>
            <label style="display:flex; align-items:flex-start; gap:8px; background:var(--bg-card); border:1.5px solid ${!initIsKot ? 'var(--brand)' : 'var(--border-card)'}; border-radius:8px; padding:8px 10px; cursor:pointer;">
              <input type="radio" name="itemKotType" value="retail" ${!initIsKot ? 'checked' : ''} style="margin-top:3px; accent-color:var(--brand);">
              <div>
                <b style="font-size:12.5px;">🛍️ Retail / Stocked Item</b>
                <small class="muted" style="display:block; font-size:10.5px;">Tracks stock quantity (e.g. Drinks, Bottles). No KOT.</small>
              </div>
            </label>
          </div>
        </div>
      ` : ''}

      <label class="field-wrap">
        <span class="field-label">${t('name')} *</span>
        <input id="formItemName" value="${esc(it.Name || '')}" placeholder="${esc(namePlaceholder)}" required autofocus autocomplete="off">
        ${isRestaurant 
          ? `<small class="muted" style="font-size:11px;">Typing will automatically detect matching food & beverage photos</small>`
          : `<small class="muted" style="font-size:11px;">Enter product name, category, and pricing (${esc(currentShopProfile?.name || 'Retail')})</small>`}
      </label>

      <!-- Auto-Matched Image Live Preview Box -->
      <div id="imagePreviewContainer" class="auto-match-preview-card ${currentImageUrl ? '' : 'hide'}">
        <img id="formPreviewImg" src="${esc(currentImageUrl || (isRestaurant ? 'assets/food/chicken-fried-rice.jpg' : ''))}" class="auto-match-img" onerror="this.src=''; this.parentElement.classList.add('hide');">
        <div style="flex:1;">
          <span class="auto-match-badge" id="previewBadgeText">✓ ${isRestaurant ? 'Offline Local Photo' : 'Product Photo'}</span>
          <b id="previewFoodTitle" style="display:block; font-size:13px; margin:2px 0;">${esc(it.Name || 'Product Item')}</b>
          <small class="muted" id="previewFoodSub" style="font-size:11px;">Ready to display on POS terminal</small>
        </div>
      </div>

      <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px;">
        <div class="field-wrap">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:2px;">
            <span class="field-label" style="margin:0;">${t('category')} *</span>
            <button type="button" id="btnQuickNewCat" class="btn btn-ghost btn-sm" style="font-size:11px; padding:1px 6px; color:var(--brand); font-weight:800; height:auto;">
              + New Category
            </button>
          </div>
          <input id="formItemCategory" list="catDatalist" value="${esc(it.Category || '')}" placeholder="${esc(catPlaceholder)}" required>
          <datalist id="catDatalist">
            ${catNames.map(c => `<option value="${esc(c)}">`).join('')}
          </datalist>
        </div>

        <label class="field-wrap">
          <span class="field-label">Cost Price (Buying LKR)</span>
          <input id="formItemCostPrice" type="number" min="0" step="0.01" value="${it.CostPrice != null ? it.CostPrice : ''}" placeholder="0.00">
        </label>

        <label class="field-wrap">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span class="field-label">Selling Price (LKR) *</span>
            <small id="formMarginBadge" style="font-size:10.5px; font-weight:800; color:#10b981;"></small>
          </div>
          <input id="formItemPrice" type="number" min="0" step="0.01" value="${it.Price != null ? it.Price : ''}" placeholder="0.00" required>
        </label>

        <label class="field-wrap" id="formStockWrap" style="${initIsKot ? 'display:none;' : ''}">
          <span class="field-label">${t('stockQty')} *</span>
          <input id="formItemStock" type="number" min="0" step="0.001" value="${it.Stock != null ? it.Stock : 50}" placeholder="0" ${initIsKot ? '' : 'required'}>
        </label>
        <div class="field-wrap" id="formKotStockNote" style="${initIsKot ? '' : 'display:none;'} justify-content:center; background:rgba(245,158,11,0.08); border:1px dashed rgba(245,158,11,0.4); border-radius:10px; padding:8px 12px;">
          <span style="font-size:12px; font-weight:800; color:#d97706;">∞ Made to Order (KOT)</span>
          <small class="muted" style="font-size:10.5px;">Prepared per order — no stock qty needed.</small>
        </div>

        <label class="field-wrap">
          <span class="field-label">Unit of Measure *</span>
          <select id="formItemUnit" class="form-select" style="padding:9px 10px; border-radius:10px; border:1px solid var(--border-card); font-weight:700;">
            <option value="pcs" ${(!it.Unit || it.Unit === 'pcs') ? 'selected' : ''}>pcs (Pieces / Count)</option>
            <option value="kg" ${it.Unit === 'kg' ? 'selected' : ''}>kg (Kilograms)</option>
            <option value="g" ${it.Unit === 'g' ? 'selected' : ''}>g (Grams)</option>
            <option value="m" ${it.Unit === 'm' ? 'selected' : ''}>m (Meters)</option>
            <option value="L" ${it.Unit === 'L' ? 'selected' : ''}>L (Liters)</option>
            <option value="ml" ${it.Unit === 'ml' ? 'selected' : ''}>ml (Milliliters)</option>
            <option value="pkt" ${it.Unit === 'pkt' ? 'selected' : ''}>pkt (Packets)</option>
            <option value="box" ${it.Unit === 'box' ? 'selected' : ''}>box (Boxes)</option>
            <option value="bottle" ${it.Unit === 'bottle' ? 'selected' : ''}>bottle (Bottles)</option>
            <option value="can" ${it.Unit === 'can' ? 'selected' : ''}>can (Cans)</option>
            <option value="bag" ${it.Unit === 'bag' ? 'selected' : ''}>bag (Bags)</option>
          </select>
        </label>

        <label class="field-wrap">
          <span class="field-label">${t('barcode')}</span>
          <input id="formItemBarcode" value="${esc(it.Barcode || '')}" placeholder="Optional barcode / SKU">
        </label>
      </div>

      <!-- Multi-Batch / Multi-Price Stock Management (Retail Items) -->
      <div id="formBatchesBox" style="display:${initIsKot ? 'none' : 'flex'}; flex-direction:column; gap:8px; background:var(--bg-input); border:1px solid var(--border-card); border-radius:10px; padding:12px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <div>
            <b style="font-size:13px;">📦 Stock Batches &amp; Different Selling Prices</b>
            <small class="muted" style="display:block; font-size:11px;">Add multiple stock lots with different buying costs or selling prices for this same product.</small>
          </div>
          <button type="button" class="btn btn-sm btn-outline" id="btnAddItemBatch">+ Add Price Batch</button>
        </div>
        <div style="overflow-x:auto; max-height:170px; border:1px solid var(--border-card); border-radius:8px; background:var(--bg-card);">
          <table style="width:100%; font-size:12px; border-collapse:collapse;">
            <thead>
              <tr style="background:var(--bg-input); text-align:left;">
                <th style="padding:6px 8px;">Batch #</th>
                <th style="padding:6px 8px; width:85px;">Qty</th>
                <th style="padding:6px 8px; width:100px;">Cost (LKR)</th>
                <th style="padding:6px 8px; width:105px;">Selling (LKR)</th>
                <th style="padding:6px 8px; width:125px;">Expiry</th>
                <th style="padding:6px 6px; width:30px;"></th>
              </tr>
            </thead>
            <tbody id="formBatchesTbody"></tbody>
          </table>
        </div>
      </div>

      <!-- Loose Item Option Box -->
      <div style="background:var(--bg-subtle, #f8fafc); border:1px solid var(--border); border-radius:10px; padding:10px 14px; margin-top:2px;">
        <label style="display:flex; align-items:center; gap:10px; cursor:pointer; margin:0;">
          <input type="checkbox" id="formItemIsLoose" ${Boolean(it.IsLoose || (it.Unit && ['kg', 'g', 'm', 'l', 'ml'].includes(it.Unit.toLowerCase()))) ? 'checked' : ''} style="width:18px; height:18px; accent-color:var(--brand); cursor:pointer;">
          <div>
            <b style="font-size:13px; color:var(--text-main);">Loose / Fractional Selling Item</b>
            <small class="muted" style="display:block; font-size:11px;">Enable for products sold by weight, length, or volume (e.g. rice, sugar, cement, nails, wire, oil, loose pet food). Cashiers can enter decimal quantities or select presets at POS.</small>
          </div>
        </label>
      </div>

      <!-- Advanced / Custom Image URL Field -->
      <details style="font-size:12px; margin-top:2px;">
        <summary style="cursor:pointer; color:var(--brand); font-weight:700;">Custom Image URL (Optional override)</summary>
        <div style="margin-top:8px;">
          <input id="formItemImageUrl" value="${esc(currentImageUrl)}" placeholder="Paste custom web image URL (https://…)" style="font-size:12px;">
        </div>
      </details>

      <div class="modal-actions" style="margin-top:10px;">
        <button type="button" class="btn btn-ghost" data-x>${t('cancel')}</button>
        <button type="submit" class="btn btn-primary">${t('save')}</button>
      </div>
    </form>
  `, true);

  const nameInput = m.querySelector('#formItemName');
  const catInput = m.querySelector('#formItemCategory');
  const imgInput = m.querySelector('#formItemImageUrl');
  const previewBox = m.querySelector('#imagePreviewContainer');
  const previewImg = m.querySelector('#formPreviewImg');
  const previewTitle = m.querySelector('#previewFoodTitle');
  const previewBadge = m.querySelector('#previewBadgeText');

  const onNameChange = () => {
    const val = nameInput.value.trim();
    if (!val) {
      if (!imgInput.value.trim()) previewBox.classList.add('hide');
      return;
    }

    if (isRestaurant && typeof matchFoodCatalogItem === 'function') {
      const match = matchFoodCatalogItem(val, 'restaurant');
      if (match) {
        currentImageUrl = match.imageUrl;
        imgInput.value = match.imageUrl;
        previewImg.src = match.imageUrl;
        previewTitle.textContent = match.name;
        previewBadge.textContent = '✓ Auto-Matched Photo';
        previewBox.classList.remove('hide');
        if (!catInput.value.trim()) {
          catInput.value = match.category;
        }
        return;
      }
    }

    if (imgInput.value.trim()) {
      previewBox.classList.remove('hide');
      previewImg.src = imgInput.value.trim();
      previewTitle.textContent = val;
      previewBadge.textContent = 'Custom Photo';
    } else {
      previewBox.classList.add('hide');
    }
  };

  nameInput.oninput = onNameChange;

  imgInput.oninput = () => {
    const url = imgInput.value.trim();
    if (url) {
      currentImageUrl = url;
      previewImg.src = url;
      previewTitle.textContent = nameInput.value.trim() || 'Custom Food';
      previewBadge.textContent = 'Custom Photo URL';
      previewBox.classList.remove('hide');
    } else {
      currentImageUrl = '';
      previewBox.classList.add('hide');
    }
  };

  const btnQuickNewCat = m.querySelector('#btnQuickNewCat');
  if (btnQuickNewCat) {
    btnQuickNewCat.onclick = async () => {
      const newName = prompt('Enter new category name:');
      if (newName && newName.trim()) {
        const clean = newName.trim();
        try {
          await call('categories:save', { name: clean });
          toast(`Category "${clean}" added!`);
          catInput.value = clean;
          categories = await call('categories:list');
          const datalist = m.querySelector('#catDatalist');
          if (datalist) {
            const updated = [...new Set([...categories.map(c => c.Name), ...catNames, clean])];
            datalist.innerHTML = updated.map(c => `<option value="${esc(c)}">`).join('');
          }
        } catch (err) {
          toast(err.message, 1);
        }
      }
    };
  }

  const unitSelect = m.querySelector('#formItemUnit');
  const looseCheck = m.querySelector('#formItemIsLoose');
  if (unitSelect && looseCheck) {
    unitSelect.onchange = () => {
      const u = unitSelect.value.toLowerCase();
      if (['kg', 'g', 'm', 'l', 'ml'].includes(u)) {
        looseCheck.checked = true;
      }
    };
  }

  const costInp = m.querySelector('#formItemCostPrice');
  const priceInp = m.querySelector('#formItemPrice');
  const marginBadge = m.querySelector('#formMarginBadge');
  const updateMargin = () => {
    const c = parseFloat(costInp?.value) || 0;
    const p = parseFloat(priceInp?.value) || 0;
    if (!marginBadge) return;
    if (p > 0 && c > 0) {
      const diff = p - c;
      const pct = Math.round((diff / c) * 100);
      marginBadge.style.color = diff >= 0 ? '#10b981' : '#ef4444';
      marginBadge.textContent = `${diff >= 0 ? '+' : ''}LKR ${diff.toFixed(0)} (${pct}%)`;
    } else {
      marginBadge.textContent = '';
    }
  };
  if (costInp) costInp.oninput = updateMargin;
  if (priceInp) priceInp.oninput = updateMargin;
  updateMargin();

  // Multi-Batch state inside itemForm
  let formBatches = Array.isArray(it.batches) && it.batches.length
    ? it.batches.map(b => ({
        id: b.Id,
        batchNo: b.BatchNo || 'OPENING',
        qty: +b.Qty || 0,
        costPrice: +b.CostPrice || 0,
        sellingPrice: +b.SellingPrice || 0,
        expiryDate: b.ExpiryDate || ''
      }))
    : [];

  const batchesBox = m.querySelector('#formBatchesBox');
  const batchesTbody = m.querySelector('#formBatchesTbody');
  const stockWrap = m.querySelector('#formStockWrap');
  const stockInp = m.querySelector('#formItemStock');
  const kotNoteEl = m.querySelector('#formKotStockNote');

  const renderFormBatches = () => {
    if (!batchesTbody) return;
    if (!formBatches.length) {
      batchesTbody.innerHTML = `<tr><td colspan="6" class="muted" style="text-align:center; padding:12px; font-size:11.5px;">Single default price mode (uses Stock Qty above). Click "+ Add Price Batch" to add multiple prices.</td></tr>`;
      return;
    }
    batchesTbody.innerHTML = formBatches.map((b, i) => `
      <tr style="border-bottom:1px solid var(--border-card);">
        <td style="padding:5px 6px;"><input type="text" value="${esc(b.batchNo)}" data-bidx="${i}" data-bf="batchNo" style="padding:4px 6px; width:100%; font-size:12px;"></td>
        <td style="padding:5px 6px;"><input type="number" min="0" step="0.001" value="${b.qty}" data-bidx="${i}" data-bf="qty" style="padding:4px 6px; width:100%; font-size:12px; text-align:center; font-weight:700;"></td>
        <td style="padding:5px 6px;"><input type="number" min="0" step="0.01" value="${b.costPrice}" data-bidx="${i}" data-bf="costPrice" style="padding:4px 6px; width:100%; font-size:12px;"></td>
        <td style="padding:5px 6px;"><input type="number" min="0" step="0.01" value="${b.sellingPrice}" data-bidx="${i}" data-bf="sellingPrice" style="padding:4px 6px; width:100%; font-size:12px; font-weight:800; color:var(--brand);"></td>
        <td style="padding:5px 6px;"><input type="date" value="${esc(b.expiryDate)}" data-bidx="${i}" data-bf="expiryDate" style="padding:4px 6px; width:100%; font-size:11.5px;"></td>
        <td style="padding:5px 4px; text-align:center;"><button type="button" class="btn-ghost" data-bdel="${i}" style="color:var(--bad); border:0; cursor:pointer;">✕</button></td>
      </tr>
    `).join('');
    if (stockInp) {
      stockInp.value = Math.round(formBatches.reduce((s, b) => s + (+b.qty || 0), 0) * 1000) / 1000;
    }
  };
  renderFormBatches();

  const btnAddBatch = m.querySelector('#btnAddItemBatch');
  if (btnAddBatch) {
    btnAddBatch.onclick = () => {
      if (!formBatches.length && (+stockInp.value || 0) > 0) {
        formBatches.push({
          batchNo: 'BATCH-1',
          qty: +stockInp.value || 0,
          costPrice: parseFloat(costInp?.value) || 0,
          sellingPrice: parseFloat(priceInp?.value) || 0,
          expiryDate: ''
        });
      }
      formBatches.push({
        batchNo: `BATCH-${formBatches.length + 1}`,
        qty: 10,
        costPrice: parseFloat(costInp?.value) || 0,
        sellingPrice: parseFloat(priceInp?.value) || 0,
        expiryDate: ''
      });
      renderFormBatches();
    };
  }
  if (batchesTbody) {
    batchesTbody.oninput = e => {
      const { bidx, bf } = e.target.dataset;
      if (bidx != null && bf && formBatches[bidx]) {
        formBatches[bidx][bf] = e.target.value;
        if (bf === 'qty' && stockInp) {
          stockInp.value = Math.round(formBatches.reduce((s, b) => s + (+b.qty || 0), 0) * 1000) / 1000;
        }
      }
    };
    batchesTbody.onclick = e => {
      const del = e.target.closest('[data-bdel]');
      if (del) {
        formBatches.splice(+del.dataset.bdel, 1);
        renderFormBatches();
      }
    };
  }

  m.querySelectorAll('input[name="itemKotType"]').forEach(radio => {
    radio.onchange = () => {
      const isKot = radio.value === 'kot' && radio.checked;
      if (stockWrap) stockWrap.style.display = isKot ? 'none' : '';
      if (kotNoteEl) kotNoteEl.style.display = isKot ? '' : 'none';
      if (batchesBox) batchesBox.style.display = isKot ? 'none' : 'flex';
      if (stockInp) {
        if (isKot) stockInp.removeAttribute('required');
        else stockInp.setAttribute('required', 'required');
      }
    };
  });

  m.querySelectorAll('[data-x]').forEach(el => el.onclick = m.close);

  m.querySelector('#itemFormModal').onsubmit = async e => {
    e.preventDefault();
    const name = nameInput.value.trim();
    const category = catInput.value.trim();
    const costPrice = parseFloat(costInp?.value) || 0;
    const price = parseFloat(priceInp?.value) || 0;
    const kotRadio = m.querySelector('input[name="itemKotType"]:checked');
    const isKot = kotRadio ? kotRadio.value === 'kot' : Boolean(it.IsKOT);
    const stock = isKot ? 0 : Math.round((parseFloat(stockInp.value) || 0) * 1000) / 1000;
    const barcode = m.querySelector('#formItemBarcode').value.trim();
    const imageUrl = imgInput.value.trim() || currentImageUrl || null;
    const unit = unitSelect ? unitSelect.value : 'pcs';
    const isLoose = looseCheck ? looseCheck.checked : false;

    try {
      await call('items:save', {
        id: it.Id,
        name,
        category,
        price,
        costPrice,
        stock,
        barcode,
        imageUrl,
        unit,
        isLoose,
        isKot,
        batches: (!isKot && formBatches.length) ? formBatches : null
      });
      m.close();
      toast(t('saved'));
      vItems();
    } catch (err) {
      toast(err.message, 1);
    }
  };
};

