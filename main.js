const DEFAULT_SINGLE_PRICE = 50;
const DEFAULT_BUNDLE_PRICE = 80;
const DEFAULT_EBOOK_PRICE = 50;
const CLOUD_SYNC_URL = '';
const API_BASE_URL = 'https://resumemint-api.' + 'edwin-kereu.workers.dev';


let singleDocPrice = JSON.parse(localStorage.getItem('rm_single_price') || String(DEFAULT_SINGLE_PRICE));
let bundleDocPrice = JSON.parse(localStorage.getItem('rm_bundle_price') || String(DEFAULT_BUNDLE_PRICE));
let ebookBasePrice = JSON.parse(localStorage.getItem('rm_ebook_price') || String(DEFAULT_EBOOK_PRICE));
let currentDownloadType = null;
let currentEbookId = null;

let validCodes = JSON.parse(localStorage.getItem('rm_codes') || '[]');
let usedCodes = JSON.parse(localStorage.getItem('rm_used_codes') || '[]');
let downloads = JSON.parse(localStorage.getItem('rm_downloads') || '0');
let revenue = JSON.parse(localStorage.getItem('rm_revenue') || '0');
let traffic = JSON.parse(localStorage.getItem('rm_traffic') || '0');
let liveVisitors = 1;

const VISITOR_ID = sessionStorage.getItem('rm_visitor_id') || ('v_' + Math.random().toString(36).slice(2, 10));
sessionStorage.setItem('rm_visitor_id', VISITOR_ID);
async function cloudOp(path, method = 'GET', payload = null) {
  if (!CLOUD_SYNC_URL) return null;
  const base = CLOUD_SYNC_URL.replace(/\/$/, '');
  const opts = { method };
  if (payload !== null) {
    opts.headers = { 'Content-Type': 'application/json' };
    opts.body = JSON.stringify(payload);
  }
  const res = await fetch(`${base}/${path}.json`, opts);
  return res.ok ? res.json() : null;
}

async function syncTrafficAndPresence() {
  traffic += 1;
  localStorage.setItem('rm_traffic', String(traffic));
  if (!CLOUD_SYNC_URL) return;
  const remoteVisits = await cloudOp('totalVisits');
  const nextVisits = (typeof remoteVisits === 'number' ? remoteVisits : 0) + 1;
  await cloudOp('totalVisits', 'PUT', nextVisits);
  traffic = nextVisits;
  localStorage.setItem('rm_traffic', String(traffic));
  await refreshLiveVisitors();
}

async function refreshLiveVisitors() {
  if (!CLOUD_SYNC_URL) {
    liveVisitors = 1;
    return;
  }
  await cloudOp(`activeVisitors/${VISITOR_ID}`, 'PUT', { lastSeen: Date.now() });
  const map = await cloudOp('activeVisitors');
  if (map && typeof map === 'object') {
    const cutoff = Date.now() - 45000;
    liveVisitors = Object.values(map).filter((x) => x && x.lastSeen > cutoff).length || 1;
  }
  const liveEl = document.getElementById('liveVisitorsStat');
  const totalEl = document.getElementById('totalTrafficStat');
  if (liveEl) liveEl.textContent = String(liveVisitors);
  if (totalEl) totalEl.textContent = String(traffic);
}
function showSection(id) {
  const sec = document.getElementById(id);
  if (!sec) return;
  document.querySelectorAll('.section').forEach((s) => s.classList.remove('active'));
  sec.classList.add('active');
  document.querySelectorAll('.nav-link').forEach((l) => l.classList.remove('active'));
  document.querySelector(`.nav-link[href="#${id}"]`)?.classList.add('active');
  if (id === 'billing') renderBillingSection();
  if (id === 'admin') {
    if (isAdmin) {
      document.getElementById('adminLogin').style.display = 'none';
      document.getElementById('adminDashboard').style.display = 'block';
      renderAdminDashboard();
    } else {
      document.getElementById('adminLogin').style.display = 'block';
      document.getElementById('adminDashboard').style.display = 'none';
    }
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function injectWhatsAppButton() {
  if (document.querySelector('.whatsapp-float')) return;
  const style = document.createElement('style');
  style.textContent = `.whatsapp-float{position:fixed;width:42px;height:42px;bottom:68px;right:14px;background:#25d366;color:#fff;border-radius:50%;font-size:22px;box-shadow:0 4px 12px rgba(0,0,0,.32);z-index:9998;display:flex;align-items:center;justify-content:center;text-decoration:none;transition:transform .2s,background-color .2s}.whatsapp-float:hover{transform:scale(1.07);background:#128C7E}`;
  document.head.appendChild(style);
  const a = document.createElement('a');
  a.href = 'https://wa.me/254703592418?text=Hi%20ResumeMint%2C%20I%20need%20help%20with%20my%20document%20download.';
  a.className = 'whatsapp-float';
  a.target = '_blank';
  a.title = 'Chat with ResumeMint on WhatsApp';
  a.innerHTML = '<i class="fab fa-whatsapp"></i>';
  document.body.appendChild(a);
}

async function initApp() {
  await syncTrafficAndPresence();
  const remoteCodes = await cloudOp('validCodes');
  if (Array.isArray(remoteCodes)) {
    validCodes = remoteCodes;
    localStorage.setItem('rm_codes', JSON.stringify(validCodes));
  }
  showAnnouncement();
  renderEbooks();
  renderBillingSection();
  renderCVBuilder();
  renderCoverBuilder();
  renderCardBuilder();
  renderLetterheadBuilder();
  restoreUserDrafts();
  document.addEventListener('input', (e) => {
    if (e.target && DRAFT_FIELDS.includes(e.target.id)) {
      scheduleDraftSave();
    }
  });

  injectWhatsAppButton();
  setInterval(refreshLiveVisitors, 15000);

  const toggle = document.getElementById('menuToggle');
  const links = document.getElementById('navLinks');
  toggle?.addEventListener('click', () => links?.classList.toggle('open'));
  document.querySelectorAll('.nav-link').forEach((l) => {
    l.addEventListener('click', (e) => {
      e.preventDefault();
      const h = l.getAttribute('href') || '';
      if (h.startsWith('#')) showSection(h.slice(1));
      links?.classList.remove('open');
    });
  });
  document.getElementById('paymentModal')?.addEventListener('click', (e) => {
    if (e.target.id === 'paymentModal') closeModal();
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initApp);
else initApp();
const COLOR_THEMES = {
  indigo:  { hex: '#6366f1', rgb: [99, 102, 241],  softBg: '#e0e7ff', softText: '#4338ca', dark: '#1e1b4b' },
  emerald: { hex: '#10b981', rgb: [16, 185, 129],  softBg: '#d1fae5', softText: '#047857', dark: '#064e3b' },
  rose:    { hex: '#e11d48', rgb: [225, 29, 72],   softBg: '#ffe4e6', softText: '#be123c', dark: '#4c0519' },
  amber:   { hex: '#d97706', rgb: [217, 119, 6],   softBg: '#fef3c7', softText: '#b45309', dark: '#451a03' },
  slate:   { hex: '#334155', rgb: [51, 65, 85],    softBg: '#e2e8f0', softText: '#1e293b', dark: '#0f172a' },
  ocean:   { hex: '#0284c7', rgb: [2, 132, 199],   softBg: '#e0f2fe', softText: '#0369a1', dark: '#0c4a6e' },
  violet:  { hex: '#7c3aed', rgb: [124, 58, 237],  softBg: '#ede9fe', softText: '#5b21b6', dark: '#2e1065' },
  teal:    { hex: '#0d9488', rgb: [13, 148, 136],  softBg: '#ccfbf1', softText: '#0f766e', dark: '#134e4a' }
};

const FONT_OPTIONS = {
  sans:     { label: 'Modern Sans (Inter)',    cssFamily: "'Inter', sans-serif",              pdfFont: 'helvetica' },
  serif:    { label: 'Classic Serif (Georgia)',  cssFamily: "Georgia, 'Times New Roman', serif", pdfFont: 'times' },
  playfair: { label: 'Editorial (Playfair)',     cssFamily: "'Playfair Display', Georgia, serif", pdfFont: 'times' },
  lora:     { label: 'Warm Serif (Lora)',        cssFamily: "'Lora', Georgia, serif",           pdfFont: 'times' },
  mono:     { label: 'Clean Mono (Courier)',     cssFamily: "'Courier New', Courier, monospace", pdfFont: 'courier' }
};

const designState = {
  cv:         { template: 'modern',   color: 'indigo', customHex: '#6366f1', useCustom: false, font: 'sans' },
  cover:      { template: 'standard', color: 'indigo', customHex: '#6366f1', useCustom: false, font: 'sans', autoGenerated: true },
  card:       { template: 'classic',  color: 'indigo', customHex: '#6366f1', useCustom: false, font: 'sans' },
  letterhead: { template: 'classic',  color: 'indigo', customHex: '#6366f1', useCustom: false, font: 'sans' }
};
const DRAFT_FIELDS = [
  'cvTargetRole', 'cvTargetCompany', 'cvName', 'cvEmail', 'cvPhone',
  'cvLocation', 'cvTitle', 'cvSummary', 'cvExp', 'cvEdu', 'cvSkills',
  'clName', 'clContact', 'clDate', 'clPosition', 'clCompany', 'clBody',
  'bcName', 'bcTitle', 'bcCompany', 'bcPhone', 'bcEmail', 'bcWeb',
  'lhName', 'lhTagline', 'lhAddress', 'lhContact', 'lhWeb'
];

let draftSaveTimer = null;

function saveUserDrafts() {
  try {
    const data = {};
    DRAFT_FIELDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) data[id] = el.value;
    });
    localStorage.setItem('rm_user_draft_v1', JSON.stringify(data));
  } catch (_) {}
}

function scheduleDraftSave() {
  clearTimeout(draftSaveTimer);
  draftSaveTimer = setTimeout(saveUserDrafts, 250);
}
function restoreUserDrafts() {
  try {
    const raw = localStorage.getItem('rm_user_draft_v1');
    if (!raw) return;
    const data = JSON.parse(raw);
    DRAFT_FIELDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el && typeof data[id] === 'string' && data[id].length > 0) {
        el.value = data[id];
      }
    });
    if (document.getElementById('cvPreview')) updateCVPreview();
    if (document.getElementById('coverPreview')) updateCoverPreview();
    if (document.getElementById('cardPreview')) updateCardPreview();
    if (document.getElementById('letterheadPreview')) updateLetterheadPreview();
  } catch (_) {}
}

