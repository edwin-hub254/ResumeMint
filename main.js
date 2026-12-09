const DEFAULT_SINGLE_PRICE = 50;
const DEFAULT_BUNDLE_PRICE = 80;
const DEFAULT_EBOOK_PRICE = 50;
const DEFAULT_STUDY_PRICE = 50;
const DEFAULT_MAG_PRICE = 50;
const CLOUD_SYNC_URL = 'https://resumemint-api.edwin-kereu.workers.dev';
const API_BASE_URL = 'https://resumemint-api.edwin-kereu.workers.dev';

let singleDocPrice = JSON.parse(localStorage.getItem('rm_single_price') || String(DEFAULT_SINGLE_PRICE));
let bundleDocPrice = JSON.parse(localStorage.getItem('rm_bundle_price') || String(DEFAULT_BUNDLE_PRICE));
let ebookBasePrice = JSON.parse(localStorage.getItem('rm_ebook_price') || String(DEFAULT_EBOOK_PRICE));
let studyBasePrice = JSON.parse(localStorage.getItem('rm_study_price') || String(DEFAULT_STUDY_PRICE));
let magBasePrice = JSON.parse(localStorage.getItem('rm_mag_price') || String(DEFAULT_MAG_PRICE));
let announcementText = localStorage.getItem('rm_announcement') || '';
let adminPassword = localStorage.getItem('rm_admin_pass') || 'Admin2024!';

let currentDownloadType = null;
let currentEbookId = null;
let currentStudyId = null;
let currentMagazineId = null;

let validCodes = JSON.parse(localStorage.getItem('rm_codes') || '[]');
let usedCodes = JSON.parse(localStorage.getItem('rm_used_codes') || '[]');
let downloads = JSON.parse(localStorage.getItem('rm_downloads') || '0');
let revenue = JSON.parse(localStorage.getItem('rm_revenue') || '0');
let successfulDownloads = JSON.parse(localStorage.getItem('rm_success_downloads') || '0');
let failedDownloads = JSON.parse(localStorage.getItem('rm_failed_downloads') || '0');
let failedLogs = JSON.parse(localStorage.getItem('rm_failed_logs') || '[]');
let isAdmin = false;

const FONT_OPTIONS = [
  'Inter', 'Lora', 'Playfair Display', 'Merriweather', 'Poppins', 'Roboto',
  'Montserrat', 'Open Sans', 'Source Serif 4', 'Raleway', 'Oswald', 'PT Serif',
  'Libre Baskerville', 'Nunito', 'Ubuntu', 'Rubik', 'Work Sans', 'DM Sans',
  'JetBrains Mono', 'Source Code Pro'
];

let sharedCatalog = JSON.parse(localStorage.getItem('rm_shared_catalog') || 'null') || {
  ebooks: [],
  study: [],
  magazine: []
};

async function cloudOp(path, method = 'GET', payload = null) {
  if (!CLOUD_SYNC_URL) return null;
  const base = CLOUD_SYNC_URL.replace(/\/$/, '');
  const opts = { method };
  if (payload !== null) {
    opts.headers = { 'Content-Type': 'application/json' };
    opts.body = JSON.stringify(payload);
  }
  try {
    const res = await fetch(base + '/sync/' + path + '.json', opts);
    return res.ok ? res.json() : null;
  } catch (_) {
    return null;
  }
}

function renderAnnouncement() {
  const bar = document.getElementById('announcementBar');
  if (!bar) return;
  if (announcementText && announcementText.trim()) {
    bar.textContent = announcementText.trim();
    bar.style.display = 'block';
  } else {
    bar.style.display = 'none';
  }
}

async function syncSharedCatalogFromCloud() {
  const remote = await cloudOp('sharedCatalog');
  if (remote && typeof remote === 'object') {
    sharedCatalog = {
      ebooks: Array.isArray(remote.ebooks) ? remote.ebooks : [],
      study: Array.isArray(remote.study) ? remote.study : [],
      magazine: Array.isArray(remote.magazine) ? remote.magazine : []
    };
    localStorage.setItem('rm_shared_catalog', JSON.stringify(sharedCatalog));
  }
}

async function saveSharedCatalogToCloud() {
  localStorage.setItem('rm_shared_catalog', JSON.stringify(sharedCatalog));
  await cloudOp('sharedCatalog', 'PUT', sharedCatalog);
}

