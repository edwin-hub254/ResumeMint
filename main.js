// ==========================================
// 1. CONFIGURATION & GLOBAL VARIABLES
// ==========================================
const API_BASE_URL = 'https://resumemint-api.edwin-kereu.workers.dev';
// ==========================================
// SMART JOB DICTIONARY (For Auto-Fill)
// ==========================================
const JOB_PROFILES = [
  {
    keywords: ['developer', 'software', 'engineer', 'programmer', 'it ', 'tech', 'web'],
    summary: 'Detail-oriented Software Engineer with a strong foundation in building scalable web applications. Proficient in modern programming languages and frameworks, with a passion for writing clean code, solving complex problems, and delivering high-quality digital solutions.',
    skills: 'JavaScript, Python, React, Node.js, API Integration, Database Management, Problem Solving, Agile Methodologies, Git Version Control.'
  },
  {
    keywords: ['manager', 'director', 'lead', 'head', 'supervisor', 'operations'],
    summary: 'Results-driven Operations Manager with extensive experience in leading cross-functional teams and optimizing daily workflows. Proven track record of improving operational efficiency, reducing costs, and driving team performance to meet organizational goals.',
    skills: 'Team Leadership, Strategic Planning, Process Improvement, Project Management, Conflict Resolution, Budgeting, Performance Tracking, Communication.'
  },
  {
    keywords: ['sales', 'marketing', 'business', 'account', 'executive'],
    summary: 'Dynamic Sales & Marketing Professional with a proven ability to build strong client relationships and drive revenue growth. Skilled in identifying market opportunities, executing strategic campaigns, and exceeding sales targets through effective communication and negotiation.',
    skills: 'B2B Sales, Market Research, Digital Marketing, Client Relationship Management, Negotiation, Lead Generation, CRM Software, Public Speaking.'
  },
  {
    keywords: ['accountant', 'finance', 'auditor', 'bookkeeper', 'financial'],
    summary: 'Highly analytical Finance Professional with a strong background in financial reporting, auditing, and compliance. Adept at managing budgets, reconciling accounts, and providing actionable financial insights to support strategic business decisions.',
    skills: 'Financial Reporting, Auditing, Budgeting, Tax Preparation, QuickBooks, Excel (Advanced), Risk Assessment, Attention to Detail.'
  },
  {
    keywords: ['admin', 'assistant', 'secretary', 'receptionist', 'clerk', 'support'],
    summary: 'Organized and proactive Administrative Professional with a talent for streamlining office operations and providing top-tier support to executives. Skilled in schedule management, correspondence, and ensuring a smooth daily workflow.',
    skills: 'Office Management, Data Entry, Schedule Coordination, Customer Service, Microsoft Office Suite, Confidentiality, Event Planning.'
  },
  {
    keywords: ['customer', 'service', 'care', 'help desk'],
    summary: 'Empathetic and solution-focused Customer Service Specialist dedicated to delivering exceptional client experiences. Skilled in resolving complex issues, managing high-volume inquiries, and maintaining strong customer satisfaction ratings.',
    skills: 'Active Listening, Conflict Resolution, CRM Systems, Product Knowledge, Patience, Clear Communication, Multitasking.'
  },
  {
    keywords: ['teacher', 'education', 'tutor', 'lecturer', 'trainer'],
    summary: 'Passionate Educator dedicated to fostering a positive and engaging learning environment. Skilled in curriculum development, classroom management, and adapting teaching methods to meet diverse student needs to ensure academic success.',
    skills: 'Lesson Planning, Classroom Management, Student Assessment, Curriculum Development, Public Speaking, Mentoring, Patience.'
  }
];

// The default fallback if no match is found
const DEFAULT_PROFILE = {
  summary: 'Highly motivated professional with a strong track record of delivering results. Possesses excellent communication skills, a proactive attitude, and the ability to adapt quickly to new challenges in dynamic environments.',
  skills: 'Communication, Teamwork, Problem Solving, Time Management, Adaptability, Critical Thinking, Microsoft Office.'
};
function suggestCVContent() {
  const roleInput = document.getElementById('cvRole')?.value || '';
  const summaryInput = document.getElementById('cvSummary');
  const skillsInput = document.getElementById('cvSkills');
  
  if (!summaryInput || !skillsInput) return;

  const cleanRole = roleInput.toLowerCase().trim();
  let matchedProfile = null;

  // 1. Search the dictionary for a keyword match
  if (cleanRole.length > 2) {
    for (const profile of JOB_PROFILES) {
      if (profile.keywords.some(kw => cleanRole.includes(kw))) {
        matchedProfile = profile;
        break;
      }
    }
  }

  // 2. If no match, use the default profile
  if (!matchedProfile) {
    matchedProfile = DEFAULT_PROFILE;
  }

  // 3. Populate the fields
  summaryInput.value = matchedProfile.summary;
  skillsInput.value = matchedProfile.skills;

  // 4. Trigger the preview update
  updateCV();
  
  // 5. Flash the inputs to show the user it worked
  summaryInput.style.transition = "background-color 0.3s";
  skillsInput.style.transition = "background-color 0.3s";
  summaryInput.style.backgroundColor = "#ccfbf1";
  skillsInput.style.backgroundColor = "#ccfbf1";
  setTimeout(() => {
    summaryInput.style.backgroundColor = "";
    skillsInput.style.backgroundColor = "";
  }, 1000);
}

const DEFAULT_SINGLE_PRICE = 50;
const DEFAULT_BUNDLE_PRICE = 80;
const DEFAULT_EBOOK_PRICE = 50;

let singleDocPrice = DEFAULT_SINGLE_PRICE;
let bundleDocPrice = DEFAULT_BUNDLE_PRICE;
let ebookBasePrice = DEFAULT_EBOOK_PRICE;

let announcementText = localStorage.getItem('rm_announcement') || '';
let adminPassword = localStorage.getItem('rm_admin_pass') || 'Edwin@1990';
let isAdmin = false;

let currentDownloadType = null;
let currentEbookId = null;
let currentStudyId = null;
let currentMagazineId = null;

let validCodes = []; 
let usedCodes = [];

let downloads = 0;
let revenue = 0;
let successfulDownloads = 0;
let failedDownloads = 0;
let failedLogs = [];