function clearUserDrafts() {
  try {
    localStorage.removeItem('rm_user_draft_v1');
    DRAFT_FIELDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el && id !== 'clDate') el.value = '';
    });
    updateCVPreview();
    updateCoverPreview();
    updateCardPreview();
    updateLetterheadPreview();
  } catch (_) {}
}

function hexToRgb(hex) {
  const clean = (hex || '#6366f1').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}
function getTheme(key) {
  const st = designState[key] || { color: 'indigo', customHex: '#6366f1', useCustom: false };
  if (st.useCustom) {
    const rgb = hexToRgb(st.customHex);
    return { hex: st.customHex, rgb, softBg: `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.14)`, softText: st.customHex, dark: `rgb(${Math.max(0, rgb[0] - 55)},${Math.max(0, rgb[1] - 55)},${Math.max(0, rgb[2] - 55)})` };
  }
  return COLOR_THEMES[st.color] || COLOR_THEMES.indigo;
}

function getFontConfig(key) {
  return FONT_OPTIONS[designState[key]?.font] || FONT_OPTIONS.sans;
}

function setTemplate(key, val, fn) { designState[key].template = val; fn?.(); }
function setFontStyle(key, val, fn) { if (FONT_OPTIONS[val]) { designState[key].font = val; fn?.(); } }

function setThemeColor(key, colorKey, rootId, fn) {
  if (!COLOR_THEMES[colorKey]) return;
  designState[key].color = colorKey;
  designState[key].useCustom = false;
  const root = document.getElementById(rootId);
  root?.querySelectorAll('.swatch-btn').forEach((b) => b.classList.toggle('active', b.dataset.color === colorKey));
  const lbl = root?.querySelector(`[data-hex-label="${key}"]`);
  if (lbl) lbl.textContent = 'PRESET';
  fn?.();
}

function setCustomColor(key, hex, rootId, fn) {
  designState[key].customHex = hex;
  designState[key].useCustom = true;
  const root = document.getElementById(rootId);
  root?.querySelectorAll('.swatch-btn').forEach((b) => b.classList.remove('active'));
  const lbl = root?.querySelector(`[data-hex-label="${key}"]`);
  if (lbl) lbl.textContent = hex.toUpperCase();
  fn?.();
}

