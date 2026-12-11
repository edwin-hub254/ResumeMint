const API_BASE_URL = 'https://resumemint-api.edwin-kereu.workers.dev';
const FONT_OPTIONS = ['Arial', 'Calibri', 'Times New Roman', 'Cambria', 'Georgia', 'Verdana', 'Trebuchet MS', 'Courier New', 'Tahoma', 'Garamond', 'Consolas', 'Inter', 'Lora', 'Playfair Display', 'Merriweather', 'Poppins', 'Roboto'];
const FONT_SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 28, 32, 36, 48, 72];

const JOB_PROFILES = [
  { keywords: ['developer', 'software', 'engineer', 'tech', 'it'], summary: 'Detail-oriented Software Engineer with a strong foundation in building scalable web applications. Proficient in modern programming languages and frameworks, with a passion for writing clean code and delivering high-quality digital solutions.', skills: 'JavaScript, Python, React, Node.js, API Integration, Database Management, Problem Solving, Agile Methodologies.', coverLetter: 'Dear Hiring Manager,\n\nI am writing to express my strong interest in the [ROLE] position. With a solid foundation in software development and a passion for building efficient, scalable solutions, I am confident in my ability to contribute effectively to your team.\n\nSincerely,\n[NAME]' },
  { keywords: ['manager', 'director', 'lead', 'operations'], summary: 'Results-driven Operations Manager with extensive experience in leading cross-functional teams and optimizing daily workflows. Proven track record of improving operational efficiency and driving team performance.', skills: 'Team Leadership, Strategic Planning, Process Improvement, Project Management, Conflict Resolution, Budgeting.', coverLetter: 'Dear Hiring Manager,\n\nI am excited to apply for the [ROLE] position. With a proven track record in operations management and team leadership, I excel at optimizing workflows and driving projects to completion.\n\nSincerely,\n[NAME]' },
  { keywords: ['sales', 'marketing', 'business'], summary: 'Dynamic Sales & Marketing Professional with a proven ability to build strong client relationships and drive revenue growth. Skilled in identifying market opportunities and exceeding sales targets.', skills: 'B2B Sales, Market Research, Digital Marketing, Client Relationship Management, Negotiation.', coverLetter: 'Dear Hiring Manager,\n\nI am writing to express my enthusiasm for the [ROLE] position. My background in sales and marketing has equipped me with the skills to build lasting client relationships and consistently exceed revenue targets.\n\nSincerely,\n[NAME]' }
];

const DEFAULT_PROFILE = {
  summary: 'Highly motivated professional with a strong track record of delivering results. Possesses excellent communication skills, a proactive attitude, and the ability to adapt quickly to new challenges.',
  skills: 'Communication, Teamwork, Problem Solving, Time Management, Adaptability, Critical Thinking.',
  coverLetter: 'Dear Hiring Manager,\n\nI am writing to express my strong interest in the [ROLE] position. With my diverse skill set and proactive attitude, I am confident in my ability to contribute effectively to your team.\n\nSincerely,\n[NAME]'
};

let prices = JSON.parse(localStorage.getItem('rm_prices') || '{"cv":50,"cover":50,"card":50,"letterhead":50}');
let adminPassword = localStorage.getItem('rm_admin_pass') || 'Edwin@1990';
let isAdmin = false;
let currentDownloadType = null;
let pendingPrice = 0;
let validCodes = [];

let annText = localStorage.getItem('rm_ann_text') || '';
let annAnim = localStorage.getItem('rm_ann_anim') || 'slide';
let annActive = localStorage.getItem('rm_ann_active') === 'true';

function showSection(id) {
  var sections = document.querySelectorAll('.section');
  for (var i = 0; i < sections.length; i++) { sections[i].classList.remove('active'); }
  var target = document.getElementById(id);
  if (target) { target.classList.add('active'); }
  
  var links = document.querySelectorAll('.nav-link');
  for (var i = 0; i < links.length; i++) {
    if (links[i].getAttribute('href') === '#' + id) { links[i].classList.add('active'); }
    else { links[i].classList.remove('active'); }
  }
  var nav = document.getElementById('navLinks');
  if (nav) { nav.classList.remove('open'); }
  window.scrollTo(0, 0);
}