const FONT_OPTIONS = [
  'Inter', 'Lora', 'Playfair Display', 'Merriweather', 'Poppins', 'Roboto',
  'Montserrat', 'Open Sans', 'Source Serif 4', 'Raleway', 'Oswald', 'PT Serif',
  'Libre Baskerville', 'Nunito', 'Ubuntu', 'Rubik', 'Work Sans', 'DM Sans',
  'JetBrains Mono', 'Source Code Pro'
];

let sharedCatalog = { ebooks: [], study: [], magazine: [] };

// Dummy cloudOp so the app doesn't crash if called accidentally
async function cloudOp(path, method = 'GET', payload = null) {
  console.log("Ignored old cloudOp call:", path);
  return null; 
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

// Fetch eBooks from Cloudflare D1
async function syncSharedCatalogFromCloud() {
  try {
    const res = await fetch(API_BASE_URL + '/api/ebooks');
    const data = await res.json();
    if (data.success && data.ebooks) {
      sharedCatalog.ebooks = data.ebooks;
    }
  } catch (e) {
    console.log("Failed to sync catalog", e);
  }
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
    const bgInput = box.querySelector('.doc-bg-picker');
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
    
    if (accentInput) { accentInput.addEventListener('input', applyStyle); }
    if (textInput) { textInput.addEventListener('input', applyStyle); }
    if (bgInput) { bgInput.addEventListener('input', applyStyle); }
    if (fontSelect) { fontSelect.addEventListener('change', applyStyle); }
    if (sizeSelect) { sizeSelect.addEventListener('change', applyStyle); }
    if (tplSelect) { tplSelect.addEventListener('change', applyStyle); }
    
    applyStyle();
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
  const bgColor = box.querySelector('.doc-bg-picker')?.value || '#ffffff'; 
  const font = box.querySelector('.doc-font-select')?.value || 'Inter';
  const size = Number(box.querySelector('.doc-size-select')?.value || 15);
  
  preview.style.setProperty('--doc-accent', accent);
  preview.style.setProperty('--doc-text-color', textColor);
  preview.style.setProperty('--doc-font', '"' + font + '", sans-serif');
  preview.style.setProperty('--doc-font-size', size + 'px');
  
  preview.style.fontFamily = '"' + font + '", sans-serif';
  preview.style.fontSize = size + 'px';
  preview.style.color = textColor;
  preview.style.backgroundColor = bgColor; 
  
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
      
      '<div class="form-group"><label>Job Title / Target Role</label>' +
        '<div style="display: flex; gap: 8px; align-items: center;">' +
          '<input type="text" id="cvRole" placeholder="e.g. Operations & Logistics Specialist" oninput="updateCV()" style="flex: 1;" />' +
          '<button type="button" class="btn outline" onclick="suggestCVContent()" style="white-space: nowrap; padding: 0 12px; font-size: 13px; height: 42px; margin: 0;">✨ Auto-Fill</button>' +
        '</div>' +
      '</div>' +

      '<div class="form-group"><label>Phone, Email & Location</label><input type="text" id="cvContact" placeholder="+254 700 000 000 | email@example.com | Nairobi" oninput="updateCV()" /></div>' +
      
      '<div class="form-group"><label>CV Template Style</label>' +
        '<select id="cvTemplate" onchange="updateCV()">' +
          '<option value="executive">Executive Top Photo</option>' +
          '<option value="sidebar_pro">Sidebar Pro (Left Sidebar)</option>' +
          '<option value="accent_banner">Top Accent Banner</option>' +
          '<option value="modern_clean">Modern Clean</option>' +
          '<option value="classic">Classic Formal</option>' +
        '</select>' +
      '</div>' +

      '<div class="form-group"><label>Profile Photo</label>' +
        '<select id="cvPhotoMode" onchange="toggleCVPhotoSource(); updateCV();">' +
          '<option value="none">No Photo</option>' +
          '<option value="avatar-classic">Classic Portrait Avatar</option>' +
          '<option value="avatar-modern">Modern Executive Avatar</option>' +
          '<option value="upload">Upload Custom Photo</option>' +
        '</select>' +
        '<div class="photo-upload-row" id="cvUploadRow" style="display:none; margin-top: 10px;">' +
          '<input type="file" id="cvPhotoFile" accept="image/*" onchange="handleCVPhotoUpload(this)" />' +
        '</div>' +
      '</div>' +
      
      '<div class="form-group"><label>Professional Summary</label><textarea id="cvSummary" placeholder="Concise career summary..." oninput="updateCV()" rows="4"></textarea></div>' +
      '<div class="form-group"><label>Work Experience</label><textarea id="cvExp" placeholder="Role, Organization, Dates, Key achievements..." oninput="updateCV()"></textarea></div>' +
      '<div class="form-group"><label>Education & Certifications</label><textarea id="cvEdu" placeholder="Institution, Qualification, Year..." oninput="updateCV()"></textarea></div>' +
      '<div class="form-group"><label>Skills</label><input type="text" id="cvSkills" placeholder="Operations, Reporting, Excel, Customer Care..." oninput="updateCV()" /></div>' +
      '<div class="form-group"><label>Referees</label><textarea id="cvRefs" placeholder="Name, Title, Organization, Phone/Email..." oninput="updateCV()"></textarea></div>' +
      
      // TWO DOWNLOAD BUTTONS
      '<button type="button" class="btn primary" style="width:100%; margin-bottom: 10px;" onclick="requestDownload(\'cv\')">Download Premium PDF (KES ' + singleDocPrice + ')</button>' +
      '<button type="button" class="btn outline" style="width:100%; border: 2px solid #10b981; color: #10b981;" onclick="downloadATSWordCV()">📄 Download Free ATS-Friendly Word Doc</button>' +
    '</div>' +
    '<div class="preview-panel"><div class="doc-preview doc-styled-target" id="cvPreview"></div></div>';
  updateCV();
}

      // TEMPLATE SELECTOR - Matches your exact options
      '<div class="form-group"><label>CV Template Style</label>' +
        '<select id="cvTemplate" onchange="updateCV()">' +
          '<option value="sidebar_pro">Sidebar Pro (Left Sidebar)</option>' +
          '<option value="executive">Executive Top Photo</option>' +
          '<option value="accent_banner">Top Accent Banner</option>' +
          '<option value="modern_clean">Modern Clean</option>' +
          '<option value="classic">Classic Formal</option>' +
        '</select>' +
      '</div>' +

      '<div class="form-group"><label>Profile Photo</label>' +
        '<select id="cvPhotoMode" onchange="toggleCVPhotoSource(); updateCV();">' +
          '<option value="none">No Photo</option>' +
          '<option value="avatar-classic">Classic Portrait Avatar</option>' +
          '<option value="avatar-modern">Modern Executive Avatar</option>' +
          '<option value="upload">Upload Custom Photo</option>' +
        '</select>' +
        '<div class="photo-upload-row" id="cvUploadRow" style="display:none; margin-top: 10px;">' +
          '<input type="file" id="cvPhotoFile" accept="image/*" onchange="handleCVPhotoUpload(this)" />' +
        '</div>' +
      '</div>' +
      
      '<div class="form-group"><label>Professional Summary</label><textarea id="cvSummary" placeholder="Concise career summary..." oninput="updateCV()" rows="4"></textarea></div>' +
      '<div class="form-group"><label>Work Experience</label><textarea id="cvExp" placeholder="Role, Organization, Dates, Key achievements..." oninput="updateCV()"></textarea></div>' +
      '<div class="form-group"><label>Education & Certifications</label><textarea id="cvEdu" placeholder="Institution, Qualification, Year..." oninput="updateCV()"></textarea></div>' +
      '<div class="form-group"><label>Skills</label><input type="text" id="cvSkills" placeholder="Operations, Reporting, Excel, Customer Care..." oninput="updateCV()" /></div>' +
      '<div class="form-group"><label>Referees</label><textarea id="cvRefs" placeholder="Name, Title, Organization, Phone/Email..." oninput="updateCV()"></textarea></div>' +
      
      '<button type="button" class="btn primary" style="width:100%;" onclick="requestDownload(\'cv\')">Download CV PDF (KES ' + singleDocPrice + ')</button>' +
    '</div>' +
    '<div class="preview-panel"><div class="doc-preview doc-styled-target" id="cvPreview"></div></div>';
  updateCV();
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
  if (mode === 'avatar-classic') return 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><rect width="120" height="120" rx="60" fill="#e2e8f0"/><circle cx="60" cy="45" r="21" fill="#334155"/><path d="M22 104c6-20 22-30 38-30s32 10 38 30" fill="#334155"/></svg>');
  if (mode === 'avatar-modern') return 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><rect width="120" height="120" rx="60" fill="#ccfbf1"/><circle cx="60" cy="45" r="21" fill="#0f766e"/><path d="M22 104c6-20 22-30 38-30s32 10 38 30" fill="#0f766e"/></svg>');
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
  
  const tpl = document.getElementById('cvTemplate')?.value || 'executive';
  const photo = getCVPhotoSrc();
  
  // --- FIX: Read the color pickers so changes happen instantly ---
  const box = document.querySelector('.doc-customizer[data-doc-type="cv"]');
  const textColor = box?.querySelector('.doc-text-picker')?.value || '#1e293b';
  const bgColor = box?.querySelector('.doc-bg-picker')?.value || '#ffffff';
  const accentColor = box?.querySelector('.doc-accent-picker')?.value || '#0f766e';
  
  el.style.color = textColor;
  el.style.backgroundColor = bgColor;
  el.style.setProperty('--doc-accent', accentColor);
  el.style.setProperty('--doc-text-color', textColor);

  const photoHtml = photo ? '<img src="' + photo + '" alt="Profile" style="width: 100px; height: 100px; border-radius: 50%; object-fit: cover; border: 3px solid #fff; box-shadow: 0 2px 4px rgba(0,0,0,0.1);" />' : '';
  const refLines = refs.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => '<div style="margin-bottom: 4px;">' + l + '</div>').join('');

  // Use the variable colors in your templates
  if (tpl === 'sidebar_pro') {
    el.innerHTML =
      '<div style="display: flex; gap: 20px; min-height: 100%;">' +
        '<div style="width: 35%; background-color: #f1f5f9; padding: 20px; border-radius: 8px; text-align: center;">' +
          (photoHtml ? '<div style="margin-bottom: 15px;">' + photoHtml + '</div>' : '') +
          '<h3 style="margin: 0 0 5px 0; font-size: 20px;">' + name + '</h3>' +
          '<div style="font-size: 14px; color: #64748b; margin-bottom: 20px;">' + role + '</div>' +
          '<div style="text-align: left; font-size: 13px; margin-bottom: 20px;">' + contact + '</div>' +
          '<h4 style="text-align: left; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; color: ' + accentColor + ';">Skills</h4>' +
          '<p style="text-align: left; font-size: 13px;">' + skills + '</p>' +
        '</div>' +
        '<div style="width: 65%; padding: 10px 0;">' +
          '<h4 style="color: ' + accentColor + '; border-bottom: 2px solid #e2e8f0; padding-bottom: 4px; margin-bottom: 8px;">Summary</h4><p style="margin-bottom: 20px;">' + summary + '</p>' +
          '<h4 style="color: ' + accentColor + '; border-bottom: 2px solid #e2e8f0; padding-bottom: 4px; margin-bottom: 8px;">Experience</h4><p style="white-space:pre-line; margin-bottom: 20px;">' + exp + '</p>' +
          '<h4 style="color: ' + accentColor + '; border-bottom: 2px solid #e2e8f0; padding-bottom: 4px; margin-bottom: 8px;">Education</h4><p style="white-space:pre-line; margin-bottom: 20px;">' + edu + '</p>' +
          '<h4 style="color: ' + accentColor + '; border-bottom: 2px solid #e2e8f0; padding-bottom: 4px; margin-bottom: 8px;">Referees</h4><div>' + refLines + '</div>' +
        '</div>' +
      '</div>';
  } 
  else if (tpl === 'executive') {
    el.innerHTML =
      '<div style="background-color: ' + accentColor + '; color: white; padding: 30px; border-radius: 8px; display: flex; align-items: center; gap: 20px; margin-bottom: 30px;">' +
        (photoHtml ? '<div>' + photoHtml + '</div>' : '') +
        '<div>' +
          '<h2 style="margin: 0; font-size: 28px; font-weight: bold; color: white;">' + name + '</h2>' +
          '<div style="font-size: 16px; opacity: 0.9; margin-bottom: 8px; color: white;">' + role + '</div>' +
          '<div style="font-size: 13px; opacity: 0.8; color: white;">' + contact + '</div>' +
        '</div>' +
      '</div>' +
      '<div style="padding: 0 10px;">' +
        '<h4 style="color: ' + accentColor + '; border-bottom: 2px solid #e2e8f0; padding-bottom: 4px; margin-bottom: 8px;">Summary</h4><p style="margin-bottom: 20px;">' + summary + '</p>' +
        '<h4 style="color: ' + accentColor + '; border-bottom: 2px solid #e2e8f0; padding-bottom: 4px; margin-bottom: 8px;">Experience</h4><p style="white-space:pre-line; margin-bottom: 20px;">' + exp + '</p>' +
        '<h4 style="color: ' + accentColor + '; border-bottom: 2px solid #e2e8f0; padding-bottom: 4px; margin-bottom: 8px;">Education</h4><p style="white-space:pre-line; margin-bottom: 20px;">' + edu + '</p>' +
        '<h4 style="color: ' + accentColor + '; border-bottom: 2px solid #e2e8f0; padding-bottom: 4px; margin-bottom: 8px;">Skills</h4><p style="margin-bottom: 20px;">' + skills + '</p>' +
        '<h4 style="color: ' + accentColor + '; border-bottom: 2px solid #e2e8f0; padding-bottom: 4px; margin-bottom: 8px;">Referees</h4><div>' + refLines + '</div>' +
      '</div>';
  }
  else if (tpl === 'accent_banner') {
    el.innerHTML =
      '<div style="border-top: 10px solid ' + accentColor + '; padding-top: 20px; margin-bottom: 20px; display: flex; align-items: center; gap: 20px;">' +
        (photoHtml ? '<div>' + photoHtml + '</div>' : '') +
        '<div>' +
          '<h1 style="margin: 0; font-size: 32px; color: ' + accentColor + ';">' + name + '</h1>' +
          '<div style="font-size: 18px; color: #334155; font-weight: 500;">' + role + '</div>' +
          '<div style="font-size: 14px; color: #64748b; margin-top: 5px;">' + contact + '</div>' +
        '</div>' +
      '</div>' +
      '<div>' +
        '<h4 style="color: ' + accentColor + '; margin-bottom: 5px;">Profile</h4><p style="margin-bottom: 20px;">' + summary + '</p>' +
        '<h4 style="color: ' + accentColor + '; margin-bottom: 5px;">Experience</h4><p style="white-space:pre-line; margin-bottom: 20px;">' + exp + '</p>' +
        '<h4 style="color: ' + accentColor + '; margin-bottom: 5px;">Education</h4><p style="white-space:pre-line; margin-bottom: 20px;">' + edu + '</p>' +
        '<h4 style="color: ' + accentColor + '; margin-bottom: 5px;">Skills</h4><p style="margin-bottom: 20px;">' + skills + '</p>' +
        '<h4 style="color: ' + accentColor + '; margin-bottom: 5px;">Referees</h4><div>' + refLines + '</div>' +
      '</div>';
  }
  else if (tpl === 'modern_clean') {
    el.innerHTML =
      '<div style="text-align: center; margin-bottom: 30px; border-bottom: 1px solid #e2e8f0; padding-bottom: 20px;">' +
        (photoHtml ? '<div style="margin-bottom: 15px;">' + photoHtml + '</div>' : '') +
        '<h1 style="margin: 0; font-size: 36px; font-weight: 300; letter-spacing: 1px;">' + name + '</h1>' +
        '<div style="font-size: 16px; color: ' + accentColor + '; margin: 5px 0 10px 0;">' + role + '</div>' +
        '<div style="font-size: 13px; color: #94a3b8;">' + contact + '</div>' +
      '</div>' +
      '<div style="padding: 0 10px;">' +
        '<h4 style="margin-bottom: 5px; font-size: 14px; text-transform: uppercase; color: ' + accentColor + ';">Summary</h4><p style="margin-bottom: 20px;">' + summary + '</p>' +
        '<h4 style="margin-bottom: 5px; font-size: 14px; text-transform: uppercase; color: ' + accentColor + ';">Experience</h4><p style="white-space:pre-line; margin-bottom: 20px;">' + exp + '</p>' +
        '<h4 style="margin-bottom: 5px; font-size: 14px; text-transform: uppercase; color: ' + accentColor + ';">Education</h4><p style="white-space:pre-line; margin-bottom: 20px;">' + edu + '</p>' +
        '<h4 style="margin-bottom: 5px; font-size: 14px; text-transform: uppercase; color: ' + accentColor + ';">Skills</h4><p style="margin-bottom: 20px;">' + skills + '</p>' +
        '<h4 style="margin-bottom: 5px; font-size: 14px; text-transform: uppercase; color: ' + accentColor + ';">Referees</h4><div>' + refLines + '</div>' +
      '</div>';
  }
  else {
    el.innerHTML =
      '<div style="text-align: center; margin-bottom: 20px;">' +
        (photoHtml ? '<div style="margin-bottom: 15px;">' + photoHtml + '</div>' : '') +
        '<h1 style="margin: 0; font-size: 28px; font-family: serif;">' + name + '</h1>' +
        '<div style="font-size: 16px; font-style: italic; margin: 5px 0; color: ' + accentColor + ';">' + role + '</div>' +
        '<div style="font-size: 13px;">' + contact + '</div>' +
        '<hr style="border: 0; border-top: 2px solid ' + accentColor + '; margin: 15px 0;" />' +
      '</div>' +
      '<div>' +
        '<h4 style="margin-bottom: 5px; color: ' + accentColor + ';">PROFESSIONAL SUMMARY</h4><p style="margin-bottom: 20px;">' + summary + '</p>' +
        '<h4 style="margin-bottom: 5px; color: ' + accentColor + ';">WORK EXPERIENCE</h4><p style="white-space:pre-line; margin-bottom: 20px;">' + exp + '</p>' +
        '<h4 style="margin-bottom: 5px; color: ' + accentColor + ';">EDUCATION</h4><p style="white-space:pre-line; margin-bottom: 20px;">' + edu + '</p>' +
        '<h4 style="margin-bottom: 5px; color: ' + accentColor + ';">SKILLS</h4><p style="margin-bottom: 20px;">' + skills + '</p>' +
        '<h4 style="margin-bottom: 5px; color: ' + accentColor + ';">REFEREES</h4><div>' + refLines + '</div>' +
      '</div>';
  }
}

  // ==========================================
  // 4. MODERN CLEAN (Minimalist)
  // ==========================================
  else if (tpl === 'modern_clean') {
    el.innerHTML =
      '<div style="text-align: center; margin-bottom: 30px; border-bottom: 1px solid #e2e8f0; padding-bottom: 20px;">' +
        (photoHtml ? '<div style="margin-bottom: 15px;">' + photoHtml + '</div>' : '') +
        '<h1 style="margin: 0; font-size: 36px; font-weight: 300; letter-spacing: 1px;">' + name + '</h1>' +
        '<div style="font-size: 16px; color: #64748b; margin: 5px 0 10px 0;">' + role + '</div>' +
        '<div style="font-size: 13px; color: #94a3b8;">' + contact + '</div>' +
      '</div>' +
      '<div style="padding: 0 10px;">' +
        '<h4 style="margin-bottom: 5px; font-size: 14px; text-transform: uppercase; color: #94a3b8;">Summary</h4><p style="margin-bottom: 20px;">' + summary + '</p>' +
        '<h4 style="margin-bottom: 5px; font-size: 14px; text-transform: uppercase; color: #94a3b8;">Experience</h4><p style="white-space:pre-line; margin-bottom: 20px;">' + exp + '</p>' +
        '<h4 style="margin-bottom: 5px; font-size: 14px; text-transform: uppercase; color: #94a3b8;">Education</h4><p style="white-space:pre-line; margin-bottom: 20px;">' + edu + '</p>' +
        '<h4 style="margin-bottom: 5px; font-size: 14px; text-transform: uppercase; color: #94a3b8;">Skills</h4><p style="margin-bottom: 20px;">' + skills + '</p>' +
        '<h4 style="margin-bottom: 5px; font-size: 14px; text-transform: uppercase; color: #94a3b8;">Referees</h4><div>' + refLines + '</div>' +
      '</div>';
  }

  // ==========================================
  // 5. CLASSIC FORMAL
  // ==========================================
  else {
    el.innerHTML =
      '<div style="text-align: center; margin-bottom: 20px;">' +
        (photoHtml ? '<div style="margin-bottom: 15px;">' + photoHtml + '</div>' : '') +
        '<h1 style="margin: 0; font-size: 28px; font-family: serif;">' + name + '</h1>' +
        '<div style="font-size: 16px; font-style: italic; margin: 5px 0;">' + role + '</div>' +
        '<div style="font-size: 13px;">' + contact + '</div>' +
        '<hr style="border: 0; border-top: 1px solid #000; margin: 15px 0;" />' +
      '</div>' +
      '<div>' +
        '<h4 style="margin-bottom: 5px;">PROFESSIONAL SUMMARY</h4><p style="margin-bottom: 20px;">' + summary + '</p>' +
        '<h4 style="margin-bottom: 5px;">WORK EXPERIENCE</h4><p style="white-space:pre-line; margin-bottom: 20px;">' + exp + '</p>' +
        '<h4 style="margin-bottom: 5px;">EDUCATION</h4><p style="white-space:pre-line; margin-bottom: 20px;">' + edu + '</p>' +
        '<h4 style="margin-bottom: 5px;">SKILLS</h4><p style="margin-bottom: 20px;">' + skills + '</p>' +
        '<h4 style="margin-bottom: 5px;">REFEREES</h4><div>' + refLines + '</div>' +
      '</div>';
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

// ==========================================
// BUSINESS CARD BUILDER (Complete Logic)
// ==========================================

// Global variable to hold uploaded logo data
// ==========================================
// BUSINESS CARD BUILDER (With Draggable Logo)
// ==========================================

let cardUploadedLogoData = '';
// Global variables to remember the logo's position
let cardLogoX = 20; 
let cardLogoY = 20;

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
        
        '<div class="form-group"><label>Business Logo / Icon</label>' +
          '<select id="cardLogoMode" onchange="toggleCardLogoSource(); updateCard();">' +
            '<option value="none">No Logo</option>' +
            '<option value="briefcase">💼 Briefcase (Professional)</option>' +
            '<option value="globe">🌐 Globe (Global/Web)</option>' +
            '<option value="phone">📞 Phone (Communication)</option>' +
            '<option value="email">✉️ Email (Contact)</option>' +
            '<option value="star">⭐ Star (Premium)</option>' +
            '<option value="upload">Upload Custom Logo</option>' +
          '</select>' +
          '<div class="photo-upload-row" id="cardLogoUploadRow" style="display:none; margin-top: 10px;">' +
            '<input type="file" id="cardLogoFile" accept="image/*" onchange="handleCardLogoUpload(this)" />' +
          '</div>' +
        '</div>' +

        '<div class="form-group"><label>Card Background Color</label><input type="color" id="cardBgColor" value="#ffffff" style="width: 100%; height: 40px; padding: 2px; cursor: pointer;" oninput="applyCardBackground(this.value)" /></div>' +
        '<p style="font-size: 12px; color: #64748b; margin-top: -10px; margin-bottom: 15px;">💡 Tip: After selecting a logo, you can drag it around the preview card!</p>' +
        
        '<button type="button" class="btn primary" style="width:100%;" onclick="requestDownload(\'card\')">Download Business Card PDF (KES ' + singleDocPrice + ')</button>' +
      '</div>' +
      // Added position: relative and overflow: hidden so the logo stays inside the card
      '<div class="preview-panel"><div class="doc-preview business-card-box doc-styled-target" id="cardPreview" style="background-color: #ffffff; position: relative; overflow: hidden;"></div></div>' +
    '</div>';
  updateCard();
}