function buildDesignBar(key, rootId, templates, fnName) {
  const st = designState[key];
  const tplOpts = templates.map((o) => `<option value="${o.value}" ${o.value === st.template ? 'selected' : ''}>${o.label}</option>`).join('');
  const fontOpts = Object.entries(FONT_OPTIONS).map(([k, f]) => `<option value="${k}" ${k === st.font ? 'selected' : ''}>${f.label}</option>`).join('');
  const swatches = Object.entries(COLOR_THEMES).map(([k, t]) => `<button type="button" class="swatch-btn ${!st.useCustom && k === st.color ? 'active' : ''}" data-color="${k}" title="${k}" style="background:${t.hex};" onclick="setThemeColor('${key}','${k}','${rootId}',${fnName})"></button>`).join('');
  return `<div class="design-controls-3"><div class="form-group" style="margin-bottom:0;"><label>Template</label><select onchange="setTemplate('${key}',this.value,${fnName})">${tplOpts}</select></div><div class="form-group" style="margin-bottom:0;"><label>Font</label><select onchange="setFontStyle('${key}',this.value,${fnName})">${fontOpts}</select></div><div class="form-group" style="margin-bottom:0;"><label>Color & Hex</label><div class="color-swatches">${swatches}<input type="color" value="${st.customHex}" style="width:26px;height:26px;padding:0;border:none;border-radius:6px;background:transparent;cursor:pointer;" oninput="setCustomColor('${key}',this.value,'${rootId}',${fnName})"><span data-hex-label="${key}" style="font-size:11px;font-family:monospace;color:var(--text-muted);">${st.useCustom ? st.customHex.toUpperCase() : 'PRESET'}</span></div></div></div>`;
}
function renderCVBuilder() {
  const el = document.getElementById('cvBuilder');
  if (!el) return;
  el.innerHTML = `<div class="builder-grid"><div class="form-card"><h3><i class="fas fa-edit"></i> CV & Target Vacancy</h3>${buildDesignBar('cv','cvBuilder',[{value:'modern',label:'Modern Clean'},{value:'executive',label:'Executive Banner'},{value:'minimal',label:'Minimalist Left-Border'}],'updateCVPreview')}<div class="form-row"><div class="form-group"><label>Target Job Vacancy</label><input type="text" id="cvTargetRole" placeholder="e.g. Operations Supervisor" oninput="generateCoverFromCV(false);updateCVPreview();"></div><div class="form-group"><label>Target Company</label><input type="text" id="cvTargetCompany" placeholder="e.g. Highlands Dairy Ltd" oninput="generateCoverFromCV(false);updateCVPreview();"></div></div><div class="form-group"><label>Full Name</label><input type="text" id="cvName" placeholder="Your Full Name" oninput="generateCoverFromCV(false);updateCVPreview();"></div><div class="form-row"><div class="form-group"><label>Email</label><input type="email" id="cvEmail" placeholder="name@email.com" oninput="generateCoverFromCV(false);updateCVPreview();"></div><div class="form-group"><label>Phone</label><input type="text" id="cvPhone" placeholder="+254 7XX XXX XXX" oninput="generateCoverFromCV(false);updateCVPreview();"></div></div><div class="form-group"><label>Location</label><input type="text" id="cvLocation" placeholder="Nairobi, Kenya" oninput="generateCoverFromCV(false);updateCVPreview();"></div><div class="form-group"><label>Current / Core Title</label><input type="text" id="cvTitle" placeholder="Operations & Records Clerk" oninput="generateCoverFromCV(false);updateCVPreview();"></div><div class="form-group"><label>Professional Summary</label><textarea id="cvSummary" placeholder="Brief summary of strengths..." oninput="generateCoverFromCV(false);updateCVPreview();"></textarea></div><div class="form-group"><label>Experience (one per line)</label><textarea id="cvExp" placeholder="2024–Present: Role – Key responsibilities" oninput="generateCoverFromCV(false);updateCVPreview();"></textarea></div><div class="form-group"><label>Education</label><textarea id="cvEdu" placeholder="Certificate / Diploma – Institution" oninput="updateCVPreview()"></textarea></div><div class="form-group"><label>Skills (comma separated)</label><input type="text" id="cvSkills" placeholder="Reporting, Coordination, Excel" oninput="generateCoverFromCV(false);updateCVPreview();"></div><div class="bundle-actions"><button type="button" class="btn outline small" style="flex:1;" onclick="generateCoverFromCV(true);showSection('cover');"><i class="fas fa-magic"></i> Preview Cover Letter</button></div><div class="bundle-actions" style="margin-top:12px;"><button type="button" class="btn primary" style="flex:1;" onclick="requestDownload('cv')"><i class="fas fa-file-pdf"></i> CV Only (KES ${singleDocPrice})</button><button type="button" class="btn success" style="flex:1;" onclick="requestDownload('bundle')"><i class="fas fa-layer-group"></i> CV + Cover (KES ${bundleDocPrice})</button></div></div><div class="preview-card"><h3><i class="fas fa-eye"></i> Live CV Preview</h3><div class="preview-area" id="cvPreview"></div></div></div>`;
  updateCVPreview();
}
function updateCVPreview() {
  const preview = document.getElementById('cvPreview');
  if (!preview) return;
  const t = getTheme('cv'), f = getFontConfig('cv'), tpl = designState.cv.template;
  const name = document.getElementById('cvName')?.value || 'Your Name';
  const email = document.getElementById('cvEmail')?.value || 'email@example.com';
  const phone = document.getElementById('cvPhone')?.value || '+254...';
  const location = document.getElementById('cvLocation')?.value || 'City, Country';
  const title = document.getElementById('cvTitle')?.value || 'Professional Title';
  const targetRole = document.getElementById('cvTargetRole')?.value || '';
  const summary = document.getElementById('cvSummary')?.value || 'Your professional summary will appear here.';
  const exp = document.getElementById('cvExp')?.value || '';
  const edu = document.getElementById('cvEdu')?.value || '';
  const skills = document.getElementById('cvSkills')?.value || '';
  const expHtml = exp.split('\n').filter((l) => l.trim()).map((l) => `<p style="margin:6px 0;font-size:13px;">${l}</p>`).join('');
  const eduHtml = edu.split('\n').filter((l) => l.trim()).map((l) => `<p style="margin:6px 0;font-size:13px;">${l}</p>`).join('');
  const skillsHtml = skills.split(',').filter((s) => s.trim()).map((s) => `<span style="display:inline-block;background:${t.softBg};color:${t.softText};padding:4px 10px;border-radius:20px;font-size:12px;margin:3px;font-weight:500;">${s.trim()}</span>`).join('');
  const roleBadge = targetRole ? `<p style="font-size:12px;margin:2px 0 6px;"><strong>Target Vacancy:</strong> ${targetRole}</p>` : '';
  const body = `<h3 style="font-size:13px;color:${t.hex};text-transform:uppercase;letter-spacing:1px;margin-top:14px;">Summary</h3><p style="font-size:13px;">${summary}</p><h3 style="font-size:13px;color:${t.hex};text-transform:uppercase;letter-spacing:1px;margin-top:14px;">Experience</h3>${expHtml || '<p style="font-size:13px;color:#94a3b8;">Add experience...</p>'}<h3 style="font-size:13px;color:${t.hex};text-transform:uppercase;letter-spacing:1px;margin-top:14px;">Education</h3>${eduHtml || '<p style="font-size:13px;color:#94a3b8;">Add education...</p>'}<h3 style="font-size:13px;color:${t.hex};text-transform:uppercase;letter-spacing:1px;margin-top:14px;">Skills</h3><div style="margin-top:8px;">${skillsHtml || '<span style="color:#94a3b8;font-size:13px;">Add skills...</span>'}</div>`;
  let header = `<h1 style="font-size:26px;margin:0;color:#1e293b;">${name}</h1><p style="color:${t.hex};font-weight:600;margin:4px 0;">${title}</p>${roleBadge}<p style="font-size:13px;color:#64748b;margin-bottom:14px;">${email} | ${phone} | ${location}</p><hr style="border:none;border-top:2px solid ${t.hex};margin:12px 0;">`;
  if (tpl === 'executive') header = `<div style="background:${t.hex};color:#fff;padding:22px;border-radius:10px;margin-bottom:16px;"><h1 style="font-size:25px;margin:0;color:#fff;">${name}</h1><p style="font-weight:600;margin:4px 0;">${title}</p>${roleBadge}<p style="font-size:12px;opacity:.92;">${email} | ${phone} | ${location}</p></div>`;
  else if (tpl === 'minimal') header = `<div style="border-left:4px solid ${t.hex};padding-left:16px;margin-bottom:18px;"><h1 style="font-size:25px;margin:0;color:#1e293b;">${name}</h1><p style="color:${t.hex};font-weight:600;margin:3px 0;">${title}</p>${roleBadge}<p style="font-size:12px;color:#64748b;">${email} | ${phone} | ${location}</p></div>`;
  preview.innerHTML = `<div style="font-family:${f.cssFamily};">${header}${body}</div>`;
}
function buildMatchedCoverLetterText() {
  const roleTitle = (document.getElementById('cvTitle')?.value || 'experienced professional').trim();
  const vacancy = (document.getElementById('cvTargetRole')?.value || document.getElementById('clPosition')?.value || 'the advertised position').trim();
  const company = (document.getElementById('cvTargetCompany')?.value || document.getElementById('clCompany')?.value || 'the hiring team').trim();
  const summary = (document.getElementById('cvSummary')?.value || '').trim();
  const exp = (document.getElementById('cvExp')?.value || '').split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 2).join('; ');
  const skills = (document.getElementById('cvSkills')?.value || '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 5).join(', ');
  const p1 = `I am writing to apply for the ${vacancy} position at ${company}. With practical experience as a ${roleTitle}, I bring dependable execution, strong organization, and a commitment to high standards.`;
  const p2 = summary ? `${summary}${exp ? ` Recent experience includes ${exp}.` : ''}` : exp ? `My background includes ${exp}, where I focused on accuracy, reliability, and clear communication.` : `I deliver consistent performance, clear reporting, and dependable teamwork.`;
  const p3 = skills ? `Key strengths in ${skills} prepare me to contribute effectively at ${company}. Thank you for your time and consideration.` : `Thank you for your time and consideration regarding my application to ${company}.`;
  return `${p1}\n\n${p2}\n\n${p3}`;
}

