const DEFAULT_SINGLE_PRICE = 50;
const DEFAULT_BUNDLE_PRICE = 80;
const DEFAULT_EBOOK_PRICE = 50;
const DEFAULT_STUDY_PRICE = 50;
const DEFAULT_MAG_PRICE = 50;
const CLOUD_SYNC_URL = '';
const API_BASE_URL = 'https://resumemint-api.edwin-kereu.workers.dev';

let singleDocPrice = JSON.parse(localStorage.getItem('rm_single_price') || String(DEFAULT_SINGLE_PRICE));
let bundleDocPrice = JSON.parse(localStorage.getItem('rm_bundle_price') || String(DEFAULT_BUNDLE_PRICE));
let ebookBasePrice = JSON.parse(localStorage.getItem('rm_ebook_price') || String(DEFAULT_EBOOK_PRICE));
let currentDownloadType = null;
let currentEbookId = null;
let currentStudyId = null;
let currentMagazineId = null;

let validCodes = JSON.parse(localStorage.getItem('rm_codes') || '[]');
let usedCodes = JSON.parse(localStorage.getItem('rm_used_codes') || '[]');
let downloads = JSON.parse(localStorage.getItem('rm_downloads') || '0');
let revenue = JSON.parse(localStorage.getItem('rm_revenue') || '0');
let traffic = JSON.parse(localStorage.getItem('rm_traffic') || '0');
let liveVisitors = 1;

const VISITOR_ID = sessionStorage.getItem('rm_visitor_id') || ('v_' + Math.random().toString(36).slice(2, 10));
sessionStorage.setItem('rm_visitor_id', VISITOR_ID);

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
      if (el && typeof data[id] === 'string' && data[id].length > 0) el.value = data[id];
    });
    updateCVPreview();
    updateCoverPreview();
    updateCardPreview();
    updateLetterheadPreview();
  } catch (_) {}
}

async function apiGenerateCode() {
  const res = await fetch(`${API_BASE_URL.replace(/\/$/, '')}/generate`, { method: 'POST' });
  const data = await res.json();
  if (!res.ok || !data?.success || !data?.code) throw new Error(data?.error || 'Failed to generate code');
  return String(data.code).trim().toUpperCase();
}