async function syncTrafficAndPresence() {
  const visits = Number(localStorage.getItem('rm_visits') || '0') + 1;
  localStorage.setItem('rm_visits', String(visits));
  const remote = await cloudOp('stats');
  const nextVisits = Math.max(visits, Number(remote?.visits || 0) + 1);
  localStorage.setItem('rm_visits', String(nextVisits));
  await cloudOp('stats', 'PUT', { visits: nextVisits, updatedAt: Date.now() });
}
function showSection(id) {
  document.querySelectorAll('.section').forEach((s) => s.classList.remove('active'));
  const target = document.getElementById(id);
  if (target) target.classList.add('active');
  document.querySelectorAll('.nav-link').forEach((a) => {
    a.classList.toggle('active', a.getAttribute('href') === '#' + id);
  });
  const navLinks = document.getElementById('navLinks');
  if (navLinks) navLinks.classList.remove('open');
  if (id === 'ebooks') renderCatalogGrid('ebooks', 'ebooksGrid', document.getElementById('ebooksSearch')?.value || '');
  if (id === 'study') renderCatalogGrid('study', 'studyGrid', document.getElementById('studySearch')?.value || '');
  if (id === 'magazine') renderCatalogGrid('magazine', 'magazineGrid', document.getElementById('magazineSearch')?.value || '');
  if (id === 'billing') renderBilling();
  if (id === 'admin' && isAdmin) renderAdminDashboard();
  applyDocStyle(id);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function populateCustomizers() {
  document.querySelectorAll('.doc-font-select').forEach((sel) => {
    sel.innerHTML = FONT_OPTIONS.map((f) => '<option value="' + f + '">' + f + '</option>').join('');
    sel.value = 'Inter';
  });
  document.querySelectorAll('.doc-size-select').forEach((sel) => {
    let opts = '';
    for (let i = 1; i <= 50; i++) {
      opts += '<option value="' + i + '"' + (i === 15 ? ' selected' : '') + '>' + i + '</option>';
    }
    sel.innerHTML = opts;
    sel.value = '15';
  });
  document.querySelectorAll('.doc-customizer').forEach((box) => {
    if (box.dataset.bound === '1') return;
    box.dataset.bound = '1';
    const type = box.dataset.docType;
    const accentInput = box.querySelector('.doc-accent-picker');
    const textInput = box.querySelector('.doc-text-picker');
    const fontSelect = box.querySelector('.doc-font-select');
    const sizeSelect = box.querySelector('.doc-size-select');
    const tplSelect = box.querySelector('.doc-template-select');
    const dots = box.querySelectorAll('.dot-btn');
    const applyStyle = () => applyDocStyle(type);
    dots.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        dots.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const col = btn.dataset.color || btn.style.backgroundColor || '#0f766e';
        if (accentInput) accentInput.value = rgbOrHexToInputHex(col);
        applyStyle();
      });
    });
    if (accentInput) {
      accentInput.addEventListener('input', applyStyle);
      accentInput.addEventListener('change', applyStyle);
    }
    if (textInput) {
      textInput.addEventListener('input', applyStyle);
      textInput.addEventListener('change', applyStyle);
    }
    if (fontSelect) fontSelect.addEventListener('change', applyStyle);
    if (sizeSelect) sizeSelect.addEventListener('change', applyStyle);
    if (tplSelect) tplSelect.addEventListener('change', applyStyle);
    applyDocStyle(type);
  });
}

function rgbOrHexToInputHex(val) {
  const s = String(val || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s;
  const m = s.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (!m) return '#0f766e';
  const toHex = (n) => Number(n).toString(16).padStart(2, '0');
  return '#' + toHex(m[1]) + toHex(m[2]) + toHex(m[3]);
}

function applyDocStyle(type) {
  if (!type) return;
  const box = document.querySelector('.doc-customizer[data-doc-type="' + type + '"]');
  const preview = document.getElementById(type + 'Preview');
  if (!box || !preview) return;
  const accent = box.querySelector('.doc-accent-picker')?.value || '#0f766e';
  const textColor = box.querySelector('.doc-text-picker')?.value || '#1e293b';
  const font = box.querySelector('.doc-font-select')?.value || 'Inter';
  const size = Number(box.querySelector('.doc-size-select')?.value || 15);
  preview.style.setProperty('--doc-accent', accent);
  preview.style.setProperty('--doc-text-color', textColor);
  preview.style.setProperty('--doc-font', '"' + font + '", sans-serif');
  preview.style.setProperty('--doc-font-size', size + 'px');
  preview.style.fontFamily = '"' + font + '", sans-serif';
  preview.style.fontSize = size + 'px';
  preview.style.color = textColor;
  if (type === 'cv') updateCV();
  if (type === 'cover') updateCover();
  if (type === 'card') updateCard();
  if (type === 'letterhead') updateLetterhead();
}

function buildCVForm() {
  const container = document.getElementById('cvBuilder');
  if (!container) return;
  container.innerHTML =
    '<div class="form-panel">' +
      '<div class="form-group"><label>Full Name</label><input type="text" id="cvName" placeholder="e.g. Edwin Kereu" oninput="updateCV()" /></div>' +
      '<div class="form-group"><label>Job Title / Target Role</label><input type="text" id="cvRole" placeholder="e.g. Operations & Logistics Specialist" oninput="updateCV()" /></div>' +
      '<div class="form-group"><label>Phone, Email & Location</label><input type="text" id="cvContact" placeholder="+254 700 000 000 | email@example.com | Nairobi" oninput="updateCV()" /></div>' +
      '<div class="form-group"><label>Profile Photo Dropdown</label>' +
        '<select id="cvPhotoMode" onchange="toggleCVPhotoSource(); updateCV();">' +
          '<option value="none">No Photo</option>' +
          '<option value="avatar-classic">Classic Portrait Avatar</option>' +
          '<option value="avatar-modern">Modern Executive Avatar</option>' +
          '<option value="upload">Upload Custom Photo</option>' +
        '</select>' +
        '<div class="photo-upload-row" id="cvUploadRow" style="display:none;">' +
          '<input type="file" id="cvPhotoFile" accept="image/*" onchange="handleCVPhotoUpload(this)" />' +
        '</div>' +
      '</div>' +
      '<div class="form-group"><label>Professional Summary</label><textarea id="cvSummary" placeholder="Concise career summary..." oninput="updateCV()"></textarea></div>' +
      '<div class="form-group"><label>Work Experience</label><textarea id="cvExp" placeholder="Role, Organization, Dates, Key achievements..." oninput="updateCV()"></textarea></div>' +
      '<div class="form-group"><label>Education & Certifications</label><textarea id="cvEdu" placeholder="Institution, Qualification, Year..." oninput="updateCV()"></textarea></div>' +
      '<div class="form-group"><label>Skills</label><input type="text" id="cvSkills" placeholder="Operations, Reporting, Excel, Customer Care..." oninput="updateCV()" /></div>' +
      '<div class="form-group"><label>Referees</label><textarea id="cvRefs" placeholder="Name, Title, Organization, Phone/Email..." oninput="updateCV()"></textarea></div>' +
      '<button type="button" class="btn primary" style="width:100%;" onclick="requestDownload(\'cv\')">Download CV PDF (KES ' + singleDocPrice + ')</button>' +
    '</div>' +
    '<div class="preview-panel"><div class="doc-preview doc-styled-target" id="cvPreview"></div></div>';
  updateCV();
}

let cvUploadedPhotoData = '';
function toggleCVPhotoSource() {
  const mode = document.getElementById('cvPhotoMode')?.value || 'none';
  const row = document.getElementById('cvUploadRow');
  if (row) row.style.display = mode === 'upload' ? 'flex' : 'none';
}

function handleCVPhotoUpload(input) {
  const file = input?.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    cvUploadedPhotoData = String(reader.result || '');
    updateCV();
  };
  reader.readAsDataURL(file);
}