function generateCoverFromCV(force = true) {
  const n = document.getElementById('cvName')?.value || '';
  const c = [document.getElementById('cvEmail')?.value || '', document.getElementById('cvPhone')?.value || '', document.getElementById('cvLocation')?.value || ''].filter(Boolean).join(' | ');
  const r = document.getElementById('cvTargetRole')?.value || '';
  const co = document.getElementById('cvTargetCompany')?.value || '';
  if (document.getElementById('clName') && n) document.getElementById('clName').value = n;
  if (document.getElementById('clContact') && c) document.getElementById('clContact').value = c;
  if (document.getElementById('clCompany') && co) document.getElementById('clCompany').value = co;
  if (document.getElementById('clPosition') && r) document.getElementById('clPosition').value = r;
  const bodyEl = document.getElementById('clBody');
  if (bodyEl && (force || !bodyEl.value.trim() || designState.cover.autoGenerated)) {
    bodyEl.value = buildMatchedCoverLetterText();
    designState.cover.autoGenerated = true;
  }
  updateCoverPreview();
}

function renderCoverBuilder() {
  const el = document.getElementById('coverBuilder');
  if (!el) return;
  el.innerHTML = `<div class="builder-grid"><div class="form-card"><h3><i class="fas fa-envelope-open-text"></i> Cover Letter</h3>${buildDesignBar('cover','coverBuilder',[{value:'standard',label:'Classic Business'},{value:'modern',label:'Modern Accent'}],'updateCoverPreview')}<div class="form-group"><label>Full Name</label><input type="text" id="clName" oninput="updateCoverPreview()"></div><div class="form-group"><label>Contact</label><input type="text" id="clContact" oninput="updateCoverPreview()"></div><div class="form-row"><div class="form-group"><label>Date</label><input type="text" id="clDate" value="${new Date().toLocaleDateString('en-GB')}" oninput="updateCoverPreview()"></div><div class="form-group"><label>Target Job Vacancy</label><input type="text" id="clPosition" oninput="updateCoverPreview()"></div></div><div class="form-group"><label>Company / Organization</label><input type="text" id="clCompany" oninput="updateCoverPreview()"></div><div class="form-group"><label>Cover Letter Body</label><textarea id="clBody" rows="8" oninput="designState.cover.autoGenerated=false;updateCoverPreview();"></textarea></div><div class="bundle-actions"><button type="button" class="btn primary" style="flex:1;" onclick="requestDownload('cover')"><i class="fas fa-file-pdf"></i> Cover Only (KES ${singleDocPrice})</button><button type="button" class="btn success" style="flex:1;" onclick="requestDownload('bundle')"><i class="fas fa-layer-group"></i> CV + Cover (KES ${bundleDocPrice})</button></div></div><div class="preview-card"><h3><i class="fas fa-eye"></i> Live Cover Letter Preview</h3><div class="preview-area" id="coverPreview"></div></div></div>`;
  generateCoverFromCV(true);
}

function updateCoverPreview() {
  const preview = document.getElementById('coverPreview');
  if (!preview) return;
  const f = getFontConfig('cover'), t = getTheme('cover');
  const name = document.getElementById('clName')?.value || 'Your Name';
  const contact = document.getElementById('clContact')?.value || 'your@email.com | +254...';
  const date = document.getElementById('clDate')?.value || '';
  const company = document.getElementById('clCompany')?.value || 'Hiring Manager';
  const position = document.getElementById('clPosition')?.value || 'the advertised position';
  const body = document.getElementById('clBody')?.value || buildMatchedCoverLetterText();
  preview.innerHTML = `<div style="font-family:${f.cssFamily};color:#1e293b;"><p style="font-size:16px;font-weight:700;margin-bottom:2px;">${name}</p><p style="font-size:12px;color:#64748b;margin-bottom:14px;">${contact}</p><hr style="border:none;border-top:2px solid ${t.hex};margin-bottom:14px;"><p style="font-size:13px;margin-bottom:10px;">${date}</p><p style="font-size:13px;margin-bottom:10px;"><strong>${company}</strong></p><p style="font-size:13px;color:${t.hex};margin-bottom:14px;"><strong>Application for: ${position}</strong></p><div style="white-space:pre-wrap;font-size:13.5px;line-height:1.65;">${body}</div><p style="margin-top:22px;font-size:13.5px;">Sincerely,<br><strong>${name}</strong></p></div>`;
}
function renderCardBuilder() {
  const el = document.getElementById('cardBuilder');
  if (!el) return;
  el.innerHTML = `<div class="builder-grid"><div class="form-card"><h3><i class="fas fa-id-card"></i> Business Card</h3>${buildDesignBar('card','cardBuilder',[{value:'classic',label:'Classic Dark'},{value:'accent',label:'Bold Color'},{value:'minimal',label:'Light Minimal'}],'updateCardPreview')}<div class="form-group"><label>Full Name</label><input type="text" id="bcName" oninput="updateCardPreview()"></div><div class="form-group"><label>Job Title</label><input type="text" id="bcTitle" oninput="updateCardPreview()"></div><div class="form-group"><label>Company</label><input type="text" id="bcCompany" oninput="updateCardPreview()"></div><div class="form-group"><label>Phone</label><input type="text" id="bcPhone" oninput="updateCardPreview()"></div><div class="form-group"><label>Email</label><input type="text" id="bcEmail" oninput="updateCardPreview()"></div><div class="form-group"><label>Website / Location</label><input type="text" id="bcWeb" oninput="updateCardPreview()"></div><button type="button" class="btn primary" style="width:100%;" onclick="requestDownload('card')"><i class="fas fa-download"></i> Download PDF (KES ${singleDocPrice})</button></div><div class="preview-card"><h3><i class="fas fa-eye"></i> Preview</h3><div id="cardPreview" style="display:flex;justify-content:center;padding:30px;"></div></div></div>`;
  updateCardPreview();
}

