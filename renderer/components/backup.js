/* ==========================================================================
   VIEW 7: DATABASE BACKUP & CLOUD REDUNDANCY (GOOGLE DRIVE / OFFSITE MIRROR)
   ========================================================================== */
function showCloudWebhookGuideModal() {
  const scriptContent = `/**
 * Kade POS Cloud Backup Handler for Google Drive
 * Paste this in https://script.google.com and deploy as a Web App!
 */
function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var filename = data.filename || ('kade_pos_backup_' + Utilities.formatDate(new Date(), 'GMT+05:30', 'yyyy-MM-dd') + '.bak');
    var folderName = 'Kade POS Cloud Backups';

    // Find or create 'Kade POS Cloud Backups' folder in your personal Google Drive
    var folders = DriveApp.getFoldersByName(folderName);
    var folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(folderName);

    // Save or update today's backup file in the folder
    var content = JSON.stringify(data.data || data, null, 2);
    var files = folder.getFilesByName(filename);
    var file;
    if (files.hasNext()) {
      file = files.next();
      file.setContent(content);
    } else {
      file = folder.createFile(filename, content, MimeType.PLAIN_TEXT);
    }

    return ContentService.createTextOutput(JSON.stringify({
      ok: true,
      message: 'Backup saved to Google Drive successfully!',
      folder: folderName,
      filename: filename,
      size: file.getSize(),
      updatedAt: new Date().toISOString()
    })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      ok: false,
      error: err.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet(e) {
  return ContentService.createTextOutput(JSON.stringify({
    ok: true,
    service: 'Kade POS Google Drive Webhook',
    status: 'online'
  })).setMimeType(ContentService.MimeType.JSON);
}`;

  const m = modal(`
    <div class="modal-header">
      <div style="display:flex; align-items:center; gap:8px;">
        <span style="font-size:22px;">☁️</span>
        <h3 class="modal-title">Free Google Drive Cloud Backup Setup</h3>
      </div>
      <button class="modal-close-x" data-x>✕</button>
    </div>
    <div style="padding:16px 20px; max-height:75vh; overflow-y:auto; display:flex; flex-direction:column; gap:16px;">
      <div style="font-size:13px; color:var(--text-main); line-height:1.5;">
        You can backup your POS database straight into your personal <b>Google Drive</b> for free in 4 simple steps without installing any desktop software!
      </div>

      <div class="cloud-guide-step-box">
        <b style="color:var(--brand); font-size:13.5px;">Step 1: Open Google Apps Script</b>
        <div class="muted small" style="margin-top:4px;">
          Open your browser, log in with your Gmail/Google account, and go to <code style="color:var(--brand);">https://script.google.com</code>. Click <b>+ New project</b>.
        </div>
      </div>

      <div class="cloud-guide-step-box">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
          <b style="color:var(--brand); font-size:13.5px;">Step 2: Paste this Code</b>
          <button class="btn btn-sm btn-outline" id="btnCopyScriptCode" style="display:flex; align-items:center; gap:6px;">
            <span>📋 Copy Script</span>
          </button>
        </div>
        <div class="muted small" style="margin-bottom:8px;">
          Delete any existing code in the editor, and paste the code below:
        </div>
        <pre class="cloud-code-block" style="max-height:180px; overflow-y:auto;"><code>${esc(scriptContent)}</code></pre>
      </div>

      <div class="cloud-guide-step-box">
        <b style="color:var(--brand); font-size:13.5px;">Step 3: Deploy as Web App</b>
        <div class="muted small" style="margin-top:6px; line-height:1.5;">
          1. At the top right, click <b>Deploy</b> &gt; <b>New deployment</b>.<br>
          2. Click the gear icon next to "Select type" and choose <b>Web app</b>.<br>
          3. Set <i>Execute as</i>: <b>Me</b>.<br>
          4. Set <i>Who has access</i>: <b>Anyone</b>.<br>
          5. Click <b>Deploy</b>, authorize permissions with your Google account, and copy the <b>Web app URL</b>!
        </div>
      </div>

      <div class="cloud-guide-step-box">
        <b style="color:var(--brand); font-size:13.5px;">Step 4: Paste URL into Kade POS</b>
        <div class="muted small" style="margin-top:4px;">
          Paste the copied Web app URL into the <b>Webhook URL</b> input in Kade POS and click <b>⚡ Test Upload</b>. That's it! Your backups will automatically appear in a <b>"Kade POS Cloud Backups"</b> folder in your Google Drive.
        </div>
      </div>
    </div>
    <div class="modal-actions" style="display:flex; justify-content:flex-end; gap:10px;">
      <button type="button" class="btn btn-primary" data-x>Done / Close</button>
    </div>
  `, true);

  const copyBtn = m.querySelector('#btnCopyScriptCode');
  if (copyBtn) {
    copyBtn.onclick = async () => {
      try {
        await navigator.clipboard.writeText(scriptContent);
        toast('Google Apps Script code copied to clipboard!');
      } catch {
        toast('Failed to copy to clipboard', 1);
      }
    };
  }
}