function getCVPhotoSrc() {
  const mode = document.getElementById('cvPhotoMode')?.value || 'none';
  if (mode === 'upload' && cvUploadedPhotoData) return cvUploadedPhotoData;
  if (mode === 'avatar-classic') {
    return 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><rect width="120" height="120" rx="60" fill="#e2e8f0"/><circle cx="60" cy="45" r="21" fill="#334155"/><path d="M22 104c6-20 22-30 38-30s32 10 38 30" fill="#334155"/></svg>');
  }
  if (mode === 'avatar-modern') {
    return 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><rect width="120" height="120" rx="60" fill="#ccfbf1"/><circle cx="60" cy="45" r="21" fill="#0f766e"/><path d="M22 104c6-20 22-30 38-30s32 10 38 30" fill="#0f766e"/></svg>');
  }
  return '';
}

function updateCV() {
  const el = document.getElementById('cvPreview');
  if (!el) return;
  const name = document.getElementById('cvName')?.value || 'Your Full Name';
  const role = document.getElementById('cvRole')?.value || 'Target Position';
  const contact = document.getElementById('cvContact')?.value || 'Phone • Email • Location';
  const summary = document.getElementById('cvSummary')?.value || 'Results-focused professional with strong execution, reliability, and clear communication.';
  const exp = document.getElementById('cvExp')?.value || 'Add your work experience details.';
  const edu = document.getElementById('cvEdu')?.value || 'Add your education and training details.';
  const skills = document.getElementById('cvSkills')?.value || 'Add core skills.';
  const refs = document.getElementById('cvRefs')?.value || 'Available upon request.';
  const tpl = document.getElementById('cvTemplate')?.value || 'sidebar-pro';
  const photo = getCVPhotoSrc();
  const photoHtml = photo ? '<img src="' + photo + '" alt="Profile" class="cv-avatar-img" />' : '';
  const refLines = refs.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => '<div class="cv-referee-item">' + l + '</div>').join('');

  if (tpl === 'sidebar-pro') {
    el.innerHTML =
      '<div class="doc-sidebar-layout">' +
        '<div class="doc-sidebar-panel">' +
          (photoHtml ? '<div style="margin-bottom:10px;">' + photoHtml + '</div>' : '') +
          '<h3 style="margin-bottom:4px;">' + name + '</h3>' +
          '<div style="font-size:0.9em;opacity:0.85;margin-bottom:12px;">' + role + '</div>' +
          '<div style="font-size:0.88em;margin-bottom:14px;">' + contact + '</div>' +
          '<h4 style="margin-bottom:6px;">Skills</h4><p style="font-size:0.9em;">' + skills + '</p>' +
        '</div>' +
        '<div>' +
          '<h4 style="margin-bottom:6px;">Summary</h4><p style="margin-bottom:12px;">' + summary + '</p>' +
          '<h4 style="margin-bottom:6px;">Experience</h4><p style="white-space:pre-line;margin-bottom:12px;">' + exp + '</p>' +
          '<h4 style="margin-bottom:6px;">Education</h4><p style="white-space:pre-line;margin-bottom:12px;">' + edu + '</p>' +
          '<h4 style="margin-bottom:6px;">Referees</h4><div>' + refLines + '</div>' +
        '</div>' +
      '</div>';
  } else {
    el.innerHTML =
      '<div class="doc-header-band" style="display:flex;align-items:center;gap:14px;">' +
        photoHtml +
        '<div><h2 style="margin:0;">' + name + '</h2><div>' + role + '</div><div style="font-size:0.9em;">' + contact + '</div></div>' +
      '</div>' +
      '<h4 style="margin-bottom:6px;">Summary</h4><p style="margin-bottom:12px;">' + summary + '</p>' +
      '<h4 style="margin-bottom:6px;">Experience</h4><p style="white-space:pre-line;margin-bottom:12px;">' + exp + '</p>' +
      '<h4 style="margin-bottom:6px;">Education</h4><p style="white-space:pre-line;margin-bottom:12px;">' + edu + '</p>' +
      '<h4 style="margin-bottom:6px;">Skills</h4><p style="margin-bottom:12px;">' + skills + '</p>' +
      '<h4 style="margin-bottom:6px;">Referees</h4><div>' + refLines + '</div>';
  }
}
function buildCoverForm() {
  const container = document.getElementById('coverBuilder');
  if (!container) return;
  container.innerHTML =
    '<div class="builder-container">' +
      '<div class="form-panel">' +
        '<div class="form-group"><label>Your Name</label><input type="text" id="covSender" placeholder="Full Name" oninput="updateCover()" /></div>' +
        '<div class="form-group"><label>Your Contact</label><input type="text" id="covContact" placeholder="Phone • Email • City" oninput="updateCover()" /></div>' +
        '<div class="form-group"><label>Recipient / Organization</label><input type="text" id="covRecipient" placeholder="Hiring Manager, Company Name" oninput="updateCover()" /></div>' +
        '<div class="form-group"><label>Position Applied For</label><input type="text" id="covRole" placeholder="Job Title" oninput="updateCover()" /></div>' +
        '<div class="form-group"><label>Letter Body</label><textarea id="covBody" placeholder="Write your cover letter message..." oninput="updateCover()"></textarea></div>' +
        '<button type="button" class="btn primary" style="width:100%;" onclick="requestDownload(\'cover\')">Download Cover Letter PDF (KES ' + singleDocPrice + ')</button>' +
      '</div>' +
      '<div class="preview-panel"><div class="doc-preview doc-styled-target" id="coverPreview"></div></div>' +
    '</div>';
  updateCover();
}