function updateCardPreview() {
  const preview = document.getElementById('cardPreview');
  if (!preview) return;
  const t = getTheme('card'), f = getFontConfig('card'), tpl = designState.card.template;
  const name = document.getElementById('bcName')?.value || 'Your Name';
  const title = document.getElementById('bcTitle')?.value || 'Job Title';
  const company = document.getElementById('bcCompany')?.value || 'Company';
  const phone = document.getElementById('bcPhone')?.value || 'Phone';
  const email = document.getElementById('bcEmail')?.value || 'Email';
  const web = document.getElementById('bcWeb')?.value || 'Website';
  if (tpl === 'accent') preview.innerHTML = `<div style="font-family:${f.cssFamily};width:340px;height:200px;background:linear-gradient(135deg,${t.hex},${t.dark});border-radius:12px;padding:24px;color:#fff;display:flex;flex-direction:column;justify-content:center;"><h2 style="margin:0;font-size:22px;">${name}</h2><p style="margin:4px 0;font-weight:600;">${title}</p><p style="margin:2px 0;font-size:13px;opacity:.88;">${company}</p><div style="margin-top:14px;font-size:12px;"><p>${phone}</p><p>${email}</p><p>${web}</p></div></div>`;
  else if (tpl === 'minimal') preview.innerHTML = `<div style="font-family:${f.cssFamily};width:340px;height:200px;background:#fff;border:2px solid ${t.hex};border-left:8px solid ${t.hex};border-radius:12px;padding:22px;color:#1e293b;display:flex;flex-direction:column;justify-content:center;"><h2 style="margin:0;font-size:21px;">${name}</h2><p style="margin:4px 0;color:${t.hex};font-weight:600;">${title}</p><p style="margin:2px 0;font-size:13px;color:#475569;">${company}</p><div style="margin-top:14px;font-size:12px;color:#334155;"><p>${phone}</p><p>${email}</p><p>${web}</p></div></div>`;
  else preview.innerHTML = `<div style="font-family:${f.cssFamily};width:340px;height:200px;background:linear-gradient(135deg,#1e293b,#334155);border-top:5px solid ${t.hex};border-radius:12px;padding:24px;color:#fff;display:flex;flex-direction:column;justify-content:center;"><h2 style="margin:0;font-size:22px;">${name}</h2><p style="margin:4px 0;color:${t.hex};font-weight:600;">${title}</p><p style="margin:2px 0;font-size:13px;">${company}</p><div style="margin-top:14px;font-size:12px;opacity:.9;"><p>${phone}</p><p>${email}</p><p>${web}</p></div></div>`;
}
function renderLetterheadBuilder() {
  const el = document.getElementById('letterheadBuilder');
  if (!el) return;
  el.innerHTML = `<div class="builder-grid"><div class="form-card"><h3><i class="fas fa-file-signature"></i> Letterhead</h3>${buildDesignBar('letterhead','letterheadBuilder',[{value:'classic',label:'Classic Underline'},{value:'banner',label:'Top Header Banner'},{value:'sidebar',label:'Left Accent Strip'}],'updateLetterheadPreview')}<div class="form-group"><label>Company Name</label><input type="text" id="lhName" oninput="updateLetterheadPreview()"></div><div class="form-group"><label>Tagline</label><input type="text" id="lhTagline" oninput="updateLetterheadPreview()"></div><div class="form-group"><label>Address</label><input type="text" id="lhAddress" oninput="updateLetterheadPreview()"></div><div class="form-group"><label>Phone & Email</label><input type="text" id="lhContact" oninput="updateLetterheadPreview()"></div><div class="form-group"><label>Website</label><input type="text" id="lhWeb" oninput="updateLetterheadPreview()"></div><button type="button" class="btn primary" style="width:100%;" onclick="requestDownload('letterhead')"><i class="fas fa-download"></i> Download PDF (KES ${singleDocPrice})</button></div><div class="preview-card"><h3><i class="fas fa-eye"></i> Preview</h3><div class="preview-area" id="letterheadPreview"></div></div></div>`;
  updateLetterheadPreview();
}

function updateLetterheadPreview() {
  const preview = document.getElementById('letterheadPreview');
  if (!preview) return;
  const t = getTheme('letterhead'), f = getFontConfig('letterhead'), tpl = designState.letterhead.template;
  const name = document.getElementById('lhName')?.value || 'Your Company';
  const tagline = document.getElementById('lhTagline')?.value || 'Professional Excellence';
  const address = document.getElementById('lhAddress')?.value || 'Nairobi, Kenya';
  const contact = document.getElementById('lhContact')?.value || '+254 7XX XXX XXX | email@company.com';
  const web = document.getElementById('lhWeb')?.value || 'www.company.com';
  let header = `<div style="border-bottom:3px solid ${t.hex};padding-bottom:16px;margin-bottom:30px;"><h1 style="margin:0;font-size:28px;color:#1e293b;">${name}</h1><p style="margin:4px 0;color:${t.hex};font-weight:500;">${tagline}</p><p style="margin:8px 0 0;font-size:12px;color:#64748b;">${address} | ${contact} | ${web}</p></div>`;
  if (tpl === 'banner') header = `<div style="background:${t.hex};color:#fff;padding:20px;border-radius:10px;margin-bottom:26px;"><h1 style="margin:0;font-size:26px;color:#fff;">${name}</h1><p style="margin:4px 0;opacity:.95;">${tagline}</p><p style="margin:8px 0 0;font-size:12px;opacity:.9;">${address} | ${contact} | ${web}</p></div>`;
  else if (tpl === 'sidebar') header = `<div style="border-left:5px solid ${t.hex};padding-left:16px;padding-bottom:12px;margin-bottom:28px;"><h1 style="margin:0;font-size:27px;color:#1e293b;">${name}</h1><p style="margin:4px 0;color:${t.hex};font-weight:600;">${tagline}</p><p style="margin:8px 0 0;font-size:12px;color:#64748b;">${address} | ${contact} | ${web}</p></div>`;
  preview.innerHTML = `<div style="font-family:${f.cssFamily};">${header}<p style="color:#94a3b8;">[Your letter content appears below]</p></div>`;
}

const ebooks = [
  { id: 1, title: 'Ultimate CV Writing Guide 2026', desc: 'Master modern ATS-friendly CV writing techniques', priceOffset: 0, icon: 'fa-file-alt' },
  { id: 2, title: 'Cover Letter Secrets', desc: 'Write persuasive cover letters that land interviews', priceOffset: -10, icon: 'fa-envelope' },
  { id: 3, title: 'Personal Branding Mastery', desc: 'Build a powerful career and LinkedIn presence', priceOffset: 10, icon: 'fa-user-tie' },
  { id: 4, title: 'Interview Success Blueprint', desc: 'Answer tough questions and negotiate higher pay', priceOffset: 5, icon: 'fa-comments' }
];
const getEbookPrice = (b) => Math.max(10, Number(ebookBasePrice || DEFAULT_EBOOK_PRICE) + (b?.priceOffset || 0));
const getPriceForDownload = (type) => type === 'bundle' ? Number(bundleDocPrice || DEFAULT_BUNDLE_PRICE) : type === 'ebook' ? getEbookPrice(ebooks.find((b) => b.id === currentEbookId)) : Number(singleDocPrice || DEFAULT_SINGLE_PRICE);

function renderEbooks() {
  const grid = document.getElementById('ebooksGrid');
  if (!grid) return;
  grid.innerHTML = ebooks.map((b) => `<div class="ebook-card"><div class="ebook-cover"><i class="fas ${b.icon}"></i></div><div class="ebook-body"><h3>${b.title}</h3><p>${b.desc}</p><div class="ebook-price">KES ${getEbookPrice(b)}</div><button type="button" class="btn primary small" onclick="requestEbookDownload(${b.id})"><i class="fas fa-download"></i> Download</button></div></div>`).join('');
}

function requestEbookDownload(id) {
  currentEbookId = id;
  const book = ebooks.find((b) => b.id === id);
  const el = document.getElementById('payAmount');
  if (book && el) el.textContent = `Amount: KES ${getEbookPrice(book)}`;
  requestDownload('ebook');
}

