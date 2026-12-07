/* ==========================================================================
   VIEW: SEASONAL & ITEM/CATEGORY DISCOUNTS (PROMOTIONS ENGINE)
   ========================================================================== */
const SEASON_PRESETS = [
  { key: 'Christmas', icon: '🎄', label: 'Christmas Sale', defaultName: 'Christmas Seasonal Sale' },
  { key: 'Sinhala Awurudu', icon: '🌞', label: 'Sinhala & Tamil New Year', defaultName: 'Sinhala & Tamil Awurudu Sale' },
  { key: 'Vesak', icon: '🏮', label: 'Vesak Promotion', defaultName: 'Vesak Festival Offer' },
  { key: 'Deepavali', icon: '🪔', label: 'Deepavali Special', defaultName: 'Deepavali Celebration Offer' },
  { key: 'Ramadan / Eid', icon: '🌙', label: 'Ramadan / Eid Sale', defaultName: 'Eid Mubarak Special' },
  { key: 'Black Friday', icon: '⚡', label: 'Flash / Weekend Sale', defaultName: 'Weekend Flash Discount' },
  { key: 'Clearance', icon: '🏷️', label: 'Stock Clearance', defaultName: 'Clearance Discount' },
  { key: 'Custom', icon: '✨', label: 'Custom Campaign', defaultName: '' }
];

function getDiscountStatusInfo(d) {
  const now = Date.now();
  const vf = d.ValidFrom ? new Date(d.ValidFrom).getTime() : null;
  const vt = d.ValidTo ? new Date(d.ValidTo).getTime() : null;

  if (!d.Active) return { key: 'paused', label: 'Paused (OFF)', pillClass: 'no', icon: '⏸️' };
  if (vf && now < vf) return { key: 'scheduled', label: 'Scheduled', pillClass: 'info', icon: '🕒' };
  if (vt && now > vt) return { key: 'expired', label: 'Expired', pillClass: 'warn', icon: '⌛' };
  return { key: 'active', label: 'Active Now', pillClass: 'ok', icon: '●' };
}