async function apiVerifyCode(rawCode) {
  const code = (rawCode || '').trim().toUpperCase();
  if (!code) return { valid: false, error: 'Enter code' };
  const res = await fetch(`${API_BASE_URL.replace(/\/$/, '')}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code })
  });
  const data = await res.json().catch(() => ({}));
  return { valid: Boolean(res.ok && data?.valid), error: data?.error || 'Invalid or already used code.' };
}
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
  if (!CLOUD_SYNC_URL) { liveVisitors = 1; return; }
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
  renderStudyCentre();
  renderMagazine();
  renderBillingSection();
  renderCVBuilder();
  renderCoverBuilder();
  renderCardBuilder();
  renderLetterheadBuilder();
  restoreUserDrafts();
  syncDocCustomizersFromState();
  injectWhatsAppButton();
  setInterval(refreshLiveVisitors, 15000);

  document.addEventListener('input', (e) => {
    if (e.target && DRAFT_FIELDS.includes(e.target.id)) scheduleDraftSave();
  });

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
else initApp();const COLOR_THEMES = {
  charcoal: { hex: '#111827', rgb: [17, 24, 39],    softBg: '#e5e7eb', softText: '#111827', dark: '#030712' },
  crimson:  { hex: '#b91c1c', rgb: [185, 28, 28],   softBg: '#fee2e2', softText: '#991b1b', dark: '#450a0a' },
  rose:     { hex: '#db2777', rgb: [219, 39, 119],  softBg: '#fce7f3', softText: '#9d174d', dark: '#500724' },
  purple:   { hex: '#6d28d9', rgb: [109, 40, 217],  softBg: '#ede9fe', softText: '#5b21b6', dark: '#2e1065' },
  indigo:   { hex: '#3730a3', rgb: [55, 48, 163],   softBg: '#e0e7ff', softText: '#3730a3', dark: '#1e1b4b' },
  blue:     { hex: '#1d4ed8', rgb: [29, 78, 216],   softBg: '#dbeafe', softText: '#1e40af', dark: '#172554' },
  sky:      { hex: '#0284c7', rgb: [2, 132, 199],   softBg: '#e0f2fe', softText: '#0369a1', dark: '#0c4a6e' },
  cyan:     { hex: '#0891b2', rgb: [8, 145, 178],   softBg: '#cffafe', softText: '#155e75', dark: '#083344' },
  teal:     { hex: '#0f766e', rgb: [15, 118, 110],  softBg: '#ccfbf1', softText: '#115e59', dark: '#042f2e' },
  emerald:  { hex: '#047857', rgb: [4, 120, 87],    softBg: '#d1fae5', softText: '#065f46', dark: '#022c22' },
  orange:   { hex: '#ea580c', rgb: [234, 88, 12],   softBg: '#ffedd5', softText: '#9a3412', dark: '#431407' },
  slate:    { hex: '#475569', rgb: [71, 85, 105],   softBg: '#f1f5f9', softText: '#334155', dark: '#0f172a' }
};

const FONT_OPTIONS = {
  inter:            { label: 'Inter',             cssFamily: "'Inter', sans-serif",              pdfFont: 'helvetica' },
  poppins:          { label: 'Poppins',           cssFamily: "'Poppins', sans-serif",            pdfFont: 'helvetica' },
  roboto:           { label: 'Roboto',            cssFamily: "'Roboto', sans-serif",             pdfFont: 'helvetica' },
  montserrat:       { label: 'Montserrat',        cssFamily: "'Montserrat', sans-serif",         pdfFont: 'helvetica' },
  opensans:         { label: 'Open Sans',         cssFamily: "'Open Sans', sans-serif",          pdfFont: 'helvetica' },
  nunito:           { label: 'Nunito',            cssFamily: "'Nunito', sans-serif",             pdfFont: 'helvetica' },
  ubuntu:           { label: 'Ubuntu',            cssFamily: "'Ubuntu', sans-serif",             pdfFont: 'helvetica' },
  rubik:            { label: 'Rubik',             cssFamily: "'Rubik', sans-serif",              pdfFont: 'helvetica' },
  worksans:         { label: 'Work Sans',         cssFamily: "'Work Sans', sans-serif",          pdfFont: 'helvetica' },
  dmsans:           { label: 'DM Sans',           cssFamily: "'DM Sans', sans-serif",            pdfFont: 'helvetica' },
  raleway:          { label: 'Raleway',           cssFamily: "'Raleway', sans-serif",            pdfFont: 'helvetica' },
  oswald:           { label: 'Oswald',            cssFamily: "'Oswald', sans-serif",             pdfFont: 'helvetica' },
  lora:             { label: 'Lora',              cssFamily: "'Lora', Georgia, serif",           pdfFont: 'times' },
  playfair:         { label: 'Playfair Display',  cssFamily: "'Playfair Display', Georgia, serif", pdfFont: 'times' },
  merriweather:     { label: 'Merriweather',      cssFamily: "'Merriweather', Georgia, serif",   pdfFont: 'times' },
  sourceserif:      { label: 'Source Serif 4',    cssFamily: "'Source Serif 4', Georgia, serif", pdfFont: 'times' },
  ptserif:          { label: 'PT Serif',          cssFamily: "'PT Serif', Georgia, serif",       pdfFont: 'times' },
  librebaskerville: { label: 'Libre Baskerville', cssFamily: "'Libre Baskerville', Georgia, serif", pdfFont: 'times' },
  jetbrainsmono:    { label: 'JetBrains Mono',    cssFamily: "'JetBrains Mono', monospace",      pdfFont: 'courier' },
  sourcecodepro:    { label: 'Source Code Pro',   cssFamily: "'Source Code Pro', monospace",     pdfFont: 'courier' },
  arial:            { label: 'Arial',             cssFamily: "Arial, Helvetica, sans-serif",     pdfFont: 'helvetica' },
  georgia:          { label: 'Georgia',           cssFamily: "Georgia, 'Times New Roman', serif",  pdfFont: 'times' },
  times:            { label: 'Times New Roman',   cssFamily: "'Times New Roman', Times, serif",  pdfFont: 'times' },
  courier:          { label: 'Courier New',       cssFamily: "'Courier New', Courier, monospace",  pdfFont: 'courier' }
};

const designState = {
  cv:         { template: 'sidebar-left', color: 'teal', customHex: '#0f766e', useCustom: false, font: 'inter', fontSize: 15, textColor: '#1e293b' },
  cover:      { template: 'header-band',  color: 'teal', customHex: '#0f766e', useCustom: false, font: 'inter', fontSize: 15, textColor: '#1e293b', autoGenerated: true },
  card:       { template: 'sidebar-left', color: 'teal', customHex: '#0f766e', useCustom: false, font: 'inter', fontSize: 15, textColor: '#1e293b' },
  letterhead: { template: 'header-band',  color: 'teal', customHex: '#0f766e', useCustom: false, font: 'inter', fontSize: 15, textColor: '#1e293b' }
};

function hexToRgb(hex) {
  const clean = (hex || '#0f766e').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function getTheme(key) {
  const st = designState[key] || { color: 'teal', customHex: '#0f766e', useCustom: false };
  if (st.useCustom) {
    const rgb = hexToRgb(st.customHex);
    return { hex: st.customHex, rgb, softBg: `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.14)`, softText: st.customHex, dark: `rgb(${Math.max(0, rgb[0] - 55)},${Math.max(0, rgb[1] - 55)},${Math.max(0, rgb[2] - 55)})` };
  }
  return COLOR_THEMES[st.color] || COLOR_THEMES.teal;
}

function getFontConfig(key) {
  return FONT_OPTIONS[designState[key]?.font] || FONT_OPTIONS.inter;
}

function getDocStyleVars(key) {
  const st = designState[key] || {};
  const theme = getTheme(key);
  const font = getFontConfig(key);
  const fontSize = Math.min(50, Math.max(1, Number(st.fontSize || 15)));
  const textColor = st.textColor || '#1e293b';
  return { theme, font, fontSize, textColor, rgb: hexToRgb(textColor), accentRgb: hexToRgb(theme.hex) };
}

function refreshBuilderByKey(key) {
  if (key === 'cv') updateCVPreview();
  else if (key === 'cover') updateCoverPreview();
  else if (key === 'card') updateCardPreview();
  else if (key === 'letterhead') updateLetterheadPreview();
}

function syncDocCustomizersFromState() {
  document.querySelectorAll('.doc-customizer').forEach((box) => {
    const key = box.dataset.docType;
    const st = designState[key];
    if (!st) return;

    const fontSel = box.querySelector('.doc-font-select');
    if (fontSel && !fontSel.options.length) {
      Object.entries(FONT_OPTIONS).forEach(([k, cfg]) => {
        const opt = document.createElement('option');
        opt.value = k;
        opt.textContent = cfg.label;
        opt.style.fontFamily = cfg.cssFamily;
        fontSel.appendChild(opt);
      });
    }
if (fontSel) fontSel.value = st.font;

    const sizeSel = box.querySelector('.doc-size-select');
    if (sizeSel && !sizeSel.options.length) {
      for (let i = 1; i <= 50; i += 1) {
        const opt = document.createElement('option');
        opt.value = String(i);
        opt.textContent = `${i}`;
        sizeSel.appendChild(opt);
      }
    }
    if (sizeSel) sizeSel.value = String(st.fontSize || 15);

    const tplSel = box.querySelector('.doc-template-select');
    if (tplSel && st.template) tplSel.value = st.template;

    const activeTheme = getTheme(key);
    const accentPicker = box.querySelector('.doc-accent-picker');
    if (accentPicker) accentPicker.value = activeTheme.hex;

    const textPicker = box.querySelector('.doc-text-picker');
    if (textPicker) textPicker.value = st.textColor || '#1e293b';

    box.querySelectorAll('.dot-btn').forEach((dot) => {
      dot.classList.toggle('active', (dot.dataset.color || '').toLowerCase() === activeTheme.hex.toLowerCase());
    });

    if (!box.dataset.bound) {
      box.dataset.bound = '1';
      tplSel?.addEventListener('change', (e) => { st.template = e.target.value; refreshBuilderByKey(key); });
      fontSel?.addEventListener('change', (e) => { if (FONT_OPTIONS[e.target.value]) { st.font = e.target.value; refreshBuilderByKey(key); } });
      sizeSel?.addEventListener('change', (e) => { st.fontSize = Math.min(50, Math.max(1, parseInt(e.target.value, 10) || 15)); refreshBuilderByKey(key); });
      accentPicker?.addEventListener('input', (e) => { st.customHex = e.target.value; st.useCustom = true; box.querySelectorAll('.dot-btn').forEach((d) => d.classList.remove('active')); refreshBuilderByKey(key); });
      textPicker?.addEventListener('input', (e) => { st.textColor = e.target.value; refreshBuilderByKey(key); });
      box.querySelectorAll('.dot-btn').forEach((dot) => {
        dot.addEventListener('click', () => {
          const col = dot.dataset.color;
          if (!col) return;
          st.customHex = col;
          st.useCustom = true;
          if (accentPicker) accentPicker.value = col;
          box.querySelectorAll('.dot-btn').forEach((d) => d.classList.toggle('active', d === dot));
          refreshBuilderByKey(key);
        });
      });
    }
  });
}
function applyPreviewFrameStyle(previewEl, key) {
  const { theme, font, fontSize, textColor } = getDocStyleVars(key);
  previewEl.classList.add('doc-styled-target');
  previewEl.style.setProperty('--doc-font', font.cssFamily);
  previewEl.style.setProperty('--doc-font-size', `${fontSize}px`);
  previewEl.style.setProperty('--doc-accent', theme.hex);
  previewEl.style.setProperty('--doc-text-color', textColor);
}

function renderCVBuilder() {
  const el = document.getElementById('cvBuilder');
  if (!el) return;
  el.innerHTML = `<div class="builder-grid"><div class="form-card"><h3><i class="fas fa-edit"></i> CV & Target Vacancy</h3><div class="form-row"><div class="form-group"><label>Target Job Vacancy</label><input type="text" id="cvTargetRole" placeholder="e.g. Operations Supervisor" oninput="generateCoverFromCV(false);updateCVPreview();"></div><div class="form-group"><label>Target Company</label><input type="text" id="cvTargetCompany" placeholder="e.g. Highlands Dairy Ltd" oninput="generateCoverFromCV(false);updateCVPreview();"></div></div><div class="form-group"><label>Full Name</label><input type="text" id="cvName" placeholder="Your Full Name" oninput="generateCoverFromCV(false);updateCVPreview();"></div><div class="form-row"><div class="form-group"><label>Email</label><input type="email" id="cvEmail" placeholder="name@email.com" oninput="generateCoverFromCV(false);updateCVPreview();"></div><div class="form-group"><label>Phone</label><input type="text" id="cvPhone" placeholder="+254 7XX XXX XXX" oninput="generateCoverFromCV(false);updateCVPreview();"></div></div><div class="form-group"><label>Location</label><input type="text" id="cvLocation" placeholder="Nairobi, Kenya" oninput="generateCoverFromCV(false);updateCVPreview();"></div><div class="form-group"><label>Current / Core Title</label><input type="text" id="cvTitle" placeholder="Operations & Records Clerk" oninput="generateCoverFromCV(false);updateCVPreview();"></div><div class="form-group"><label>Professional Summary</label><textarea id="cvSummary" placeholder="Brief summary of strengths..." oninput="generateCoverFromCV(false);updateCVPreview();"></textarea></div><div class="form-group"><label>Experience (one per line)</label><textarea id="cvExp" placeholder="2024–Present: Role – Key responsibilities" oninput="generateCoverFromCV(false);updateCVPreview();"></textarea></div><div class="form-group"><label>Education</label><textarea id="cvEdu" placeholder="Certificate / Diploma – Institution" oninput="updateCVPreview()"></textarea></div><div class="form-group"><label>Skills (comma separated)</label><input type="text" id="cvSkills" placeholder="Reporting, Coordination, Excel" oninput="generateCoverFromCV(false);updateCVPreview();"></div><div class="bundle-actions"><button type="button" class="btn outline small" style="flex:1;" onclick="generateCoverFromCV(true);showSection('cover');"><i class="fas fa-magic"></i> Preview Cover Letter</button></div><div class="bundle-actions" style="margin-top:12px;"><button type="button" class="btn primary" style="flex:1;" onclick="requestDownload('cv')"><i class="fas fa-file-pdf"></i> CV Only (KES ${singleDocPrice})</button><button type="button" class="btn success" style="flex:1;" onclick="requestDownload('bundle')"><i class="fas fa-layer-group"></i> CV + Cover (KES ${bundleDocPrice})</button></div></div><div class="preview-card"><h3><i class="fas fa-eye"></i> Live CV Preview (A4)</h3><div class="preview-area" id="cvPreview"></div></div></div>`;
  syncDocCustomizersFromState();
  updateCVPreview();
}
function updateCVPreview() {
  const preview = document.getElementById('cvPreview');
  if (!preview) return;
  const { theme: t, font: f, fontSize: sz, textColor: txt } = getDocStyleVars('cv');
  const tpl = designState.cv.template;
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
  const expHtml = exp.split('\n').filter((l) => l.trim()).map((l) => `<p style="margin:6px 0;font-size:${sz}px;color:${txt};">${l}</p>`).join('');
  const eduHtml = edu.split('\n').filter((l) => l.trim()).map((l) => `<p style="margin:6px 0;font-size:${sz}px;color:${txt};">${l}</p>`).join('');
  const skillsHtml = skills.split(',').filter((s) => s.trim()).map((s) => `<span style="display:inline-block;background:${t.softBg};color:${t.softText};padding:3px 10px;border-radius:20px;font-size:${Math.max(8, Math.round(sz * 0.85))}px;margin:3px;font-weight:500;">${s.trim()}</span>`).join('');
  const roleBadge = targetRole ? `<p style="font-size:${Math.max(9, Math.round(sz * 0.9))}px;margin:2px 0 6px;color:${txt};"><strong>Target Vacancy:</strong> ${targetRole}</p>` : '';
  const hSz = Math.max(10, Math.round(sz * 0.95));
  const tSz = Math.max(14, Math.round(sz * 1.7));
  const body = `<h3 style="font-size:${hSz}px;color:${t.hex};text-transform:uppercase;letter-spacing:1px;margin-top:14px;">Summary</h3><p style="font-size:${sz}px;color:${txt};">${summary}</p><h3 style="font-size:${hSz}px;color:${t.hex};text-transform:uppercase;letter-spacing:1px;margin-top:14px;">Experience</h3>${expHtml || `<p style="font-size:${sz}px;color:${txt};opacity:0.65;">Add experience...</p>`}<h3 style="font-size:${hSz}px;color:${t.hex};text-transform:uppercase;letter-spacing:1px;margin-top:14px;">Education</h3>${eduHtml || `<p style="font-size:${sz}px;color:${txt};opacity:0.65;">Add education...</p>`}<h3 style="font-size:${hSz}px;color:${t.hex};text-transform:uppercase;letter-spacing:1px;margin-top:14px;">Skills</h3><div style="margin-top:8px;">${skillsHtml || `<span style="color:${txt};opacity:0.65;font-size:${sz}px;">Add skills...</span>`}</div>`;
  let header = `<div style="border-left:5px solid ${t.hex};padding-left:16px;margin-bottom:16px;"><h1 style="font-size:${tSz}px;margin:0;color:${txt};">${name}</h1><p style="color:${t.hex};font-weight:600;margin:4px 0;">${title}</p>${roleBadge}<p style="font-size:${Math.max(9, Math.round(sz * 0.88))}px;color:${txt};opacity:0.8;">${email} | ${phone} | ${location}</p></div>`;
  if (tpl === 'header-band') header = `<div style="background:${t.hex};color:#fff;padding:20px;border-radius:10px;margin-bottom:16px;"><h1 style="font-size:${tSz}px;margin:0;color:#fff;">${name}</h1><p style="font-weight:600;margin:4px 0;color:#fff;">${title}</p>${roleBadge}<p style="font-size:${Math.max(9, Math.round(sz * 0.88))}px;color:#fff;opacity:0.92;">${email} | ${phone} | ${location}</p></div>`;
  else if (tpl === 'clean-modern' || tpl === 'classic-serif') header = `<h1 style="font-size:${tSz}px;margin:0;color:${txt};">${name}</h1><p style="color:${t.hex};font-weight:600;margin:4px 0;">${title}</p>${roleBadge}<p style="font-size:${Math.max(9, Math.round(sz * 0.88))}px;color:${txt};opacity:0.8;margin-bottom:12px;">${email} | ${phone} | ${location}</p><hr style="border:none;border-top:2px solid ${t.hex};margin:12px 0;">`;
  preview.innerHTML = `<div class="doc-styled-target" style="font-family:${f.cssFamily};font-size:${sz}px;color:${txt};">${header}${body}</div>`;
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
  el.innerHTML = `<div class="builder-grid"><div class="form-card"><h3><i class="fas fa-envelope-open-text"></i> Cover Letter</h3><div class="form-group"><label>Full Name</label><input type="text" id="clName" oninput="updateCoverPreview()"></div><div class="form-group"><label>Contact</label><input type="text" id="clContact" oninput="updateCoverPreview()"></div><div class="form-row"><div class="form-group"><label>Date</label><input type="text" id="clDate" value="${new Date().toLocaleDateString('en-GB')}" oninput="updateCoverPreview()"></div><div class="form-group"><label>Target Job Vacancy</label><input type="text" id="clPosition" oninput="updateCoverPreview()"></div></div><div class="form-group"><label>Company / Organization</label><input type="text" id="clCompany" oninput="updateCoverPreview()"></div><div class="form-group"><label>Cover Letter Body</label><textarea id="clBody" rows="8" oninput="designState.cover.autoGenerated=false;updateCoverPreview();"></textarea></div><div class="bundle-actions"><button type="button" class="btn primary" style="flex:1;" onclick="requestDownload('cover')"><i class="fas fa-file-pdf"></i> Cover Only (KES ${singleDocPrice})</button><button type="button" class="btn success" style="flex:1;" onclick="requestDownload('bundle')"><i class="fas fa-layer-group"></i> CV + Cover (KES ${bundleDocPrice})</button></div></div><div class="preview-card"><h3><i class="fas fa-eye"></i> Live Cover Letter Preview (A4)</h3><div class="preview-area" id="coverPreview"></div></div></div>`;
  syncDocCustomizersFromState();
  generateCoverFromCV(true);
}

function updateCoverPreview() {
  const preview = document.getElementById('coverPreview');
  if (!preview) return;
  const { theme: t, font: f, fontSize: sz, textColor: txt } = getDocStyleVars('cover');
  const name = document.getElementById('clName')?.value || 'Your Name';
  const contact = document.getElementById('clContact')?.value || 'your@email.com | +254...';
  const date = document.getElementById('clDate')?.value || '';
  const company = document.getElementById('clCompany')?.value || 'Hiring Manager';
  const position = document.getElementById('clPosition')?.value || 'the advertised position';
  const body = document.getElementById('clBody')?.value || buildMatchedCoverLetterText();
  preview.innerHTML = `<div class="doc-styled-target" style="font-family:${f.cssFamily};font-size:${sz}px;color:${txt};"><p style="font-size:${Math.max(12, Math.round(sz * 1.15))}px;font-weight:700;margin-bottom:2px;color:${txt};">${name}</p><p style="font-size:${Math.max(9, Math.round(sz * 0.85))}px;color:${txt};opacity:0.75;margin-bottom:14px;">${contact}</p><hr style="border:none;border-top:2px solid ${t.hex};margin-bottom:14px;"><p style="margin-bottom:10px;color:${txt};">${date}</p><p style="margin-bottom:10px;color:${txt};"><strong>${company}</strong></p><p style="color:${t.hex};margin-bottom:14px;"><strong>Application for: ${position}</strong></p><div style="white-space:pre-wrap;line-height:1.65;color:${txt};">${body}</div><p style="margin-top:22px;color:${txt};">Sincerely,<br><strong>${name}</strong></p></div>`;
}

function renderCardBuilder() {
  const el = document.getElementById('cardBuilder');
  if (!el) return;
  el.innerHTML = `<div class="builder-grid"><div class="form-card"><h3><i class="fas fa-id-card"></i> Business Card</h3><div class="form-group"><label>Full Name</label><input type="text" id="bcName" oninput="updateCardPreview()"></div><div class="form-group"><label>Job Title</label><input type="text" id="bcTitle" oninput="updateCardPreview()"></div><div class="form-group"><label>Company</label><input type="text" id="bcCompany" oninput="updateCardPreview()"></div><div class="form-group"><label>Phone</label><input type="text" id="bcPhone" oninput="updateCardPreview()"></div><div class="form-group"><label>Email</label><input type="text" id="bcEmail" oninput="updateCardPreview()"></div><div class="form-group"><label>Website / Location</label><input type="text" id="bcWeb" oninput="updateCardPreview()"></div><button type="button" class="btn primary" style="width:100%;" onclick="requestDownload('card')"><i class="fas fa-download"></i> Download PDF (KES ${singleDocPrice})</button></div><div class="preview-card"><h3><i class="fas fa-eye"></i> Preview</h3><div class="preview-area" id="cardPreview"></div></div></div>`;
  syncDocCustomizersFromState();
  updateCardPreview();
}
function updateCardPreview() {
  const preview = document.getElementById('cardPreview');
  if (!preview) return;
  const { theme: t, font: f, fontSize: sz, textColor: txt } = getDocStyleVars('card');
  const tpl = designState.card.template;
  const name = document.getElementById('bcName')?.value || 'Your Name';
  const title = document.getElementById('bcTitle')?.value || 'Job Title';
  const company = document.getElementById('bcCompany')?.value || 'Company';
  const phone = document.getElementById('bcPhone')?.value || 'Phone';
  const email = document.getElementById('bcEmail')?.value || 'Email';
  const web = document.getElementById('bcWeb')?.value || 'Website';

  const bodyPx = Math.max(10, Math.min(18, Math.round(sz * 0.85)));
  const namePx = Math.max(15, Math.min(24, Math.round(bodyPx * 1.35)));
  const metaPx = Math.max(9, Math.min(14, Math.round(bodyPx * 0.85)));

  const isBanner = tpl === 'header-band';
  const cardBg = isBanner ? `linear-gradient(135deg,${t.hex},${t.dark})` : '#ffffff';
  const borderCss = tpl === 'clean-modern'
    ? `border:2px solid ${t.hex};border-left:7px solid ${t.hex};`
    : `border:1px solid #e2e8f0;border-left:7px solid ${t.hex};`;

  preview.innerHTML = `<div class="doc-styled-target" style="font-family:${f.cssFamily};font-size:${bodyPx}px;background:${cardBg};${borderCss}color:${txt};display:flex;flex-direction:column;justify-content:center;gap:4px;"><div style="font-size:${namePx}px;font-weight:700;line-height:1.2;color:${txt};">${name}</div><div style="font-size:${bodyPx}px;font-weight:600;color:${isBanner ? txt : t.hex};">${title}</div><div style="font-size:${metaPx}px;color:${txt};opacity:0.85;">${company}</div><div style="margin-top:8px;font-size:${metaPx}px;line-height:1.45;color:${txt};"><div>${phone}</div><div>${email}</div><div>${web}</div></div></div>`;
}