function renderBillingSection() {
  const area = document.getElementById('billingArea');
  if (!area) return;
  area.innerHTML = `<div class="features" style="margin-bottom:30px;"><div class="feature-card"><i class="fas fa-file-alt"></i><h3>Single Document</h3><p style="font-size:1.4rem;font-weight:800;color:#22c55e;">KES ${singleDocPrice}</p><button type="button" class="btn primary small" style="margin-top:12px;" onclick="showSection('cv')">Build CV</button></div><div class="feature-card"><i class="fas fa-layer-group"></i><h3>CV + Cover Bundle</h3><p style="font-size:1.4rem;font-weight:800;color:#22c55e;">KES ${bundleDocPrice}</p><button type="button" class="btn success small" style="margin-top:12px;" onclick="showSection('cv')">Get Bundle</button></div><div class="feature-card"><i class="fas fa-book-open"></i><h3>eBooks</h3><p style="font-size:1.4rem;font-weight:800;color:#22c55e;">From KES ${Math.max(10, ebookBasePrice - 10)}</p><button type="button" class="btn outline small" style="margin-top:12px;" onclick="showSection('ebooks')">Browse</button></div><div class="feature-card"><i class="fas fa-mobile-alt"></i><h3>M-Pesa Pay</h3><p>Send to <strong>0703592418</strong> & enter code</p></div></div><div class="admin-panel" style="max-width:600px;margin:0 auto;"><h3><i class="fas fa-check-circle" style="color:var(--success);"></i> Verify Transaction Code</h3><div style="display:flex;gap:10px;"><input type="text" id="checkCodeInput" placeholder="Enter code" style="flex:1;padding:12px;background:var(--bg);border:1px solid var(--bg-light);border-radius:10px;color:white;"><button type="button" class="btn primary" onclick="checkCodeStatus()">Check</button></div><p id="codeStatusMsg" style="margin-top:12px;font-size:0.9rem;"></p><div style="margin-top:14px;font-size:0.85rem;text-align:center;"><span style="color:#94a3b8;">Paid but need help with your code?</span> <a href="https://wa.me/254703592418?text=Hi%20ResumeMint%2C%20I%20paid%20via%20M-Pesa%20and%20need%20help%20with%20my%20download%20code." target="_blank" style="color:#25d366;font-weight:700;text-decoration:none;"><i class="fab fa-whatsapp"></i> Chat with Support</a></div></div>`;
}

async function checkCodeStatus() {
  const code = (document.getElementById('checkCodeInput')?.value || '').trim().toUpperCase();
  const msg = document.getElementById('codeStatusMsg');
  if (!msg) return;
  if (!code) {
    msg.innerHTML = `<span style="color:var(--warning);">Enter a code first.</span>`;
    return;
  }
  msg.innerHTML = `<span style="color:#94a3b8;">Checking code...</span>`;
  try {
    const res = await fetch(`${API_BASE_URL}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, checkOnly: true })
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && (data.valid === true || data.ok === true)) {
      msg.innerHTML = `<span style="color:var(--success);">Code <strong>${code}</strong> is valid!</span>`;
    } else if (data.used || /used/i.test(data.message || data.error || '')) {
      msg.innerHTML = `<span style="color:var(--danger);">Code <strong>${code}</strong> already used.</span>`;
    } else {
      msg.innerHTML = `<span style="color:var(--danger);">${data.message || data.error || 'Invalid or already used code.'}</span>`;
    }
  } catch (err) {
    msg.innerHTML = `<span style="color:var(--danger);">Could not verify code right now. Try again.</span>`;
  }
}

function requestDownload(type) {
  currentDownloadType = type;
  const el = document.getElementById('payAmount');
  if (type !== 'ebook' && el) {
    el.textContent = `${type === 'bundle' ? 'Bundle (CV + Cover Letter)' : 'Document'}: KES ${getPriceForDownload(type)}`;
  }
  const inp = document.getElementById('mpesaCode');
  if (inp) inp.value = '';
  document.getElementById('paymentModal')?.classList.add('show');
}

function closeModal() {
  document.getElementById('paymentModal')?.classList.remove('show');
}


async function verifyAndDownload() {
  const code = (document.getElementById('mpesaCode')?.value || '').trim().toUpperCase();
  if (!code) return alert('Enter M-Pesa Transaction Code');

  try {
    const res = await fetch(`${API_BASE_URL}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, type: currentDownloadType || 'doc' })
    });
    const rawText = await res.text();
    let data = {};
    try { data = JSON.parse(rawText); } catch (_) {}

    const isValid = res.ok && (data.valid === true || data.ok === true || data.verified === true);
    if (!isValid) {
      return alert(data.message || data.error || 'Invalid or already used code.');
    }

    validCodes = validCodes.filter((c) => c !== code);
    usedCodes.unshift({ code, type: currentDownloadType || 'doc', date: new Date().toLocaleString() });
    localStorage.setItem('rm_used_codes', JSON.stringify(usedCodes));

    downloads += 1;
    revenue += getPriceForDownload(currentDownloadType);
    localStorage.setItem('rm_downloads', String(downloads));
    localStorage.setItem('rm_revenue', String(revenue));

    closeModal();
    if (currentDownloadType === 'bundle') {
      generateCoverFromCV(false);
      generateCVPDF();
      setTimeout(() => generateCoverPDF(), 350);
    } else if (currentDownloadType === 'cv') {
      generateCVPDF();
    } else if (currentDownloadType === 'cover') {
      generateCoverFromCV(false);
      generateCoverPDF();
    } else if (currentDownloadType === 'card') {
      generateCardPDF();
    } else if (currentDownloadType === 'letterhead') {
      generateLetterheadPDF();
    } else if (currentDownloadType === 'ebook') {
      generateEbookPDF(currentEbookId);
    }
  } catch (err) {
    alert(`Verification error: ${err.message || err}`);
  }
}
function generateCVPDF() {
  if (!window.jspdf?.jsPDF) return alert('PDF library not loaded.');

  const { jsPDF } = window.jspdf, doc = new jsPDF(), t = getTheme('cv'), f = getFontConfig('cv'), tpl = designState.cv.template, [r, g, b] = t.rgb;
  const name = document.getElementById('cvName')?.value || 'CV', title = document.getElementById('cvTitle')?.value || '', vacancy = document.getElementById('cvTargetRole')?.value || '';
  const contact = [document.getElementById('cvEmail')?.value || '', document.getElementById('cvPhone')?.value || '', document.getElementById('cvLocation')?.value || ''].filter(Boolean).join(' | ');
  if (tpl === 'executive') { doc.setFillColor(r, g, b); doc.rect(15, 15, 180, 34, 'F'); doc.setTextColor(255, 255, 255); doc.setFont(f.pdfFont, 'bold'); doc.setFontSize(19); doc.text(name, 22, 26); doc.setFont(f.pdfFont, 'normal'); doc.setFontSize(10); doc.text([title, vacancy ? `Role: ${vacancy}` : '', contact].filter(Boolean).join('  •  '), 22, 35, { maxWidth: 166 }); }
  else { if (tpl === 'minimal') { doc.setFillColor(r, g, b); doc.rect(15, 18, 3, 26, 'F'); } doc.setTextColor(30, 41, 59); doc.setFont(f.pdfFont, 'bold'); doc.setFontSize(20); doc.text(name, 22, 25); doc.setTextColor(r, g, b); doc.setFontSize(11); doc.text(title + (vacancy ? ` (${vacancy})` : ''), 22, 32); doc.setFont(f.pdfFont, 'normal'); doc.setTextColor(100, 116, 139); doc.setFontSize(9); doc.text(contact, 22, 39); if (tpl === 'modern') { doc.setDrawColor(r, g, b); doc.line(20, 44, 190, 44); } }
  let y = 56;
  [['Summary', document.getElementById('cvSummary')?.value || ''], ['Experience', document.getElementById('cvExp')?.value || ''], ['Education', document.getElementById('cvEdu')?.value || ''], ['Skills', document.getElementById('cvSkills')?.value || '']].forEach(([label, text]) => {
    if (!text.trim()) return; doc.setFont(f.pdfFont, 'bold'); doc.setTextColor(r, g, b); doc.setFontSize(11); doc.text(label.toUpperCase(), 20, y); y += 6;
    doc.setFont(f.pdfFont, 'normal'); doc.setTextColor(30, 41, 59); doc.setFontSize(10); const lines = doc.splitTextToSize(text, 170); doc.text(lines, 20, y); y += lines.length * 5 + 8;
  });
  doc.save(name.replace(/\s+/g, '_') + '_CV.pdf');
}