function toggleCardLogoSource() {
  const mode = document.getElementById('cardLogoMode')?.value || 'none';
  const row = document.getElementById('cardLogoUploadRow');
  if (row) row.style.display = mode === 'upload' ? 'block' : 'none';
}

function handleCardLogoUpload(input) {
  const file = input?.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    cardUploadedLogoData = String(reader.result || '');
    // Reset position when a new logo is uploaded
    cardLogoX = 20; 
    cardLogoY = 20;
    updateCard();
  };
  reader.readAsDataURL(file);
}

function getCardLogoHtml() {
  const mode = document.getElementById('cardLogoMode')?.value || 'none';
  const color = document.getElementById('cardPreview')?.style.color || '#1e293b';
  let innerContent = '';
  
  if (mode === 'upload' && cardUploadedLogoData) {
    innerContent = '<img src="' + cardUploadedLogoData + '" style="max-height: 60px; max-width: 150px; object-fit: contain; pointer-events: none;" />';
  } else {
    let svg = '';
    if (mode === 'briefcase') {
      svg = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="' + color + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path></svg>';
    } else if (mode === 'globe') {
      svg = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="' + color + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>';
    } else if (mode === 'phone') {
      svg = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="' + color + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>';
    } else if (mode === 'email') {
      svg = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="' + color + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>';
    } else if (mode === 'star') {
      svg = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="' + color + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>';
    }
    if (svg) innerContent = svg;
  }

  if (innerContent) {
    // We wrap the logo in a div that can be dragged. 
    // touch-action: none prevents the page from scrolling while dragging the logo on mobile.
    return `<div id="drag-logo-wrap" style="position: absolute; left: ${cardLogoX}px; top: ${cardLogoY}px; cursor: grab; z-index: 10; touch-action: none; padding: 5px; background: transparent;">${innerContent}</div>`;
  }
  return '';
}