function renderLetterheadBuilder() {
  const el = document.getElementById('letterheadBuilder');
  if (!el) return;
  el.innerHTML = `<div class="builder-grid"><div class="form-card"><h3><i class="fas fa-file-signature"></i> Letterhead</h3><div class="form-group"><label>Company Name</label><input type="text" id="lhName" oninput="updateLetterheadPreview()"></div><div class="form-group"><label>Tagline</label><input type="text" id="lhTagline" oninput="updateLetterheadPreview()"></div><div class="form-group"><label>Address</label><input type="text" id="lhAddress" oninput="updateLetterheadPreview()"></div><div class="form-group"><label>Phone & Email</label><input type="text" id="lhContact" oninput="updateLetterheadPreview()"></div><div class="form-group"><label>Website</label><input type="text" id="lhWeb" oninput="updateLetterheadPreview()"></div><button type="button" class="btn primary" style="width:100%;" onclick="requestDownload('letterhead')"><i class="fas fa-download"></i> Download PDF (KES ${singleDocPrice})</button></div><div class="preview-card"><h3><i class="fas fa-eye"></i> Preview</h3><div class="preview-area" id="letterheadPreview"></div></div></div>`;
  syncDocCustomizersFromState();
  updateLetterheadPreview();
}

function updateLetterheadPreview() {
  const preview = document.getElementById('letterheadPreview');
  if (!preview) return;
  const { theme: t, font: f, fontSize: sz, textColor: txt } = getDocStyleVars('letterhead');
  const tpl = designState.letterhead.template;
  const name = document.getElementById('lhName')?.value || 'Your Company';
  const tagline = document.getElementById('lhTagline')?.value || 'Professional Excellence';
  const address = document.getElementById('lhAddress')?.value || 'Nairobi, Kenya';
  const contact = document.getElementById('lhContact')?.value || '+254 7XX XXX XXX | email@company.com';
  const web = document.getElementById('lhWeb')?.value || 'www.company.com';
  const tSz = Math.max(15, Math.round(sz * 1.65));
  let header = `<div style="background:${t.hex};color:#fff;padding:18px;border-radius:10px;margin-bottom:20px;"><h1 style="margin:0;font-size:${tSz}px;color:#fff;">${name}</h1><p style="margin:4px 0;color:#fff;opacity:0.95;">${tagline}</p><p style="margin:8px 0 0;font-size:${Math.max(9, Math.round(sz * 0.85))}px;color:#fff;opacity:0.9;">${address} | ${contact} | ${web}</p></div>`;
  if (tpl === 'sidebar-left') header = `<div style="border-left:5px solid ${t.hex};padding-left:16px;padding-bottom:10px;margin-bottom:20px;"><h1 style="margin:0;font-size:${tSz}px;color:${txt};">${name}</h1><p style="margin:4px 0;color:${t.hex};font-weight:600;">${tagline}</p><p style="margin:8px 0 0;font-size:${Math.max(9, Math.round(sz * 0.85))}px;color:${txt};opacity:0.75;">${address} | ${contact} | ${web}</p></div>`;
  else if (tpl === 'clean-modern') header = `<div style="border-bottom:3px solid ${t.hex};padding-bottom:14px;margin-bottom:20px;"><h1 style="margin:0;font-size:${tSz}px;color:${txt};">${name}</h1><p style="margin:4px 0;color:${t.hex};font-weight:500;">${tagline}</p><p style="margin:8px 0 0;font-size:${Math.max(9, Math.round(sz * 0.85))}px;color:${txt};opacity:0.75;">${address} | ${contact} | ${web}</p></div>`;
  preview.innerHTML = `<div class="doc-styled-target" style="font-family:${f.cssFamily};font-size:${sz}px;color:${txt};width:100%;">${header}<p style="color:${txt};opacity:0.65;">[Your letter content appears below]</p></div>`;
}
const ebooks = [
  { id: 1, title: 'Ultimate CV Writing Guide 2026', desc: 'Master modern ATS-friendly CV writing techniques', priceOffset: 0, icon: 'fa-file-alt' },
  { id: 2, title: 'Cover Letter Secrets', desc: 'Write persuasive cover letters that land interviews', priceOffset: -10, icon: 'fa-envelope' },
  { id: 3, title: 'Personal Branding Mastery', desc: 'Build a powerful career and LinkedIn presence', priceOffset: 10, icon: 'fa-user-tie' },
  { id: 4, title: 'Interview Success Blueprint', desc: 'Answer tough questions and negotiate higher pay', priceOffset: 5, icon: 'fa-comments' }
];
let customEbooks = JSON.parse(localStorage.getItem('rm_custom_ebooks') || '[]');
let studyMaterials = JSON.parse(localStorage.getItem('rm_study_materials') || 'null') || [
  { id: 101, title: 'Lesson Plan & Scheme Template Pack', audience: 'Teachers', desc: 'Structured lesson plan layouts, objectives, and assessment notes.', price: 100, icon: 'fa-chalkboard-teacher' },
  { id: 102, title: 'Study Notes & Exam Revision Sheet', audience: 'Students', desc: 'Topic summaries, revision checklists, and study planning notes.', price: 50, icon: 'fa-graduation-cap' }
];
let magazineItems = JSON.parse(localStorage.getItem('rm_magazine_items') || 'null') || [
  { id: 201, title: 'Career & Workplace Digest – Issue 1', audience: 'Readers', desc: 'Insights on career growth, productivity, and workplace skills.', price: 50, icon: 'fa-newspaper' }
];