function updateCover() {
  const el = document.getElementById('coverPreview');
  if (!el) return;
  const sender = document.getElementById('covSender')?.value || 'Your Name';
  const contact = document.getElementById('covContact')?.value || 'Phone • Email • Location';
  const recipient = document.getElementById('covRecipient')?.value || 'Hiring Manager';
  const role = document.getElementById('covRole')?.value || 'the advertised position';
  const body = document.getElementById('covBody')?.value || 'I am writing to express my strong interest in ' + role + '. My background and practical skills align closely with your team needs.';
  el.innerHTML =
    '<div class="doc-header-band"><h3 style="margin:0;">' + sender + '</h3><div style="font-size:0.9em;">' + contact + '</div></div>' +
    '<p style="margin-bottom:12px;"><strong>To:</strong> ' + recipient + '</p>' +
    '<p style="margin-bottom:12px;"><strong>Re: Application for ' + role + '</strong></p>' +
    '<p style="white-space:pre-line;margin-bottom:18px;">' + body + '</p>' +
    '<p>Sincerely,<br/><strong>' + sender + '</strong></p>';
}

function buildCardForm() {
  const container = document.getElementById('cardBuilder');
  if (!container) return;
  container.innerHTML =
    '<div class="builder-container">' +
      '<div class="form-panel">' +
        '<div class="form-group"><label>Name or Brand</label><input type="text" id="cardName" placeholder="e.g. Edwin Kereu" oninput="updateCard()" /></div>' +
        '<div class="form-group"><label>Title / Tagline</label><input type="text" id="cardTitle" placeholder="e.g. Operations & Logistics" oninput="updateCard()" /></div>' +
        '<div class="form-group"><label>Phone</label><input type="text" id="cardPhone" placeholder="+254 700 000 000" oninput="updateCard()" /></div>' +
        '<div class="form-group"><label>Email / Website</label><input type="text" id="cardEmail" placeholder="name@domain.com" oninput="updateCard()" /></div>' +
        '<button type="button" class="btn primary" style="width:100%;" onclick="requestDownload(\'card\')">Download Business Card PDF (KES ' + singleDocPrice + ')</button>' +
      '</div>' +
      '<div class="preview-panel"><div class="doc-preview business-card-box doc-styled-target" id="cardPreview"></div></div>' +
    '</div>';
  updateCard();
}

function updateCard() {
  const el = document.getElementById('cardPreview');
  if (!el) return;
  const name = document.getElementById('cardName')?.value || 'Your Name';
  const title = document.getElementById('cardTitle')?.value || 'Role / Tagline';
  const phone = document.getElementById('cardPhone')?.value || '+254 700 000 000';
  const email = document.getElementById('cardEmail')?.value || 'you@example.com';
  const tpl = document.getElementById('cardTemplate')?.value || 'sidebar-left';
  if (tpl === 'header-band') {
    el.innerHTML =
      '<div class="doc-header-band" style="margin-bottom:10px;padding:12px;"><h4 style="margin:0;">' + name + '</h4><div style="font-size:0.85em;">' + title + '</div></div>' +
      '<div style="font-size:0.88em;"><div>' + phone + '</div><div>' + email + '</div></div>';
  } else {
    el.innerHTML =
      '<div style="border-left:4px solid var(--doc-accent,#0f766e);padding-left:12px;">' +
        '<h4 style="margin:0;">' + name + '</h4>' +
        '<div style="font-size:0.85em;opacity:0.85;margin-bottom:10px;">' + title + '</div>' +
        '<div style="font-size:0.85em;">' + phone + '</div>' +
        '<div style="font-size:0.85em;">' + email + '</div>' +
      '</div>';
  }
}

