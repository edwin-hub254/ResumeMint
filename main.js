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

function shareApp() {
  if (navigator.share) {
    navigator.share({
      title: 'ResumeMint',
      text: 'Create professional CVs, Cover Letters, and Business Cards instantly with ResumeMint!',
      url: window.location.href,
    }).catch((error) => console.log('Error sharing', error));
  } else {
    navigator.clipboard.writeText(window.location.href);
    alert('Link copied to clipboard! Share it with your friends.');
  }
}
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
  html += "<div class='form-group'><label>Profile Photo</label><select id='cvPhotoMode' onchange='updateCV()'><option value='none'>No Photo</option><option value='include'>Include Professional Photo</option></select></div>";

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
  
  el.style.backgroundColor = st.b;
  el.style.color = st.t;
  el.style.fontFamily = "'" + st.f + "', sans-serif";
  el.style.fontSize = st.s + "pt";
  el.style.padding = "30px";

  var name = document.getElementById('cvName').value || 'Your Name';
  var role = document.getElementById('cvRole').value || 'Role';
  var email = document.getElementById('cvEmail').value || 'email@example.com';
  var phone = document.getElementById('cvPhone').value || 'Phone';
  var tpl = document.getElementById('cvTemplate').value;
  var hasPhoto = document.getElementById('cvPhotoMode').value === 'include';
  
  var contactLine = email + " &nbsp;|&nbsp; " + phone;
  var photoHtml = hasPhoto ? "<div style='width:100px; height:100px; border-radius:50%; background:#ccc; display:flex; align-items:center; justify-content:center; margin:0 auto 15px auto; border:3px solid " + st.a + ";'><span style='font-size:40px;'>👤</span></div>" : "";
  var html = "";

  if (tpl === 'executive') {
    html = "<div style='background:" + st.a + "; color:#fff; padding:20px; margin:-30px -30px 20px -30px; text-align:center;'>" + photoHtml + "<h1 style='margin:0; color:#fff;'>" + name + "</h1><h3 style='margin:5px 0; color:#fff;'>" + role + "</h3><p style='margin:0; color:#fff;'>" + contactLine + "</p></div>";
  } else if (tpl === 'sidebar') {
    html = "<div style='display:flex; gap:20px;'>";
    html += "<div style='width:35%; border-right:2px solid " + st.a + "; padding-right:15px; text-align:center;'>" + photoHtml + "<h2 style='color:" + st.a + "; margin-top:0;'>" + name + "</h2><p><strong>" + role + "</strong></p><p style='font-size:0.9em;'>" + email + "<br>" + phone + "</p>";
    html += "<h4 style='color:" + st.a + "; text-align:left;'>Skills</h4><p style='text-align:left;'>" + (document.getElementById('cvSkills').value || 'Skills...') + "</p></div>";
    html += "<div style='width:65%;'><h4 style='color:" + st.a + "; margin-top:0;'>Summary</h4><p>" + (document.getElementById('cvSummary').value || 'Summary...') + "</p>";
    html += "<h4 style='color:" + st.a + ";'>Experience</h4><p style='white-space:pre-line;'>" + (document.getElementById('cvExp').value || 'Experience...') + "</p>";
    html += "<h4 style='color:" + st.a + ";'>Education</h4><p style='white-space:pre-line;'>" + (document.getElementById('cvEdu').value || 'Education...') + "</p></div></div>";
    el.innerHTML = html; return;
  } else if (tpl === 'classic') {
    html = "<div style='text-align:center; border-bottom:2px solid #000; padding-bottom:10px; margin-bottom:20px;'>" + photoHtml + "<h1 style='margin:0; font-family:serif;'>" + name + "</h1><p style='margin:5px 0; font-style:italic;'>" + role + "</p><p style='margin:0; font-size:0.9em;'>" + contactLine + "</p></div>";
  } else {
    html = "<div style='text-align:center;'>" + photoHtml + "</div><h1 style='margin:0; color:" + st.a + "; text-align:center;'>" + name + "</h1><h3 style='margin:5px 0; text-align:center;'>" + role + "</h3><p style='color:#666; text-align:center;'>" + contactLine + "</p>";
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
  
  html += "<div class='form-group'><label>Logo Icon</label><select id='cardLogoMode' onchange='resetLogoPos(); updateCard();'>";
  html += "<option value='none'>No Logo</option><optgroup label='Contact'><option value='lucide-phone'>Phone</option><option value='lucide-mail'>Email</option><option value='lucide-globe'>Globe</option><option value='lucide-map-pin'>Location</option><option value='fa-whatsapp'>WhatsApp</option></optgroup>";
  html += "<optgroup label='Business'><option value='lucide-briefcase'>Briefcase</option><option value='lucide-handshake'>Handshake</option><option value='lucide-trending-up'>Growth</option><option value='lucide-shield-check'>Security</option><option value='lucide-qr-code'>QR Code</option></optgroup>";
  html += "<optgroup label='Social'><option value='fa-linkedin'>LinkedIn</option><option value='fa-instagram'>Instagram</option><option value='fa-x-twitter'>X</option><option value='fa-facebook'>Facebook</option></optgroup>";
  html += "<option value='upload'>Upload Custom Logo</option></select>";
  html += "<div id='logoUploadRow' style='display:none; margin-top:10px;'><input type='file' id='cardLogoFile' accept='image/*' onchange='handleLogoUpload(this)' /></div></div>";
  
  // ORDER: Name, Title, Company, Tagline, Email, Phone
  html += "<div class='form-group'><label>Full Name</label><input type='text' id='cardName' oninput='updateCard()' /></div>";
  html += "<div class='form-group'><label>Title</label><input type='text' id='cardTitle' oninput='updateCard()' /></div>";
  
  html += "<div class='form-group'><label>Company / Organization</label>";
  html += "<div style='display:flex; gap:8px;'><input type='text' id='cardCompany' placeholder='e.g. Acme Corp' oninput='updateCard()' style='flex:1;'><select id='cardCompanySize' onchange='updateCard()' style='width:80px;'>";
  for(var i=15; i>=1; i--) html += "<option value='"+i+"' "+(i===8?"selected":"")+">"+i+"</option>";
  html += "</select></div></div>";
  
  // TAGLINE with Size and Color
  html += "<div class='form-group'><label>Tagline</label>";
  html += "<div style='display:flex; gap:8px;'>";
  html += "<input type='text' id='cardTagline' placeholder='e.g. Innovating the future' oninput='updateCard()' style='flex:1;'>";
  html += "<select id='cardTaglineSize' onchange='updateCard()' style='width:60px;'>";
  for(var i=10; i>=1; i--) html += "<option value='"+i+"' "+(i===4?"selected":"")+">"+i+"</option>";
  html += "</select>";
  html += "<input type='color' id='cardTaglineColor' value='#666666' oninput='updateCard()' style='width:40px; height:40px; padding:2px; cursor:pointer;' title='Tagline Color'>";
  html += "</div></div>";
  
  html += "<div class='form-group'><label>Email</label><input type='text' id='cardEmail' oninput='updateCard()' /></div>";
  html += "<div class='form-group'><label>Phone</label><input type='text' id='cardPhone' oninput='updateCard()' /></div>";
  html += "<div class='form-group'><label>Card Design</label><select id='cardTemplate' onchange='updateCard()'><option value='left-bar'>Left Accent Bar</option><option value='top-bar'>Top Header Bar</option><option value='minimal'>Minimalist Center</option><option value='boxed'>Boxed Border</option></select></div>";
  
  html += "<button type='button' class='btn primary' style='width:100%;' onclick=\"requestDownload('card')\">Download Card (KES " + prices.card + ")</button>";
  
  html += "</div><div class='preview-panel'><div class='doc-preview' id='cardPreview' style='width:100%; max-width:340px; aspect-ratio: 85.6 / 54; min-height: 0 !important; margin:0 auto; position:relative; overflow:hidden;'></div></div>";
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
  
  el.style.cssText = "background:" + st.b + "; color:" + st.t + "; font-family:'" + st.f + "', sans-serif; font-size:" + st.s + "pt; padding:24px; border-radius:12px; position:relative; overflow:hidden; width:100%; max-width:340px; aspect-ratio: 85.6 / 54; min-height: 0 !important; box-shadow: 0 8px 24px rgba(0,0,0,0.15);";
  
  var mode = document.getElementById('cardLogoMode').value;
  var innerContent = '';
  
  if (mode === 'upload' && cardLogoData) {
    innerContent = "<img src='" + cardLogoData + "' style='max-height:40px; max-width:100px; pointer-events:none; object-fit:contain;'>";
  } else if (mode !== 'none' && mode !== 'upload') {
    if (mode.startsWith('lucide-')) {
      var iconName = mode.replace('lucide-', '');
      innerContent = "<i data-lucide='" + iconName + "' style='width:28px; height:28px; stroke: " + st.a + "; stroke-width: 2; pointer-events:none;'></i>";
    } else if (mode.startsWith('fa-')) {
      var faName = mode.replace('fa-', 'fa-');
      innerContent = "<i class='fa-brands " + faName + "' style='font-size:28px; color: " + st.a + "; pointer-events:none;'></i>";
    }
  }

  var logoHtml = "";
  if (innerContent) {
    logoHtml = "<div id='drag-logo' style='position:absolute; left:" + cardLogoX + "px; top:" + cardLogoY + "px; cursor:grab; touch-action:none; z-index:10; padding:5px;'>" + innerContent + "</div>";
  }

  var tpl = document.getElementById('cardTemplate').value;
  var html = logoHtml; 
  
  var name = document.getElementById('cardName').value || 'Your Name';
  var title = document.getElementById('cardTitle').value || 'Job Title';
  var phone = document.getElementById('cardPhone').value || 'Phone Number';
  var email = document.getElementById('cardEmail').value || 'email@address.com';
  
  var company = document.getElementById('cardCompany').value || '';
  var tagline = document.getElementById('cardTagline').value || '';
  var taglineColor = document.getElementById('cardTaglineColor').value || '#666666';
  
  // SCALING
  var companySizeInput = Number(document.getElementById('cardCompanySize').value) || 8;
  var actualCompanySize = companySizeInput + 11; // Maps 1-15 to 12px-26px
  
  var taglineSizeInput = Number(document.getElementById('cardTaglineSize').value) || 4;
  var actualTaglineSize = taglineSizeInput + 9; // Maps 1-10 to 10px-19px

  // HIERARCHY: Name -> Title -> Company -> Tagline
  var nameHtml = "<h2 style='margin:0 0 2px 0; font-size:1.5em; font-weight:800; letter-spacing:-0.5px;'>" + name + "</h2>";
  var titleHtml = "<p style='margin:0 0 6px 0; font-size:1.05em; font-weight:600; color:" + st.a + ";'>" + title + "</p>";
  var companyHtml = company ? "<div style='font-weight:700; font-size:" + actualCompanySize + "px; margin-bottom:2px;'>" + company + "</div>" : "";
  var taglineHtml = tagline ? "<div style='font-style:italic; font-size:" + actualTaglineSize + "px; color:" + taglineColor + "; margin-bottom:8px;'>" + tagline + "</div>" : "";

  if (tpl === 'left-bar') {
    html += "<div style='border-left:4px solid " + st.a + "; padding-left:16px; height:100%; display:flex; flex-direction:column; justify-content:center;'>" 
         + nameHtml + titleHtml + companyHtml + taglineHtml 
         + "<p style='margin:0; font-size:0.85em; opacity:0.8; line-height:1.4;'>" + email + "<br>" + phone + "</p></div>";
  } else if (tpl === 'top-bar') {
    html += "<div style='border-top:4px solid " + st.a + "; padding-top:12px; height:100%; display:flex; flex-direction:column; justify-content:center;'>" 
         + nameHtml + titleHtml + companyHtml + taglineHtml 
         + "<p style='margin:0; font-size:0.85em; opacity:0.8; line-height:1.4;'>" + email + " | " + phone + "</p></div>";
  } else if (tpl === 'minimal') {
    html += "<div style='text-align:center; height:100%; display:flex; flex-direction:column; justify-content:center;'>" 
         + nameHtml + titleHtml + companyHtml + taglineHtml 
         + "<p style='margin:0; font-size:0.85em; opacity:0.8;'>" + email + " &nbsp;•&nbsp; " + phone + "</p></div>";
  } else { // Boxed Border
    html += "<div style='border:3px solid " + st.a + "; padding:16px; border-radius:8px; height:100%; display:flex; flex-direction:column; justify-content:center; box-shadow: inset 0 0 0 1px rgba(255,255,255,0.2);'>" 
         + nameHtml + titleHtml + companyHtml + taglineHtml 
         + "<p style='margin:0; font-size:0.85em; opacity:0.8; line-height:1.4;'>" + email + "<br>" + phone + "</p></div>";
  }
  
  el.innerHTML = html;
  
  if (window.lucide) { lucide.createIcons(); }
  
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
  
  html += "<div class='form-group'><label>Organization Name</label>";
  html += "<div style='display:flex; gap:8px;'>";
  html += "<input type='text' id='lhOrg' placeholder='e.g. Acme Corporation' oninput='updateLetterhead()' style='flex:1;'>";
  html += "<select id='lhOrgSize' onchange='updateLetterhead()' style='width:80px;'>";
  for(var i=20; i>=1; i--) html += "<option value='"+i+"' "+(i===14?"selected":"")+">"+i+"</option>";
  html += "</select></div></div>";

  // TAGLINE with Size and Color
  html += "<div class='form-group'><label>Tagline</label>";
  html += "<div style='display:flex; gap:8px;'>";
  html += "<input type='text' id='lhTagline' placeholder='Company Slogan' oninput='updateLetterhead()' style='flex:1;'>";
  html += "<select id='lhTaglineSize' onchange='updateLetterhead()' style='width:60px;'>";
  for(var i=10; i>=1; i--) html += "<option value='"+i+"' "+(i===5?"selected":"")+">"+i+"</option>";
  html += "</select>";
  html += "<input type='color' id='lhTaglineColor' value='#666666' oninput='updateLetterhead()' style='width:40px; height:40px; padding:2px; cursor:pointer;' title='Tagline Color'>";
  html += "</div></div>";
  
  html += "<div class='form-group'><label>Postal Address</label><input type='text' id='lhAddress' placeholder='P.O. Box 1234' oninput='updateLetterhead()' /></div>";
  html += "<div class='form-group'><label>City & Postal Code</label><input type='text' id='lhPostal' placeholder='Nairobi, 00100' oninput='updateLetterhead()' /></div>";
  html += "<div class='form-group'><label>Phone Number</label><input type='text' id='lhPhone' placeholder='+254 700 000 000' oninput='updateLetterhead()' /></div>";
  html += "<div class='form-group'><label>Email Address</label><input type='email' id='lhEmail' placeholder='info@company.com' oninput='updateLetterhead()' /></div>";
  html += "<div class='form-group'><label>Letterhead Design</label><select id='lhTemplate' onchange='updateLetterhead()'><option value='official-top'>Official Centered</option><option value='modern-split'>Modern Split (Left/Right)</option><option value='corporate-bar'>Corporate Left Bar</option></select></div>";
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
  var orgSizeInput = Number(document.getElementById('lhOrgSize').value) || 14;
  var actualOrgSize = orgSizeInput + 10; // Maps 1-20 to 11px-30px
  
  var tagline = document.getElementById('lhTagline').value || '';
  var taglineColor = document.getElementById('lhTaglineColor').value || '#666666';
  var taglineSizeInput = Number(document.getElementById('lhTaglineSize').value) || 5;
  var actualTaglineSize = taglineSizeInput + 9; // Maps 1-10 to 10px-19px
  
  var taglineHtml = tagline ? "<p style='margin:5px 0; font-style:italic; font-size:" + actualTaglineSize + "px; color:" + taglineColor + ";'>" + tagline + "</p>" : "";

  var address = document.getElementById('lhAddress').value || 'P.O. Box';
  var postal = document.getElementById('lhPostal').value || 'City, Code';
  var phone = document.getElementById('lhPhone').value || 'Phone';
  var email = document.getElementById('lhEmail').value || 'Email';
  var tpl = document.getElementById('lhTemplate').value;
  var body = document.getElementById('lhBody').value || 'Official correspondence body...';

  var orgStyle = "font-size:" + actualOrgSize + "px; color:" + st.a + "; margin:0;";
  var html = "";
  
  if (tpl === 'official-top') {
    html = "<div style='text-align:center; border-bottom:2px solid " + st.a + "; padding-bottom:15px; margin-bottom:30px;'>";
    html += "<h1 style='" + orgStyle + " text-transform:uppercase; letter-spacing:1px;'>" + org + "</h1>";
    html += taglineHtml;
    html += "<p style='margin:8px 0; font-size:0.9em;'>" + address + " | " + postal + "</p>";
    html += "<p style='margin:0; font-size:0.9em;'>" + phone + " | " + email + "</p></div>";
  } else if (tpl === 'modern-split') {
    html = "<div style='display:flex; justify-content:space-between; align-items:flex-start; border-bottom:3px solid " + st.a + "; padding-bottom:15px; margin-bottom:30px;'>";
    html += "<div><h1 style='" + orgStyle + "'>" + org + "</h1>" + taglineHtml;
    html += "<p style='margin:5px 0; font-size:0.9em;'>" + address + "<br>" + postal + "</p></div>";
    html += "<div style='text-align:right; font-size:0.9em;'><p style='margin:0; font-weight:bold;'>Contact Us</p>";
    html += "<p style='margin:5px 0;'>" + phone + "<br>" + email + "</p></div></div>";
  } else {
    html = "<div style='border-left:6px solid " + st.a + "; padding-left:20px; margin-bottom:30px;'>";
    html += "<h1 style='" + orgStyle + "'>" + org + "</h1>" + taglineHtml;
    html += "<p style='margin:5px 0; font-size:0.9em;'>" + address + ", " + postal + "</p>";
    html += "<p style='margin:0; font-size:0.9em;'>" + phone + " | " + email + "</p></div>";
  }
  
  html += "<p style='white-space:pre-line; font-size:1em; line-height:1.8;'>" + body + "</p>";
  el.innerHTML = html;
}