function attachNavListeners() {
  var toggle = document.getElementById('menuToggle');
  var links = document.getElementById('navLinks');
  if (toggle && links) {
    toggle.onclick = function(e) { e.preventDefault(); links.classList.toggle('open'); };
  }
  var navLinks = document.querySelectorAll('.nav-link');
  for (var i = 0; i < navLinks.length; i++) {
    navLinks[i].onclick = function(e) {
      e.preventDefault();
      var href = this.getAttribute('href');
      if (href) { showSection(href.replace('#', '')); }
    };
  }
}

function suggestContent() {
  var role = document.getElementById('cvRole').value;
  if (!role) { alert('Please enter a job title first.'); return; }
  var cleanRole = role.toLowerCase();
  var matched = DEFAULT_PROFILE;

  for (var i = 0; i < JOB_PROFILES.length; i++) {
    var p = JOB_PROFILES[i];
    for (var j = 0; j < p.keywords.length; j++) {
      if (cleanRole.indexOf(p.keywords[j]) !== -1) { matched = p; break; }
    }
  }

  if (document.getElementById('cvSummary')) document.getElementById('cvSummary').value = matched.summary;
  if (document.getElementById('cvSkills')) document.getElementById('cvSkills').value = matched.skills;
  
  var clBody = matched.coverLetter.replace(/\[ROLE\]/g, role).replace(/\[NAME\]/g, document.getElementById('cvName').value || 'Your Name');
  if (document.getElementById('covBody')) document.getElementById('covBody').value = clBody;
  if (document.getElementById('covRole')) document.getElementById('covRole').value = role;

  if (typeof updateCV === 'function') updateCV();
  if (typeof updateCover === 'function') updateCover();
  alert('Professional content generated!');
}

function renderAnnouncement() {
  var bar = document.getElementById('announcementBar');
  if (!bar) return;
  
  if (annActive && annText.trim() !== '') {
    bar.textContent = annText;
    bar.style.display = 'block';
    
    bar.style.animation = 'none';
    void bar.offsetWidth; 
    
    if (annAnim === 'slide') bar.style.animation = 'slideIn 0.5s ease forwards';
    else if (annAnim === 'pulse') bar.style.animation = 'pulse 2s infinite';
    else if (annAnim === 'bounce') bar.style.animation = 'bounce 1s infinite';
    
  } else {
    bar.style.display = 'none';
    bar.style.animation = 'none';
  }
}

function buildFontSizes() {
  var opts = "";
  for (var i = 0; i < FONT_SIZES.length; i++) { opts += "<option value='" + FONT_SIZES[i] + "'>" + FONT_SIZES[i] + " pt</option>"; }
  return opts;
}

function buildFonts() {
  var opts = "";
  for (var i = 0; i < FONT_OPTIONS.length; i++) { opts += "<option value='" + FONT_OPTIONS[i] + "'>" + FONT_OPTIONS[i] + "</option>"; }
  return opts;
}

function buildCustomizer(type) {
  var html = "<div class='doc-customizer' data-doc-type='" + type + "' style='margin-bottom:16px; padding:12px; border:1px solid #334155; border-radius:8px; background:#0f172a;'>";
  html += "<div style='display:grid; grid-template-columns: 1fr 1fr; gap:10px;'>";
  html += "<div class='form-group'><label>Font Family</label><select class='doc-font' onchange=\"triggerUpdate('" + type + "')\">" + buildFonts() + "</select></div>";
  html += "<div class='form-group'><label>Font Size</label><select class='doc-size' onchange=\"triggerUpdate('" + type + "')\">" + buildFontSizes() + "</select></div>";
  html += "<div class='form-group'><label>Accent Color</label><input type='color' class='doc-accent' value='#0f766e' oninput=\"triggerUpdate('" + type + "')\" style='width:100%; height:38px;'></div>";
  html += "<div class='form-group'><label>Text Color</label><input type='color' class='doc-text' value='#1e293b' oninput=\"triggerUpdate('" + type + "')\" style='width:100%; height:38px;'></div>";
  html += "<div class='form-group' style='grid-column: span 2;'><label>Background Color</label><input type='color' class='doc-bg' value='#ffffff' oninput=\"triggerUpdate('" + type + "')\" style='width:100%; height:38px;'></div>";
  html += "</div></div>";
  return html;
}