function buildLetterheadForm() {
  const container = document.getElementById('letterheadBuilder');
  if (!container) return;
  container.innerHTML =
    '<div class="builder-container">' +
      '<div class="form-panel">' +
        '<div class="form-group"><label>Organization / Business Name</label><input type="text" id="lhOrg" placeholder="Organization Name" oninput="updateLetterhead()" /></div>' +
        '<div class="form-group"><label>Address & Contacts</label><input type="text" id="lhInfo" placeholder="P.O. Box • Phone • Email" oninput="updateLetterhead()" /></div>' +
        '<div class="form-group"><label>Sample Letter Note</label><textarea id="lhBody" placeholder="Optional sample text..." oninput="updateLetterhead()"></textarea></div>' +
        '<button type="button" class="btn primary" style="width:100%;" onclick="requestDownload(\'letterhead\')">Download Letterhead PDF (KES ' + singleDocPrice + ')</button>' +
      '</div>' +
      '<div class="preview-panel"><div class="doc-preview doc-styled-target" id="letterheadPreview"></div></div>' +
    '</div>';
  updateLetterhead();
}

function updateLetterhead() {
  const el = document.getElementById('letterheadPreview');
  if (!el) return;
  const org = document.getElementById('lhOrg')?.value || 'Organization Name';
  const info = document.getElementById('lhInfo')?.value || 'Address • Phone • Email';
  const body = document.getElementById('lhBody')?.value || 'Official correspondence header ready for printing or digital memos.';
  el.innerHTML =
    '<div class="doc-header-band"><h3 style="margin:0;">' + org + '</h3><div style="font-size:0.88em;">' + info + '</div></div>' +
    '<p style="white-space:pre-line;">' + body + '</p>';
}
function getCatalogItems(category) {
  return Array.isArray(sharedCatalog[category]) ? sharedCatalog[category] : [];
}