function requestDownload(type) {
  currentDownloadType = type;
  pendingPrice = prices[type] || 50;
  if (pendingPrice <= 0) { completeDownload(type); return; }
  document.getElementById('payAmount').textContent = 'Amount: KES ' + pendingPrice;
  document.getElementById('paymentModal').classList.add('open');
}

function closeModal() { document.getElementById('paymentModal').classList.remove('open'); }

async function verifyAndDownload() {
  var code = document.getElementById('mpesaCode').value.trim().toUpperCase();
  if (!code) { alert('Enter code'); return; }
  try {
    var res = await fetch(API_BASE_URL + '/api/verify', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: code, docType: currentDownloadType })
    });
    var data = await res.json();
    if (!data.success) { alert(data.msg || 'Invalid code'); return; }
    closeModal(); document.getElementById('mpesaCode').value = '';
    completeDownload(currentDownloadType);
  } catch (e) { alert('Network error'); }
}

async function completeDownload(type) {
  if (type === 'cv' || type === 'cover') { await downloadATS(type); }
  else { await generatePDF(type); }
}

async function downloadATS(type) {
  if (!window.docx) { alert('Word library loading...'); return; }
  var docx = window.docx;
  var children = [];
  
  if (type === 'cv') {
    children = [
      new docx.Paragraph({ text: document.getElementById('cvName').value.toUpperCase(), heading: docx.HeadingLevel.HEADING_1 }),
      new docx.Paragraph({ text: document.getElementById('cvRole').value }),
      new docx.Paragraph({ text: document.getElementById('cvEmail').value + " | " + document.getElementById('cvPhone').value }),
      new docx.Paragraph({ text: "SUMMARY", heading: docx.HeadingLevel.HEADING_2 }),
      new docx.Paragraph({ text: document.getElementById('cvSummary').value }),
      new docx.Paragraph({ text: "EXPERIENCE", heading: docx.HeadingLevel.HEADING_2 }),
      new docx.Paragraph({ text: document.getElementById('cvExp').value }),
      new docx.Paragraph({ text: "EDUCATION", heading: docx.HeadingLevel.HEADING_2 }),
      new docx.Paragraph({ text: document.getElementById('cvEdu').value }),
      new docx.Paragraph({ text: "SKILLS", heading: docx.HeadingLevel.HEADING_2 }),
      new docx.Paragraph({ text: document.getElementById('cvSkills').value }),
      new docx.Paragraph({ text: "REFEREES", heading: docx.HeadingLevel.HEADING_2 }),
      new docx.Paragraph({ text: document.getElementById('cvRefs').value })
    ];
  } else {
    children = [
      new docx.Paragraph({ text: document.getElementById('covSender').value, heading: docx.HeadingLevel.HEADING_1 }),
      new docx.Paragraph({ text: document.getElementById('covContact').value }),
      new docx.Paragraph({ text: "To: " + document.getElementById('covRecipient').value }),
      new docx.Paragraph({ text: "RE: " + document.getElementById('covRole').value }),
      new docx.Paragraph({ text: document.getElementById('covBody').value })
    ];
  }

  var doc = new docx.Document({ sections: [{ children: children }] });
  var blob = await docx.Packer.toBlob(doc);
  saveAs(blob, type + "_Resume.docx");
}