let catalogSearchQuery = '';

const getAllEbooks = () => [...ebooks, ...customEbooks];
const getEbookPrice = (b) => {
  if (b && typeof b.price === 'number' && !Number.isNaN(b.price)) return Math.max(0, b.price);
  return Math.max(10, Number(ebookBasePrice || DEFAULT_EBOOK_PRICE) + (b?.priceOffset || 0));
};
const getStudyPrice = (s) => Math.max(0, Number(s?.price ?? DEFAULT_STUDY_PRICE) || 0);
const getMagazinePrice = (m) => Math.max(0, Number(m?.price ?? DEFAULT_MAG_PRICE) || 0);

const getPriceForDownload = (type) => {
  if (type === 'bundle') return Number(bundleDocPrice || DEFAULT_BUNDLE_PRICE);
  if (type === 'ebook') return getEbookPrice(getAllEbooks().find((b) => b.id === currentEbookId));
  if (type === 'study') return getStudyPrice(studyMaterials.find((s) => s.id === currentStudyId));
  if (type === 'magazine') return getMagazinePrice(magazineItems.find((m) => m.id === currentMagazineId));
  return Number(singleDocPrice || DEFAULT_SINGLE_PRICE);
};

function renderCatalogCards(containerId, items, priceFn, onClickFnName, badgeKey = '') {
  const grid = document.getElementById(containerId);
  if (!grid) return;
  const q = catalogSearchQuery.trim().toLowerCase();
  const filtered = q ? items.filter((it) => (it.title || '').toLowerCase().includes(q) || (it.desc || '').toLowerCase().includes(q)) : items;
  const searchHtml = `<div style="grid-column:1/-1;margin-bottom:4px;"><input type="search" value="${catalogSearchQuery.replace(/"/g, '&quot;')}" placeholder="Search book or material by name..." oninput="handleCatalogSearch(this.value)" style="width:100%;max-width:420px;padding:11px 14px;background:var(--bg-card);border:1px solid var(--bg-light);border-radius:10px;color:#fff;font-size:0.95rem;"></div>`;
  if (!filtered.length) {
    grid.innerHTML = `${searchHtml}<p style="grid-column:1/-1;color:var(--text-muted);">No matching books or materials found.</p>`;
    return;
  }
  grid.innerHTML = searchHtml + filtered.map((b) => {
    const p = priceFn(b);
    const badge = badgeKey && b[badgeKey] ? `<span style="display:inline-block;font-size:11px;padding:2px 8px;border-radius:12px;background:rgba(99,102,241,0.18);color:#a5b4fc;margin-bottom:8px;">${b[badgeKey]}</span>` : '';
    return `<div class="ebook-card"><div class="ebook-cover"><i class="fas ${b.icon || 'fa-book'}"></i></div><div class="ebook-body">${badge}<h3>${b.title}</h3><p>${b.desc}</p><div class="ebook-price">${p === 0 ? 'Free' : `KES ${p}`}</div><button type="button" class="btn primary small" onclick="${onClickFnName}(${b.id})"><i class="fas fa-download"></i> Download</button></div></div>`;
  }).join('');
}