function triggerUpdate(type) {
  if (type === 'cv') updateCV();
  if (type === 'cover') updateCover();
  if (type === 'card') updateCard();
  if (type === 'letterhead') updateLetterhead();
}

function getStyle(type) {
  var box = document.querySelector(".doc-customizer[data-doc-type='" + type + "']");
  if (!box) return { t: '#1e293b', b: '#ffffff', a: '#0f766e', f: 'Arial', s: '12' };
  return {
    t: box.querySelector('.doc-text').value,
    b: box.querySelector('.doc-bg').value,
    a: box.querySelector('.doc-accent').value,
    f: box.querySelector('.doc-font').value,
    s: box.querySelector('.doc-size').value
  };
}

function buildCVForm() {
  var c = document.getElementById('cvBuilder');
  if (!c) return;
  var html = "<div class='form-panel'>" + buildCustomizer('cv');
  html += "<div class='form-group'><label>Full Name</label><input type='text' id='cvName' placeholder='John Doe' oninput='updateCV()' /></div>";
  html += "<div class='form-group'><label>Job Title</label><div style='display:flex; gap:8px;'><input type='text' id='cvRole' placeholder='Software Engineer' oninput='updateCV()' style='flex:1;' /><button type='button' class='btn outline' onclick='suggestContent()'>✨ Auto-Write</button></div></div>";
  
  html += "<div style='display:grid; grid-template-columns: 1fr 1fr; gap:10px;'>";
  html += "<div class='form-group'><label>Email</label><input type='email' id='cvEmail' placeholder='john@example.com' oninput='updateCV()' /></div>";
  html += "<div class='form-group'><label>Phone</label><input type='text' id='cvPhone' placeholder='+254 700 000 000' oninput='updateCV()' /></div>";
  html += "</div>";

  html += "<div class='form-group'><label>CV Design</label><select id='cvTemplate' onchange='updateCV()'><option value='executive'>Executive Top Header</option><option value='sidebar'>Modern Sidebar</option><option value='minimal'>Minimalist Clean</option><option value='classic'>Classic Serif</option></select></div>";
  html += "<div class='form-group'><label>Summary</label><textarea id='cvSummary' rows='3' oninput='updateCV()'></textarea></div>";
  html += "<div class='form-group'><label>Experience</label><textarea id='cvExp' rows='4' oninput='updateCV()'></textarea></div>";
  html += "<div class='form-group'><label>Education</label><textarea id='cvEdu' rows='2' oninput='updateCV()'></textarea></div>";
  html += "<div class='form-group'><label>Skills</label><textarea id='cvSkills' rows='2' oninput='updateCV()'></textarea></div>";
  html += "<div class='form-group'><label>Referees</label><textarea id='cvRefs' rows='3' placeholder='Name, Title, Organization, Phone' oninput='updateCV()'></textarea></div>";
  
  html += "<button type='button' class='btn primary' style='width:100%; border:2px solid #10b981; background:transparent; color:#10b981;' onclick=\"requestDownload('cv')\">📄 Download ATS CV (KES " + prices.cv + ")</button>";
  html += "</div><div class='preview-panel'><div class='doc-preview' id='cvPreview'></div></div>";
  c.innerHTML = html;
  updateCV();
}