async function generatePDF(type) {
  var el = document.getElementById(type + 'Preview');
  if (!el || !window.html2canvas || !window.jspdf) { alert('PDF loading...'); return; }
  
  var isCard = type === 'card';
  var canvas = await html2canvas(el, { scale: isCard ? 3 : 2 });
  var img = canvas.toDataURL('image/jpeg', 0.95);
  
  var pdf;
  if (isCard) {
    pdf = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: [85.6, 54] });
  } else {
    pdf = new window.jspdf.jsPDF(); 
  }
  
  var w = pdf.internal.pageSize.getWidth();
  var h = (canvas.height * w) / canvas.width;
  pdf.addImage(img, 'JPEG', 0, 0, w, h);
  pdf.save(type + "_ResumeMint.pdf");
}

function loginAdmin() {
  if (document.getElementById('adminPass').value === adminPassword) {
    isAdmin = true;
    document.getElementById('adminLogin').style.display = 'none';
    document.getElementById('adminDashboard').style.display = 'block';
    renderAdminDashboard();
  } else { alert('Wrong password'); }
}

function renderAdminDashboard() {
  var html = "<div class='admin-panel-box'>";
  html += "<h3>Access Codes</h3><button class='btn primary' onclick='genCode()' style='margin-bottom:10px;'>Generate Code</button><p>Active: " + validCodes.join(', ') + "</p></div>";
  
  html += "<div class='admin-panel-box'><h3>Update Prices (KES)</h3>";
  html += "<div class='form-group'><label>CV (ATS)</label><input type='number' id='pCv' value='" + prices.cv + "'></div>";
  html += "<div class='form-group'><label>Cover Letter (ATS)</label><input type='number' id='pCover' value='" + prices.cover + "'></div>";
  html += "<div class='form-group'><label>Business Card</label><input type='number' id='pCard' value='" + prices.card + "'></div>";
  html += "<div class='form-group'><label>Letterhead</label><input type='number' id='pLh' value='" + prices.letterhead + "'></div>";
  html += "<button class='btn outline' onclick='savePrices()'>Save Prices</button></div>";

  html += "<div class='admin-panel-box'><h3>Announcement Banner</h3>";
  html += "<div class='form-group'><label>Message</label><input type='text' id='admAnnText' value='" + annText + "'></div>";
  html += "<div class='form-group'><label>Animation</label><select id='admAnnAnim'><option value='slide' " + (annAnim==='slide'?'selected':'') + ">Slide In</option><option value='pulse' " + (annAnim==='pulse'?'selected':'') + ">Pulse</option><option value='bounce' " + (annAnim==='bounce'?'selected':'') + ">Bounce</option></select></div>";
  html += "<div class='form-group'><label>Status</label><div style='display:flex; align-items:center; gap:10px;'><input type='checkbox' id='admAnnActive' " + (annActive?'checked':'') + " style='width:20px; height:20px;'><span>Enable Banner</span></div></div>";
  html += "<button class='btn outline' onclick='saveAnnouncement()'>Save Settings</button></div>";
  
  document.getElementById('adminDashboard').innerHTML = html;
}