function renderCatalogGrid(category, gridId, searchQuery = '') {
  const grid = document.getElementById(gridId);
  if (!grid) return;
  const q = String(searchQuery || '').trim().toLowerCase();
  const items = getCatalogItems(category).filter((item) => {
    if (!q) return true;
    return String(item.title || '').toLowerCase().includes(q) ||
      String(item.tag || '').toLowerCase().includes(q) ||
      String(item.description || '').toLowerCase().includes(q);
  });
  if (!items.length) {
    grid.innerHTML = '<div class="ebook-card"><p>No matching items available yet in this section.</p></div>';
    return;
  }
  grid.innerHTML = items.map((item) => {
    const price = Number(item.price || 0);
    const hasPdf = item.fileData ? ' • PDF Ready' : '';
    return '<div class="ebook-card">' +
      '<div>' +
        '<h3>' + escapeHtml(item.title || 'Untitled') + '</h3>' +
        '<p>' + escapeHtml(item.tag || 'General') + escapeHtml(hasPdf) + '</p>' +
        (item.description ? '<p style="margin-top:6px;">' + escapeHtml(item.description) + '</p>' : '') +
      '</div>' +
      '<div class="ebook-meta">' +
        '<span>' + (price > 0 ? 'KES ' + price : 'Free') + '</span>' +
        '<button type="button" class="btn primary" onclick="openCatalogDownload(\'' + category + '\',\'' + item.id + '\',' + price + ')">Get PDF</button>' +
      '</div>' +
    '</div>';
  }).join('');
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function openCatalogDownload(category, id, price) {
  currentDownloadType = category;
  currentEbookId = category === 'ebooks' ? id : null;
  currentStudyId = category === 'study' ? id : null;
  currentMagazineId = category === 'magazine' ? id : null;
  if (price <= 0) {
    deliverCatalogOrDocPDF();
    return;
  }
  const amountEl = document.getElementById('payAmount');
  if (amountEl) amountEl.textContent = 'Amount: KES ' + price;
  const modal = document.getElementById('paymentModal');
  if (modal) modal.classList.add('open');
}

function requestDownload(type) {
  currentDownloadType = type;
  currentEbookId = null;
  currentStudyId = null;
  currentMagazineId = null;
  const amountEl = document.getElementById('payAmount');
  if (amountEl) amountEl.textContent = 'Amount: KES ' + singleDocPrice;
  const modal = document.getElementById('paymentModal');
  if (modal) modal.classList.add('open');
}

function closeModal() {
  const modal = document.getElementById('paymentModal');
  if (modal) modal.classList.remove('open');
}
function recordFailedAttempt(code, reason) {
  failedDownloads += 1;
  failedLogs.unshift({ code: code || 'N/A', reason: reason || 'Invalid code', time: new Date().toLocaleString() });
  failedLogs = failedLogs.slice(0, 30);
  localStorage.setItem('rm_failed_downloads', String(failedDownloads));
  localStorage.setItem('rm_failed_logs', JSON.stringify(failedLogs));
  cloudOp('analytics', 'PUT', {
    successfulDownloads,
    failedDownloads,
    failedLogs,
    downloads,
    revenue
  });
}

async function verifyAndDownload() {
  const input = document.getElementById('mpesaCode');
  const code = (input?.value || '').trim().toUpperCase();
  
  // Find the verify button to show loading state
  const btn = document.querySelector('button[onclick="verifyAndDownload()"]');

  if (!code) {
    if(typeof recordFailedAttempt === 'function') recordFailedAttempt('', 'Empty code');
    alert('Please enter an access code.');
    return;
  }

  // 1. INSTANT FEEDBACK: Show user it's working
  if (btn) {
      btn.disabled = true;
      btn.innerText = "Verifying Code...";
  }

  const base = 'https://resumemint.edwin-kereu.workers.dev';

  try {
    // 2. Ask Cloudflare D1 Database to verify the code
    const res = await fetch(base + '/api/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code, docType: typeof currentDownloadType !== 'undefined' ? currentDownloadType : 'Document' }) 
    });
    
    const data = await res.json();
    
    // 3. If invalid, stop and reset button
    if (!data.success) {
        if (btn) { btn.disabled = false; btn.innerText = "Verify & Unlock"; }
        if(typeof recordFailedAttempt === 'function') recordFailedAttempt(code, data.msg || 'Invalid code');
        alert(data.msg || 'Invalid or already used access code.');
        return; 
    }
    
    // 4. Success! Update button and trigger download
    if (btn) btn.innerText = "Generating File...";
    
    // Keep your local analytics (optional, but safe since it doesn't block anything)
    if (!usedCodes.includes(code)) usedCodes.push(code);
    downloads += 1;
    successfulDownloads += 1;
    revenue += Number(singleDocPrice || 50);
    
    localStorage.setItem('rm_used_codes', JSON.stringify(usedCodes));
    localStorage.setItem('rm_downloads', String(downloads));
    localStorage.setItem('rm_success_downloads', String(successfulDownloads));
    localStorage.setItem('rm_revenue', String(revenue));

    // Close modal and clear input
    closeModal();
    if (input) input.value = '';
    
    // Add a tiny delay so the phone screen can update the button text 
    // before the heavy document generation starts.
    await new Promise(resolve => setTimeout(resolve, 100));

    // Trigger the download
    deliverCatalogOrDocPDF();

    // Reset button
    if (btn) { btn.disabled = false; btn.innerText = "Verify & Unlock"; }

  } catch (error) {
  if (btn) { btn.disabled = false; btn.innerText = "Verify & Unlock"; }
  // THIS WILL SHOW US THE REAL ERROR
  alert('Real Error: ' + error.message); 
  console.error(error);
}

function deliverCatalogOrDocPDF() {
  const cat = currentDownloadType;
  const itemId = currentEbookId || currentStudyId || currentMagazineId;
  if ((cat === 'ebooks' || cat === 'study' || cat === 'magazine') && itemId) {
    const found = getCatalogItems(cat).find((x) => String(x.id) === String(itemId));
    if (found && found.fileData) {
      const a = document.createElement('a');
      a.href = found.fileData;
      a.download = found.fileName || ((found.title || cat) + '.pdf');
      document.body.appendChild(a);
      a.click();
      a.remove();
      return;
    }
    if (found && window.jspdf) {
      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      pdf.setFontSize(18);
      pdf.text(String(found.title || 'ResumeMint Resource'), 16, 24);
      pdf.setFontSize(11);
      pdf.text('Section: ' + cat.toUpperCase() + ' | Tag: ' + String(found.tag || 'General'), 16, 34);
      const lines = pdf.splitTextToSize(String(found.description || 'Thank you for downloading from ResumeMint.'), 175);
      pdf.text(lines, 16, 46);
      pdf.save((found.title || cat).replace(/[^a-z0-9_-]/gi, '_') + '.pdf');
      return;
    }
  }
  generateDocumentPDF(cat || 'cv');
}

async function generateDocumentPDF(type) {
  const previewId = (type === 'ebooks' || type === 'study' || type === 'magazine') ? 'cvPreview' : type + 'Preview';
  const target = document.getElementById(previewId) || document.querySelector('.doc-preview');
  if (!target || !window.html2canvas || !window.jspdf) {
    alert('PDF generator is loading. Please try again.');
    return;
  }

  const canvas = await html2canvas(target, {
    scale: 1.2,
    useCORS: true,
    logging: false,
    backgroundColor: '#ffffff'
  });
  const imgData = canvas.toDataURL('image/jpeg', 0.78);
  const { jsPDF } = window.jspdf;
  const pdf = type === 'card'
    ? new jsPDF({ orientation: 'landscape', unit: 'mm', format: [85.6, 54] })
    : new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const imgW = pageW - 8;
  const imgH = Math.min(pageH - 8, (canvas.height * imgW) / canvas.width);
  pdf.addImage(imgData, 'JPEG', 4, 4, imgW, imgH, undefined, 'FAST');
  pdf.save('ResumeMint-' + type + '.pdf');
}
function renderBilling() {
  const area = document.getElementById('billingArea');
  if (!area) return;
  area.innerHTML =
    '<div class="billing-grid">' +
      '<div class="billing-card"><h3>Single Document</h3><div class="price-tag">KES ' + singleDocPrice + '</div><p>CV, Cover Letter, Business Card, or Letterhead PDF</p></div>' +
      '<div class="billing-card"><h3>Bundle Pack</h3><div class="price-tag">KES ' + bundleDocPrice + '</div><p>Multi-document access code bundle</p></div>' +
      '<div class="billing-card"><h3>eBooks, Study & Magazine</h3><div class="price-tag">KES ' + ebookBasePrice + '</div><p>Instant PDF downloads after code verification</p></div>' +
    '</div>';
}

function loginAdmin() {
  const passInput = document.getElementById('adminPass');
  const pass = passInput ? passInput.value.trim() : '';
  if (!pass) {
    alert('Please enter your admin password.');
    return;
  }
  if (pass === adminPassword || pass === 'Admin2024!') {
    isAdmin = true;
    const loginBox = document.getElementById('adminLogin');
    const dash = document.getElementById('adminDashboard');
    if (loginBox) loginBox.style.display = 'none';
    if (dash) dash.style.display = 'block';
    if (passInput) passInput.value = '';
    renderAdminDashboard();
  } else {
    alert('Incorrect password. Default password is Admin2024!');
  }
}

function updateAdminPasswordSetting() {
  const nextPass = (document.getElementById('newAdminPass')?.value || '').trim();
  if (!nextPass) {
    alert('Enter a new admin password first.');
    return;
  }
  adminPassword = nextPass;
  localStorage.setItem('rm_admin_pass', adminPassword);
  const input = document.getElementById('newAdminPass');
  if (input) input.value = '';
  alert('Admin password updated.');
}

async function generateAccessCode() {
  const base = String(API_BASE_URL || CLOUD_SYNC_URL || '').replace(/\/$/, '');
  if (!base) {
    alert('Cloudflare Worker URL is missing.');
    return '';
  }

  const endpoints = ['/api/admin/generate-code', '/codes/generate'];
  const errors = [];

  for (let i = 0; i < endpoints.length; i++) {
    const url = base + endpoints[i];
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const text = await res.text();
      let data = {};
      try { data = JSON.parse(text); } catch (_) {}

      const foundCode = String(data.code || data.accessCode || '').trim().toUpperCase();
      if (res.ok && foundCode) {
        const existing = await cloudOp('validCodes');
        const list = Array.isArray(existing) ? existing : validCodes;
        if (!list.includes(foundCode)) list.push(foundCode);
        validCodes = list;
        localStorage.setItem('rm_codes', JSON.stringify(validCodes));
        await cloudOp('validCodes', 'PUT', validCodes);
        renderAdminDashboard();
        alert('Generated cross-device code: ' + foundCode);
        return foundCode;
      }
      errors.push(endpoints[i] + ' -> HTTP ' + res.status + ' (' + (data.error || data.msg || text.slice(0, 80) || 'no code') + ')');
    } catch (err) {
      errors.push(endpoints[i] + ' -> Network/CORS error: ' + (err?.message || err));
    }
  }

  alert('Worker failed:\n' + errors.join('\n'));
  return '';
}