function updateCV() {
  var el = document.getElementById('cvPreview');
  if (!el) return;
  var st = getStyle('cv');
  el.style.cssText = "background:" + st.b + "; color:" + st.t + "; font-family:'" + st.f + "', sans-serif; font-size:" + st.s + "pt; padding:30px;";
  
  var name = document.getElementById('cvName').value || 'Your Name';
  var role = document.getElementById('cvRole').value || 'Role';
  var email = document.getElementById('cvEmail').value || 'email@example.com';
  var phone = document.getElementById('cvPhone').value || 'Phone';
  var tpl = document.getElementById('cvTemplate').value;
  var contactLine = email + " &nbsp;|&nbsp; " + phone;
  var html = "";

  if (tpl === 'executive') {
    html = "<div style='background:" + st.a + "; color:#fff; padding:20px; margin:-30px -30px 20px -30px;'><h1 style='margin:0; color:#fff;'>" + name + "</h1><h3 style='margin:5px 0; color:#fff;'>" + role + "</h3><p style='margin:0; color:#fff;'>" + contactLine + "</p></div>";
  } else if (tpl === 'sidebar') {
    html = "<div style='display:flex; gap:20px;'>";
    html += "<div style='width:35%; border-right:2px solid " + st.a + "; padding-right:15px;'><h2 style='color:" + st.a + "; margin-top:0;'>" + name + "</h2><p><strong>" + role + "</strong></p><p style='font-size:0.9em;'>" + email + "<br>" + phone + "</p>";
    html += "<h4 style='color:" + st.a + ";'>Skills</h4><p>" + (document.getElementById('cvSkills').value || 'Skills...') + "</p></div>";
    html += "<div style='width:65%;'><h4 style='color:" + st.a + "; margin-top:0;'>Summary</h4><p>" + (document.getElementById('cvSummary').value || 'Summary...') + "</p>";
    html += "<h4 style='color:" + st.a + ";'>Experience</h4><p style='white-space:pre-line;'>" + (document.getElementById('cvExp').value || 'Experience...') + "</p>";
    html += "<h4 style='color:" + st.a + ";'>Education</h4><p style='white-space:pre-line;'>" + (document.getElementById('cvEdu').value || 'Education...') + "</p></div></div>";
    el.innerHTML = html; return;
  } else if (tpl === 'classic') {
    html = "<div style='text-align:center; border-bottom:2px solid #000; padding-bottom:10px; margin-bottom:20px;'><h1 style='margin:0; font-family:serif;'>" + name + "</h1><p style='margin:5px 0; font-style:italic;'>" + role + "</p><p style='margin:0; font-size:0.9em;'>" + contactLine + "</p></div>";
  } else {
    html = "<h1 style='margin:0; color:" + st.a + ";'>" + name + "</h1><h3 style='margin:5px 0;'>" + role + "</h3><p style='color:#666;'>" + contactLine + "</p>";
  }
  
html += "<h4 style='color:" + st.a + "; border-bottom:1px solid #ccc;'>Summary</h4><p>" + (document.getElementById('cvSummary').value || 'Summary...') + "</p>";
  html += "<h4 style='color:" + st.a + "; border-bottom:1px solid #ccc;'>Experience</h4><p style='white-space:pre-line;'>" + (document.getElementById('cvExp').value || 'Experience...') + "</p>";
  html += "<h4 style='color:" + st.a + "; border-bottom:1px solid #ccc;'>Education</h4><p style='white-space:pre-line;'>" + (document.getElementById('cvEdu').value || 'Education...') + "</p>";
  html += "<h4 style='color:" + st.a + "; border-bottom:1px solid #ccc;'>Skills</h4><p>" + (document.getElementById('cvSkills').value || 'Skills...') + "</p>";
  html += "<h4 style='color:" + st.a + "; border-bottom:1px solid #ccc;'>Referees</h4><p style='white-space:pre-line;'>" + (document.getElementById('cvRefs').value || 'Available upon request.') + "</p>";
  
  el.innerHTML = html;
}

function buildCoverForm() {
  var c = document.getElementById('coverBuilder');
  if (!c) return;
  var html = "<div class='form-panel'>" + buildCustomizer('cover');
  html += "<div class='form-group'><label>Name</label><input type='text' id='covSender' oninput='updateCover()' /></div>";
  html += "<div class='form-group'><label>Contact</label><input type='text' id='covContact' oninput='updateCover()' /></div>";
  html += "<div class='form-group'><label>Company</label><input type='text' id='covRecipient' oninput='updateCover()' /></div>";
  html += "<div class='form-group'><label>Job Role</label><input type='text' id='covRole' oninput='updateCover()' /></div>";
  html += "<div class='form-group'><label>Body</label><textarea id='covBody' rows='8' oninput='updateCover()'></textarea></div>";
  html += "<button type='button' class='btn primary' style='width:100%; border:2px solid #10b981; background:transparent; color:#10b981;' onclick=\"requestDownload('cover')\">📄 Download ATS Cover Letter (KES " + prices.cover + ")</button>";
  html += "</div><div class='preview-panel'><div class='doc-preview' id='coverPreview'></div></div>";
  c.innerHTML = html;
  updateCover();
}