function applyCardBackground(color) {
    const preview = document.getElementById('cardPreview');
    if (!preview) return;
    preview.style.backgroundColor = color;
    
    const hex = color.replace('#', '');
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    const brightness = (r * 299 + g * 587 + b * 114) / 1000;
    
    if (brightness < 128) {
        preview.style.color = '#ffffff'; 
    } else {
        preview.style.color = '#1e293b'; 
    }
}

function updateCard() {
  const el = document.getElementById('cardPreview');
  if (!el) return;
  
  const name = document.getElementById('cardName')?.value || 'Your Name';
  const title = document.getElementById('cardTitle')?.value || 'Role / Tagline';
  const phone = document.getElementById('cardPhone')?.value || '+254 700 000 000';
  const email = document.getElementById('cardEmail')?.value || 'you@example.com';
  
  const logoHtml = getCardLogoHtml();

  // Render the card. Notice we removed the flex layout so the text stays centered
  // while the logo floats independently on top.
  el.innerHTML =
    logoHtml + // Draggable logo goes first
    '<div style="border-left:4px solid var(--doc-accent,#0f766e); padding-left:16px; height: 100%; display: flex; flex-direction: column; justify-content: center; pointer-events: none;">' +
      '<h4 style="margin:0; font-size: 1.3em;">' + name + '</h4>' +
      '<div style="font-size:0.9em;opacity:0.85;margin-bottom:12px;">' + title + '</div>' +
      '<div style="font-size:0.9em; margin-top: auto;">' + phone + '</div>' +
      '<div style="font-size:0.9em;">' + email + '</div>' +
    '</div>';

  // Initialize the drag feature after the HTML is rendered
  initLogoDrag();
}