function saveAnnouncementSetting() {
  announcementText = (document.getElementById('adminAnnouncement')?.value || '').trim();
  localStorage.setItem('rm_announcement', announcementText);
  renderAnnouncement();
  alert('Announcement updated.');
}

async function publishCatalogItem() {
  const cat = document.getElementById('pubCategory')?.value || 'ebooks';
  const tag = (document.getElementById('pubTag')?.value || 'General').trim();
  const title = (document.getElementById('pubTitle')?.value || '').trim();
  const description = (document.getElementById('pubDesc')?.value || '').trim();
  const price = Number(document.getElementById('pubPrice')?.value || 0);
  const fileInput = document.getElementById('pubFile');
  const file = fileInput?.files?.[0];

  if (!title) {
    alert('Enter a title first.');
    return;
  }

  let fileData = '';
  let fileName = '';
  if (file) {
    if (file.size > 900 * 1024) {
      alert('Please choose a PDF file smaller than 900 KB so it syncs across devices.');
      return;
    }
    fileName = file.name;
    fileData = await new Promise((resolve) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result || ''));
      r.readAsDataURL(file);
    });
  }

  if (!Array.isArray(sharedCatalog[cat])) sharedCatalog[cat] = [];
  sharedCatalog[cat].push({
    id: 'item-' + Date.now(),
    title,
    tag,
    description,
    price,
    fileData,
    fileName
  });

  await saveSharedCatalogToCloud();
  renderCatalogGrid('ebooks', 'ebooksGrid', document.getElementById('ebooksSearch')?.value || '');
  renderCatalogGrid('study', 'studyGrid', document.getElementById('studySearch')?.value || '');
  renderCatalogGrid('magazine', 'magazineGrid', document.getElementById('magazineSearch')?.value || '');
  renderAdminDashboard();
  alert('Published "' + title + '" to ' + cat + '.');
}