function updateCover() {
  var el = document.getElementById('coverPreview');
  if (!el) return;
  var st = getStyle('cover');
  el.style.cssText = "background:" + st.b + "; color:" + st.t + "; font-family:'" + st.f + "', sans-serif; font-size:" + st.s + "pt; padding:30px;";
  var html = "<div style='background:" + st.a + "; color:#fff; padding:15px; margin-bottom:20px;'><h2 style='margin:0;'>" + (document.getElementById('covSender').value || 'Your Name') + "</h2><p style='margin:0;'>" + (document.getElementById('covContact').value || 'Contact') + "</p></div>";
  html += "<p><strong>To:</strong> " + (document.getElementById('covRecipient').value || 'Hiring Manager') + "</p>";
  html += "<p><strong>Re: " + (document.getElementById('covRole').value || 'Application') + "</strong></p>";
  html += "<p style='white-space:pre-line;'>" + (document.getElementById('covBody').value || 'Cover letter body...') + "</p>";
  el.innerHTML = html;
}

var cardLogoX = 20, cardLogoY = 20, cardLogoData = '';

function buildCardForm() {
  var c = document.getElementById('cardBuilder');
  if (!c) return;
  var html = "<div class='form-panel'>" + buildCustomizer('card');
  html += "<div class='form-group'><label>Logo Icon</label><select id='cardLogoMode' onchange='resetLogoPos(); updateCard();'><option value='none'>No Logo</option><option value='star'>⭐ Star</option><option value='briefcase'>💼 Briefcase</option><option value='globe'>🌐 Globe</option><option value='crown'>👑 Crown</option><option value='diamond'>💎 Diamond</option><option value='shield'>🛡️ Shield</option><option value='rocket'>🚀 Rocket</option><option value='upload'>Upload Custom Logo</option></select>";
  html += "<div id='logoUploadRow' style='display:none; margin-top:10px;'><input type='file' id='cardLogoFile' accept='image/*' onchange='handleLogoUpload(this)' /></div></div>";
  html += "<div class='form-group'><label>Name</label><input type='text' id='cardName' oninput='updateCard()' /></div>";
  html += "<div class='form-group'><label>Title</label><input type='text' id='cardTitle' oninput='updateCard()' /></div>";
  html += "<div class='form-group'><label>Phone</label><input type='text' id='cardPhone' oninput='updateCard()' /></div>";
  html += "<div class='form-group'><label>Email</label><input type='text' id='cardEmail' oninput='updateCard()' /></div>";
  html += "<div class='form-group'><label>Card Design</label><select id='cardTemplate' onchange='updateCard()'><option value='left-bar'>Left Accent Bar</option><option value='top-bar'>Top Header Bar</option></select></div>";
  html += "<button type='button' class='btn primary' style='width:100%;' onclick=\"requestDownload('card')\">Download Card (KES " + prices.card + ")</button>";
  
  // FIXED: aspect-ratio ensures the preview looks exactly like an 85.6 x 54 mm card
  html += "</div><div class='preview-panel'><div class='doc-preview' id='cardPreview' style='width:100%; max-width:340px; aspect-ratio: 85.6 / 54; margin:0 auto; position:relative; overflow:hidden;'></div></div>";
  c.innerHTML = html;
  
  document.getElementById('cardLogoMode').onchange = function() {
    document.getElementById('logoUploadRow').style.display = this.value === 'upload' ? 'block' : 'none';
    resetLogoPos(); updateCard();
  };
  updateCard();
}
function resetLogoPos() { cardLogoX = 20; cardLogoY = 20; }