async function genCode() {
  try {
    var res = await fetch(API_BASE_URL + '/api/admin/generate-code', { method: 'POST' });
    var data = await res.json();
    if (data.success) { validCodes.push(data.code); renderAdminDashboard(); alert('Code: ' + data.code); }
  } catch (e) { alert('Error'); }
}

function savePrices() {
  prices.cv = Number(document.getElementById('pCv').value);
  prices.cover = Number(document.getElementById('pCover').value);
  prices.card = Number(document.getElementById('pCard').value);
  prices.letterhead = Number(document.getElementById('pLh').value);
  localStorage.setItem('rm_prices', JSON.stringify(prices));
  alert('Prices updated successfully!');
}

function saveAnnouncement() {
  annText = document.getElementById('admAnnText').value;
  annAnim = document.getElementById('admAnnAnim').value;
  annActive = document.getElementById('admAnnActive').checked;
  
  localStorage.setItem('rm_ann_text', annText);
  localStorage.setItem('rm_ann_anim', annAnim);
  localStorage.setItem('rm_ann_active', annActive);
  
  renderAnnouncement();
  alert('Announcement settings saved!');
}

var style = document.createElement('style');
style.innerHTML = `
  @keyframes slideIn { from { transform: translateX(-100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
  @keyframes pulse { 0% { opacity: 1; } 50% { opacity: 0.5; } 100% { opacity: 1; } }
  @keyframes bounce { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
  #adminPass { background: #0f172a !important; color: #ffffff !important; border: 1px solid #334155 !important; padding: 12px !important; border-radius: 8px !important; width: 100% !important; margin-bottom: 15px !important; font-family: 'Inter', sans-serif !important; }
`;
document.head.appendChild(style);

document.addEventListener('input', function(e) {
  if (e.target.id) { localStorage.setItem('rm_save_' + e.target.id, e.target.value); }
});

function loadDrafts() {
  var inputs = document.querySelectorAll('input, textarea');
  for (var i = 0; i < inputs.length; i++) {
    var val = localStorage.getItem('rm_save_' + inputs[i].id);
    if (val && inputs[i].type !== 'file') { inputs[i].value = val; }
  }
  updateCV(); updateCover(); updateCard(); updateLetterhead();
}

function initApp() {
  try { attachNavListeners(); } catch (e) { console.log(e); }
  try { buildCVForm(); } catch (e) { console.log(e); }
  try { buildCoverForm(); } catch (e) { console.log(e); }
  try { buildCardForm(); } catch (e) { console.log(e); }
  try { buildLetterheadForm(); } catch (e) { console.log(e); }
  try { renderAnnouncement(); } catch (e) { console.log(e); }
  try { loadDrafts(); } catch (e) { console.log(e); }
}

document.addEventListener('DOMContentLoaded', initApp);