// ==========================================
// THE DRAG LOGIC
// ==========================================
function initLogoDrag() {
    const logo = document.getElementById('drag-logo-wrap');
    const container = document.getElementById('cardPreview');
    if (!logo || !container) return;

    let isDragging = false;
    let startX, startY;

    logo.addEventListener('pointerdown', (e) => {
        isDragging = true;
        logo.style.cursor = 'grabbing';
        // Calculate where the mouse/finger started relative to the logo's top-left corner
        startX = e.clientX - cardLogoX;
        startY = e.clientY - cardLogoY;
        // Captures the pointer so if they move fast, it doesn't drop the logo
        logo.setPointerCapture(e.pointerId);
    });

    logo.addEventListener('pointermove', (e) => {
        if (!isDragging) return;
        
        let dx = e.clientX - startX;
        let dy = e.clientY - startY;

        // Keep the logo inside the boundaries of the card
        const containerRect = container.getBoundingClientRect();
        const logoRect = logo.getBoundingClientRect();
        
        if (dx < 0) dx = 0;
        if (dy < 0) dy = 0;
        if (dx + logoRect.width > containerRect.width) dx = containerRect.width - logoRect.width;
        if (dy + logoRect.height > containerRect.height) dy = containerRect.height - logoRect.height;

        // Save the new position globally
        cardLogoX = dx;
        cardLogoY = dy;

        // Visually update the position
        logo.style.left = `${cardLogoX}px`;
        logo.style.top = `${cardLogoY}px`;
    });

    logo.addEventListener('pointerup', (e) => {
        isDragging = false;
        logo.style.cursor = 'grab';
        logo.releasePointerCapture(e.pointerId);
    });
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
    const hasPdf = item.file_name ? ' • PDF Ready' : '';
    return '<div class="ebook-card">' +
      '<div>' +
        '<h3>' + escapeHtml(item.title || 'Untitled') + '</h3>' +
        '<p>' + escapeHtml(item.tag || item.category || 'General') + escapeHtml(hasPdf) + '</p>' +
        (item.description ? '<p style="margin-top:6px;">' + escapeHtml(item.description) + '</p>' : '') +
      '</div>' +
      '<div class="ebook-meta">' +
        '<span>' + (price > 0 ? 'KES ' + price : 'Free') + '</span>' +
        '<button type="button" class="btn primary" onclick="openCatalogDownload(\'' + category + '\',\'' + item.id + '\',' + price + ',\'' + (item.file_name || '') + '\')">Get PDF</button>' +
      '</div>' +
    '</div>';
  }).join('');
}