function renderAdminDashboard() {
  const dash = document.getElementById('adminDashboard');
  if (!dash) return;
  const visits = Number(localStorage.getItem('rm_visits') || '0');
  dash.innerHTML =
    '<div class="stats-grid">' +
      '<div class="stat-card"><span>Site Visits</span><strong>' + visits + '</strong></div>' +
      '<div class="stat-card"><span>Successful Downloads</span><strong>' + successfulDownloads + '</strong></div>' +
      '<div class="stat-card"><span>Unsuccessful Downloads</span><strong>' + failedDownloads + '</strong></div>' +
      '<div class="stat-card"><span>Active Codes</span><strong>' + validCodes.length + '</strong></div>' +
    '</div>' +
    '<div class="admin-panel-box">' +
      '<h3>Cloudflare Access Codes</h3>' +
      '<button type="button" class="btn primary" onclick="generateAccessCode()" style="margin:10px 0;">Generate Cross-Device Code</button>' +
      '<p style="word-break:break-all;color:var(--text-muted);">' + (validCodes.join(', ') || 'No active codes') + '</p>' +
    '</div>' +
    '<div class="admin-panel-box">' +
      '<h3>Change Admin Password</h3>' +
      '<div class="form-group"><input type="password" id="newAdminPass" placeholder="Enter new admin password..." /></div>' +
      '<button type="button" class="btn outline" onclick="updateAdminPasswordSetting()">Update Password</button>' +
    '</div>' +
    '<div class="admin-panel-box">' +
      '<h3>Announcement Banner</h3>' +
      '<div class="form-group"><input type="text" id="adminAnnouncement" value="' + escapeHtml(announcementText) + '" placeholder="Optional announcement message..." /></div>' +
      '<button type="button" class="btn outline" onclick="saveAnnouncementSetting()">Save Announcement</button>' +
    '</div>' +
    '<div class="admin-panel-box">' +
      '<h3>Upload & Price eBooks, Study Centre & Magazine</h3>' +
      '<p style="color:var(--success);font-size:0.88rem;margin-bottom:10px;">Status: Cloud Sync Active (Visible to Everyone)</p>' +
      '<div class="form-group"><label>Category</label><select id="pubCategory"><option value="ebooks">eBooks</option><option value="study">Study Centre</option><option value="magazine">Magazine</option></select></div>' +
      '<div class="form-group"><label>Audience / Tag</label><input type="text" id="pubTag" placeholder="e.g. Students, Teachers, Job Seekers" /></div>' +
      '<div class="form-group"><label>Title</label><input type="text" id="pubTitle" placeholder="Enter book, study guide, or magazine title" /></div>' +
      '<div class="form-group"><label>Summary / Notes (Optional)</label><textarea id="pubDesc" placeholder="Short description for users..."></textarea></div>' +
      '<div class="form-group"><label>Price (KES, 0 = Free)</label><input type="number" id="pubPrice" value="50" /></div>' +
      '<div class="form-group"><label>Attach PDF File (Optional, &lt; 900 KB)</label><input type="file" id="pubFile" accept="application/pdf" /></div>' +
      '<button type="button" class="btn primary" onclick="publishCatalogItem()">Publish Item</button>' +
    '</div>' +
    '<div class="admin-panel-box">' +
      '<h3>Unsuccessful Download Log</h3>' +
      (failedLogs.length ? failedLogs.map((f) => '<p style="font-size:0.86rem;color:var(--text-muted);">' + escapeHtml(f.time) + ' — ' + escapeHtml(f.code) + ' (' + escapeHtml(f.reason) + ')</p>').join('') : '<p style="color:var(--text-muted);">No unsuccessful downloads recorded yet.</p>') +
    '</div>';
}

function attachNavListeners() {
  const toggle = document.getElementById('menuToggle');
  const links = document.getElementById('navLinks');
  if (toggle && links) {
    toggle.onclick = (e) => {
      e.stopPropagation();
      links.classList.toggle('open');
    };
  }
  document.querySelectorAll('.nav-link').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const href = link.getAttribute('href') || '#home';
      showSection(href.replace('#', ''));
    });
  });
}

async function initApp() {
  attachNavListeners();
  renderAnnouncement();
  buildCVForm();
  buildCoverForm();
  buildCardForm();
  buildLetterheadForm();
  populateCustomizers();
  renderCatalogGrid('ebooks', 'ebooksGrid');
  renderCatalogGrid('study', 'studyGrid');
  renderCatalogGrid('magazine', 'magazineGrid');
  renderBilling();
  try { await syncTrafficAndPresence(); } catch (_) {}
  try { await syncSharedCatalogFromCloud(); } catch (_) {}
  try {
    const remoteCodes = await cloudOp('validCodes');
    if (Array.isArray(remoteCodes)) {
      validCodes = remoteCodes;
      localStorage.setItem('rm_codes', JSON.stringify(validCodes));
    }
  } catch (_) {}
  try {
    const remoteAnalytics = await cloudOp('analytics');
    if (remoteAnalytics && typeof remoteAnalytics === 'object') {
      if (typeof remoteAnalytics.successfulDownloads === 'number') successfulDownloads = remoteAnalytics.successfulDownloads;
      if (typeof remoteAnalytics.failedDownloads === 'number') failedDownloads = remoteAnalytics.failedDownloads;
      if (Array.isArray(remoteAnalytics.failedLogs)) failedLogs = remoteAnalytics.failedLogs;
    }
  } catch (_) {}
  renderCatalogGrid('ebooks', 'ebooksGrid');
  renderCatalogGrid('study', 'studyGrid');
  renderCatalogGrid('magazine', 'magazineGrid');
}

document.addEventListener('DOMContentLoaded', initApp);