function generateCoverPDF() {
  if (!window.jspdf?.jsPDF) return alert('PDF library not loaded.');
  const { jsPDF } = window.jspdf, doc = new jsPDF(), f = getFontConfig('cover'), t = getTheme('cover'), [r, g, b] = t.rgb;
  const name = document.getElementById('clName')?.value || document.getElementById('cvName')?.value || 'Applicant';
  const contact = document.getElementById('clContact')?.value || '', date = document.getElementById('clDate')?.value || '', company = document.getElementById('clCompany')?.value || '', position = document.getElementById('clPosition')?.value || '';
  const body = document.getElementById('clBody')?.value || buildMatchedCoverLetterText();
  doc.setFont(f.pdfFont, 'bold'); doc.setFontSize(16); doc.setTextColor(30, 41, 59); doc.text(name, 20, 22);
  doc.setFont(f.pdfFont, 'normal'); doc.setFontSize(9.5); doc.setTextColor(100, 116, 139); doc.text(contact, 20, 28);
  doc.setDrawColor(r, g, b); doc.line(20, 32, 190, 32); doc.setTextColor(30, 41, 59); doc.setFontSize(10.5);
  doc.text([date, company, position ? `Re: ${position}` : ''].filter(Boolean).join('\n'), 20, 41);
  const lines = doc.splitTextToSize(body, 170); doc.text(lines, 20, 60);
  doc.text(`Sincerely,\n${name}`, 20, Math.min(265, 60 + lines.length * 5.5 + 10));
  doc.save(name.replace(/\s+/g, '_') + '_Cover_Letter.pdf');
}

function generateCardPDF() {
  if (!window.jspdf?.jsPDF) return alert('PDF library not loaded.');
  const { jsPDF } = window.jspdf, doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [90, 54] }), t = getTheme('card'), f = getFontConfig('card'), tpl = designState.card.template, [r, g, b] = t.rgb;
  const name = document.getElementById('bcName')?.value || 'Business Card', title = document.getElementById('bcTitle')?.value || '', company = document.getElementById('bcCompany')?.value || '', phone = document.getElementById('bcPhone')?.value || '', email = document.getElementById('bcEmail')?.value || '';
  if (tpl === 'accent') { doc.setFillColor(r, g, b); doc.rect(0, 0, 90, 54, 'F'); doc.setTextColor(255, 255, 255); }
  else if (tpl === 'minimal') { doc.setFillColor(255, 255, 255); doc.rect(0, 0, 90, 54, 'F'); doc.setFillColor(r, g, b); doc.rect(0, 0, 4, 54, 'F'); doc.setTextColor(30, 41, 59); }
  else { doc.setFillColor(30, 41, 59); doc.rect(0, 0, 90, 54, 'F'); doc.setFillColor(r, g, b); doc.rect(0, 0, 90, 2.5, 'F'); doc.setTextColor(255, 255, 255); }
  doc.setFont(f.pdfFont, 'bold'); doc.setFontSize(13); doc.text(name, 8, 16);
  doc.setFont(f.pdfFont, 'normal'); doc.setFontSize(9); doc.text(title, 8, 23); doc.setFontSize(8); doc.text(company, 8, 29); doc.text([phone, email].filter(Boolean).join('  •  '), 8, 42);
  doc.save(name.replace(/\s+/g, '_') + '_Card.pdf');
}

function generateLetterheadPDF() {
  if (!window.jspdf?.jsPDF) return alert('PDF library not loaded.');
  const { jsPDF } = window.jspdf, doc = new jsPDF(), t = getTheme('letterhead'), f = getFontConfig('letterhead'), tpl = designState.letterhead.template, [r, g, b] = t.rgb;
  const name = document.getElementById('lhName')?.value || 'Letterhead', tagline = document.getElementById('lhTagline')?.value || '';
  const contactLine = [document.getElementById('lhAddress')?.value || '', document.getElementById('lhContact')?.value || '', document.getElementById('lhWeb')?.value || ''].filter(Boolean).join('  |  ');
  if (tpl === 'banner') { doc.setFillColor(r, g, b); doc.rect(15, 14, 180, 28, 'F'); doc.setTextColor(255, 255, 255); doc.setFont(f.pdfFont, 'bold'); doc.setFontSize(18); doc.text(name, 20, 25); doc.setFont(f.pdfFont, 'normal'); doc.setFontSize(9); doc.text(`${tagline}  •  ${contactLine}`, 20, 34); }
  else { if (tpl === 'sidebar') { doc.setFillColor(r, g, b); doc.rect(15, 16, 3, 24, 'F'); } doc.setTextColor(30, 41, 59); doc.setFont(f.pdfFont, 'bold'); doc.setFontSize(20); doc.text(name, 22, 25); doc.setTextColor(r, g, b); doc.setFontSize(10); doc.text(tagline, 22, 32); doc.setFont(f.pdfFont, 'normal'); doc.setTextColor(100, 116, 139); doc.setFontSize(8.5); doc.text(contactLine, 22, 39); if (tpl === 'classic') { doc.setDrawColor(r, g, b); doc.line(20, 43, 190, 43); } }
  doc.save(name.replace(/\s+/g, '_') + '_Letterhead.pdf');
}

function generateEbookPDF(id) {
  if (!window.jspdf?.jsPDF) return alert('PDF library not loaded.');
  const { jsPDF } = window.jspdf, book = ebooks.find((b) => b.id === id) || ebooks[0], doc = new jsPDF();
  doc.setFontSize(20); doc.text(book.title, 20, 40); doc.save(book.title.replace(/\s+/g, '_') + '.pdf');
}

let activeAnnouncement = localStorage.getItem('rm_announcement') || 'Special Client Offer: Bundle CV + Cover Letter for great value!';
let activeOfferTag = localStorage.getItem('rm_offer_tag') || 'CLIENT OFFER';
let activeAnnFont = localStorage.getItem('rm_ann_font') || "'Inter', sans-serif";
let activeAnnAnim = localStorage.getItem('rm_ann_anim') || 'anim-bounce';
let adminPassword = localStorage.getItem('rm_admin_pass') || 'Edwin@1990';
let isAdmin = false;

function loginAdmin() {
  if ((document.getElementById('adminPass')?.value || '') === adminPassword) {
    isAdmin = true; document.getElementById('adminLogin').style.display = 'none'; document.getElementById('adminDashboard').style.display = 'block'; renderAdminDashboard();
  } else alert('Wrong password!');
}
function logoutAdmin() { isAdmin = false; document.getElementById('adminLogin').style.display = 'block'; document.getElementById('adminDashboard').style.display = 'none'; }