function escapeHtml(str) {
  return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function openCatalogDownload(category, id, price, fileName) {
  currentDownloadType = category;
  currentEbookId = category === 'ebooks' ? id : null;
  currentStudyId = category === 'study' ? id : null;
  currentMagazineId = category === 'magazine' ? id : null;
  
  if (price <= 0) {
    if (fileName) window.location.href = API_BASE_URL + '/api/download-ebook/' + fileName;
    return;
  }
  
  window.pendingEbookFile = fileName;
  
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
  window.pendingEbookFile = null; 
  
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
}

async function verifyAndDownload() {
  const input = document.getElementById('mpesaCode');
  const code = (input?.value || '').trim().toUpperCase();
  const btn = document.querySelector('button[onclick="verifyAndDownload()"]');

  if (!code) { alert('Please enter an access code.'); return; }
  if (btn) { btn.disabled = true; btn.innerText = "Verifying..."; }

  try {
    const res = await fetch(API_BASE_URL + '/api/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code, docType: currentDownloadType || 'Document' }) 
    });
    
    const rawText = await res.text();
    if (!rawText) throw new Error("Empty response from server.");
    const data = JSON.parse(rawText);
    
    if (!data.success) {
        if (btn) { btn.disabled = false; btn.innerText = "Verify & Unlock"; }
        alert(data.msg || 'Invalid or already used access code.');
        return; 
    }
    
    // --- SUCCESS! ---
    closeModal();
    if (input) input.value = ''; 
    
    // Show a success message so we know the frontend got here
    alert("Code Verified! Preparing your document...");

    if (window.pendingEbookFile) {
    // If it's an eBook, redirect to the API download link
    window.location.href = API_BASE_URL + '/api/download-ebook/' + window.pendingEbookFile;
    window.pendingEbookFile = null;
    if (btn) { btn.disabled = false; btn.innerText = "Verify & Unlock"; }
} else {
    // BYPASS the missing function and call generateDocumentPDF directly!
    if (typeof generateDocumentPDF === 'function') {
        await generateDocumentPDF(currentDownloadType || 'cv');
    } else {
        alert("Error: generateDocumentPDF function is missing!");
    }
    if (btn) { btn.disabled = false; btn.innerText = "Verify & Unlock"; }
}

  } catch (error) {
    if (btn) { btn.disabled = false; btn.innerText = "Verify & Unlock"; }
    alert('Real Error: ' + error.message); 
  }
}

