const API_BASE_URL = 'https://resumemint-api.edwin-kereu.workers.dev';
const FONT_OPTIONS = ['Arial', 'Calibri', 'Times New Roman', 'Cambria', 'Georgia', 'Verdana', 'Inter', 'Roboto'];
const FONT_SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 28, 32, 36, 48, 72];
let prices = JSON.parse(localStorage.getItem('rm_prices') || '{"cv":50,"cover":50,"card":50,"letterhead":50}');
let adminPassword = localStorage.getItem('rm_admin_pass') || 'Edwin@1990';
let isAdmin = false, currentDownloadType = null, pendingPrice = 0, validCodes = [];
function showSection(id) {
  document.querySelectorAll('.section').forEach(function(s) { s.classList.remove('active'); });
  document.getElementById(id).classList.add('active');
  document.querySelectorAll('.nav-link').forEach(function(a) { a.classList.toggle('active', a.getAttribute('href') === '#' + id); });
  document.getElementById('navLinks').classList.remove('open');
  window.scrollTo(0, 0);
}
function attachNavListeners() {
  document.getElementById('menuToggle').onclick = function(e) { e.preventDefault(); document.getElementById('navLinks').classList.toggle('open'); };
  document.querySelectorAll('.nav-link').forEach(function(link) {
    link.onclick = function(e) { e.preventDefault(); var href = this.getAttribute('href'); if (href) showSection(href.replace('#', '')); };
  });
}
function shareApp() {
  if (navigator.share) { navigator.share({ title: 'ResumeMint', text: 'Create professional documents instantly!', url: window.location.href }).catch(function() {}); } 
  else { navigator.clipboard.writeText(window.location.href); alert('Link copied!'); }
}
function buildCustomizer(type) {
  var html = "<div class='doc-customizer' data-doc-type='" + type + "' style='margin-bottom:16px; padding:12px; border:1px solid #334155; border-radius:8px; background:#0f172a;'>";
  html += "<div style='display:grid; grid-template-columns: 1fr 1fr; gap:10px;'>";
  html += "<div class='form-group'><label>Font</label><select class='doc-font' onchange=\"triggerUpdate('" + type + "')\">" + FONT_OPTIONS.map(function(f){return "<option value='"+f+"'>"+f+"</option>"}).join('') + "</select></div>";
  html += "<div class='form-group'><label>Size</label><select class='doc-size' onchange=\"triggerUpdate('" + type + "')\">" + FONT_SIZES.map(function(s){return "<option value='"+s+"'>"+s+" pt</option>"}).join('') + "</select></div>";
  html += "<div class='form-group'><label>Accent</label><input type='color' class='doc-accent' value='#0f766e' oninput=\"triggerUpdate('" + type + "')\" style='width:100%; height:38px;'></div>";
  html += "<div class='form-group'><label>Text</label><input type='color' class='doc-text' value='#1e293b' oninput=\"triggerUpdate('" + type + "')\" style='width:100%; height:38px;'></div>";
  html += "<div class='form-group' style='grid-column: span 2;'><label>Background</label><input type='color' class='doc-bg' value='#ffffff' oninput=\"triggerUpdate('" + type + "')\" style='width:100%; height:38px;'></div>";
  html += "</div></div>";
  return html;
}
function triggerUpdate(type) { if (type === 'cv') updateCV(); if (type === 'cover') updateCover(); if (type === 'card') updateCard(); if (type === 'letterhead') updateLetterhead(); }
function getStyle(type) {
  var box = document.querySelector(".doc-customizer[data-doc-type='" + type + "']");
  return { t: box.querySelector('.doc-text').value, b: box.querySelector('.doc-bg').value, a: box.querySelector('.doc-accent').value, f: box.querySelector('.doc-font').value, s: box.querySelector('.doc-size').value };
}
function buildCVForm() {
  var c = document.getElementById('cvBuilder');
  var html = "<div class='form-panel'>" + buildCustomizer('cv');
  html += "<div class='form-group'><label>Full Name</label><input type='text' id='cvName' oninput='updateCV()' /></div>";
  html += "<div class='form-group'><label>Job Title</label><div style='display:flex; gap:8px;'><input type='text' id='cvRole' oninput='updateCV()' style='flex:1;' /><button type='button' class='btn outline' onclick='suggestContent()'>✨ Auto-Write</button></div></div>";
  html += "<div style='display:grid; grid-template-columns: 1fr 1fr; gap:10px;'><div class='form-group'><label>Email</label><input type='email' id='cvEmail' oninput='updateCV()' /></div><div class='form-group'><label>Phone</label><input type='text' id='cvPhone' oninput='updateCV()' /></div></div>";
  html += "<div class='form-group'><label>Template</label><select id='cvTemplate' onchange='updateCV()'><option value='exec'>Executive</option><option value='side'>Sidebar</option><option value='mini'>Minimalist</option><option value='classic'>Classic</option></select></div>";
  html += "<div class='form-group'><label>Summary</label><textarea id='cvSummary' rows='3' oninput='updateCV()'></textarea></div>";
  html += "<div class='form-group'><label>Experience</label><textarea id='cvExp' rows='4' oninput='updateCV()'></textarea></div>";
  html += "<div class='form-group'><label>Education</label><textarea id='cvEdu' rows='2' oninput='updateCV()'></textarea></div>";
  html += "<div class='form-group'><label>Skills</label><textarea id='cvSkills' rows='2' oninput='updateCV()'></textarea></div>";
  html += "<button type='button' class='btn primary' style='width:100%;' onclick=\"requestDownload('cv')\">📄 Download ATS CV (KES " + prices.cv + ")</button>";
  html += "</div><div class='preview-panel'><div class='doc-preview' id='cvPreview'></div></div>";
  c.innerHTML = html; updateCV();
}
function suggestContent() {
  var role = document.getElementById('cvRole').value.toLowerCase();
  var s = 'Highly motivated professional with a strong track record of delivering results.', k = 'Communication, Problem Solving, Teamwork';
  if (role.indexOf('dev') !== -1) { s = 'Detail-oriented Software Engineer with a strong foundation in building scalable web applications.'; k = 'JavaScript, Python, React, Node.js'; }
  if (role.indexOf('man') !== -1) { s = 'Results-driven Operations Manager with extensive experience in leading cross-functional teams.'; k = 'Team Leadership, Strategic Planning, Project Management'; }
  document.getElementById('cvSummary').value = s; document.getElementById('cvSkills').value = k; updateCV();
}
function updateCV() {
  var el = document.getElementById('cvPreview'), st = getStyle('cv'), tpl = document.getElementById('cvTemplate').value;
  el.style.cssText = "background:" + st.b + "; color:" + st.t + "; font-family:'" + st.f + "'; font-size:" + st.s + "pt; padding:30px;";
  var name = document.getElementById('cvName').value || 'Your Name', role = document.getElementById('cvRole').value || 'Role', email = document.getElementById('cvEmail').value || 'Email', phone = document.getElementById('cvPhone').value || 'Phone';
  var html = "";
  if (tpl === 'exec') { html = "<div style='background:" + st.a + "; color:#fff; padding:20px; text-align:center; margin:-30px -30px 20px -30px;'><h1 style='color:#fff; margin:0;'>" + name + "</h1><h3 style='margin:5px 0;'>" + role + "</h3><p>" + email + " | " + phone + "</p></div>"; }
  else if (tpl === 'side') { html = "<div style='display:flex; gap:20px;'><div style='width:35%; border-right:2px solid " + st.a + "; padding-right:15px;'><h2 style='color:" + st.a + ";'>" + name + "</h2><p><strong>" + role + "</strong></p><p>" + email + "<br>" + phone + "</p></div><div style='width:65%;'>"; }
  else { html = "<h1 style='color:" + st.a + "; margin:0;'>" + name + "</h1><h3>" + role + "</h3><p>" + email + " | " + phone + "</p><hr>"; }
  
  html += "<h4 style='color:" + st.a + ";'>Summary</h4><p>" + (document.getElementById('cvSummary').value || 'Summary...') + "</p>";
  html += "<h4 style='color:" + st.a + ";'>Experience</h4><p style='white-space:pre-line;'>" + (document.getElementById('cvExp').value || 'Experience...') + "</p>";
  html += "<h4 style='color:" + st.a + ";'>Education</h4><p style='white-space:pre-line;'>" + (document.getElementById('cvEdu').value || 'Education...') + "</p>";
  html += "<h4 style='color:" + st.a + ";'>Skills</h4><p>" + (document.getElementById('cvSkills').value || 'Skills...') + "</p>";
  if (tpl === 'side') html += "</div></div>";
  el.innerHTML = html;
}
function buildCoverForm() {
  var c = document.getElementById('coverBuilder');
  var html = "<div class='form-panel'>" + buildCustomizer('cover');
  html += "<div class='form-group'><label>Name</label><input type='text' id='covSender' oninput='updateCover()' /></div>";
  html += "<div class='form-group'><label>Contact</label><input type='text' id='covContact' oninput='updateCover()' /></div>";
  html += "<div class='form-group'><label>Company</label><input type='text' id='covRecipient' oninput='updateCover()' /></div>";
  html += "<div class='form-group'><label>Role</label><input type='text' id='covRole' oninput='updateCover()' /></div>";
  html += "<div class='form-group'><label>Body</label><textarea id='covBody' rows='8' oninput='updateCover()'></textarea></div>";
  html += "<button type='button' class='btn primary' style='width:100%;' onclick=\"requestDownload('cover')\">📄 Download ATS Cover Letter (KES " + prices.cover + ")</button>";
  html += "</div><div class='preview-panel'><div class='doc-preview' id='coverPreview'></div></div>";
  c.innerHTML = html; updateCover();
}
function updateCover() {
  var el = document.getElementById('coverPreview'), st = getStyle('cover');
  el.style.cssText = "background:" + st.b + "; color:" + st.t + "; font-family:'" + st.f + "'; font-size:" + st.s + "pt; padding:30px;";
  el.innerHTML = "<div style='background:" + st.a + "; color:#fff; padding:15px; margin-bottom:20px;'><h2>" + (document.getElementById('covSender').value || 'Name') + "</h2></div><p><strong>To:</strong> " + (document.getElementById('covRecipient').value || 'Hiring Manager') + "</p><p><strong>Re: " + (document.getElementById('covRole').value || 'Role') + "</strong></p><p style='white-space:pre-line;'>" + (document.getElementById('covBody').value || 'Body...') + "</p>";
}
var cardLogoX = 20, cardLogoY = 20, cardLogoData = '';
function buildCardForm() {
  var c = document.getElementById('cardBuilder');
  var html = "<div class='form-panel'>" + buildCustomizer('card');
  html += "<div class='form-group'><label>Logo Icon</label><select id='cardLogoMode' onchange='resetLogoPos(); updateCard();'><option value='none'>No Logo</option><option value='lucide-briefcase'>Briefcase</option><option value='lucide-globe'>Globe</option><option value='lucide-star'>Star</option><option value='fa-linkedin'>LinkedIn</option><option value='upload'>Upload Logo</option></select><div id='logoUploadRow' style='display:none; margin-top:10px;'><input type='file' id='cardLogoFile' accept='image/*' onchange='handleLogoUpload(this)' /></div></div>";
  html += "<div class='form-group'><label>Name</label><input type='text' id='cardName' oninput='updateCard()' /></div>";
  html += "<div class='form-group'><label>Title</label><input type='text' id='cardTitle' oninput='updateCard()' /></div>";
  html += "<div class='form-group'><label>Company</label><input type='text' id='cardCompany' oninput='updateCard()' /></div>";
  html += "<div class='form-group'><label>Tagline</label><div style='display:flex; gap:8px;'><input type='text' id='cardTagline' oninput='updateCard()' style='flex:1;'><select id='cardTaglineSize' onchange='updateCard()' style='width:60px;'>";
  for(var i=10; i>=1; i--) html += "<option value='"+i+"' "+(i===4?"selected":"")+">"+i+"</option>";
  html += "</select><input type='color' id='cardTaglineColor' value='#666666' oninput='updateCard()' style='width:40px; height:40px;'></div></div>";
  html += "<div class='form-group'><label>Email</label><input type='text' id='cardEmail' oninput='updateCard()' /></div>";
  html += "<div class='form-group'><label>Phone</label><input type='text' id='cardPhone' oninput='updateCard()' /></div>";
  html += "<div class='form-group'><label>Design</label><select id='cardTemplate' onchange='updateCard()'><option value='left'>Left Bar</option><option value='top'>Top Bar</option><option value='box'>Boxed</option></select></div>";
  html += "<button type='button' class='btn primary' style='width:100%;' onclick=\"requestDownload('card')\">Download Card (KES " + prices.card + ")</button>";
  html += "</div><div class='preview-panel'><div class='doc-preview' id='cardPreview' style='width:100%; max-width:340px; aspect-ratio: 85.6 / 54; min-height: 0 !important; margin:0 auto; position:relative; overflow:hidden;'></div></div>";
  c.innerHTML = html;
  document.getElementById('cardLogoMode').onchange = function() { document.getElementById('logoUploadRow').style.display = this.value === 'upload' ? 'block' : 'none'; resetLogoPos(); updateCard(); };
  updateCard();
}
function resetLogoPos() { cardLogoX = 20; cardLogoY = 20; }
function handleLogoUpload(input) { if (input.files && input.files[0]) { var r = new FileReader(); r.onload = function(e) { cardLogoData = e.target.result; resetLogoPos(); updateCard(); }; r.readAsDataURL(input.files[0]); } }
function updateCard() {
  var el = document.getElementById('cardPreview'), st = getStyle('card'), mode = document.getElementById('cardLogoMode').value;
  el.style.cssText = "background:" + st.b + "; color:" + st.t + "; font-family:'" + st.f + "'; font-size:" + st.s + "pt; padding:24px; border-radius:12px; position:relative; overflow:hidden; width:100%; max-width:340px; aspect-ratio: 85.6 / 54; min-height: 0 !important;";
  var logo = "";
  if (mode === 'upload' && cardLogoData) logo = "<img src='" + cardLogoData + "' style='max-height:40px;'>";
  else if (mode !== 'none' && mode !== 'upload') { logo = "<i class='" + (mode.indexOf('fa-')===0?'fa-brands ':'') + mode + "' data-lucide='" + (mode.indexOf('lucide-')===0?mode.replace('lucide-',''):'') + "' style='font-size:28px; color:" + st.a + ";'></i>"; }
  var logoHtml = logo ? "<div id='drag-logo' style='position:absolute; left:" + cardLogoX + "px; top:" + cardLogoY + "px; cursor:grab; touch-action:none; z-index:10; padding:5px;'>" + logo + "</div>" : "";
  var name = document.getElementById('cardName').value || 'Name', title = document.getElementById('cardTitle').value || 'Title', comp = document.getElementById('cardCompany').value || '', tag = document.getElementById('cardTagline').value || '', email = document.getElementById('cardEmail').value || '', phone = document.getElementById('cardPhone').value || '';
  var tagColor = document.getElementById('cardTaglineColor').value, tagSize = Number(document.getElementById('cardTaglineSize').value) + 9;
  var html = logoHtml + "<div style='height:100%; display:flex; flex-direction:column; justify-content:center;'><h2 style='margin:0; font-size:1.4em;'>" + name + "</h2><p style='margin:0 0 4px 0; color:" + st.a + "; font-weight:bold;'>" + title + "</p>";
  if (comp) html += "<div style='font-weight:bold; font-size:14px;'>" + comp + "</div>";
  if (tag) html += "<div style='font-style:italic; font-size:" + tagSize + "px; color:" + tagColor + "; margin-bottom:6px;'>" + tag + "</div>";
  html += "<p style='margin:0; font-size:12px;'>" + email + "<br>" + phone + "</p></div>";
  el.innerHTML = html; if (window.lucide) lucide.createIcons(); initLogoDrag();
}
function initLogoDrag() {
  var logo = document.getElementById('drag-logo'), box = document.getElementById('cardPreview'); if (!logo || !box) return;
  var dragging = false, sx, sy;
  logo.onpointerdown = function(e) { dragging = true; sx = e.clientX - cardLogoX; sy = e.clientY - cardLogoY; logo.setPointerCapture(e.pointerId); };
  logo.onpointermove = function(e) { if (!dragging) return; cardLogoX = e.clientX - sx; cardLogoY = e.clientY - sy; logo.style.left = cardLogoX + 'px'; logo.style.top = cardLogoY + 'px'; };
  logo.onpointerup = function(e) { dragging = false; logo.releasePointerCapture(e.pointerId); };
}
function buildLetterheadForm() {
  var c = document.getElementById('letterheadBuilder');
  var html = "<div class='form-panel'>" + buildCustomizer('letterhead');
  html += "<div class='form-group'><label>Organization Name</label><input type='text' id='lhOrg' oninput='updateLetterhead()' /></div>";
  html += "<div class='form-group'><label>Tagline</label><div style='display:flex; gap:8px;'><input type='text' id='lhTagline' oninput='updateLetterhead()' style='flex:1;'><select id='lhTaglineSize' onchange='updateLetterhead()' style='width:60px;'>";
  for(var i=10; i>=1; i--) html += "<option value='"+i+"' "+(i===5?"selected":"")+">"+i+"</option>";
  html += "</select><input type='color' id='lhTaglineColor' value='#666666' oninput='updateLetterhead()' style='width:40px; height:40px;'></div></div>";
  html += "<div class='form-group'><label>Address</label><input type='text' id='lhAddress' placeholder='P.O. Box 1234' oninput='updateLetterhead()' /></div>";
  html += "<div class='form-group'><label>City & Postal Code</label><input type='text' id='lhPostal' placeholder='Nairobi, 00100' oninput='updateLetterhead()' /></div>";
  html += "<div class='form-group'><label>Phone Number</label><input type='text' id='lhPhone' oninput='updateLetterhead()' /></div>";
  html += "<div class='form-group'><label>Email Address</label><input type='email' id='lhEmail' oninput='updateLetterhead()' /></div>";
  html += "<div class='form-group'><label>Body</label><textarea id='lhBody' rows='4' oninput='updateLetterhead()'></textarea></div>";
  html += "<button type='button' class='btn primary' style='width:100%;' onclick=\"requestDownload('letterhead')\">Download Letterhead (KES " + prices.letterhead + ")</button>";
  html += "</div><div class='preview-panel'><div class='doc-preview' id='letterheadPreview'></div></div>";
  c.innerHTML = html; updateLetterhead();
}
function updateLetterhead() {
  var el = document.getElementById('letterheadPreview'), st = getStyle('letterhead');
  el.style.cssText = "background:" + st.b + "; color:" + st.t + "; font-family:'" + st.f + "'; font-size:" + st.s + "pt; padding:40px;";
  var org = document.getElementById('lhOrg').value || 'Org Name', tag = document.getElementById('lhTagline').value || '', tagColor = document.getElementById('lhTaglineColor').value, tagSize = Number(document.getElementById('lhTaglineSize').value) + 9;
  var addr = document.getElementById('lhAddress').value || '', postal = document.getElementById('lhPostal').value || '', phone = document.getElementById('lhPhone').value || '', email = document.getElementById('lhEmail').value || '';
  var html = "<div style='border-bottom:2px solid " + st.a + "; padding-bottom:15px; margin-bottom:30px;'><h1 style='color:" + st.a + "; margin:0;'>" + org + "</h1>";
  if (tag) html += "<p style='font-style:italic; font-size:" + tagSize + "px; color:" + tagColor + "; margin:5px 0;'>" + tag + "</p>";
  html += "<p style='margin:5px 0; font-size:13px;'>" + addr + " | " + postal + " | " + phone + " | " + email + "</p></div>";
  html += "<p style='white-space:pre-line;'>" + (document.getElementById('lhBody').value || 'Body...') + "</p>";
  el.innerHTML = html;
}
function loginAdmin() { if (document.getElementById('adminPass').value === adminPassword) { isAdmin = true; document.getElementById('adminLogin').style.display = 'none'; document.getElementById('adminDashboard').style.display = 'block'; renderAdminDashboard(); } else { alert('Wrong password'); } }
async function renderAdminDashboard() {
  var dash = document.getElementById('adminDashboard'); dash.innerHTML = '<p>Loading stats...</p>';
  var t = 0, d = 0, a = 0;
  try { var res = await fetch(API_BASE_URL + '/api/admin/stats'), data = await res.json(); if (data.success) { t = data.traffic; d = data.downloads; a = data.active_codes; } } catch (e) {}
  var html = "<div class='stats-grid' style='display:grid; grid-template-columns:1fr 1fr 1fr; gap:10px; text-align:center; margin-bottom:20px;'><div style='background:#1e293b; padding:10px; border-radius:8px;'><span>Visits</span><br><strong>" + t + "</strong></div><div style='background:#1e293b; padding:10px; border-radius:8px;'><span>Downloads</span><br><strong>" + d + "</strong></div><div style='background:#1e293b; padding:10px; border-radius:8px;'><span>Codes</span><br><strong>" + a + "</strong></div></div>";
  html += "<div class='admin-panel-box'><h3>Codes</h3><button class='btn primary' onclick='genCode()'>Generate</button><p>" + validCodes.join(', ') + "</p></div>";
  html += "<div class='admin-panel-box'><h3>Upload eBook</h3><div class='form-group'><label>Category</label><select id='ebCategory'><option value='ebooks'>eBooks</option><option value='study'>Study</option><option value='magazine'>Magazine</option></select></div><div class='form-group'><label>Title</label><input type='text' id='ebTitle'></div><div class='form-group'><label>Price (0=Free)</label><input type='number' id='ebPrice' value='50'></div><div class='form-group'><label>PDF</label><input type='file' id='ebFile' accept='application/pdf'></div><button class='btn primary' onclick='uploadEbook()'>Upload</button></div>";
  html += "<div class='admin-panel-box'><h3>Announcement</h3><div class='form-group'><input type='text' id='admAnnText' placeholder='Message'></div><button class='btn outline' onclick='saveAnnouncement()'>Save</button></div>";
  dash.innerHTML = html;
}
async function genCode() { try { var res = await fetch(API_BASE_URL + '/api/admin/generate-code', { method: 'POST' }); var data = await res.json(); if (data.success) { validCodes.push(data.code); renderAdminDashboard(); alert('Code: ' + data.code); } } catch (e) { alert('Error'); } }
async function uploadEbook() {
  var f = document.getElementById('ebFile'), t = document.getElementById('ebTitle').value, p = document.getElementById('ebPrice').value, c = document.getElementById('ebCategory').value;
  if (!f.files.length || !t) return alert('Fill all fields');
  var fd = new FormData(); fd.append('ebookFile', f.files[0]); fd.append('title', t); fd.append('price', p); fd.append('category', c);
  var btn = event.target; btn.innerText = 'Uploading...'; btn.disabled = true;
  try { 
    var res = await fetch(API_BASE_URL + '/api/admin/upload-ebook', { method: 'POST', body: fd }); 
    var rawText = await res.text();
    if (!rawText) throw new Error("Empty response");
    var data = JSON.parse(rawText);
    if (data.success) { alert('Uploaded!'); f.value = ''; document.getElementById('ebTitle').value = ''; loadEbooks(); } 
    else { alert('Failed: ' + (data.error || data.msg || 'Unknown')); } 
  } catch (e) { alert('Error: ' + e.message); } finally { btn.innerText = 'Upload'; btn.disabled = false; }
}
async function saveAnnouncement() {
  var t = document.getElementById('admAnnText').value, a = true; // always true for simplicity here
  try { var res = await fetch(API_BASE_URL + '/api/admin/announcement', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: t, anim: 'slide', active: a }) }); if (res.ok) { alert('Saved!'); loadGlobalAnnouncement(); } } catch (e) {}
}
async function loadGlobalAnnouncement() {
  var bar = document.getElementById('announcementBar');
  try { var res = await fetch(API_BASE_URL + '/api/announcement'), data = await res.json(); if (data && data.active && data.text) { bar.textContent = data.text; bar.style.display = 'block'; bar.style.animation = 'slideIn 0.5s forwards'; } else { bar.style.display = 'none'; } } catch (e) {}
}
async function loadEbooks() {
  try { var res = await fetch(API_BASE_URL + '/api/ebooks'), data = await res.json(); if (data.success && data.ebooks.length > 0) { document.getElementById('ebooksGrid').innerHTML = data.ebooks.map(function(b) { return "<div class='ebook-card'><h3>" + b.title + "</h3><p>KES " + b.price + "</p><button class='btn primary' onclick=\"downloadEbook('" + b.file_name + "', " + b.price + ")\">Get PDF</button></div>"; }).join(''); } } catch (e) {}
}
function downloadEbook(fileName, price) { if (price <= 0) { window.location.href = API_BASE_URL + '/api/download-ebook/' + fileName; return; } currentDownloadType = 'ebook'; pendingPrice = price; window.pendingEbookFile = fileName; document.getElementById('payAmount').textContent = 'Amount: KES ' + price; document.getElementById('paymentModal').classList.add('open'); }
function requestDownload(type) { currentDownloadType = type; pendingPrice = prices[type] || 50; if (pendingPrice <= 0) { completeDownload(type); return; } document.getElementById('payAmount').textContent = 'Amount: KES ' + pendingPrice; document.getElementById('paymentModal').classList.add('open'); }
function closeModal() { document.getElementById('paymentModal').classList.remove('open'); }
async function verifyAndDownload() {
  var code = document.getElementById('mpesaCode').value.trim().toUpperCase(); if (!code) { alert('Enter code'); return; }
  try {
    var res = await fetch(API_BASE_URL + '/api/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: code, docType: currentDownloadType }) });
    var data = await res.json(); if (!data.success) { alert(data.msg || 'Invalid code'); return; }
    closeModal(); document.getElementById('mpesaCode').value = '';
    if (window.pendingEbookFile) { window.location.href = API_BASE_URL + '/api/download-ebook/' + window.pendingEbookFile; window.pendingEbookFile = null; } else { completeDownload(currentDownloadType); }
  } catch (e) { alert('Network error'); }
}
async function completeDownload(type) { if (type === 'cv' || type === 'cover') { await downloadATS(type); } else { await generatePDF(type); } }
async function downloadATS(type) {
  if (!window.docx) { alert('Word library loading...'); return; }
  var docx = window.docx, children = [];
  if (type === 'cv') {
    children = [ new docx.Paragraph({ text: document.getElementById('cvName').value.toUpperCase(), heading: docx.HeadingLevel.HEADING_1 }), new docx.Paragraph({ text: document.getElementById('cvRole').value }), new docx.Paragraph({ text: "SUMMARY", heading: docx.HeadingLevel.HEADING_2 }), new docx.Paragraph({ text: document.getElementById('cvSummary').value }), new docx.Paragraph({ text: "EXPERIENCE", heading: docx.HeadingLevel.HEADING_2 }), new docx.Paragraph({ text: document.getElementById('cvExp').value }), new docx.Paragraph({ text: "EDUCATION", heading: docx.HeadingLevel.HEADING_2 }), new docx.Paragraph({ text: document.getElementById('cvEdu').value }), new docx.Paragraph({ text: "SKILLS", heading: docx.HeadingLevel.HEADING_2 }), new docx.Paragraph({ text: document.getElementById('cvSkills').value }) ];
  } else {
    children = [ new docx.Paragraph({ text: document.getElementById('covSender').value, heading: docx.HeadingLevel.HEADING_1 }), new docx.Paragraph({ text: "To: " + document.getElementById('covRecipient').value }), new docx.Paragraph({ text: "RE: " + document.getElementById('covRole').value }), new docx.Paragraph({ text: document.getElementById('covBody').value }) ];
  }
  var doc = new docx.Document({ sections: [{ children: children }] }); saveAs(await docx.Packer.toBlob(doc), type + "_Resume.docx");
}
async function generatePDF(type) {
  var el = document.getElementById(type + 'Preview'); if (!el || !window.html2canvas || !window.jspdf) return;
  var isCard = type === 'card', canvas = await html2canvas(el, { scale: isCard ? 3 : 2 }), img = canvas.toDataURL('image/jpeg', 0.95);
  var pdf = isCard ? new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: [85.6, 54] }) : new window.jspdf.jsPDF();
  var w = pdf.internal.pageSize.getWidth(); pdf.addImage(img, 'JPEG', 0, 0, w, (canvas.height * w) / canvas.width); pdf.save(type + "_ResumeMint.pdf");
}
function initApp() {
  try { attachNavListeners(); } catch (e) {}
  try { buildCVForm(); } catch (e) {}
  try { buildCoverForm(); } catch (e) {}
  try { buildCardForm(); } catch (e) {}
  try { buildLetterheadForm(); } catch (e) {}
  try { loadGlobalAnnouncement(); } catch (e) {}
  try { loadEbooks(); } catch (e) {}
  fetch(API_BASE_URL + '/api/track', { method: 'POST' }).catch(function() {});
}
document.addEventListener('DOMContentLoaded', initApp);