function handleCatalogSearch(val) {
  catalogSearchQuery = val || '';
  renderEbooks();
  renderStudyCentre();
  renderMagazine();
}
function renderEbooks() { renderCatalogCards('ebooksGrid', getAllEbooks(), getEbookPrice, 'requestEbookDownload'); }
function renderStudyCentre() { renderCatalogCards('studyGrid', studyMaterials, getStudyPrice, 'requestStudyDownload', 'audience'); }
function renderMagazine() { renderCatalogCards('magazineGrid', magazineItems, getMagazinePrice, 'requestMagazineDownload', 'audience'); }

function requestEbookDownload(id) {
  currentEbookId = id;
  const book = getAllEbooks().find((b) => b.id === id);
  const el = document.getElementById('payAmount');
  if (book && el) el.textContent = `Amount: KES ${getEbookPrice(book)}`;
  requestDownload('ebook');
}

function requestStudyDownload(id) {
  currentStudyId = id;
  const item = studyMaterials.find((s) => s.id === id);
  const el = document.getElementById('payAmount');
  if (item && el) el.textContent = `Amount: KES ${getStudyPrice(item)}`;
  requestDownload('study');
}

function requestMagazineDownload(id) {
  currentMagazineId = id;
  const item = magazineItems.find((m) => m.id === id);
  const el = document.getElementById('payAmount');
  if (item && el) el.textContent = `Amount: KES ${getMagazinePrice(item)}`;
  requestDownload('magazine');
}

