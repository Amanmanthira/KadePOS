/* ==========================================================================
   VIEW 6: USERS (RBAC & GRANULAR PERMISSIONS)
   ========================================================================== */
function userPasswordModal(u) {
  const m = modal(`
    <div class="modal-header">
      <div>
        <h3 class="modal-title">🔑 Reset Staff Password</h3>
        <span class="muted small">Changing password for <b>${esc(u.Username)}</b> (${esc(u.FullName)})</span>
      </div>
      <button class="modal-close-x" data-x>✕</button>
    </div>
    <form class="auth-form" style="margin-top:14px; display:flex; flex-direction:column; gap:14px;">
      <label class="field-wrap">
        <span class="field-label">${t('newPassword')} *</span>
        <input name="newPassword" id="usrNewPwd" type="password" minlength="6" required placeholder="Minimum 6 characters" autocomplete="new-password">
      </label>
      <label class="field-wrap">
        <span class="field-label">${t('confirmPassword')} *</span>
        <input name="confirmPassword" id="usrConfPwd" type="password" minlength="6" required placeholder="Re-type new password" autocomplete="new-password">
      </label>
      <div style="display:flex; align-items:center; gap:8px;">
        <input type="checkbox" id="showPwdToggle" style="accent-color:var(--brand); cursor:pointer;">
        <label for="showPwdToggle" class="small muted" style="cursor:pointer; user-select:none;">Show passwords</label>
      </div>
      <div class="modal-actions" style="margin-top:16px;">
        <button type="button" class="btn btn-ghost" data-x>${t('cancel')}</button>
        <button type="submit" class="btn btn-primary">Update Password</button>
      </div>
    </form>
  `);
  m.querySelectorAll('[data-x]').forEach(el => el.onclick = m.close);
  const showToggle = m.querySelector('#showPwdToggle');
  const p1 = m.querySelector('#usrNewPwd');
  const p2 = m.querySelector('#usrConfPwd');
  showToggle.onchange = () => {
    const ty = showToggle.checked ? 'text' : 'password';
    p1.type = ty;
    p2.type = ty;
  };
  m.querySelector('form').onsubmit = async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    if (data.newPassword !== data.confirmPassword) {
      toast(t('passMismatch') || 'Passwords do not match', 1);
      return;
    }
    if (data.newPassword.length < 6) {
      toast(t('passMinLength') || 'Password must be at least 6 characters', 1);
      return;
    }
    try {
      await call('users:changePassword', { id: u.Id, newPassword: data.newPassword });
      m.close();
      toast(`Password for ${u.Username} updated successfully!`);
    } catch (err) {
      toast(err.message, 1);
    }
  };
}