function renderAdminDashboard() {
  const dash = document.getElementById('adminDashboard');
  if (!dash) return;
  dash.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;"><h3>ResumeMint Admin</h3><button type="button" class="btn danger small" onclick="logoutAdmin()">Logout</button></div><div class="admin-stats"><div class="stat-card"><div class="number" id="liveVisitorsStat">${liveVisitors}</div><div class="label">Live Visitors</div></div><div class="stat-card"><div class="number" id="totalTrafficStat">${traffic}</div><div class="label">Total Visits</div></div><div class="stat-card"><div class="number">KES ${revenue}</div><div class="label">Revenue</div></div><div class="stat-card"><div class="number">${downloads}</div><div class="label">Downloads</div></div><div class="stat-card"><div class="number">${validCodes.length}</div><div class="label">Active Codes</div></div></div><div class="admin-panel"><h3><i class="fas fa-tags"></i> Pricing Controls (KES)</h3><div class="form-row"><div class="form-group"><label>Single Document</label><input type="number" id="admSinglePrice" value="${singleDocPrice}" min="1"></div><div class="form-group"><label>CV + Cover Bundle</label><input type="number" id="admBundlePrice" value="${bundleDocPrice}" min="1"></div></div><div class="form-group"><label>eBook Base Price</label><input type="number" id="admEbookPrice" value="${ebookBasePrice}" min="1"></div><button type="button" class="btn success" onclick="saveAdminPricing()"><i class="fas fa-save"></i> Save Prices</button></div><div class="admin-panel"><h3><i class="fas fa-bullhorn"></i> Announcement Banner</h3><div class="form-row"><div class="form-group"><label>Offer Tag</label><input type="text" id="admOfferTag" value="${activeOfferTag}"></div><div class="form-group"><label>Animation</label><select id="admAnnAnim"><option value="anim-bounce" ${activeAnnAnim === 'anim-bounce' ? 'selected' : ''}>Bounce & Glow</option><option value="anim-none" ${activeAnnAnim === 'anim-none' ? 'selected' : ''}>Calm Glow</option></select></div></div><div class="form-group"><label>Font</label><select id="admAnnFont"><option value="'Inter', sans-serif" ${activeAnnFont.includes('Inter') ? 'selected' : ''}>Inter</option><option value="'Lora', Georgia, serif" ${activeAnnFont.includes('Lora') ? 'selected' : ''}>Lora</option><option value="'Playfair Display', Georgia, serif" ${activeAnnFont.includes('Playfair') ? 'selected' : ''}>Playfair Display</option><option value="'Courier New', monospace" ${activeAnnFont.includes('Courier') ? 'selected' : ''}>Courier New</option></select></div><div class="form-group"><label>Message</label><input type="text" id="annInput" value="${activeAnnouncement}"></div><div style="display:flex;gap:10px;flex-wrap:wrap;"><button type="button" class="btn primary" onclick="saveAnnouncement()">Publish Banner</button><button type="button" class="btn outline" onclick="clearAnnouncement()">Hide Banner</button></div><div class="admin-promo-preview" style="font-family:${activeAnnFont};"><span class="offer-pill">${activeOfferTag || 'OFFER'}</span><span style="margin-left:8px;">${activeAnnouncement || 'No active announcement'}</span></div></div><div class="admin-panel"><h3><i class="fas fa-key"></i> M-Pesa Codes</h3><div style="display:flex;gap:10px;flex-wrap:wrap;"><input type="text" id="newCodeInput" placeholder="Custom code" style="flex:1;padding:12px;background:var(--bg);border:1px solid var(--bg-light);border-radius:10px;color:white;text-transform:uppercase;"><button type="button" class="btn success" onclick="addMpesaCode()">Add</button><button type="button" class="btn outline" onclick="generateRandomCode()">Random Code</button></div><div class="code-list">${validCodes.map((c) => `<div class="code-item"><span>${c}</span><button type="button" class="btn danger small" onclick="removeMpesaCode('${c}')">Delete</button></div>`).join('')}</div></div><div class="admin-panel"><h3><i class="fas fa-lock"></i> Change Admin Password</h3><div style="display:flex;gap:10px;flex-wrap:wrap;"><input type="password" id="newAdminPass" placeholder="New password" style="flex:1;padding:12px;background:var(--bg);border:1px solid var(--bg-light);border-radius:10px;color:white;"><button type="button" class="btn primary" onclick="changeAdminPassword()">Update</button></div></div>`;
  refreshLiveVisitors();
}

function saveAdminPricing() {
  const s = parseInt(document.getElementById('admSinglePrice')?.value || '', 10), b = parseInt(document.getElementById('admBundlePrice')?.value || '', 10), e = parseInt(document.getElementById('admEbookPrice')?.value || '', 10);
  if (s > 0) { singleDocPrice = s; localStorage.setItem('rm_single_price', String(s)); }
  if (b > 0) { bundleDocPrice = b; localStorage.setItem('rm_bundle_price', String(b)); }
  if (e > 0) { ebookBasePrice = e; localStorage.setItem('rm_ebook_price', String(e)); }
  renderCVBuilder(); renderCoverBuilder(); renderCardBuilder(); renderLetterheadBuilder(); renderEbooks(); renderBillingSection(); renderAdminDashboard();
  alert('Pricing updated!');
}

async function addMpesaCode() {
  const inp = document.getElementById('newCodeInput'), code = (inp?.value || '').trim().toUpperCase();
  if (!code || validCodes.includes(code)) return;validCodes.unshift(code); localStorage.setItem('rm_codes', JSON.stringify(validCodes)); await cloudOp('validCodes', 'PUT', validCodes);
  inp.value = ''; renderAdminDashboard();
}

async function generateRandomCode() {
  try {
    const res = await fetch(`${API_BASE_URL}/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
    const rawText = await res.text();
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${rawText}`);
    const data = JSON.parse(rawText);
    const code = data.code || data.accessCode;
    if (!code) throw new Error(`Missing code in response: ${rawText}`);
    if (!validCodes.includes(code)) validCodes.unshift(code);
    renderAdminDashboard();
    alert(`Live KV code created: ${code}`);
  } catch (err) {
    alert(`API error: ${err.message || err}`);
  }
}


async function removeMpesaCode(code) {
  validCodes = validCodes.filter((c) => c !== code); localStorage.setItem('rm_codes', JSON.stringify(validCodes)); await cloudOp('validCodes', 'PUT', validCodes);
  renderAdminDashboard();
}

function saveAnnouncement() {
  activeAnnouncement = (document.getElementById('annInput')?.value || '').trim();
  activeOfferTag = (document.getElementById('admOfferTag')?.value || 'OFFER').trim();
  activeAnnFont = document.getElementById('admAnnFont')?.value || "'Inter', sans-serif";
  activeAnnAnim = document.getElementById('admAnnAnim')?.value || 'anim-bounce';
  localStorage.setItem('rm_announcement', activeAnnouncement); localStorage.setItem('rm_offer_tag', activeOfferTag); localStorage.setItem('rm_ann_font', activeAnnFont); localStorage.setItem('rm_ann_anim', activeAnnAnim);
  showAnnouncement(); renderAdminDashboard();
}

function clearAnnouncement() { activeAnnouncement = ''; localStorage.removeItem('rm_announcement'); showAnnouncement(); renderAdminDashboard(); }

function showAnnouncement() {
  const bar = document.getElementById('announcementBar');
  if (!bar) return;
  if (activeAnnouncement) {
    bar.className = `announcement-bar ${activeAnnAnim || ''}`.trim(); bar.style.display = 'flex'; bar.style.fontFamily = activeAnnFont;
    bar.innerHTML = `<span class="offer-pill">${activeOfferTag || 'OFFER'}</span><span class="ann-text">${activeAnnouncement}</span><span class="close-ann" onclick="document.getElementById('announcementBar').style.display='none'">&times;</span>`;
  } else bar.style.display = 'none';
}

function changeAdminPassword() {
  const inp = document.getElementById('newAdminPass'), p = (inp?.value || '').trim();
  if (p.length < 4) return alert('Min 4 characters');
  adminPassword = p; localStorage.setItem('rm_admin_pass', p); inp.value = ''; alert('Password updated!');
}