function renderBillingSection() {
  const area = document.getElementById('billingArea');
  if (!area) return;
  area.innerHTML = `<div class="features" style="margin-bottom:30px;"><div class="feature-card"><i class="fas fa-file-alt"></i><h3>Single Document</h3><p style="font-size:1.4rem;font-weight:800;color:#22c55e;">KES ${singleDocPrice}</p><button type="button" class="btn primary small" style="margin-top:12px;" onclick="showSection('cv')">Build CV</button></div><div class="feature-card"><i class="fas fa-layer-group"></i><h3>CV + Cover Bundle</h3><p style="font-size:1.4rem;font-weight:800;color:#22c55e;">KES ${bundleDocPrice}</p><button type="button" class="btn success small" style="margin-top:12px;" onclick="showSection('cv')">Get Bundle</button></div><div class="feature-card"><i class="fas fa-book-open"></i><h3>eBooks & Study</h3><p style="font-size:1.4rem;font-weight:800;color:#22c55e;">From KES ${Math.max(0, ebookBasePrice - 10)}</p><button type="button" class="btn outline small" style="margin-top:12px;" onclick="showSection('study')">Study Centre</button></div><div class="feature-card"><i class="fas fa-mobile-alt"></i><h3>M-Pesa Pay</h3><p>Send to <strong>0703592418</strong> & enter code</p></div></div><div class="admin-panel" style="max-width:600px;margin:0 auto;"><h3><i class="fas fa-check-circle" style="color:var(--success);"></i> Verify Access Code</h3><div style="display:flex;gap:10px;"><input type="text" id="checkCodeInput" placeholder="Enter code" style="flex:1;padding:12px;background:var(--bg);border:1px solid var(--bg-light);border-radius:10px;color:white;"><button type="button" class="btn primary" onclick="checkCodeStatus()">Check</button></div><p id="codeStatusMsg" style="margin-top:12px;font-size:0.9rem;"></p><div style="margin-top:14px;font-size:0.85rem;text-align:center;"><span style="color:#94a3b8;">Paid but need help with your code?</span> <a href="https://wa.me/254703592418?text=Hi%20ResumeMint%2C%20I%20paid%20via%20M-Pesa%20and%20need%20help%20with%20my%20download%20code." target="_blank" style="color:#25d366;font-weight:700;text-decoration:none;"><i class="fab fa-whatsapp"></i> Chat with Support</a></div></div>`;
}
async function checkCodeStatus() {
  const code = (document.getElementById('checkCodeInput')?.value || '').trim().toUpperCase();
  const msg = document.getElementById('codeStatusMsg');
  if (!msg) return;
  if (!code) { msg.innerHTML = `<span style="color:var(--warning);">Enter code</span>`; return; }
  msg.innerHTML = `<span style="color:#94a3b8;">Checking code...</span>`;
  try {
    const check = await apiVerifyCode(code);
    if (check.valid) { msg.innerHTML = `<span style="color:var(--success);">Code <strong>${code}</strong> is valid!</span>`; return; }
  } catch (_) {}
  const remoteCodes = await cloudOp('validCodes');
  if (Array.isArray(remoteCodes)) validCodes = remoteCodes;
  if (validCodes.includes(code)) msg.innerHTML = `<span style="color:var(--success);">Code <strong>${code}</strong> is valid!</span>`;
  else if (usedCodes.some((u) => u.code === code)) msg.innerHTML = `<span style="color:var(--danger);">Code <strong>${code}</strong> already used.</span>`;
  else msg.innerHTML = `<span style="color:var(--danger);">Code not found or already used.</span>`;
}
function triggerSelectedDownload() {
  if (currentDownloadType === 'bundle') { generateCoverFromCV(false); generateCVPDF(); setTimeout(() => generateCoverPDF(), 350); }
  else if (currentDownloadType === 'cv') generateCVPDF();
  else if (currentDownloadType === 'cover') { generateCoverFromCV(false); generateCoverPDF(); }
  else if (currentDownloadType === 'card') generateCardPDF();
  else if (currentDownloadType === 'letterhead') generateLetterheadPDF();
  else if (currentDownloadType === 'ebook') deliverCatalogPdf(getAllEbooks().find((b) => b.id === currentEbookId), 'eBook');
  else if (currentDownloadType === 'study') deliverCatalogPdf(studyMaterials.find((s) => s.id === currentStudyId), 'Study_Material');
  else if (currentDownloadType === 'magazine') deliverCatalogPdf(magazineItems.find((m) => m.id === currentMagazineId), 'Magazine');
}

function requestDownload(type) {
  currentDownloadType = type;
  const el = document.getElementById('payAmount');
  if (!['ebook', 'study', 'magazine'].includes(type) && el) {
    el.textContent = `${type === 'bundle' ? 'Bundle (CV + Cover Letter)' : 'Document'}: KES ${getPriceForDownload(type)}`;
  }
  const inp = document.getElementById('mpesaCode');
  if (inp) inp.value = '';
  document.getElementById('paymentModal')?.classList.add('show');
}

function closeModal() { document.getElementById('paymentModal')?.classList.remove('show'); }

async function verifyAndDownload() {
  const code = (document.getElementById('mpesaCode')?.value || '').trim().toUpperCase();
  if (!code) return alert('Enter code');

  let isValid = false;
  let errMsg = 'Invalid or already used code.';
  try {
    const check = await apiVerifyCode(code);
    isValid = check.valid;
    if (check.error) errMsg = check.error;
  } catch (_) {
    const remoteCodes = await cloudOp('validCodes');
    if (Array.isArray(remoteCodes)) validCodes = remoteCodes;
    isValid = validCodes.includes(code);
  }
  if (!isValid) return alert(errMsg);

  validCodes = validCodes.filter((c) => c !== code);
  usedCodes.unshift({ code, type: currentDownloadType || 'doc', date: new Date().toLocaleString() });
  localStorage.setItem('rm_codes', JSON.stringify(validCodes));
  localStorage.setItem('rm_used_codes', JSON.stringify(usedCodes));
  await cloudOp('validCodes', 'PUT', validCodes);
  await cloudOp('usedCodes', 'PUT', usedCodes);

  downloads += 1;
  revenue += getPriceForDownload(currentDownloadType);
  localStorage.setItem('rm_downloads', String(downloads));
  localStorage.setItem('rm_revenue', String(revenue));

  closeModal();
  triggerSelectedDownload();
}
async function downloadStyledPreviewAsPdf(previewId, filename, options = {}) {
  const { useA4 = false, landscape = false } = options;
  const el = document.getElementById(previewId);
  if (el && window.html2canvas && window.jspdf?.jsPDF) {
    try {
      const target = el.querySelector('.doc-styled-target') || el;
      const canvas = await window.html2canvas(target, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
      const imgData = canvas.toDataURL('image/png');
      const { jsPDF } = window.jspdf;

      if (useA4) {
        const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
        const pageW = doc.internal.pageSize.getWidth();
        const pageH = doc.internal.pageSize.getHeight();
        const ratio = Math.min((pageW - 16) / canvas.width, (pageH - 16) / canvas.height);
        const w = canvas.width * ratio;
        const h = canvas.height * ratio;
        doc.addImage(imgData, 'PNG', (pageW - w) / 2, 8, w, h);
        doc.save(filename);
        return true;
      }

      const pxToMm = 25.4 / 96;
      const wMm = Math.max(45, Math.min(280, (canvas.width / 2) * pxToMm));
      const hMm = Math.max(35, Math.min(360, (canvas.height / 2) * pxToMm));
      const doc = new jsPDF({
        orientation: landscape || wMm > hMm ? 'landscape' : 'portrait',
        unit: 'mm',
        format: [wMm + 8, hMm + 8]
      });
      doc.addImage(imgData, 'PNG', 4, 4, wMm, hMm);
      doc.save(filename);
      return true;
    } catch (_) {}
  }
  return false;
}

async function generateCVPDF() {
  const name = (document.getElementById('cvName')?.value || 'CV').replace(/\s+/g, '_');
  if (await downloadStyledPreviewAsPdf('cvPreview', `${name}_CV.pdf`, { useA4: true })) return;
  if (!window.jspdf?.jsPDF) return alert('PDF library not loaded.');
  const { jsPDF } = window.jspdf, doc = new jsPDF(), { font: f, fontSize: sz, rgb } = getDocStyleVars('cv');
  doc.setFont(f.pdfFont, 'normal'); doc.setFontSize(Math.max(7, Math.min(36, Math.round(sz * 0.72)))); doc.setTextColor(rgb[0], rgb[1], rgb[2]);
  doc.text(doc.splitTextToSize(`${document.getElementById('cvName')?.value || 'CV'}\n\n${document.getElementById('cvSummary')?.value || ''}`, 170), 20, 25);
  doc.save(`${name}_CV.pdf`);
}

async function generateCoverPDF() {
  const name = (document.getElementById('clName')?.value || document.getElementById('cvName')?.value || 'Applicant').replace(/\s+/g, '_');
  if (await downloadStyledPreviewAsPdf('coverPreview', `${name}_Cover_Letter.pdf`, { useA4: true })) return;
  if (!window.jspdf?.jsPDF) return alert('PDF library not loaded.');
  const { jsPDF } = window.jspdf, doc = new jsPDF(), { font: f, fontSize: sz, rgb } = getDocStyleVars('cover');
  doc.setFont(f.pdfFont, 'normal'); doc.setFontSize(Math.max(7, Math.min(36, Math.round(sz * 0.72)))); doc.setTextColor(rgb[0], rgb[1], rgb[2]);
  doc.text(doc.splitTextToSize(document.getElementById('clBody')?.value || buildMatchedCoverLetterText(), 170), 20, 30);
  doc.save(`${name}_Cover_Letter.pdf`);
}
async function generateCardPDF() {
  const name = (document.getElementById('bcName')?.value || 'Business_Card').replace(/\s+/g, '_');
  if (await downloadStyledPreviewAsPdf('cardPreview', `${name}_Card.pdf`, { useA4: false, landscape: true })) return;
  if (!window.jspdf?.jsPDF) return alert('PDF library not loaded.');
  const { jsPDF } = window.jspdf, doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [90, 54] }), { font: f, rgb } = getDocStyleVars('card');
  doc.setFont(f.pdfFont, 'bold'); doc.setFontSize(12); doc.setTextColor(rgb[0], rgb[1], rgb[2]);
  doc.text(document.getElementById('bcName')?.value || 'Business Card', 8, 18);
  doc.save(`${name}_Card.pdf`);
}