function showDetectedPathsModal(detected, onSelect) {
  if (!detected || !detected.length) {
    alert('No standard Google Drive Desktop or OneDrive folders were detected automatically on this PC.\n\nPlease click "📂 Browse Folder..." to select your Google Drive, OneDrive, or external USB flash drive manually.');
    return;
  }

  const m = modal(`
    <div class="modal-header">
      <div style="display:flex; align-items:center; gap:8px;">
        <span style="font-size:22px;">🔍</span>
        <h3 class="modal-title">Detected Cloud Storage Drives</h3>
      </div>
      <button class="modal-close-x" data-x>✕</button>
    </div>
    <div style="padding:16px 20px; display:flex; flex-direction:column; gap:12px;">
      <div style="font-size:13px; color:var(--text-main);">
        Found the following cloud sync directories on your computer. Click to select as your secondary backup mirror:
      </div>
      <div style="display:flex; flex-direction:column; gap:10px;">
        ${detected.map((d, i) => `
          <div class="cloud-path-option" style="background:var(--bg-card); border:1px solid var(--border-card); border-radius:10px; padding:12px 14px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
            <div>
              <b style="font-size:14px; color:var(--brand); display:flex; align-items:center; gap:6px;">
                ☁️ ${esc(d.name)}
              </b>
              <div style="font-family:monospace; font-size:12px; color:var(--text-muted); margin-top:3px; word-break:break-all;">
                ${esc(d.path)}
              </div>
            </div>
            <button class="btn btn-sm btn-primary btn-choose-detected-path" data-index="${i}">
              Select This
            </button>
          </div>
        `).join('')}
      </div>
    </div>
    <div class="modal-actions" style="display:flex; justify-content:flex-end;">
      <button type="button" class="btn btn-ghost" data-x>Cancel</button>
    </div>
  `);

  m.querySelectorAll('.btn-choose-detected-path').forEach(btn => {
    btn.onclick = () => {
      const idx = +btn.dataset.index;
      const chosen = detected[idx];
      if (chosen && onSelect) onSelect(chosen.path);
      m.closest('.modal-backdrop').remove();
    };
  });
}