function handleLogoUpload(input) {
  if (input.files && input.files[0]) {
    var reader = new FileReader();
    reader.onload = function(e) { cardLogoData = e.target.result; resetLogoPos(); updateCard(); };
    reader.readAsDataURL(input.files[0]);
  }
}

function updateCard() {
  var el = document.getElementById('cardPreview');
  if (!el) return;
  var st = getStyle('card');
  el.style.cssText = "background:" + st.b + "; color:" + st.t + "; font-family:'" + st.f + "', sans-serif; font-size:" + st.s + "pt; padding:20px; border-radius:10px; position:relative; overflow:hidden; width:100%; max-width:340px; aspect-ratio: 85.6 / 54;";
  
  var mode = document.getElementById('cardLogoMode').value;
  var innerContent = '';
  
  if (mode === 'upload' && cardLogoData) {
    innerContent = "<img src='" + cardLogoData + "' style='max-height:40px; max-width:100px; pointer-events:none;'>";
  } else if (mode !== 'none' && mode !== 'upload') {
    var icons = { star: '⭐', briefcase: '💼', globe: '🌐', crown: '👑', diamond: '💎', shield: '🛡️', rocket: '🚀' };
    innerContent = "<div style='font-size:30px; pointer-events:none;'>" + icons[mode] + "</div>";
  }

  var logoHtml = "";
  if (innerContent) {
    logoHtml = "<div id='drag-logo' style='position:absolute; left:" + cardLogoX + "px; top:" + cardLogoY + "px; cursor:grab; touch-action:none; z-index:10; padding:5px;'>" + innerContent + "</div>";
  }

  var tpl = document.getElementById('cardTemplate').value;
  var html = logoHtml; 
  
  if (tpl === 'left-bar') {
    html += "<div style='border-left:4px solid " + st.a + "; padding-left:15px; height:100%; display:flex; flex-direction:column; justify-content:center;'><h3 style='margin:0; font-size:1.2em;'>" + (document.getElementById('cardName').value || 'Name') + "</h3><p style='margin:3px 0; font-size:0.9em;'>" + (document.getElementById('cardTitle').value || 'Title') + "</p><p style='margin:0; font-size:0.8em;'>" + (document.getElementById('cardPhone').value || 'Phone') + "<br>" + (document.getElementById('cardEmail').value || 'Email') + "</p></div>";
  } else {
    html += "<div style='border-top:4px solid " + st.a + "; padding-top:10px; height:100%;'><h3 style='margin:0; font-size:1.2em;'>" + (document.getElementById('cardName').value || 'Name') + "</h3><p style='margin:3px 0; font-size:0.9em;'>" + (document.getElementById('cardTitle').value || 'Title') + "</p><p style='margin:0; font-size:0.8em;'>" + (document.getElementById('cardPhone').value || 'Phone') + "<br>" + (document.getElementById('cardEmail').value || 'Email') + "</p></div>";
  }
  
  el.innerHTML = html;
  initLogoDrag();
}

function initLogoDrag() {
  var logo = document.getElementById('drag-logo');
  var box = document.getElementById('cardPreview');
  if (!logo || !box) return;
  var dragging = false, sx, sy;
  logo.onpointerdown = function(e) { dragging = true; sx = e.clientX - cardLogoX; sy = e.clientY - cardLogoY; logo.setPointerCapture(e.pointerId); };
  logo.onpointermove = function(e) { if (!dragging) return; cardLogoX = e.clientX - sx; cardLogoY = e.clientY - sy; logo.style.left = cardLogoX + 'px'; logo.style.top = cardLogoY + 'px'; };
  logo.onpointerup = function(e) { dragging = false; logo.releasePointerCapture(e.pointerId); };
}