function userEditModal(u = {}) {
  const isEdit = !!u.Id;
  const currentRole = u.Role || C;
  let initialPerms = [];
  if (u.Permissions) {
    initialPerms = u.Permissions.split(',').map(s => s.trim().toLowerCase());
  } else if (isEdit) {
    if (u.Role === M) initialPerms = ['dashboard', 'pos', 'items', 'grn', 'reports', 'receipts'];
    else if (u.Role === C) initialPerms = ['pos', 'dashboard'];
    else if (u.Role === A) initialPerms = SYSTEM_MODULES.map(m => m.key);
  } else {
    initialPerms = ['pos', 'dashboard'];
  }

  const m = modal(`
    <div class="modal-header">
      <div>
        <h3 class="modal-title">${isEdit ? 'Edit Staff User & System Permissions' : 'Create New Staff User'}</h3>
        <span class="muted small">${isEdit ? `Updating account for <b>${esc(u.Username)}</b>` : 'Add cashier, store manager or admin staff'}</span>
      </div>
      <button class="modal-close-x" data-x>✕</button>
    </div>
    <form class="auth-form" style="margin-top:14px; display:flex; flex-direction:column; gap:16px;">
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">
        <label class="field-wrap">
          <span class="field-label">${t('username')} *</span>
          <input name="username" type="text" value="${esc(u.Username || '')}" required placeholder="e.g. kasun" ${isEdit ? '' : 'autofocus'}>
        </label>
        <label class="field-wrap">
          <span class="field-label">${t('fullName')} *</span>
          <input name="fullName" type="text" value="${esc(u.FullName || '')}" required placeholder="e.g. Kasun Perera">
        </label>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">
        <label class="field-wrap">
          <span class="field-label">${t('role')}</span>
          <select name="role" id="userRoleSelect">
            <option value="${C}" ${currentRole === C ? 'selected' : ''}>${t(C)}</option>
            <option value="${M}" ${currentRole === M ? 'selected' : ''}>${t(M)}</option>
            <option value="${A}" ${currentRole === A ? 'selected' : ''}>${t(A)}</option>
          </select>
        </label>
        <label class="field-wrap">
          <span class="field-label">${t('active')}</span>
          <select name="active">
            <option value="Yes" ${u.Active !== false ? 'selected' : ''}>Active</option>
            <option value="No" ${u.Active === false ? 'selected' : ''}>Disabled</option>
          </select>
        </label>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">
        <label class="field-wrap">
          <span class="field-label">Birthday <span class="muted small">(Optional)</span></span>
          <input name="birthday" type="date" value="${esc(u.Birthday || '')}">
        </label>
        <label class="field-wrap">
          <span class="field-label">Gender <span class="muted small">(For Birthday Greeting)</span></span>
          <select name="gender">
            <option value="" ${!u.Gender ? 'selected' : ''}>Auto / Prefer not to say</option>
            <option value="Female" ${u.Gender === 'Female' ? 'selected' : ''}>Female (Birthday Girl)</option>
            <option value="Male" ${u.Gender === 'Male' ? 'selected' : ''}>Male (Birthday Boy)</option>
          </select>
        </label>
      </div>

      <label class="field-wrap">
        <span class="field-label">${t('password')} ${isEdit ? '<span class="muted small">(Leave blank to keep unchanged)</span>' : '* (min 6 characters)'}</span>
        <input name="password" type="password" minlength="${isEdit ? '0' : '6'}" ${isEdit ? '' : 'required'} placeholder="${isEdit ? 'Leave blank to keep current password' : 'Enter login password'}">
      </label>

      <!-- Granular System Permissions Section -->
      <div class="perms-container">
        <div class="perms-header">
          <div>
            <div style="font-size:13px; font-weight:800; color:var(--text-main); display:flex; align-items:center; gap:6px;">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
              <span>System Permissions & Feature Access</span>
            </div>
            <span class="muted small">Grant or restrict specific module access for this user</span>
          </div>
          <div class="perms-presets">
            <button type="button" class="perms-preset-btn" id="presetCashier">Cashier Default</button>
            <button type="button" class="perms-preset-btn" id="presetManager">Manager Default</button>
            <button type="button" class="perms-preset-btn" id="presetAll">All Features</button>
            <button type="button" class="perms-preset-btn" id="presetNone">Clear</button>
          </div>
        </div>

        <div id="superAdminNotice" class="hide" style="padding:10px 14px; background:rgba(124,58,237,0.08); border:1px solid rgba(124,58,237,0.2); border-radius:10px; font-size:12px; color:var(--brand); font-weight:700;">
          👑 Super Admin accounts always have master access to all features, settings and users.
        </div>

        <div class="perms-grid" id="permsGrid">
          ${SYSTEM_MODULES.map(m => `
            <label class="perm-card-label">
              <input type="checkbox" name="perms" value="${m.key}" ${initialPerms.includes(m.key) ? 'checked' : ''}>
              <div class="perm-card-info">
                <span class="perm-card-title">${m.name}</span>
                <span class="perm-card-desc">${m.desc}</span>
              </div>
            </label>
          `).join('')}
        </div>
      </div>

      <div class="modal-actions" style="margin-top:10px;">
        <button type="button" class="btn btn-ghost" data-x>${t('cancel')}</button>
        <button type="submit" class="btn btn-primary">${isEdit ? 'Save Changes' : 'Create User'}</button>
      </div>
    </form>
  `, true);

  m.querySelectorAll('[data-x]').forEach(el => el.onclick = m.close);

  const roleSelect = m.querySelector('#userRoleSelect');
  const notice = m.querySelector('#superAdminNotice');
  const checkBoxes = () => [...m.querySelectorAll('input[name="perms"]')];

  const updateRoleUI = () => {
    const isSA = roleSelect.value === A;
    notice.classList.toggle('hide', !isSA);
    if (isSA) {
      checkBoxes().forEach(cb => cb.checked = true);
    }
  };
  roleSelect.onchange = updateRoleUI;
  updateRoleUI();

  m.querySelector('#presetCashier').onclick = () => {
    checkBoxes().forEach(cb => cb.checked = ['pos', 'dashboard'].includes(cb.value));
  };
  m.querySelector('#presetManager').onclick = () => {
    checkBoxes().forEach(cb => cb.checked = ['pos', 'dashboard', 'items', 'grn', 'reports', 'receipts'].includes(cb.value));
  };
  m.querySelector('#presetAll').onclick = () => {
    checkBoxes().forEach(cb => cb.checked = true);
  };
  m.querySelector('#presetNone').onclick = () => {
    checkBoxes().forEach(cb => cb.checked = false);
  };

  m.querySelector('form').onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const selectedPerms = checkBoxes().filter(cb => cb.checked).map(cb => cb.value).join(',');
    const pwd = (fd.get('password') || '').trim();
    if (!isEdit && (!pwd || pwd.length < 6)) {
      toast(t('passMinLength') || 'Password must be at least 6 characters', 1);
      return;
    }
    if (isEdit && pwd && pwd.length < 6) {
      toast(t('passMinLength') || 'Password must be at least 6 characters', 1);
      return;
    }
    try {
      await call('users:save', {
        id: u.Id,
        username: fd.get('username'),
        fullName: fd.get('fullName'),
        role: fd.get('role'),
        active: fd.get('active') === 'Yes',
        password: pwd || undefined,
        permissions: selectedPerms,
        birthday: fd.get('birthday') || null,
        gender: fd.get('gender') || null
      });
      if (isEdit && me && me.id === u.Id) {
        me.fullName = fd.get('fullName');
        me.role = fd.get('role');
        me.permissions = selectedPerms;
        me.birthday = fd.get('birthday') || null;
        me.gender = fd.get('gender') || null;
        shell();
      }
      m.close();
      toast('User and permissions saved successfully!');
      vUsers();
    } catch (err) {
      toast(err.message, 1);
    }
  };
}