async function generateLetterheadPDF() {
  const name = (document.getElementById('lhName')?.value || 'Letterhead').replace(/\s+/g, '_');
  if (await downloadStyledPreviewAsPdf('letterheadPreview', `${name}_Letterhead.pdf`, { useA4: false })) return;
  if (!window.jspdf?.jsPDF) return alert('PDF library not loaded.');
  const { jsPDF } = window.jspdf, doc = new jsPDF(), { font: f, rgb } = getDocStyleVars('letterhead');
  doc.setFont(f.pdfFont, 'bold'); doc.setFontSize(16); doc.setTextColor(rgb[0], rgb[1], rgb[2]);
  doc.text(document.getElementById('lhName')?.value || 'Letterhead', 20, 25);
  doc.save(`${name}_Letterhead.pdf`);
}

function deliverCatalogPdf(item, fallbackName) {
  if (item?.fileDataUrl) {
    const a = document.createElement('a');
    a.href = item.fileDataUrl;
    a.download = item.fileName || `${(item.title || fallbackName).replace(/\s+/g, '_')}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    return;
  }
  if (!window.jspdf?.jsPDF) return alert('PDF library not loaded.');
  const { jsPDF } = window.jspdf, doc = new jsPDF();
  doc.setFontSize(18);
  doc.text(item?.title || fallbackName, 20, 30);
  doc.setFontSize(11);
  if (item?.desc) doc.text(doc.splitTextToSize(item.desc, 170), 20, 44);
  doc.save(`${(item?.title || fallbackName).replace(/\s+/g, '_')}.pdf`);
}

let activeAnnouncement = localStorage.getItem('rm_announcement') || 'Special Client Offer: Bundle CV + Cover Letter for great value!';
let activeOfferTag = localStorage.getItem('rm_offer_tag') || 'CLIENT OFFER';
let activeAnnFont = localStorage.getItem('rm_ann_font') || "'Inter', sans-serif";
let activeAnnAnim = localStorage.getItem('rm_ann_anim') || 'anim-bounce';
let adminPassword = localStorage.getItem('rm_admin_pass') || 'Edwin@1990';
let isAdmin = false;

function loginAdmin() {
  if ((document.getElementById('adminPass')?.value || '') === adminPassword) {
    isAdmin = true;
    document.getElementById('adminLogin').style.display = 'none';
    document.getElementById('adminDashboard').style.display = 'block';
    renderAdminDashboard();
  } else alert('Wrong password!');
}
function logoutAdmin() { isAdmin = false; document.getElementById('adminLogin').style.display = 'block'; document.getElementById('adminDashboard').style.display = 'none'; }

function renderAdminDashboard() {
  const dash = document.getElementById('adminDashboard');
  if (!dash) return;
  dash.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;"><h3>ResumeMint Admin</h3><button type="button" class="btn danger small" onclick="logoutAdmin()">Logout</button></div><div class="admin-stats"><div class="stat-card"><div class="number" id="liveVisitorsStat">${liveVisitors}</div><div class="label">Live Visitors</div></div><div class="stat-card"><div class="number" id="totalTrafficStat">${traffic}</div><div class="label">Total Visits</div></div><div class="stat-card"><div class="number">KES ${revenue}</div><div class="label">Revenue</div></div><div class="stat-card"><div class="number">${downloads}</div><div class="label">Downloads</div></div><div class="stat-card"><div class="number">${validCodes.length}</div><div class="label">Active Codes</div></div></div><div class="admin-panel"><h3><i class="fas fa-cloud-upload-alt"></i> Upload & Price eBooks, Study Centre & Magazine</h3><div class="form-row"><div class="form-group"><label>Category</label><select id="admCat"><option value="ebook">eBooks</option><option value="study">Study Centre (Notes & Lesson Plans)</option><option value="magazine">Magazine</option></select></div><div class="form-group"><label>Audience / Tag</label><input type="text" id="admAudience" placeholder="e.g. Students, Teachers, Readers"></div></div><div class="form-row"><div class="form-group"><label>Title</label><input type="text" id="admTitle" placeholder="Enter book, lesson plan, or magazine title"></div><div class="form-group"><label>Price (KES, 0 = Free)</label><input type="number" id="admPrice" value="50" min="0"></div></div><div class="form-group"><label>Description</label><input type="text" id="admDesc" placeholder="Short description of the material"></div><div class="form-group"><label>PDF File (Optional)</label><input type="file" id="admFile" accept=".pdf,application/pdf"></div><button type="button" class="btn primary" onclick="addCatalogItem()"><i class="fas fa-upload"></i> Publish Item</button><div class="code-list">${studyMaterials.map((s) => `<div class="code-item"><span><strong>[Study]</strong> ${s.title} (${s.audience || 'General'}) – KES ${getStudyPrice(s)}</span><button type="button" class="btn danger small" onclick="deleteCatalogItem('study',${s.id})">Delete</button></div>`).join('')}${magazineItems.map((m) => `<div class="code-item"><span><strong>[Magazine]</strong> ${m.title} (${m.audience || 'Readers'}) – KES ${getMagazinePrice(m)}</span><button type="button" class="btn danger small" onclick="deleteCatalogItem('magazine',${m.id})">Delete</button></div>`).join('')}${customEbooks.map((e) => `<div class="code-item"><span><strong>[eBook]</strong> ${e.title} – KES ${getEbookPrice(e)}</span><button type="button" class="btn danger small" onclick="deleteCatalogItem('ebook',${e.id})">Delete</button></div>`).join('')}</div></div><div class="admin-panel"><h3><i class="fas fa-tags"></i> Default Pricing Controls (KES)</h3><div class="form-row"><div class="form-group"><label>Single Document</label><input type="number" id="admSinglePrice" value="${singleDocPrice}" min="1"></div><div class="form-group"><label>CV + Cover Bundle</label><input type="number" id="admBundlePrice" value="${bundleDocPrice}" min="1"></div></div><div class="form-group"><label>eBook Base Price</label><input type="number" id="admEbookPrice" value="${ebookBasePrice}" min="1"></div><button type="button" class="btn success" onclick="saveAdminPricing()"><i class="fas fa-save"></i> Save Prices</button></div><div class="admin-panel"><h3><i class="fas fa-bullhorn"></i> Announcement Banner</h3><div class="form-row"><div class="form-group"><label>Offer Tag</label><input type="text" id="admOfferTag" value="${activeOfferTag}"></div><div class="form-group"><label>Animation</label><select id="admAnnAnim"><option value="anim-bounce" ${activeAnnAnim === 'anim-bounce' ? 'selected' : ''}>Bounce & Glow</option><option value="anim-none" ${activeAnnAnim === 'anim-none' ? 'selected' : ''}>Calm Glow</option></select></div></div><div class="form-group"><label>Font</label><select id="admAnnFont"><option value="'Inter', sans-serif" ${activeAnnFont.includes('Inter') ? 'selected' : ''}>Inter</option><option value="'Lora', Georgia, serif" ${activeAnnFont.includes('Lora') ? 'selected' : ''}>Lora</option><option value="'Playfair Display', Georgia, serif" ${activeAnnFont.includes('Playfair') ? 'selected' : ''}>Playfair Display</option><option value="'Courier New', monospace" ${activeAnnFont.includes('Courier') ? 'selected' : ''}>Courier New</option></select></div><div class="form-group"><label>Message</label><input type="text" id="annInput" value="${activeAnnouncement}"></div><div style="display:flex;gap:10px;flex-wrap:wrap;"><button type="button" class="btn primary" onclick="saveAnnouncement()">Publish Banner</button><button type="button" class="btn outline" onclick="clearAnnouncement()">Hide Banner</button></div><div class="admin-promo-preview" style="font-family:${activeAnnFont};"><span class="offer-pill">${activeOfferTag || 'OFFER'}</span><span style="margin-left:8px;">${activeAnnouncement || 'No active announcement'}</span></div></div><div class="admin-panel"><h3><i class="fas fa-key"></i> Access Codes</h3><div style="display:flex;gap:10px;flex-wrap:wrap;"><input type="text" id="newCodeInput" placeholder="Custom code" style="flex:1;padding:12px;background:var(--bg);border:1px solid var(--bg-light);border-radius:10px;color:white;text-transform:uppercase;"><button type="button" class="btn success" onclick="addMpesaCode()">Add</button><button type="button" class="btn outline" onclick="generateRandomCode()">Random Code</button></div><div class="code-list">${validCodes.map((c) => `<div class="code-item"><span>${c}</span><button type="button" class="btn danger small" onclick="removeMpesaCode('${c}')">Delete</button></div>`).join('')}</div></div><div class="admin-panel"><h3><i class="fas fa-lock"></i> Change Admin Password</h3><div style="display:flex;gap:10px;flex-wrap:wrap;"><input type="password" id="newAdminPass" placeholder="New password" style="flex:1;padding:12px;background:var(--bg);border:1px solid var(--bg-light);border-radius:10px;color:white;"><button type="button" class="btn primary" onclick="changeAdminPassword()">Update</button></div></div>`;
  refreshLiveVisitors();
}
function addCatalogItem() {
  const cat = document.getElementById('admCat')?.value || 'ebook';
  const audience = (document.getElementById('admAudience')?.value || (cat === 'study' ? 'Students & Teachers' : cat === 'magazine' ? 'Readers' : 'All Readers')).trim();
  const title = (document.getElementById('admTitle')?.value || '').trim();
  const desc = (document.getElementById('admDesc')?.value || 'Digital resource ready for download.').trim();
  const rawPrice = parseInt(document.getElementById('admPrice')?.value || '', 10);
  const price = Number.isNaN(rawPrice) ? 50 : Math.max(0, rawPrice);
  const file = document.getElementById('admFile')?.files?.[0];
  if (!title) return alert('Enter a title.');

  const commitItem = (fileDataUrl = '', fileName = '') => {
    const rec = { id: Date.now(), title, audience, desc, price, icon: cat === 'study' ? 'fa-graduation-cap' : cat === 'magazine' ? 'fa-newspaper' : 'fa-file-pdf', fileDataUrl, fileName };
    if (cat === 'study') { studyMaterials.unshift(rec); localStorage.setItem('rm_study_materials', JSON.stringify(studyMaterials)); }
    else if (cat === 'magazine') { magazineItems.unshift(rec); localStorage.setItem('rm_magazine_items', JSON.stringify(magazineItems)); }
    else { customEbooks.unshift(rec); localStorage.setItem('rm_custom_ebooks', JSON.stringify(customEbooks)); }
    renderEbooks(); renderStudyCentre(); renderMagazine(); renderAdminDashboard();
    alert('Item published!');
  };

  if (!file) return commitItem('', '');
  if (file.size > 1.5 * 1024 * 1024) return alert('Choose a PDF under 1.5 MB.');
  const reader = new FileReader();
  reader.onload = () => commitItem(reader.result, file.name);
  reader.readAsDataURL(file);
}

function deleteCatalogItem(cat, id) {
  if (cat === 'study') { studyMaterials = studyMaterials.filter((x) => x.id !== id); localStorage.setItem('rm_study_materials', JSON.stringify(studyMaterials)); }
  else if (cat === 'magazine') { magazineItems = magazineItems.filter((x) => x.id !== id); localStorage.setItem('rm_magazine_items', JSON.stringify(magazineItems)); }
  else { customEbooks = customEbooks.filter((x) => x.id !== id); localStorage.setItem('rm_custom_ebooks', JSON.stringify(customEbooks)); }
  renderEbooks(); renderStudyCentre(); renderMagazine(); renderAdminDashboard();
}
function saveAdminPricing() {
  const s = parseInt(document.getElementById('admSinglePrice')?.value || '', 10), b = parseInt(document.getElementById('admBundlePrice')?.value || '', 10), e = parseInt(document.getElementById('admEbookPrice')?.value || '', 10);
  if (s > 0) { singleDocPrice = s; localStorage.setItem('rm_single_price', String(s)); }
  if (b > 0) { bundleDocPrice = b; localStorage.setItem('rm_bundle_price', String(b)); }
  if (e > 0) { ebookBasePrice = e; localStorage.setItem('rm_ebook_price', String(e)); }
  renderCVBuilder(); renderCoverBuilder(); renderCardBuilder(); renderLetterheadBuilder(); renderEbooks(); renderStudyCentre(); renderMagazine(); renderBillingSection(); renderAdminDashboard();
  alert('Pricing updated!');
}

async function addMpesaCode() {
  const inp = document.getElementById('newCodeInput'), code = (inp?.value || '').trim().toUpperCase();
  if (!code || validCodes.includes(code)) return;
  validCodes.unshift(code); localStorage.setItem('rm_codes', JSON.stringify(validCodes)); await cloudOp('validCodes', 'PUT', validCodes);
  inp.value = ''; renderAdminDashboard();
}

async function generateRandomCode() {
  let code = '';
  try {
    code = await apiGenerateCode();
  } catch (_) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    code = 'RM';
    for (let i = 0; i < 8; i += 1) code += chars[Math.floor(Math.random() * chars.length)];
  }
  if (!validCodes.includes(code)) validCodes.unshift(code);
  localStorage.setItem('rm_codes', JSON.stringify(validCodes));
  await cloudOp('validCodes', 'PUT', validCodes);
  renderAdminDashboard();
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