async function vBackup() {
  const st = await call('backup:getStatus');
  const cl = st.cloud || {};
  const isCloudProtected = (cl.syncEnabled && cl.todayFileExists) || (cl.webhookEnabled && cl.lastUpload?.status === 'ok');

  const formatBytes = b => {
    if (!b) return '0 B';
    if (b < 1024) return b + ' B';
    if (b < 1048576) return (b / 1024).toFixed(1) + ' KB';
    return (b / 1048576).toFixed(2) + ' MB';
  };
  const timeAgo = iso => {
    if (!iso) return 'Pending snapshot';
    const sec = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
    if (sec < 60) return 'Just now';
    if (sec < 3600) return `${Math.floor(sec / 60)} minute(s) ago`;
    const hrs = Math.floor(sec / 3600);
    return `${hrs} hour(s) ago`;
  };

  $('#view').innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px; flex-wrap:wrap; gap:12px;">
      <div>
        <h2 style="margin:0; font-size:22px; font-weight:800; display:flex; align-items:center; gap:8px;">
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2">${ICON.backup}</svg>
          <span>${t('backupTitle')}</span>
        </h2>
        <span class="muted small">${t('backupDesc')}</span>
      </div>
      <div style="display:flex; gap:10px; flex-wrap:wrap;">
        <button class="btn btn-sm btn-ghost" id="btnOpenFolder" style="display:flex; align-items:center; gap:6px;">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
          <span>${t('openFolder')}</span>
        </button>
        ${cl.folderExists ? `
          <button class="btn btn-sm btn-ghost" id="btnTopOpenCloudFolder" style="display:flex; align-items:center; gap:6px;">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>
            <span>${t('openCloudFolder')}</span>
          </button>
        ` : ''}
        <button class="btn btn-sm btn-outline" id="btnRestoreDb" style="display:flex; align-items:center; gap:6px;">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>
          <span>${t('restoreBackup')}</span>
        </button>
        <button class="btn btn-sm btn-primary" id="btnBackupNow" style="display:flex; align-items:center; gap:6px;">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
          <span>${t('backupNow')}</span>
        </button>
      </div>
    </div>

    <!-- 4 Executive KPI Status Cards -->
    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:16px; margin-bottom:20px;">
      
      <!-- Card 1: Selected Storage Path -->
      <div class="fin-stat-card" style="border-left:5px solid var(--brand); padding:20px; display:flex; flex-direction:column; justify-content:space-between; gap:12px;">
        <div>
          <div style="display:flex; justify-content:space-between; align-items:flex-start;">
            <span class="muted small" style="text-transform:uppercase; font-weight:800; letter-spacing:0.5px;">Local Backup Folder</span>
            <span class="pill info">Local PC</span>
          </div>
          <div style="font-weight:800; font-size:12.5px; color:var(--text-main); margin-top:8px; word-break:break-all; font-family:monospace; background:var(--bg-input); padding:7px 9px; border-radius:8px; border:1px solid var(--border-card);">
            ${esc(st.backupPath)}
          </div>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:4px;">
          <small class="muted">Hourly master writes here</small>
          <button class="btn btn-sm btn-outline" id="btnChangePath">${t('selectFolder')}</button>
        </div>
      </div>

      <!-- Card 2: Hourly Engine Schedule -->
      <div class="fin-stat-card" style="border-left:5px solid var(--accent-lime); padding:20px; display:flex; flex-direction:column; justify-content:space-between; gap:12px;">
        <div>
          <div style="display:flex; justify-content:space-between; align-items:flex-start;">
            <span class="muted small" style="text-transform:uppercase; font-weight:800; letter-spacing:0.5px;">Snapshot Frequency</span>
            <span class="pill ok">● Hourly Active</span>
          </div>
          <div style="font-size:20px; font-weight:800; color:var(--text-main); margin-top:8px;">
            Every 1 Hour (60 min)
          </div>
          <div class="muted small" style="margin-top:4px;">
            Strategy: <b>1 file per day</b> (refreshes hourly)
          </div>
        </div>
        <div style="background:rgba(16,185,129,0.08); border:1px solid rgba(16,185,129,0.2); border-radius:8px; padding:6px 10px; font-size:12px; color:var(--accent-lime); font-weight:700;">
          ✓ Background automation active
        </div>
      </div>

      <!-- Card 3: Today's Active Snapshot -->
      <div class="fin-stat-card" style="border-left:5px solid var(--accent-amber); padding:20px; display:flex; flex-direction:column; justify-content:space-between; gap:12px;">
        <div>
          <div style="display:flex; justify-content:space-between; align-items:flex-start;">
            <span class="muted small" style="text-transform:uppercase; font-weight:800; letter-spacing:0.5px;">Today's Active Snapshot</span>
            <span class="pill ${st.todayExists ? 'ok' : 'warn'}">${st.todayExists ? 'Created & Updating' : 'Pending'}</span>
          </div>
          <div style="font-weight:800; font-size:13.5px; color:var(--text-main); margin-top:8px; font-family:monospace; word-break:break-all;">
            ${esc(st.todayFile)}
          </div>
          <div style="display:flex; gap:10px; align-items:center; margin-top:6px; font-size:12.5px;">
            <span>Size: <b>${formatBytes(st.todaySize)}</b></span>
            <span>·</span>
            <span>Snapshot: <b>${timeAgo(st.todayModified || st.lastBackup?.timestamp)}</b></span>
          </div>
        </div>
        <div class="muted small" style="font-size:11.5px;">
          ${st.lastBackup?.records ? `📦 ${st.lastBackup.records.toLocaleString()} total database records` : 'All database tables included'}
        </div>
      </div>

      <!-- Card 4: Offsite Cloud Redundancy Status -->
      <div class="fin-stat-card" style="border-left:5px solid ${isCloudProtected ? '#10b981' : '#f59e0b'}; padding:20px; display:flex; flex-direction:column; justify-content:space-between; gap:12px;">
        <div>
          <div style="display:flex; justify-content:space-between; align-items:flex-start;">
            <span class="muted small" style="text-transform:uppercase; font-weight:800; letter-spacing:0.5px;">Offsite Cloud Protection</span>
            <span class="pill ${isCloudProtected ? 'ok' : 'warn'}">${isCloudProtected ? '● Offsite Synced' : '⚠️ Local Only'}</span>
          </div>
          <div style="font-size:17px; font-weight:800; color:var(--text-main); margin-top:8px;">
            ${isCloudProtected ? 'Google Drive / Cloud Redundancy' : 'Hard Drive Crash Risk'}
          </div>
          <div class="muted small" style="margin-top:4px; font-size:12px; line-height:1.4;">
            ${isCloudProtected ?
              `✓ Today's file safely mirrored offsite (${formatBytes(cl.todayFileSize || st.todaySize)})` :
              `If your PC disk burns or breaks, data will be lost. Configure Google Drive below.`}
          </div>
        </div>
        <div style="background:${isCloudProtected ? 'rgba(16,185,129,0.08)' : 'rgba(245,158,11,0.08)'}; border:1px solid ${isCloudProtected ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.2)'}; border-radius:8px; padding:6px 10px; font-size:12px; color:${isCloudProtected ? 'var(--accent-lime)' : '#d97706'}; font-weight:700;">
          ${isCloudProtected ? '✓ Cloud redundancy online' : '⚠️ Action recommended below'}
        </div>
      </div>

    </div>

    <!-- ☁️ Cloud & Google Drive Offsite Protection Console Card -->
    <div class="cloud-backup-card">
      <div class="cloud-backup-header">
        <div style="display:flex; align-items:center; gap:12px;">
          <div style="width:40px; height:40px; border-radius:10px; background:linear-gradient(135deg, #4285F4 0%, #34A853 100%); display:flex; align-items:center; justify-content:center; color:#fff; font-size:20px; box-shadow:0 4px 12px rgba(66,133,244,0.3);">
            ☁️
          </div>
          <div>
            <h3 style="margin:0; font-size:16px; font-weight:800; color:var(--text-main); display:flex; align-items:center; gap:8px;">
              <span>Google Drive & Cloud Offsite Protection Hub</span>
              <span class="pill ${isCloudProtected ? 'ok' : 'warn'}">${isCloudProtected ? 'Protected' : 'Setup Required'}</span>
            </h3>
            <span class="muted small">Save copies of your database offsite automatically so your sales, inventory, and customer debt remain 100% safe if your computer breaks, is formatted, or stolen.</span>
          </div>
        </div>
        ${cl.folderExists ? `
          <button class="btn btn-sm btn-ghost" id="btnOpenCloudFolder" style="display:flex; align-items:center; gap:6px;">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
            <span>${t('openCloudFolder')}</span>
          </button>
        ` : ''}
      </div>

      <div class="cloud-backup-body">
        <!-- Option 1: Google Drive Desktop / Cloud Folder Mirror -->
        <div class="cloud-sync-method-card">
          <div class="cloud-sync-method-header">
            <div style="display:flex; align-items:center; gap:10px;">
              <div style="font-size:20px;">📁</div>
              <div>
                <b style="font-size:14px; color:var(--text-main);">Option 1: Google Drive Desktop / Cloud Folder Mirroring (Instant & Recommended)</b>
                <div class="muted small">Automatically copies every hourly backup to Google Drive Desktop (<code>G:\\My Drive</code>), OneDrive, Dropbox, or an external USB pen drive.</div>
              </div>
            </div>
            <div>
              <button class="cloud-toggle-btn ${cl.syncEnabled ? 'on' : 'off'}" id="btnToggleCloudSync">
                ${cl.syncEnabled ? '✓ Mirroring ENABLED' : '✕ Mirroring PAUSED'}
              </button>
            </div>
          </div>

          <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
            <input type="text" id="inpCloudSyncPath" value="${esc(cl.syncPath || '')}" placeholder="e.g. G:\\My Drive\\KadePOS_Backups or E:\\KadePOS_Backups" style="flex:1; min-width:260px; font-family:monospace; font-size:13px; padding:9px 12px; background:var(--bg-card); border:1px solid var(--border-card); border-radius:8px; color:var(--text-main);">
            <button class="btn btn-sm btn-outline" id="btnBrowseCloudPath" style="display:flex; align-items:center; gap:6px;">
              <span>📂 Browse Folder...</span>
            </button>
            <button class="btn btn-sm btn-ghost" id="btnDetectCloudPaths" style="display:flex; align-items:center; gap:6px; border:1px dashed var(--border-card);">
              <span>🔍 Auto-Detect Drive</span>
            </button>
            <button class="btn btn-sm btn-primary" id="btnSaveCloudSync">
              <span>Save & Sync</span>
            </button>
          </div>

          <!-- Status sub-box -->
          <div style="background:var(--bg-card); border:1px solid var(--border-card); border-radius:8px; padding:10px 14px; font-size:12.5px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <div style="display:flex; align-items:center; gap:8px;">
              <span>Mirror Status:</span>
              ${cl.syncEnabled ? (
                cl.folderExists ? (
                  cl.todayFileExists ?
                    `<span class="pill ok">● Live Mirrored (${formatBytes(cl.todayFileSize)})</span>` :
                    `<span class="pill info">● Folder Ready · Syncs on Next Snapshot</span>`
                ) : `<span class="pill warn">⚠️ Folder Not Found (Drive Disconnected)</span>`
              ) : `<span class="pill" style="opacity:0.7;">Disabled</span>`}
            </div>
            <div class="muted small">
              ${cl.todayModified ? `Last cloud mirror: <b>${timeAgo(cl.todayModified)}</b>` : 'Offline sync activates automatically on backup'}
            </div>
          </div>
        </div>

        <!-- Option 2: Direct Google Drive Webhook Upload -->
        <div class="cloud-sync-method-card">
          <div class="cloud-sync-method-header">
            <div style="display:flex; align-items:center; gap:10px;">
              <div style="font-size:20px;">⚡</div>
              <div>
                <b style="font-size:14px; color:var(--text-main);">Option 2: Direct Google Drive Webhook Upload (Free Cloud Webhook)</b>
                <div class="muted small">Upload backups directly into your personal Google Drive account via a Google Apps Script Web App without installing Google Drive software.</div>
              </div>
            </div>
            <div>
              <button class="cloud-toggle-btn ${cl.webhookEnabled ? 'on' : 'off'}" id="btnToggleCloudWebhook">
                ${cl.webhookEnabled ? '✓ Webhook ENABLED' : '✕ Webhook PAUSED'}
              </button>
            </div>
          </div>

          <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
            <input type="text" id="inpCloudWebhookUrl" value="${esc(cl.webhookUrl || '')}" placeholder="https://script.google.com/macros/s/.../exec" style="flex:1; min-width:260px; font-family:monospace; font-size:12px; padding:9px 12px; background:var(--bg-card); border:1px solid var(--border-card); border-radius:8px; color:var(--text-main);">
            <button class="btn btn-sm btn-outline" id="btnTestCloudWebhook" style="display:flex; align-items:center; gap:6px;">
              <span>⚡ Test Upload</span>
            </button>
            <button class="btn btn-sm btn-ghost" id="btnGuideCloudWebhook" style="display:flex; align-items:center; gap:6px; color:var(--brand); font-weight:700;">
              <span>📘 2-Min Setup Guide</span>
            </button>
            <button class="btn btn-sm btn-primary" id="btnSaveCloudWebhook">
              <span>Save Webhook</span>
            </button>
          </div>

          <!-- Webhook status sub-box -->
          <div style="background:var(--bg-card); border:1px solid var(--border-card); border-radius:8px; padding:10px 14px; font-size:12.5px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <div style="display:flex; align-items:center; gap:8px;">
              <span>Webhook Status:</span>
              ${cl.webhookEnabled ? (
                cl.lastUpload?.status === 'ok' ?
                  `<span class="pill ok">● Connected & Working</span>` :
                  (cl.lastUpload?.status === 'error' ?
                    `<span class="pill warn">⚠️ Error: ${esc(cl.lastUpload.error)}</span>` :
                    `<span class="pill info">● Ready · Uploads on snapshot</span>`)
              ) : `<span class="pill" style="opacity:0.7;">Disabled</span>`}
            </div>
            <div class="muted small">
              ${cl.lastUpload?.timestamp ? `Last upload: <b>${timeAgo(cl.lastUpload.timestamp)}</b>` : '100% Free personal Google Drive integration'}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Daily Backups Archive Table -->
    <div class="table-card">
      <div style="padding:16px 20px; border-bottom:1px solid var(--border-card); display:flex; justify-content:space-between; align-items:center;">
        <div>
          <h3 style="margin:0; font-size:16px; font-weight:800;">Daily Consolidated Backups Archive</h3>
          <span class="muted small">Daily snapshot archives found in <code>${esc(st.backupPath)}</code></span>
        </div>
        <span class="pill info">${st.history?.length || 0} Saved Files</span>
      </div>

      <table>
        <thead>
          <tr>
            <th>Backup Archive File</th>
            <th>Archive Date</th>
            <th>File Size</th>
            <th>Last Hourly Update</th>
            <th>Offsite Cloud Status</th>
            <th style="text-align:right;">Restore Action</th>
          </tr>
        </thead>
        <tbody>
          ${st.history && st.history.length ? st.history.map(h => `
            <tr style="${h.isToday ? 'background:rgba(91,82,249,0.03);' : ''}">
              <td>
                <div style="display:flex; align-items:center; gap:8px;">
                  <span style="font-size:18px;">💾</span>
                  <div>
                    <b style="font-family:monospace; font-size:13px;">${esc(h.filename)}</b>
                    ${h.isToday ? '<span class="pill ok" style="margin-left:6px; font-size:10px;">TODAY (LIVE)</span>' : ''}
                  </div>
                </div>
              </td>
              <td><b>${esc(h.filename.replace('kade_pos_backup_', '').replace('.bak', '').replace('.json', ''))}</b></td>
              <td><span class="badge">${formatBytes(h.size)}</span></td>
              <td>${fd(h.modifiedAt)} (${timeAgo(h.modifiedAt)})</td>
              <td>
                ${h.inCloud ?
                  `<span class="pill ok" style="display:inline-flex; align-items:center; gap:4px; font-size:11px;">☁️ In Google Drive</span>` :
                  (cl.syncEnabled ?
                    `<span class="pill warn" style="font-size:11px;">Local Only</span>` :
                    `<span class="pill info" style="font-size:11px;">Local File</span>`)
                }
              </td>
              <td style="text-align:right;">
                <button class="btn btn-sm btn-outline btn-restore-file" data-path="${esc(h.path)}">
                  ↺ Restore
                </button>
              </td>
            </tr>
          `).join('') : `
            <tr>
              <td colspan="6" style="text-align:center; padding:36px;" class="muted">
                No backup archives found in this directory. Click "Backup Now" to create your first backup!
              </td>
            </tr>
          `}
        </tbody>
      </table>
    </div>
  `;

  $('#btnOpenFolder').onclick = async () => {
    try {
      await call('backup:openFolder');
    } catch (e) {
      toast(e.message, 1);
    }
  };

  const topOpenCloud = $('#btnTopOpenCloudFolder');
  if (topOpenCloud) {
    topOpenCloud.onclick = async () => {
      try {
        await call('backup:openCloudFolder');
      } catch (e) { toast(e.message, 1); }
    };
  }

  const openCloudBtn = $('#btnOpenCloudFolder');
  if (openCloudBtn) {
    openCloudBtn.onclick = async () => {
      try {
        await call('backup:openCloudFolder');
      } catch (e) { toast(e.message, 1); }
    };
  }

  $('#btnChangePath').onclick = async () => {
    try {
      const res = await call('backup:selectPath');
      if (!res.canceled) {
        toast('Backup directory updated! Snapshot saved.');
        vBackup();
      }
    } catch (e) {
      toast(e.message, 1);
    }
  };

  $('#btnBrowseCloudPath').onclick = async () => {
    try {
      const res = await call('backup:selectCloudPath');
      if (!res.canceled) {
        toast('Google Drive / Cloud mirror folder set! Snapshot mirrored.');
        vBackup();
      }
    } catch (e) {
      toast(e.message, 1);
    }
  };

  $('#btnDetectCloudPaths').onclick = async () => {
    try {
      const detected = await call('backup:detectCloudPaths');
      showDetectedPathsModal(detected, async chosenPath => {
        const subDir = chosenPath.endsWith('KadePOS_Backups') ? chosenPath : (chosenPath + (chosenPath.includes('/') ? '/KadePOS_Backups' : '\\KadePOS_Backups'));
        try {
          await call('backup:setCloudSync', { enabled: true, path: subDir });
          toast(`Google Drive mirror set to: ${subDir}! Snapshot mirrored.`);
          vBackup();
        } catch (err) {
          toast(err.message, 1);
        }
      });
    } catch (e) {
      toast(e.message, 1);
    }
  };

  $('#btnToggleCloudSync').onclick = async () => {
    try {
      const newEnabled = !cl.syncEnabled;
      const curPath = $('#inpCloudSyncPath').value.trim();
      await call('backup:setCloudSync', { enabled: newEnabled, path: curPath });
      toast(newEnabled ? 'Cloud folder mirroring ENABLED! Snapshot mirrored.' : 'Cloud folder mirroring paused.');
      vBackup();
    } catch (e) {
      toast(e.message, 1);
    }
  };

  $('#btnSaveCloudSync').onclick = async () => {
    const curPath = $('#inpCloudSyncPath').value.trim();
    if (!curPath) return toast('Please enter or select a folder path', 1);
    try {
      await call('backup:setCloudSync', { enabled: true, path: curPath });
      toast('Cloud mirror path saved and synced successfully!');
      vBackup();
    } catch (e) {
      toast(e.message, 1);
    }
  };

  $('#btnToggleCloudWebhook').onclick = async () => {
    try {
      const newEnabled = !cl.webhookEnabled;
      const curUrl = $('#inpCloudWebhookUrl').value.trim();
      await call('backup:setCloudWebhook', { enabled: newEnabled, url: curUrl });
      toast(newEnabled ? 'Cloud Webhook upload ENABLED.' : 'Cloud Webhook paused.');
      vBackup();
    } catch (e) {
      toast(e.message, 1);
    }
  };

  $('#btnSaveCloudWebhook').onclick = async () => {
    const curUrl = $('#inpCloudWebhookUrl').value.trim();
    try {
      await call('backup:setCloudWebhook', { enabled: true, url: curUrl });
      toast('Cloud Webhook URL saved successfully!');
      vBackup();
    } catch (e) {
      toast(e.message, 1);
    }
  };

  $('#btnTestCloudWebhook').onclick = async () => {
    const curUrl = $('#inpCloudWebhookUrl').value.trim();
    if (!curUrl) return toast('Please enter a Webhook URL first', 1);
    const btn = $('#btnTestCloudWebhook');
    btn.disabled = true;
    btn.innerHTML = 'Testing...';
    try {
      await call('backup:testCloudWebhook', { url: curUrl });
      toast('✓ Success! Google Drive received test payload successfully!');
      vBackup();
    } catch (e) {
      toast(`Test failed: ${e.message}`, 1);
      btn.disabled = false;
      btn.innerHTML = '⚡ Test Upload';
    }
  };

  $('#btnGuideCloudWebhook').onclick = () => {
    showCloudWebhookGuideModal();
  };

  $('#btnBackupNow').onclick = async () => {
    const btn = $('#btnBackupNow');
    btn.disabled = true;
    btn.innerHTML = `Backing up...`;
    try {
      const res = await call('backup:runNow');
      toast(`Backup successful! File: ${res.file} (${formatBytes(res.size)})`);
      vBackup();
    } catch (e) {
      toast(e.message, 1);
      btn.disabled = false;
      btn.innerHTML = `⚡ ${t('backupNow')}`;
    }
  };

  const triggerRestore = async (filePath) => {
    const cfm = confirm(`⚠️ WARNING: Restoring from this backup will overwrite current database records with the backup file data.\n\nFile: ${filePath || 'Selected File'}\n\nDo you want to proceed?`);
    if (!cfm) return;
    try {
      const res = await call('backup:restore', { filePath });
      if (!res.canceled) {
        toast(`Database restored successfully! (${res.totalRecordsRestored || 0} records)`);
        vBackup();
      }
    } catch (e) {
      toast(e.message, 1);
    }
  };

  $('#btnRestoreDb').onclick = () => triggerRestore(null);

  $('#view').onclick = e => {
    const rBtn = e.target.closest('.btn-restore-file');
    if (rBtn) triggerRestore(rBtn.dataset.path);
  };
}