async function showSecurityPinModal() {
  const cfg = await call('audit:getSecurityConfig').catch(() => ({
    managerPinEnabled: false,
    hasPinSet: false,
    maxCashierDiscountPct: 10,
    requirePinForRefund: true,
    requirePinForHighDisc: true
  }));

  const m = modal(`
    <div class="modal-header">
      <div style="display:flex; align-items:center; gap:8px;">
        <span style="font-size:22px;">🔐</span>
        <div>
          <h3 class="modal-title" style="margin:0;">Manager PIN &amp; Void/Discount Protection</h3>
          <small class="muted">Require Manager PIN approval when Cashiers process refunds or high discounts</small>
        </div>
      </div>
      <button class="modal-close-x" data-x>✕</button>
    </div>

    <form id="secPinForm" class="auth-form" style="gap:14px;">
      <label style="display:flex; align-items:center; gap:10px; background:var(--bg-input); border:1px solid var(--border-card); border-radius:10px; padding:12px; cursor:pointer;">
        <input type="checkbox" id="secPinEnabled" ${cfg.managerPinEnabled ? 'checked' : ''} style="width:18px; height:18px; accent-color:var(--brand);">
        <div>
          <b style="font-size:13.5px;">Enable Manager PIN Approval</b>
          <small class="muted" style="display:block; font-size:11px;">Cashiers must enter the Manager PIN for restricted actions (Managers &amp; Super Admins bypass).</small>
        </div>
      </label>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
        <label class="field-wrap">
          <span class="field-label">${cfg.hasPinSet ? 'Change Manager PIN (4+ digits)' : 'Set Manager PIN (4+ digits)'}</span>
          <input id="secNewPin" type="password" inputmode="numeric" minlength="4" placeholder="${cfg.hasPinSet ? 'Leave blank to keep current' : 'e.g. 1234 (or Manager password)'}" autocomplete="new-password">
        </label>
        <label class="field-wrap">
          <span class="field-label">Max Cashier Discount % (No PIN)</span>
          <input id="secMaxDisc" type="number" min="0" max="100" step="1" value="${cfg.maxCashierDiscountPct ?? 10}">
        </label>
      </div>

      <div style="display:flex; flex-direction:column; gap:8px; background:var(--bg-input); border:1px solid var(--border-card); border-radius:10px; padding:12px;">
        <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:13px; font-weight:700;">
          <input type="checkbox" id="secReqRefund" ${cfg.requirePinForRefund ? 'checked' : ''} style="accent-color:var(--brand);">
          <span>Require Manager PIN for Customer Refunds / Returns</span>
        </label>
        <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:13px; font-weight:700;">
          <input type="checkbox" id="secReqDisc" ${cfg.requirePinForHighDisc ? 'checked' : ''} style="accent-color:var(--brand);">
          <span>Require Manager PIN when discount exceeds limit above</span>
        </label>
      </div>

      <div class="modal-actions" style="margin-top:6px;">
        <button type="button" class="btn btn-ghost" data-x>${t('cancel')}</button>
        <button type="submit" class="btn btn-primary" style="font-weight:800;">💾 Save Security Settings</button>
      </div>
    </form>
  `);

  m.querySelectorAll('[data-x]').forEach(el => el.onclick = m.close);
  m.querySelector('#secPinForm').onsubmit = async e => {
    e.preventDefault();
    try {
      await call('audit:saveSecurityConfig', {
        managerPinEnabled: m.querySelector('#secPinEnabled').checked,
        newPin: m.querySelector('#secNewPin').value.trim(),
        maxCashierDiscountPct: parseFloat(m.querySelector('#secMaxDisc').value) || 0,
        requirePinForRefund: m.querySelector('#secReqRefund').checked,
        requirePinForHighDisc: m.querySelector('#secReqDisc').checked
      });
      m.close();
      toast('Security & Manager PIN settings saved!');
    } catch (err) {
      toast(err.message, 1);
    }
  };
}