async function generateDocumentPDF(type) {
  try {
    const previewId = (type === 'ebooks' || type === 'study' || type === 'magazine') ? 'cvPreview' : type + 'Preview';
    const target = document.getElementById(previewId) || document.querySelector('.doc-preview');
    
    // 1. Check if the target exists
    if (!target) {
      alert("Error: Could not find the preview box (" + previewId + ") to generate PDF.");
      return;
    }

    // 2. Check if the libraries are loaded
    if (!window.html2canvas || !window.jspdf) {
      alert('Error: PDF libraries (html2canvas or jspdf) are not loaded. Check your HTML file.');
      return;
    }

    // 3. Generate the canvas
    const canvas = await html2canvas(target, { 
        scale: 1.5, 
        useCORS: true, 
        logging: false,
        backgroundColor: '#ffffff'
    });
    
    const imgData = canvas.toDataURL('image/jpeg', 0.85);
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

  } catch (error) {
    // This will catch any crash inside html2canvas or jspdf
    alert("PDF Generation Failed: " + error.message);
  }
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
  
  if (!pass) { alert('Please enter your admin password.'); return; }
  
  if (pass === adminPassword) {
    isAdmin = true;
    const loginBox = document.getElementById('adminLogin');
    const dash = document.getElementById('adminDashboard');
    if (loginBox) loginBox.style.display = 'none';
    if (dash) dash.style.display = 'block';
    if (passInput) passInput.value = '';
    renderAdminDashboard();
  } else {
    alert('Incorrect password.');
  }
}

function updateAdminPasswordSetting() {
  const nextPass = (document.getElementById('newAdminPass')?.value || '').trim();
  if (!nextPass) { alert('Enter a new admin password first.'); return; }
  adminPassword = nextPass;
  localStorage.setItem('rm_admin_pass', adminPassword);
  const input = document.getElementById('newAdminPass');
  if (input) input.value = '';
  alert('Admin password updated.');
}

async function generateAccessCode() {
  try {
    const res = await fetch(API_BASE_URL + '/api/admin/generate-code', { method: 'POST', headers: { 'Content-Type': 'application/json' } });
    const data = await res.json();
    
    if (data.success && data.code) {
      if (typeof validCodes !== 'undefined' && Array.isArray(validCodes)) validCodes.push(data.code);
      if (typeof renderAdminDashboard === 'function') renderAdminDashboard();
      alert('Generated cross-device code: ' + data.code);
      return data.code;
    } else {
      alert('Error: ' + (data.error || 'Could not generate code.'));
      return '';
    }
  } catch (error) {
    alert('Network Error: Could not connect to resumemint-api.');
    return '';
  }
}

function saveAnnouncementSetting() {
  announcementText = (document.getElementById('adminAnnouncement')?.value || '').trim();
  localStorage.setItem('rm_announcement', announcementText);
  renderAnnouncement();
  alert('Announcement updated.');
}

async function publishCatalogItem() {
  const cat = document.getElementById('pubCategory')?.value || 'ebooks';
  const title = (document.getElementById('pubTitle')?.value || '').trim();
  const price = Number(document.getElementById('pubPrice')?.value || 0);
  const fileInput = document.getElementById('pubFile');
  const file = fileInput?.files?.[0];

  if (!title) { alert('Enter a title first.'); return; }
  if (!file) { alert('Please select a PDF file to upload.'); return; }

  const formData = new FormData();
  formData.append('ebookFile', file);
  formData.append('title', title);
  formData.append('category', cat);
  formData.append('price', price);
  formData.append('tag', document.getElementById('pubTag')?.value || 'General');
  formData.append('description', document.getElementById('pubDesc')?.value || '');

  const btn = document.querySelector('button[onclick="publishCatalogItem()"]');
  if (btn) { btn.innerText = "Uploading to Cloudflare..."; btn.disabled = true; }

  try {
    const res = await fetch(API_BASE_URL + '/api/admin/upload-ebook', { method: 'POST', body: formData });
    const data = await res.json();
    
    if (data.success) {
      alert('Successfully uploaded to Cloudflare!');
      if (fileInput) fileInput.value = ''; 
      if (document.getElementById('pubTitle')) document.getElementById('pubTitle').value = '';
      
      await syncSharedCatalogFromCloud();
      renderCatalogGrid('ebooks', 'ebooksGrid', '');
      renderCatalogGrid('study', 'studyGrid', '');
      renderCatalogGrid('magazine', 'magazineGrid', '');
    } else {
      alert('Upload failed: ' + data.msg);
    }
  } catch (error) {
    alert('Network error while uploading eBook.');
  } finally {
    if (btn) { btn.innerText = "Publish Item"; btn.disabled = false; }
  }
}