function toLocalDatetimeInputVal(dt) {
  if (!dt) return '';
  const d = new Date(dt);
  if (isNaN(d.getTime())) return '';
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

async function showDiscountModal(existing = null, presetKey = null, onComplete = null) {
  const [allItems, allCats] = await Promise.all([
    call('items:list').catch(() => []),
    call('categories:list').catch(() => [])
  ]);

  const templateCats = currentShopProfile?.categories || [];
  const categoryList = [...new Set([
    ...(allCats || []).map(c => c.Name),
    ...allItems.map(i => i.Category).filter(Boolean),
    ...templateCats
  ])].sort();

  const preset = presetKey ? SEASON_PRESETS.find(p => p.key === presetKey) : null;
  const isEdit = Boolean(existing && existing.Id);

  const initName = isEdit ? existing.Name : (preset?.defaultName || '');
  const initSeason = isEdit ? (existing.SeasonTag || 'Custom') : (preset?.key || 'Custom');
  const initScope = isEdit ? (existing.Scope || 'Item') : 'Item';
  const initType = isEdit ? (existing.DiscountType || 'Percent') : 'Percent';
  const initVal = isEdit ? existing.DiscountValue : 10;
  const initActive = isEdit ? Boolean(existing.Active) : true;
  const initFrom = isEdit ? toLocalDatetimeInputVal(existing.ValidFrom) : '';
  const initTo = isEdit ? toLocalDatetimeInputVal(existing.ValidTo) : '';
  const initNotes = isEdit ? (existing.Notes || '') : '';

  const selectedItemIds = new Set(isEdit && initScope === 'Item' ? (existing.targets || []).map(Number) : []);
  const selectedCats = new Set(isEdit && initScope === 'Category' ? (existing.targets || []).map(String) : []);

  const m = modal(`
    <div class="modal-header">
      <div style="display:flex; align-items:center; gap:8px;">
        <span style="font-size:22px;">🏷️</span>
        <div>
          <h3 class="modal-title" style="margin:0;">${isEdit ? 'Edit Discount Campaign' : 'Create New Discount / Seasonal Offer'}</h3>
          <small class="muted">Apply discounts item-by-item, by category, or storewide with optional schedule</small>
        </div>
      </div>
      <button class="modal-close-x" data-x>✕</button>
    </div>

    <form id="discountForm" style="max-height:76vh; overflow-y:auto; padding-right:4px; display:flex; flex-direction:column; gap:14px;">
      <!-- Row 1: Name & Season -->
      <div style="display:grid; grid-template-columns:1.5fr 1fr; gap:12px;">
        <label class="field-wrap">
          <span class="field-label">Campaign / Discount Name *</span>
          <input id="discName" type="text" value="${esc(initName)}" placeholder="e.g. Sinhala Awurudu 15% Off" required autofocus>
        </label>
        <label class="field-wrap">
          <span class="field-label">Season / Occasion Tag</span>
          <select id="discSeason">
            ${SEASON_PRESETS.map(p => `<option value="${esc(p.key)}" ${initSeason === p.key ? 'selected' : ''}>${p.icon} ${esc(p.label)}</option>`).join('')}
          </select>
        </label>
      </div>

      <!-- Row 2: Discount Type, Value & Status -->
      <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:12px;">
        <label class="field-wrap">
          <span class="field-label">Discount Type *</span>
          <select id="discType">
            <option value="Percent" ${initType === 'Percent' ? 'selected' : ''}>Percentage (% OFF)</option>
            <option value="Fixed" ${initType === 'Fixed' ? 'selected' : ''}>Fixed Amount (LKR OFF)</option>
          </select>
        </label>
        <label class="field-wrap">
          <span class="field-label" id="discValLabel">${initType === 'Percent' ? 'Discount % (1 - 100) *' : 'Discount Amount (LKR) *'}</span>
          <input id="discValue" type="number" min="0.01" step="0.01" max="${initType === 'Percent' ? '100' : '999999'}" value="${initVal}" required style="font-weight:800; font-size:15px;">
        </label>
        <div class="field-wrap" style="justify-content:flex-end;">
          <span class="field-label">Status</span>
          <label style="display:flex; align-items:center; gap:8px; background:var(--bg-input); border:1px solid var(--border-card); border-radius:8px; padding:8px 12px; cursor:pointer;">
            <input id="discActive" type="checkbox" ${initActive ? 'checked' : ''} style="width:16px; height:16px; accent-color:var(--brand);">
            <span style="font-weight:700; font-size:13px;">Active (ON)</span>
          </label>
        </div>
      </div>

      <!-- Row 3: Scope Selector -->
      <div style="background:var(--bg-input); border:1px solid var(--border-card); border-radius:12px; padding:14px;">
        <span class="field-label" style="display:block; margin-bottom:8px; font-weight:800;">Apply Discount To: *</span>
        <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:12px;">
          <button type="button" class="btn btn-sm ${initScope === 'Item' ? 'btn-primary' : 'btn-outline'} scope-tab-btn" data-scope="Item">📦 Specific Item(s) (Item-by-Item)</button>
          <button type="button" class="btn btn-sm ${initScope === 'Category' ? 'btn-primary' : 'btn-outline'} scope-tab-btn" data-scope="Category">📂 Category(ies)</button>
          <button type="button" class="btn btn-sm ${initScope === 'All' ? 'btn-primary' : 'btn-outline'} scope-tab-btn" data-scope="All">🏪 Storewide (All Items)</button>
        </div>

        <!-- Item Picker Panel -->
        <div id="scopeItemPanel" style="display:${initScope === 'Item' ? 'block' : 'none'};">
          <div style="display:flex; gap:8px; margin-bottom:8px; align-items:center;">
            <input id="discItemSearch" type="text" placeholder="Search items by name, category or barcode..." style="flex:1; padding:7px 10px; font-size:12.5px;">
            <button type="button" class="btn btn-sm btn-ghost" id="btnDiscItemsAll">Select Visible</button>
            <button type="button" class="btn btn-sm btn-ghost" id="btnDiscItemsClear">Clear</button>
          </div>
          <div id="discItemList" style="max-height:190px; overflow-y:auto; background:var(--bg-card); border:1px solid var(--border-card); border-radius:8px; padding:6px;"></div>
          <div class="muted small" id="discItemCount" style="margin-top:6px; font-weight:700;"></div>
        </div>

        <!-- Category Picker Panel -->
        <div id="scopeCatPanel" style="display:${initScope === 'Category' ? 'block' : 'none'};">
          <div style="display:flex; gap:8px; margin-bottom:8px; justify-content:space-between; align-items:center;">
            <span class="muted small">Select one or more categories to apply this discount to all items inside them:</span>
            <div style="display:flex; gap:6px;">
              <button type="button" class="btn btn-sm btn-ghost" id="btnDiscCatsAll">Select All</button>
              <button type="button" class="btn btn-sm btn-ghost" id="btnDiscCatsClear">Clear</button>
            </div>
          </div>
          <div id="discCatList" style="max-height:170px; overflow-y:auto; display:grid; grid-template-columns:repeat(auto-fill, minmax(170px, 1fr)); gap:8px;">
            ${categoryList.map(c => `
              <label style="display:flex; align-items:center; gap:8px; background:var(--bg-card); border:1px solid var(--border-card); border-radius:8px; padding:8px 10px; cursor:pointer; font-size:12.5px;">
                <input type="checkbox" class="disc-cat-chk" value="${esc(c)}" ${selectedCats.has(c) ? 'checked' : ''} style="accent-color:var(--brand);">
                <span style="font-weight:700;">${esc(c)}</span>
              </label>
            `).join('')}
          </div>
        </div>

        <!-- Storewide Panel -->
        <div id="scopeAllPanel" style="display:${initScope === 'All' ? 'block' : 'none'}; font-size:13px; color:var(--text-main); padding:6px 4px;">
          ✅ This discount will automatically apply to <b>every active product</b> in your store while enabled.
        </div>
      </div>

      <!-- Row 4: Optional Time Range -->
      <div style="background:var(--bg-input); border:1px solid var(--border-card); border-radius:12px; padding:14px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; flex-wrap:wrap; gap:8px;">
          <div>
            <b style="font-size:13px;">🕒 Valid Time Range (Optional)</b>
            <div class="muted small">Leave blank to keep the discount active indefinitely until you turn it OFF.</div>
          </div>
          <div style="display:flex; gap:6px;">
            <button type="button" class="btn btn-sm btn-ghost" id="btnPresetToday">Today</button>
            <button type="button" class="btn btn-sm btn-ghost" id="btnPreset7Days">Next 7 Days</button>
            <button type="button" class="btn btn-sm btn-ghost" id="btnClearDates">Clear (Always Valid)</button>
          </div>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
          <label class="field-wrap">
            <span class="field-label">Valid From (Optional)</span>
            <input id="discValidFrom" type="datetime-local" value="${esc(initFrom)}">
          </label>
          <label class="field-wrap">
            <span class="field-label">Valid To (Optional)</span>
            <input id="discValidTo" type="datetime-local" value="${esc(initTo)}">
          </label>
        </div>
      </div>

      <label class="field-wrap">
        <span class="field-label">Notes (Optional)</span>
        <input id="discNotes" type="text" value="${esc(initNotes)}" placeholder="e.g. Applies to holiday gift packs & soft drinks">
      </label>

      <div class="modal-actions" style="margin-top:6px;">
        <button type="button" class="btn btn-ghost" data-x>Cancel</button>
        <button type="submit" class="btn btn-primary" style="font-weight:800;">💾 ${isEdit ? 'Update Discount' : 'Save & Activate Discount'}</button>
      </div>
    </form>
  `, true);

  m.querySelectorAll('[data-x]').forEach(el => el.onclick = m.close);

  let currentScope = initScope;

  // Type change handler
  const typeSel = m.querySelector('#discType');
  const valInp = m.querySelector('#discValue');
  const valLbl = m.querySelector('#discValLabel');
  typeSel.onchange = () => {
    if (typeSel.value === 'Percent') {
      valLbl.textContent = 'Discount % (1 - 100) *';
      valInp.max = '100';
    } else {
      valLbl.textContent = 'Discount Amount (LKR) *';
      valInp.max = '999999';
    }
  };

  // Scope tab switching
  m.querySelectorAll('.scope-tab-btn').forEach(btn => {
    btn.onclick = () => {
      currentScope = btn.dataset.scope;
      m.querySelectorAll('.scope-tab-btn').forEach(b => {
        b.className = `btn btn-sm ${b.dataset.scope === currentScope ? 'btn-primary' : 'btn-outline'} scope-tab-btn`;
      });
      m.querySelector('#scopeItemPanel').style.display = currentScope === 'Item' ? 'block' : 'none';
      m.querySelector('#scopeCatPanel').style.display = currentScope === 'Category' ? 'block' : 'none';
      m.querySelector('#scopeAllPanel').style.display = currentScope === 'All' ? 'block' : 'none';
    };
  });

  // Render & search items checklist
  const itemSearchInp = m.querySelector('#discItemSearch');
  const itemListEl = m.querySelector('#discItemList');
  const itemCountEl = m.querySelector('#discItemCount');

  const renderItemChecklist = () => {
    const q = (itemSearchInp.value || '').trim().toLowerCase();
    const filtered = allItems.filter(it =>
      !q ||
      it.Name.toLowerCase().includes(q) ||
      (it.Category || '').toLowerCase().includes(q) ||
      (it.Barcode || '').toLowerCase().includes(q)
    );
    itemListEl.innerHTML = filtered.slice(0, 120).map(it => `
      <label style="display:flex; justify-content:space-between; align-items:center; padding:6px 8px; border-bottom:1px solid var(--border-card); cursor:pointer; font-size:12.5px;">
        <div style="display:flex; align-items:center; gap:8px;">
          <input type="checkbox" class="disc-item-chk" value="${it.Id}" ${selectedItemIds.has(it.Id) ? 'checked' : ''} style="accent-color:var(--brand);">
          <div>
            <b>${esc(it.Name)}</b>
            <span class="muted small" style="margin-left:6px;">[${esc(it.Category || 'General')}]</span>
          </div>
        </div>
        <span style="font-family:monospace; font-weight:700;">${fmt(it.Price)}</span>
      </label>
    `).join('') || `<div class="muted small" style="text-align:center; padding:16px;">No items match "${esc(q)}"</div>`;
    itemCountEl.textContent = `${selectedItemIds.size} item(s) selected`;

    itemListEl.querySelectorAll('.disc-item-chk').forEach(chk => {
      chk.onchange = () => {
        const id = +chk.value;
        if (chk.checked) selectedItemIds.add(id);
        else selectedItemIds.delete(id);
        itemCountEl.textContent = `${selectedItemIds.size} item(s) selected`;
      };
    });
  };
  renderItemChecklist();
  itemSearchInp.oninput = renderItemChecklist;

  m.querySelector('#btnDiscItemsAll').onclick = () => {
    itemListEl.querySelectorAll('.disc-item-chk').forEach(chk => {
      chk.checked = true;
      selectedItemIds.add(+chk.value);
    });
    itemCountEl.textContent = `${selectedItemIds.size} item(s) selected`;
  };
  m.querySelector('#btnDiscItemsClear').onclick = () => {
    selectedItemIds.clear();
    renderItemChecklist();
  };

  m.querySelector('#btnDiscCatsAll').onclick = () => {
    m.querySelectorAll('.disc-cat-chk').forEach(chk => { chk.checked = true; });
  };
  m.querySelector('#btnDiscCatsClear').onclick = () => {
    m.querySelectorAll('.disc-cat-chk').forEach(chk => { chk.checked = false; });
  };

  // Date quick presets
  m.querySelector('#btnPresetToday').onclick = () => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59);
    m.querySelector('#discValidFrom').value = toLocalDatetimeInputVal(start);
    m.querySelector('#discValidTo').value = toLocalDatetimeInputVal(end);
  };
  m.querySelector('#btnPreset7Days').onclick = () => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7, 23, 59);
    m.querySelector('#discValidFrom').value = toLocalDatetimeInputVal(start);
    m.querySelector('#discValidTo').value = toLocalDatetimeInputVal(end);
  };
  m.querySelector('#btnClearDates').onclick = () => {
    m.querySelector('#discValidFrom').value = '';
    m.querySelector('#discValidTo').value = '';
  };

  // Submit form
  m.querySelector('#discountForm').onsubmit = async e => {
    e.preventDefault();
    const name = m.querySelector('#discName').value.trim();
    const seasonTag = m.querySelector('#discSeason').value;
    const discountType = typeSel.value;
    const discountValue = parseFloat(valInp.value);
    const active = m.querySelector('#discActive').checked;
    const validFrom = m.querySelector('#discValidFrom').value || null;
    const validTo = m.querySelector('#discValidTo').value || null;
    const notes = m.querySelector('#discNotes').value.trim();

    let targets = [];
    if (currentScope === 'Item') {
      targets = [...selectedItemIds];
    } else if (currentScope === 'Category') {
      targets = [...m.querySelectorAll('.disc-cat-chk:checked')].map(c => c.value);
    }

    try {
      await call('discounts:save', {
        id: isEdit ? existing.Id : null,
        name,
        seasonTag,
        scope: currentScope,
        targets,
        discountType,
        discountValue,
        validFrom,
        validTo,
        active,
        notes
      });
      m.close();
      toast(isEdit ? 'Discount campaign updated!' : 'Discount campaign created!');
      if (typeof onComplete === 'function') onComplete();
    } catch (err) {
      toast(err.message, 1);
    }
  };
}