function buildLetterheadForm() {
  var c = document.getElementById('letterheadBuilder');
  if (!c) return;
  var html = "<div class='form-panel'>" + buildCustomizer('letterhead');
  
  // New Official Fields
  html += "<div class='form-group'><label>Organization Name</label><input type='text' id='lhOrg' placeholder='Company Ltd' oninput='updateLetterhead()' /></div>";
  html += "<div class='form-group'><label>Postal Address</label><input type='text' id='lhAddress' placeholder='P.O. Box 1234' oninput='updateLetterhead()' /></div>";
  html += "<div class='form-group'><label>City & Postal Code</label><input type='text' id='lhPostal' placeholder='Nairobi, 00100' oninput='updateLetterhead()' /></div>";
  html += "<div class='form-group'><label>Phone Number</label><input type='text' id='lhPhone' placeholder='+254 700 000 000' oninput='updateLetterhead()' /></div>";
  html += "<div class='form-group'><label>Email Address</label><input type='email' id='lhEmail' placeholder='info@company.com' oninput='updateLetterhead()' /></div>";
  
  // New Designs
  html += "<div class='form-group'><label>Letterhead Design</label><select id='lhTemplate' onchange='updateLetterhead()'>";
  html += "<option value='official-top'>Official Centered</option>";
  html += "<option value='modern-split'>Modern Split (Left/Right)</option>";
  html += "<option value='corporate-bar'>Corporate Left Bar</option>";
  html += "</select></div>";
  
  html += "<div class='form-group'><label>Body</label><textarea id='lhBody' rows='4' oninput='updateLetterhead()'></textarea></div>";
  html += "<button type='button' class='btn primary' style='width:100%;' onclick=\"requestDownload('letterhead')\">Download Letterhead (KES " + prices.letterhead + ")</button>";
  html += "</div><div class='preview-panel'><div class='doc-preview' id='letterheadPreview'></div></div>";
  c.innerHTML = html;
  updateLetterhead();
}
function updateLetterhead() {
  var el = document.getElementById('letterheadPreview');
  if (!el) return;
  var st = getStyle('letterhead');
  el.style.cssText = "background:" + st.b + "; color:" + st.t + "; font-family:'" + st.f + "', sans-serif; font-size:" + st.s + "pt; padding:40px;";
  
  var org = document.getElementById('lhOrg').value || 'Organization Name';
  var address = document.getElementById('lhAddress').value || 'P.O. Box';
  var postal = document.getElementById('lhPostal').value || 'City, Code';
  var phone = document.getElementById('lhPhone').value || 'Phone';
  var email = document.getElementById('lhEmail').value || 'Email';
  var tpl = document.getElementById('lhTemplate').value;
  var body = document.getElementById('lhBody').value || 'Official correspondence body...';

  var html = "";
  
  if (tpl === 'official-top') {
    html = "<div style='text-align:center; border-bottom:2px solid " + st.a + "; padding-bottom:15px; margin-bottom:30px;'>";
    html += "<h1 style='color:" + st.a + "; margin:0; font-size:1.8em; text-transform:uppercase; letter-spacing:1px;'>" + org + "</h1>";
    html += "<p style='margin:8px 0; font-size:0.9em;'>" + address + " | " + postal + "</p>";
    html += "<p style='margin:0; font-size:0.9em;'>" + phone + " | " + email + "</p></div>";
  } else if (tpl === 'modern-split') {
    html = "<div style='display:flex; justify-content:space-between; align-items:flex-start; border-bottom:3px solid " + st.a + "; padding-bottom:15px; margin-bottom:30px;'>";
    html += "<div><h1 style='color:" + st.a + "; margin:0; font-size:1.6em;'>" + org + "</h1>";
    html += "<p style='margin:5px 0; font-size:0.9em;'>" + address + "<br>" + postal + "</p></div>";
    html += "<div style='text-align:right; font-size:0.9em;'><p style='margin:0; font-weight:bold;'>Contact Us</p>";
    html += "<p style='margin:5px 0;'>" + phone + "<br>" + email + "</p></div></div>";
  } else {
    html = "<div style='border-left:6px solid " + st.a + "; padding-left:20px; margin-bottom:30px;'>";
    html += "<h1 style='color:" + st.a + "; margin:0; font-size:1.8em;'>" + org + "</h1>";
    html += "<p style='margin:5px 0; font-size:0.9em;'>" + address + ", " + postal + "</p>";
    html += "<p style='margin:0; font-size:0.9em;'>" + phone + " | " + email + "</p></div>";
  }
  
  html += "<p style='white-space:pre-line; font-size:1em; line-height:1.8;'>" + body + "</p>";
  el.innerHTML = html;
}