async function renderAdminDashboard() {
  const dash = document.getElementById('adminDashboard');
  if (!dash) return;
  
  dash.innerHTML = '<p>Loading dashboard stats from Cloudflare...</p>';

  let trafficCount = 0;
  let downloadCount = 0;
  let activeCodesCount = 0;

  try {
    const res = await fetch(API_BASE_URL + '/api/admin/stats');
    const data = await res.json();
    if (data.success) {
      trafficCount = data.traffic;
      downloadCount = data.downloads;
      activeCodesCount = data.active_codes;
    }
  } catch (e) { console.log("Failed to load stats"); }

  dash.innerHTML =
    '<div class="stats-grid">' +
      '<div class="stat-card"><span>Site Visits</span><strong>' + trafficCount + '</strong></div>' +
      '<div class="stat-card"><span>Successful Downloads</span><strong>' + downloadCount + '</strong></div>' +
      '<div class="stat-card"><span>Unsuccessful Downloads</span><strong>' + failedDownloads + '</strong></div>' +
      '<div class="stat-card"><span>Active Codes</span><strong>' + activeCodesCount + '</strong></div>' +
    '</div>' +
    '<div class="admin-panel-box">' +
      '<h3>Cloudflare Access Codes</h3>' +
      '<button type="button" class="btn primary" onclick="generateAccessCode()" style="margin:10px 0;">Generate Cross-Device Code</button>' +
      '<p style="word-break:break-all;color:var(--text-muted);">' + (validCodes.join(', ') || 'No active codes generated this session') + '</p>' +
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
      '<div class="form-group"><label>Attach PDF File</label><input type="file" id="pubFile" accept="application/pdf" /></div>' +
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
    toggle.onclick = (e) => { e.stopPropagation(); links.classList.toggle('open'); };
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
  renderBilling();
  
  try { await syncSharedCatalogFromCloud(); } catch (_) {}
  
  renderCatalogGrid('ebooks', 'ebooksGrid');
  renderCatalogGrid('study', 'studyGrid');
  renderCatalogGrid('magazine', 'magazineGrid');

  // ADD THIS LINE:
  loadDrafts(); 
}
document.addEventListener('DOMContentLoaded', initApp);
// ==========================================
// AUTOSAVE FEATURE
// ==========================================
document.addEventListener('input', function(e) {
    // Check if the element is an input, textarea, or select with an ID
    if (e.target && e.target.id && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) {
        // Don't save the payment code or admin password fields
        if (e.target.id === 'mpesaCode' || e.target.id === 'adminPass' || e.target.id === 'newAdminPass') return;
        
        // Save to local storage with a prefix
        localStorage.setItem('rm_autosave_' + e.target.id, e.target.value);
    }
});

function loadDrafts() {
    // Find all inputs, textareas, and selects
    const elements = document.querySelectorAll('input, textarea, select');
    elements.forEach(el => {
        if (el.id && el.type !== 'file') { // Don't try to autofill file uploads
            const savedValue = localStorage.getItem('rm_autosave_' + el.id);
            if (savedValue !== null) {
                el.value = savedValue;
            }
        }
    });

    // Trigger the preview updates so the saved text shows up immediately
    if (typeof updateCV === 'function') updateCV();
    if (typeof updateCover === 'function') updateCover();
    if (typeof updateCard === 'function') updateCard();
    if (typeof updateLetterhead === 'function') updateLetterhead();
}

async function downloadATSWordCV() {
  if (!window.docx) {
    alert("Word generator is loading. Please wait.");
    return;
  }
  
  const { Document, Packer, Paragraph, TextRun, AlignmentType, HeadingLevel } = window.docx;
  
  const name = document.getElementById('cvName')?.value || 'Your Name';
  const role = document.getElementById('cvRole')?.value || 'Professional';
  const contact = document.getElementById('cvContact')?.value || '';
  const summary = document.getElementById('cvSummary')?.value || '';
  const exp = document.getElementById('cvExp')?.value || '';
  const edu = document.getElementById('cvEdu')?.value || '';
  const skills = document.getElementById('cvSkills')?.value || '';
  const refs = document.getElementById('cvRefs')?.value || '';

  const doc = new Document({
    sections: [{
      properties: {},
      children: [
        new Paragraph({ text: name.toUpperCase(), heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER }),
        new Paragraph({ text: role, alignment: AlignmentType.CENTER }),
        new Paragraph({ text: contact, alignment: AlignmentType.CENTER, spacing: { after: 400 } }),
        
        new Paragraph({ text: "PROFESSIONAL SUMMARY", heading: HeadingLevel.HEADING_2 }),
        new Paragraph({ text: summary, spacing: { after: 200 } }),
        
        new Paragraph({ text: "WORK EXPERIENCE", heading: HeadingLevel.HEADING_2 }),
        new Paragraph({ text: exp, spacing: { after: 200 } }),
        
        new Paragraph({ text: "EDUCATION", heading: HeadingLevel.HEADING_2 }),
        new Paragraph({ text: edu, spacing: { after: 200 } }),
        
        new Paragraph({ text: "SKILLS", heading: HeadingLevel.HEADING_2 }),
        new Paragraph({ text: skills, spacing: { after: 200 } }),
        
        new Paragraph({ text: "REFEREES", heading: HeadingLevel.HEADING_2 }),
        new Paragraph({ text: refs })
      ]
    }]
  });

  const blob = await Packer.toBlob(doc);
  saveAs(blob, name.replace(/\s+/g, '_') + '_ATS_Resume.docx');
}