async function vDiscounts() {
  const [discounts, allItems] = await Promise.all([
    call('discounts:list').catch(() => []),
    call('items:list').catch(() => [])
  ]);

  const itemNameMap = new Map(allItems.map(it => [Number(it.Id), it.Name]));
  let filterStatus = 'all';
  let searchQ = '';

  const counts = { active: 0, scheduled: 0, paused: 0, expired: 0 };
  discounts.forEach(d => {
    const st = getDiscountStatusInfo(d);
    if (counts[st.key] !== undefined) counts[st.key]++;
  });

  const formatTargets = d => {
    if (d.Scope === 'All') return `<span class="pill info">🏪 All Store Items</span>`;
    const list = Array.isArray(d.targets) ? d.targets : [];
    if (d.Scope === 'Category') {
      const names = list.slice(0, 3).map(c => esc(c)).join(', ');
      const extra = list.length > 3 ? ` +${list.length - 3} more` : '';
      return `<span class="pill" style="background:rgba(99,102,241,0.1); color:var(--brand);">📂 ${list.length} Cat: ${names}${extra}</span>`;
    }
    const names = list.slice(0, 2).map(id => esc(itemNameMap.get(Number(id)) || `#${id}`)).join(', ');
    const extra = list.length > 2 ? ` +${list.length - 2} more` : '';
    return `<span class="pill" style="background:rgba(16,185,129,0.1); color:#059669;">📦 ${list.length} Item(s): ${names}${extra}</span>`;
  };

  const formatValidity = d => {
    if (!d.ValidFrom && !d.ValidTo) {
      return `<span class="muted small">∞ Always Valid (No Expiry)</span>`;
    }
    const fStr = d.ValidFrom ? new Date(d.ValidFrom).toLocaleString('en-LK', { dateStyle: 'medium', timeStyle: 'short' }) : 'Now';
    const tStr = d.ValidTo ? new Date(d.ValidTo).toLocaleString('en-LK', { dateStyle: 'medium', timeStyle: 'short' }) : 'No End';
    return `<div style="font-size:11.5px; line-height:1.4;"><b>From:</b> ${esc(fStr)}<br><b>To:</b> ${esc(tStr)}</div>`;
  };

  $('#view').innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px; flex-wrap:wrap; gap:12px;">
      <div>
        <h2 style="margin:0; font-size:22px; font-weight:800; display:flex; align-items:center; gap:8px;">
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2">${ICON.discounts}</svg>
          <span>${t('discounts')}</span>
        </h2>
        <span class="muted small">${t('discountsDesc')}</span>
      </div>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <button class="btn btn-sm btn-outline btn-season-quick" data-preset="Christmas">🎄 + Christmas</button>
        <button class="btn btn-sm btn-outline btn-season-quick" data-preset="Sinhala Awurudu">🌞 + Awurudu</button>
        <button class="btn btn-sm btn-outline btn-season-quick" data-preset="Vesak">🏮 + Vesak</button>
        <button class="btn btn-sm btn-primary" id="btnNewDiscount" style="font-weight:800;">+ New Discount</button>
      </div>
    </div>

    <!-- 4 Status Summary KPI Cards -->
    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:14px; margin-bottom:20px;">
      <div class="fin-stat-card" style="border-left:5px solid #10b981; padding:16px;">
        <div class="stat-text-col">
          <span class="stat-label-title">Active Now</span>
          <span style="font-size:24px; font-weight:900; color:#10b981;">${counts.active}</span>
        </div>
        <span style="font-size:24px;">🏷️</span>
      </div>
      <div class="fin-stat-card" style="border-left:5px solid #3b82f6; padding:16px;">
        <div class="stat-text-col">
          <span class="stat-label-title">Scheduled (Upcoming)</span>
          <span style="font-size:24px; font-weight:900; color:#3b82f6;">${counts.scheduled}</span>
        </div>
        <span style="font-size:24px;">🕒</span>
      </div>
      <div class="fin-stat-card" style="border-left:5px solid #ef4444; padding:16px;">
        <div class="stat-text-col">
          <span class="stat-label-title">Paused (Turned OFF)</span>
          <span style="font-size:24px; font-weight:900; color:#ef4444;">${counts.paused}</span>
        </div>
        <span style="font-size:24px;">⏸️</span>
      </div>
      <div class="fin-stat-card" style="border-left:5px solid #f59e0b; padding:16px;">
        <div class="stat-text-col">
          <span class="stat-label-title">Expired</span>
          <span style="font-size:24px; font-weight:900; color:#f59e0b;">${counts.expired}</span>
        </div>
        <span style="font-size:24px;">⌛</span>
      </div>
    </div>

    <!-- Filter & Search Bar -->
    <div class="table-card">
      <div style="padding:14px 18px; border-bottom:1px solid var(--border-card); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
        <div style="display:flex; gap:6px; flex-wrap:wrap;" id="discFilterTabs">
          <button class="btn btn-sm btn-primary disc-filter-btn" data-f="all">All (${discounts.length})</button>
          <button class="btn btn-sm btn-ghost disc-filter-btn" data-f="active">● Active (${counts.active})</button>
          <button class="btn btn-sm btn-ghost disc-filter-btn" data-f="scheduled">🕒 Scheduled (${counts.scheduled})</button>
          <button class="btn btn-sm btn-ghost disc-filter-btn" data-f="paused">⏸️ Paused (${counts.paused})</button>
          <button class="btn btn-sm btn-ghost disc-filter-btn" data-f="expired">⌛ Expired (${counts.expired})</button>
        </div>
        <input id="discSearchBox" type="text" placeholder="Search discounts or season..." style="min-width:240px; padding:7px 12px; font-size:13px;">
      </div>

      <table>
        <thead>
          <tr>
            <th>Campaign & Season</th>
            <th>Applies To (Scope)</th>
            <th>Discount</th>
            <th>Valid Time Range</th>
            <th>Live Status</th>
            <th>ON / OFF</th>
            <th style="text-align:right;">Actions</th>
          </tr>
        </thead>
        <tbody id="discTbody"></tbody>
      </table>
    </div>
  `;

  const renderRows = () => {
    const rows = discounts.filter(d => {
      const st = getDiscountStatusInfo(d);
      if (filterStatus !== 'all' && st.key !== filterStatus) return false;
      if (searchQ) {
        const hay = `${d.Name} ${d.SeasonTag || ''} ${d.Scope} ${d.Notes || ''}`.toLowerCase();
        if (!hay.includes(searchQ)) return false;
      }
      return true;
    });

    $('#discTbody').innerHTML = rows.map(d => {
      const st = getDiscountStatusInfo(d);
      const presetObj = SEASON_PRESETS.find(p => p.key === d.SeasonTag) || { icon: '🏷️' };
      return `
        <tr>
          <td>
            <div style="display:flex; align-items:center; gap:8px;">
              <span style="font-size:20px;">${presetObj.icon}</span>
              <div>
                <b style="font-size:13.5px;">${esc(d.Name)}</b>
                ${d.SeasonTag ? `<div class="muted small">${esc(d.SeasonTag)}</div>` : ''}
              </div>
            </div>
          </td>
          <td>${formatTargets(d)}</td>
          <td>
            <b style="font-size:14px; color:var(--brand);">
              ${d.DiscountType === 'Percent' ? `${Number(d.DiscountValue)}% OFF` : `LKR ${Number(d.DiscountValue).toFixed(2)} OFF`}
            </b>
          </td>
          <td>${formatValidity(d)}</td>
          <td><span class="pill ${st.pillClass}">${st.icon} ${st.label}</span></td>
          <td>
            <button type="button" class="disc-toggle-btn ${d.Active ? 'on' : 'off'}" data-toggle-id="${d.Id}" data-active="${d.Active ? '1' : '0'}">
              ${d.Active ? 'ON' : 'OFF'}
            </button>
          </td>
          <td style="text-align:right; white-space:nowrap;">
            <button type="button" class="btn btn-sm btn-outline btn-edit-disc" data-id="${d.Id}">✏️ Edit</button>
            <button type="button" class="btn btn-sm btn-ghost btn-del-disc" data-id="${d.Id}" style="color:#ef4444;">🗑️</button>
          </td>
        </tr>
      `;
    }).join('') || `
      <tr>
        <td colspan="7" style="text-align:center; padding:36px;" class="muted">
          No discounts found. Click <b>"+ New Discount"</b> or a seasonal preset above to create one!
        </td>
      </tr>
    `;
  };

  renderRows();

  $('#btnNewDiscount').onclick = () => showDiscountModal(null, null, () => vDiscounts());
  document.querySelectorAll('.btn-season-quick').forEach(btn => {
    btn.onclick = () => showDiscountModal(null, btn.dataset.preset, () => vDiscounts());
  });

  $('#discSearchBox').oninput = e => {
    searchQ = e.target.value.trim().toLowerCase();
    renderRows();
  };

  document.querySelectorAll('.disc-filter-btn').forEach(btn => {
    btn.onclick = () => {
      filterStatus = btn.dataset.f;
      document.querySelectorAll('.disc-filter-btn').forEach(b => {
        b.className = `btn btn-sm ${b.dataset.f === filterStatus ? 'btn-primary' : 'btn-ghost'} disc-filter-btn`;
      });
      renderRows();
    };
  });

  $('#discTbody').onclick = async e => {
    const tglBtn = e.target.closest('.disc-toggle-btn');
    if (tglBtn) {
      const id = +tglBtn.dataset.toggleId;
      const newAct = tglBtn.dataset.active !== '1';
      try {
        await call('discounts:toggle', { id, active: newAct });
        toast(newAct ? 'Discount turned ON!' : 'Discount turned OFF!');
        vDiscounts();
      } catch (err) {
        toast(err.message, 1);
      }
      return;
    }

    const editBtn = e.target.closest('.btn-edit-disc');
    if (editBtn) {
      const d = discounts.find(x => x.Id === +editBtn.dataset.id);
      if (d) showDiscountModal(d, null, () => vDiscounts());
      return;
    }

    const delBtn = e.target.closest('.btn-del-disc');
    if (delBtn) {
      const d = discounts.find(x => x.Id === +delBtn.dataset.id);
      if (!d) return;
      if (!confirm(`Delete discount "${d.Name}"?`)) return;
      try {
        await call('discounts:delete', { id: d.Id });
        toast('Discount deleted');
        vDiscounts();
      } catch (err) {
        toast(err.message, 1);
      }
    }
  };
}