async function vUsers() {
  const us = await call('users:list');
  $('#view').innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px; flex-wrap:wrap; gap:12px;">
      <div>
        <h2 style="margin:0; font-size:22px; font-weight:800; display:flex; align-items:center; gap:8px;">
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2">${ICON.users}</svg>
          <span>${t('users')} & System Permissions</span>
        </h2>
        <span class="muted small">Staff accounts, granular feature permissions & password control (Super Admin Only)</span>
      </div>
      <div style="display:flex; gap:10px;">
        <button class="btn btn-outline" id="btnSecurityPinCfg" style="display:flex; align-items:center; gap:6px;">
          <span>🔐 Manager PIN &amp; Audit Rules</span>
        </button>
        <button class="btn btn-primary" id="nu" style="display:flex; align-items:center; gap:6px;">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          <span>${t('newUser')}</span>
        </button>
      </div>
    </div>

    <div class="table-card" id="userTbl">
      <table>
        <thead>
          <tr>
            <th>User Account</th>
            <th>Role</th>
            <th>Assigned System Permissions</th>
            <th>Status</th>
            <th style="text-align:right;">Actions</th>
          </tr>
        </thead>
        <tbody>
          ${us.map(u => {
            const isSA = u.Role === A;
            const permsList = u.Permissions ? u.Permissions.split(',').map(s => s.trim().toLowerCase()) : (
              u.Role === M ? ['dashboard', 'pos', 'items', 'grn', 'reports', 'receipts'] :
              u.Role === C ? ['pos', 'dashboard'] : ['*']
            );
            return `
              <tr>
                <td>
                  <div style="display:flex; align-items:center; gap:10px;">
                    <div class="user-avatar-circle" style="width:34px; height:34px; font-size:14px; background:var(--brand); color:#fff; border-radius:50%; display:grid; place-items:center; font-weight:800;">
                      ${esc(u.FullName || u.Username).charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div style="font-weight:800; color:var(--text-main); font-size:13.5px;">${esc(u.Username)}</div>
                      <div class="muted small">${esc(u.FullName)}${u.Birthday ? ` · 🎂 ${esc(u.Birthday)}` : ''}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <span class="pill ${isSA ? 'info' : u.Role === M ? 'warn' : 'ok'}">${t(u.Role)}</span>
                </td>
                <td style="max-width:320px;">
                  ${isSA ? `
                    <span class="perm-badge-pill" style="background:rgba(124,58,237,0.12); color:var(--brand); border-color:rgba(124,58,237,0.3); font-weight:800;">
                      ★ Master Access (All Features)
                    </span>
                  ` : (
                    permsList.length ? permsList.map(p => {
                      const mod = SYSTEM_MODULES.find(m => m.key === p);
                      return `<span class="perm-badge-pill">${mod ? mod.name : p}</span>`;
                    }).join(' ') : `<span class="muted small">No permissions assigned</span>`
                  )}
                </td>
                <td>
                  <span class="pill ${u.Active ? 'ok' : 'no'}">${u.Active ? t('Yes') : t('No')}</span>
                </td>
                <td style="text-align:right;">
                  <div style="display:inline-flex; gap:6px;">
                    <button class="btn btn-sm btn-outline edit-user-btn" data-id="${u.Id}">Permissions & Edit</button>
                    <button class="btn btn-sm btn-ghost pwd-user-btn" data-id="${u.Id}" title="Reset Password" style="color:var(--brand); font-weight:700;">🔑 Password</button>
                  </div>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;

  $('#nu').onclick = () => userEditModal();
  const secBtn = $('#btnSecurityPinCfg');
  if (secBtn) secBtn.onclick = () => showSecurityPinModal();
  $('#userTbl').onclick = e => {
    const editBtn = e.target.closest('.edit-user-btn');
    if (editBtn) {
      const u = us.find(x => x.Id === +editBtn.dataset.id);
      if (u) userEditModal(u);
      return;
    }
    const pwdBtn = e.target.closest('.pwd-user-btn');
    if (pwdBtn) {
      const u = us.find(x => x.Id === +pwdBtn.dataset.id);
      if (u) userPasswordModal(u);
      return;
    }
  };
}

