/* ================================================================
   BUMI — Building Maintenance Integrated
   script.js v2.0
   ================================================================ */

'use strict';

const GAS_URL = 'https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec';

/* ── USER DATABASE ──────────────────────────────────────────── */
const USERS = [
  { nik: '1111', password: 'ipal123', nama: 'Saepul',  role: 'Teknisi IPAL', formTarget: 'ipal', avatarLetter: 'S' },
  { nik: '2222', password: 'ac123',   nama: 'Nasikin', role: 'Teknisi AC',   formTarget: 'ac',   avatarLetter: 'N' },
];

/* ── STATE ──────────────────────────────────────────────────── */
let currentUser   = null;
let clockInterval = null;
let sessionLog    = []; // { type, label, time, status }
let statTotal     = 0;
let statNormal    = 0;
let statAttention = 0;
let statToday     = 0;

/* ── DOM HELPERS ────────────────────────────────────────────── */
const $ = (id) => document.getElementById(id);
const qs = (sel, ctx = document) => ctx.querySelector(sel);

/* ── THEME ──────────────────────────────────────────────────── */
const html = document.documentElement;

function initTheme() {
  const saved = localStorage.getItem('bumi-theme') || 'light';
  setTheme(saved);
}

function setTheme(theme) {
  html.setAttribute('data-theme', theme);
  localStorage.setItem('bumi-theme', theme);
  const sunIcon  = $('icon-sun');
  const moonIcon = $('icon-moon');
  if (sunIcon && moonIcon) {
    sunIcon.style.display  = theme === 'light' ? 'block' : 'none';
    moonIcon.style.display = theme === 'dark'  ? 'block' : 'none';
  }
}

$('theme-toggle')?.addEventListener('click', () => {
  setTheme(html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
});

/* ── CLOCK / DATE ────────────────────────────────────────────── */
function startClock() {
  if (clockInterval) clearInterval(clockInterval);
  updateClock();
  clockInterval = setInterval(updateClock, 1000);
}

function updateClock() {
  const now = new Date();
  const el  = $('topbar-datetime');
  if (!el) return;
  const dayNames = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
  const monthNames = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
  const day   = dayNames[now.getDay()];
  const date  = now.getDate();
  const month = monthNames[now.getMonth()];
  const year  = now.getFullYear();
  const hh    = String(now.getHours()).padStart(2, '0');
  const mm    = String(now.getMinutes()).padStart(2, '0');
  el.textContent = `${day}, ${date} ${month} ${year} · ${hh}:${mm}`;
}

function getNowTimestamp() {
  return new Date().toLocaleString('id-ID', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  }).replace(/\//g, '-');
}

function getTodayDate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
}

function getCurrentTime() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}:${String(now.getSeconds()).padStart(2,'0')}`;
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 11) return 'Selamat pagi,';
  if (h < 15) return 'Selamat siang,';
  if (h < 18) return 'Selamat sore,';
  return 'Selamat malam,';
}

/* ── PAGE ROUTER ─────────────────────────────────────────────── */
function showPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  $(pageId)?.classList.add('active');
}

/* ── LOGIN ───────────────────────────────────────────────────── */
const loginForm     = $('login-form');
const loginBtn      = $('login-btn');
const nikInput      = $('nik');
const passInput     = $('password');
const togglePassBtn = $('toggle-pass');

togglePassBtn?.addEventListener('click', () => {
  const isPass = passInput.type === 'password';
  passInput.type = isPass ? 'text' : 'password';
  $('eye-open').style.display  = isPass ? 'none'  : 'block';
  $('eye-closed').style.display = isPass ? 'block' : 'none';
});

nikInput?.addEventListener('input', () => {
  $('nik-error').textContent   = '';
  $('login-error').textContent = '';
  nikInput.classList.remove('has-error');
});
passInput?.addEventListener('input', () => {
  $('pass-error').textContent  = '';
  $('login-error').textContent = '';
  passInput.classList.remove('has-error');
});

loginForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const nik  = nikInput.value.trim();
  const pass = passInput.value;
  let valid  = true;

  if (!nik) { $('nik-error').textContent = 'NIK tidak boleh kosong.'; nikInput.classList.add('has-error'); valid = false; }
  if (!pass) { $('pass-error').textContent = 'Password tidak boleh kosong.'; passInput.classList.add('has-error'); valid = false; }
  if (!valid) return;

  setButtonLoading(loginBtn, true);
  await delay(800);

  const user = USERS.find(u => u.nik === nik && u.password === pass);

  if (!user) {
    setButtonLoading(loginBtn, false);
    $('login-error').textContent = 'NIK atau password salah. Silakan coba lagi.';
    nikInput.classList.add('has-error');
    passInput.classList.add('has-error');
    passInput.value = '';
    return;
  }

  currentUser = user;
  setButtonLoading(loginBtn, false);
  initDashboard(user);
  showPage('page-app');
});

/* ── DASHBOARD INIT ──────────────────────────────────────────── */
function initDashboard(user) {
  // User info everywhere
  $('sidebar-avatar').textContent  = user.avatarLetter;
  $('sidebar-name').textContent    = user.nama;
  $('sidebar-role').textContent    = user.role;
  $('topbar-avatar').textContent   = user.avatarLetter;
  $('topbar-name').textContent     = user.nama;

  // Welcome card
  const greeting = getGreeting();
  $('welcome-greeting').textContent = greeting;
  $('welcome-name').textContent     = `${user.nama} 👋`;
  $('welcome-desc').innerHTML       = `Anda login sebagai <strong>${user.role}</strong>.`;
  $('welcome-role-chip').textContent = user.role;

  // Per-form page greetings
  const ipalGreeting = $('ipal-greeting-text');
  const ipalName     = $('ipal-user-name');
  const acGreeting   = $('ac-greeting-text');
  const acName       = $('ac-user-name');
  if (ipalGreeting) ipalGreeting.textContent = greeting;
  if (ipalName)     ipalName.textContent     = `${user.nama} 👋`;
  if (acGreeting)   acGreeting.textContent   = greeting;
  if (acName)       acName.textContent       = `${user.nama} 👋`;

  // Quick action description
  const qaDesc = $('qa-desc-input');
  if (qaDesc) qaDesc.textContent = user.formTarget === 'ipal' ? 'Form monitoring IPAL baru' : 'Form maintenance AC baru';

  // Nav items visibility
  const navIpal = $('nav-ipal');
  const navAc   = $('nav-ac');

  if (user.formTarget === 'ipal') {
    navIpal.classList.remove('disabled');
    navAc.classList.add('disabled');
    $('welcome-badge').innerHTML = `<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>`;
  } else {
    navAc.classList.remove('disabled');
    navIpal.classList.add('disabled');
    $('welcome-badge').innerHTML = `<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="7" width="20" height="10" rx="3"/><path d="M6 21V7M18 21V7M12 21V7"/></svg>`;
  }

  // Reset session stats
  sessionLog    = [];
  statTotal     = 0;
  statNormal    = 0;
  statAttention = 0;
  statToday     = 0;
  updateDashboardStats();

  // Show dashboard section
  showSection('dashboard');
  setActiveNav('nav-dashboard');
  updateTopbarTitle('Dashboard', 'Ringkasan aktivitas hari ini');

  setAutoTimestamps();
  populateACDropdown();
  startClock();
}

/* ── DASHBOARD STATS ─────────────────────────────────────────── */
function updateDashboardStats() {
  animateCounter('stat-total',     statTotal);
  animateCounter('stat-normal',    statNormal);
  animateCounter('stat-attention', statAttention);
  animateCounter('stat-today',     statToday);
  renderActivityList();
}

function animateCounter(id, target) {
  const el = $(id);
  if (!el) return;
  const start    = parseInt(el.textContent) || 0;
  const duration = 500;
  const startTs  = performance.now();
  function step(ts) {
    const p = Math.min((ts - startTs) / duration, 1);
    el.textContent = Math.round(start + (target - start) * p);
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function addActivityLog(type, label, status = 'success') {
  const timeStr = getCurrentTime();
  sessionLog.unshift({ type, label, time: timeStr, status });
  if (sessionLog.length > 10) sessionLog.pop();
  statTotal++;
  if (status === 'success') { statNormal++; statToday++; }
  else statAttention++;
  updateDashboardStats();
}

function renderActivityList() {
  const emptyEl = $('activity-empty');
  const listEl  = $('activity-list');
  if (!emptyEl || !listEl) return;

  if (sessionLog.length === 0) {
    emptyEl.style.display = 'flex';
    listEl.style.display  = 'none';
    return;
  }
  emptyEl.style.display = 'none';
  listEl.style.display  = 'block';

  const typeLabels = { ipal: 'Monitoring IPAL', ac: 'Maintenance AC' };
  listEl.innerHTML = sessionLog.map(log => `
    <div class="activity-item">
      <div class="activity-dot ${log.status}"></div>
      <div class="activity-info">
        <div class="activity-title">${typeLabels[log.type] || log.type}</div>
        <div class="activity-meta">${log.label}</div>
      </div>
      <div class="activity-time">${log.time}</div>
    </div>
  `).join('');
}

/* ── QUICK ACTIONS ───────────────────────────────────────────── */
$('qa-input')?.addEventListener('click', () => {
  if (!currentUser) return;
  const target = currentUser.formTarget;
  showSection(target);
  setActiveNav(`nav-${target}`);
  if (target === 'ipal') updateTopbarTitle('Monitoring IPAL', 'Form Input Data Real-Time');
  else updateTopbarTitle('Maintenance AC', 'Form Laporan Kerusakan & Perbaikan');
  closeSidebar();
});

$('qa-history')?.addEventListener('click', () => {
  showSection('history');
  setActiveNav('nav-history');
  updateTopbarTitle('Riwayat Data', 'Data yang sudah tersimpan');
  closeSidebar();
});

/* ── NAV CLICKS ──────────────────────────────────────────────── */
$('nav-dashboard')?.addEventListener('click', (e) => {
  e.preventDefault();
  showSection('dashboard');
  setActiveNav('nav-dashboard');
  updateTopbarTitle('Dashboard', 'Ringkasan aktivitas hari ini');
  closeSidebar();
});

$('nav-ipal')?.addEventListener('click', (e) => {
  e.preventDefault();
  if (!currentUser || currentUser.formTarget !== 'ipal') return;
  showSection('ipal');
  setActiveNav('nav-ipal');
  updateTopbarTitle('Monitoring IPAL', 'Form Input Data Real-Time');
  closeSidebar();
});

$('nav-ac')?.addEventListener('click', (e) => {
  e.preventDefault();
  if (!currentUser || currentUser.formTarget !== 'ac') return;
  showSection('ac');
  setActiveNav('nav-ac');
  updateTopbarTitle('Maintenance AC', 'Form Laporan Kerusakan & Perbaikan');
  closeSidebar();
});

$('nav-history')?.addEventListener('click', (e) => {
  e.preventDefault();
  showSection('history');
  setActiveNav('nav-history');
  updateTopbarTitle('Riwayat Data', 'Data yang sudah tersimpan');
  closeSidebar();
});

/* ── HELPERS ─────────────────────────────────────────────────── */
function showSection(target) {
  document.querySelectorAll('.form-section').forEach(s => s.classList.remove('active-section'));
  $(`section-${target}`)?.classList.add('active-section');
}

function setActiveNav(navId) {
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  $(navId)?.classList.add('active');
}

function updateTopbarTitle(title, sub) {
  $('topbar-title').textContent = title;
  $('topbar-sub').textContent   = sub;
}

/* ── SIDEBAR ─────────────────────────────────────────────────── */
$('menu-toggle')?.addEventListener('click', openSidebar);
$('sidebar-close')?.addEventListener('click', closeSidebar);
$('sidebar-overlay')?.addEventListener('click', closeSidebar);

function openSidebar() {
  $('sidebar').classList.add('open');
  $('sidebar-overlay').classList.add('visible');
  document.body.style.overflow = 'hidden';
}

function closeSidebar() {
  $('sidebar').classList.remove('open');
  $('sidebar-overlay').classList.remove('visible');
  document.body.style.overflow = '';
}

/* ── LOGOUT ──────────────────────────────────────────────────── */
$('logout-btn')?.addEventListener('click', () => {
  if (!confirm('Apakah Anda yakin ingin keluar?')) return;
  currentUser = null;
  clearInterval(clockInterval);
  ['nav-ipal','nav-ac','nav-dashboard','nav-history'].forEach(id => {
    $(id)?.classList.remove('active','disabled');
  });
  loginForm?.reset();
  $('nik-error').textContent   = '';
  $('pass-error').textContent  = '';
  $('login-error').textContent = '';
  nikInput?.classList.remove('has-error');
  passInput?.classList.remove('has-error');
  showPage('page-login');
  closeSidebar();
});

/* ── AC DROPDOWN ─────────────────────────────────────────────── */
function populateACDropdown() {
  const sel = $('ac-unit');
  if (!sel) return;
  while (sel.options.length > 1) sel.remove(1);
  for (let i = 1; i <= 126; i++) {
    const opt = document.createElement('option');
    opt.value = `AC ${i}`;
    opt.textContent = `AC ${i}`;
    sel.appendChild(opt);
  }
}

/* ── TIMESTAMPS ──────────────────────────────────────────────── */
function setAutoTimestamps() {
  const ts = getNowTimestamp();
  const ipalTs = $('ipal-timestamp');
  const acTs   = $('ac-timestamp');
  const ipalD  = $('ipal-tanggal');
  const ipalW  = $('ipal-waktu');
  const acD    = $('ac-tanggal');
  const acW    = $('ac-waktu');

  if (ipalTs) ipalTs.value = ts;
  if (acTs)   acTs.value   = ts;
  if (ipalD && !ipalD.value) ipalD.value = getTodayDate();
  if (ipalW && !ipalW.value) ipalW.value = getCurrentTime();
  if (acD   && !acD.value)   acD.value   = getTodayDate();
  if (acW   && !acW.value)   acW.value   = getCurrentTime();
}

/* ── FILE UPLOAD ─────────────────────────────────────────────── */
function setupUpload(inputId, previewContainerId, imgId, removeId, uploadAreaId, errorId) {
  const input       = $(inputId);
  const preview     = $(previewContainerId);
  const img         = $(imgId);
  const remove      = $(removeId);
  const area        = $(uploadAreaId);
  const errEl       = errorId ? $(errorId) : null;
  const placeholder = area?.querySelector('.upload-placeholder');

  if (!input) return;

  input.addEventListener('change', () => {
    const file = input.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      if (errEl) errEl.textContent = 'Ukuran file maksimal 5MB.';
      input.value = ''; return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      img.src = e.target.result;
      preview.style.display     = 'flex';
      placeholder.style.display = 'none';
      if (errEl) errEl.textContent = '';
    };
    reader.readAsDataURL(file);
  });

  remove?.addEventListener('click', (e) => {
    e.preventDefault(); e.stopPropagation();
    input.value = ''; img.src = '';
    preview.style.display     = 'none';
    placeholder.style.display = 'flex';
  });

  area?.addEventListener('dragover',  (e) => { e.preventDefault(); area.style.borderColor = 'var(--accent)'; });
  area?.addEventListener('dragleave', ()  => { area.style.borderColor = ''; });
  area?.addEventListener('drop', (e) => {
    e.preventDefault(); area.style.borderColor = '';
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      input.files = e.dataTransfer.files;
      input.dispatchEvent(new Event('change'));
    }
  });
}

setupUpload('ipal-svi-foto',  'ipal-svi-preview',  'ipal-svi-img',  'ipal-svi-remove',  'ipal-svi-upload-area',  null);
setupUpload('ac-foto-rusak',  'ac-rusak-preview',  'ac-rusak-img',  'ac-rusak-remove',  'ac-rusak-upload-area',  'err-ac-foto-rusak');
setupUpload('ac-foto-fix',    'ac-fix-preview',    'ac-fix-img',    'ac-fix-remove',    'ac-fix-upload-area',    'err-ac-foto-fix');

/* ── FORM VALIDATION ─────────────────────────────────────────── */
function validateField(el, errId, msg) {
  const errEl = $(errId);
  if (!el || !el.value.trim()) {
    if (errEl) errEl.textContent = msg;
    el?.classList.add('has-error');
    return false;
  }
  if (errEl) errEl.textContent = '';
  el?.classList.remove('has-error');
  return true;
}

function validateSelect(el, errId, msg) {
  const errEl = $(errId);
  if (!el || !el.value) {
    if (errEl) errEl.textContent = msg;
    el?.classList.add('has-error');
    return false;
  }
  if (errEl) errEl.textContent = '';
  el?.classList.remove('has-error');
  return true;
}

function validateFile(el, errId, msg) {
  const errEl = $(errId);
  if (!el || !el.files || !el.files.length) {
    if (errEl) errEl.textContent = msg;
    return false;
  }
  if (errEl) errEl.textContent = '';
  return true;
}

function validateRadio(name, errId, msg) {
  const errEl   = $(errId);
  const checked = document.querySelector(`input[name="${name}"]:checked`);
  if (!checked) {
    if (errEl) errEl.textContent = msg;
    return false;
  }
  if (errEl) errEl.textContent = '';
  return true;
}

function clearAllErrors(formId) {
  const form = $(formId);
  form?.querySelectorAll('.field-error').forEach(e => e.textContent = '');
  form?.querySelectorAll('.has-error').forEach(e => e.classList.remove('has-error'));
}

/* ── IPAL FORM SUBMIT ────────────────────────────────────────── */
$('form-ipal')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  let ok = true;

  ok &= validateField($('ipal-tanggal'),    'err-ipal-tanggal',   'Tanggal wajib diisi.');
  ok &= validateField($('ipal-waktu'),      'err-ipal-waktu',     'Waktu wajib diisi.');
  ok &= validateField($('ipal-inlet-flow'), 'err-ipal-inlet-flow','Nilai flowmeter inlet wajib diisi.');
  ok &= validateField($('ipal-inlet-debit'),'err-ipal-inlet-debit','Debit inlet wajib diisi.');
  ok &= validateField($('ipal-outlet-flow'),'err-ipal-outlet-flow','Nilai flowmeter outlet wajib diisi.');
  ok &= validateField($('ipal-outlet-debit'),'err-ipal-outlet-debit','Debit outlet wajib diisi.');
  ok &= validateField($('ipal-ras-flow'),   'err-ipal-ras-flow',  'Nilai flowmeter RAS wajib diisi.');
  ok &= validateField($('ipal-ras-debit'),  'err-ipal-ras-debit', 'Debit RAS wajib diisi.');
  ok &= validateField($('ipal-rec-flow'),   'err-ipal-rec-flow',  'Nilai flowmeter recycle wajib diisi.');
  ok &= validateField($('ipal-rec-debit'),  'err-ipal-rec-debit', 'Debit recycle wajib diisi.');
  ok &= validateField($('ipal-eq2-ph'),     'err-ipal-eq2-ph',    'pH Ekualisasi 2 wajib diisi.');
  ok &= validateField($('ipal-eq2-suhu'),   'err-ipal-eq2-suhu',  'Suhu Ekualisasi 2 wajib diisi.');
  ok &= validateField($('ipal-aer1-ph'),    'err-ipal-aer1-ph',   'pH Aerasi 1 wajib diisi.');
  ok &= validateField($('ipal-aer1-suhu'),  'err-ipal-aer1-suhu', 'Suhu Aerasi 1 wajib diisi.');
  ok &= validateField($('ipal-aer2-ph'),    'err-ipal-aer2-ph',   'pH Aerasi 2 wajib diisi.');
  ok &= validateField($('ipal-aer2-suhu'),  'err-ipal-aer2-suhu', 'Suhu Aerasi 2 wajib diisi.');
  ok &= validateField($('ipal-svi'),        'err-ipal-svi',       'Nilai SVI30 wajib diisi.');

  if (!ok) { scrollToFirstError(); return; }

  const submitBtn = $('ipal-submit-btn');
  setButtonLoading(submitBtn, true);

  const foto = $('ipal-svi-foto').files[0];
  let fotoB64 = '';
  if (foto) fotoB64 = await fileToBase64(foto);

  const payload = {
    formType: 'IPAL',
    namaTeknisi:  currentUser.nama,
    nikTeknisi:   currentUser.nik,
    tanggal:      $('ipal-tanggal').value,
    waktu:        $('ipal-waktu').value,
    timestamp:    getNowTimestamp(),
    inletFlow:    $('ipal-inlet-flow').value,
    inletDebit:   $('ipal-inlet-debit').value,
    outletFlow:   $('ipal-outlet-flow').value,
    outletDebit:  $('ipal-outlet-debit').value,
    rasFlow:      $('ipal-ras-flow').value,
    rasDebit:     $('ipal-ras-debit').value,
    recFlow:      $('ipal-rec-flow').value,
    recDebit:     $('ipal-rec-debit').value,
    eq2Ph:        $('ipal-eq2-ph').value,
    eq2Suhu:      $('ipal-eq2-suhu').value,
    aer1Ph:       $('ipal-aer1-ph').value,
    aer1Suhu:     $('ipal-aer1-suhu').value,
    aer2Ph:       $('ipal-aer2-ph').value,
    aer2Suhu:     $('ipal-aer2-suhu').value,
    svi30:        $('ipal-svi').value,
    fotoSvi:      fotoB64,
    namaFotoSvi:  foto ? foto.name : '',
  };

  try {
    await submitToGAS(payload);
    setButtonLoading(submitBtn, false);
    showNotification('success', 'Data Berhasil Dikirim!', 'Data monitoring IPAL telah tersimpan ke Google Spreadsheet.');
    addActivityLog('ipal', `Monitoring IPAL · ${$('ipal-tanggal').value}`, 'success');
    $('form-ipal').reset();
    setAutoTimestamps();
    const preview = $('ipal-svi-preview');
    const ph = document.querySelector('#ipal-svi-upload-area .upload-placeholder');
    if (preview) preview.style.display = 'none';
    if (ph) ph.style.display = 'flex';
    scrollToTop();
  } catch (err) {
    setButtonLoading(submitBtn, false);
    showNotification('error', 'Gagal Mengirim Data', err.message || 'Periksa koneksi internet atau konfigurasi Google Apps Script.');
    addActivityLog('ipal', 'Gagal kirim data', 'warning');
  }
});

/* ── AC FORM SUBMIT ──────────────────────────────────────────── */
$('form-ac')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  let ok = true;

  ok &= validateField($('ac-tanggal'),          'err-ac-tanggal',          'Tanggal wajib diisi.');
  ok &= validateField($('ac-waktu'),            'err-ac-waktu',            'Waktu wajib diisi.');
  ok &= validateSelect($('ac-unit'),            'err-ac-unit',             'Pilih unit AC.');
  ok &= validateSelect($('ac-gangguan'),        'err-ac-gangguan',         'Pilih jenis gangguan.');
  ok &= validateField($('ac-waktu-rusak'),      'err-ac-waktu-rusak',      'Waktu mulai kerusakan wajib diisi.');
  ok &= validateFile($('ac-foto-rusak'),        'err-ac-foto-rusak',       'Foto kerusakan wajib diunggah.');
  ok &= validateField($('ac-deskripsi-rusak'),  'err-ac-deskripsi-rusak',  'Deskripsi kerusakan wajib diisi.');
  ok &= validateSelect($('ac-tindakan'),        'err-ac-tindakan',         'Pilih tindakan perbaikan.');
  ok &= validateField($('ac-deskripsi-perbaikan'),'err-ac-deskripsi-perbaikan','Deskripsi perbaikan wajib diisi.');
  ok &= validateFile($('ac-foto-fix'),          'err-ac-foto-fix',         'Foto setelah perbaikan wajib diunggah.');
  ok &= validateRadio('ac-kambuh',              'err-ac-kambuh',           'Pilih apakah gangguan kembali terjadi.');

  if (!ok) { scrollToFirstError(); return; }

  const submitBtn = $('ac-submit-btn');
  setButtonLoading(submitBtn, true);

  const fotoRusakFile = $('ac-foto-rusak').files[0];
  const fotoFixFile   = $('ac-foto-fix').files[0];
  const [fotoRusakB64, fotoFixB64] = await Promise.all([fileToBase64(fotoRusakFile), fileToBase64(fotoFixFile)]);
  const kambuhVal = document.querySelector('input[name="ac-kambuh"]:checked')?.value || '';

  const payload = {
    formType:           'AC',
    namaTeknisi:        currentUser.nama,
    nikTeknisi:         currentUser.nik,
    tanggal:            $('ac-tanggal').value,
    waktu:              $('ac-waktu').value,
    timestamp:          getNowTimestamp(),
    unitAC:             $('ac-unit').value,
    jenisGangguan:      $('ac-gangguan').value,
    waktuMulaiRusak:    $('ac-waktu-rusak').value,
    fotoRusak:          fotoRusakB64 || '',
    namaFotoRusak:      fotoRusakFile ? fotoRusakFile.name : '',
    deskripsiRusak:     $('ac-deskripsi-rusak').value,
    tindakanPerbaikan:  $('ac-tindakan').value,
    deskripsiPerbaikan: $('ac-deskripsi-perbaikan').value,
    fotoFix:            fotoFixB64 || '',
    namaFotoFix:        fotoFixFile ? fotoFixFile.name : '',
    gangguanKambuh:     kambuhVal,
  };

  try {
    await submitToGAS(payload);
    setButtonLoading(submitBtn, false);
    const unit = $('ac-unit').value;
    showNotification('success', 'Laporan Berhasil Dikirim!', 'Laporan Maintenance AC telah tersimpan ke Google Spreadsheet.');
    addActivityLog('ac', `${unit} · ${$('ac-gangguan').value}`, kambuhVal === 'Ya' ? 'warning' : 'success');
    $('form-ac').reset();
    populateACDropdown();
    setAutoTimestamps();
    ['ac-rusak','ac-fix'].forEach(p => {
      const prev = $(`${p}-preview`);
      const ph   = document.querySelector(`#${p}-upload-area .upload-placeholder`);
      if (prev) prev.style.display = 'none';
      if (ph)   ph.style.display   = 'flex';
    });
    scrollToTop();
  } catch (err) {
    setButtonLoading(submitBtn, false);
    showNotification('error', 'Gagal Mengirim Laporan', err.message || 'Periksa koneksi internet atau konfigurasi Google Apps Script.');
    addActivityLog('ac', 'Gagal kirim laporan', 'warning');
  }
});

/* ── RESET BUTTONS ───────────────────────────────────────────── */
$('ipal-reset-btn')?.addEventListener('click', () => {
  if (!confirm('Reset semua data form IPAL?')) return;
  $('form-ipal').reset();
  setAutoTimestamps();
  clearAllErrors('form-ipal');
  const prev = $('ipal-svi-preview');
  const ph   = document.querySelector('#ipal-svi-upload-area .upload-placeholder');
  if (prev) prev.style.display = 'none';
  if (ph)   ph.style.display   = 'flex';
});

$('ac-reset-btn')?.addEventListener('click', () => {
  if (!confirm('Reset semua data form Maintenance AC?')) return;
  $('form-ac').reset();
  populateACDropdown();
  setAutoTimestamps();
  clearAllErrors('form-ac');
  ['ac-rusak','ac-fix'].forEach(p => {
    const prev = $(`${p}-preview`);
    const ph   = document.querySelector(`#${p}-upload-area .upload-placeholder`);
    if (prev) prev.style.display = 'none';
    if (ph)   ph.style.display   = 'flex';
  });
});

/* ── GAS SUBMIT ──────────────────────────────────────────────── */
async function submitToGAS(payload) {
  if (!GAS_URL || GAS_URL.includes('YOUR_DEPLOYMENT_ID')) {
    console.log('[DEMO MODE] Data yang akan dikirim:', payload);
    await delay(1200);
    return { status: 'ok' };
  }
  await fetch(GAS_URL, {
    method: 'POST', mode: 'no-cors',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return { status: 'ok' };
}

/* ── NOTIFICATION ────────────────────────────────────────────── */
let notifTimeout = null;

function showNotification(type, title, desc) {
  const notif        = $('notification');
  const iconSuccess  = $('notif-icon-success');
  const iconError    = $('notif-icon-error');
  $('notif-title').textContent = title;
  $('notif-desc').textContent  = desc;

  if (type === 'success') {
    notif.classList.remove('error');
    iconSuccess.style.display = 'block';
    iconError.style.display   = 'none';
  } else {
    notif.classList.add('error');
    iconSuccess.style.display = 'none';
    iconError.style.display   = 'block';
  }
  notif.classList.add('show');
  if (notifTimeout) clearTimeout(notifTimeout);
  notifTimeout = setTimeout(hideNotification, 5000);
}

function hideNotification() { $('notification')?.classList.remove('show'); }
$('notif-close')?.addEventListener('click', hideNotification);

/* ── UTILITY ─────────────────────────────────────────────────── */
function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

function setButtonLoading(btn, loading) {
  if (!btn) return;
  const text   = btn.querySelector('.btn-text');
  const loader = btn.querySelector('.btn-loader');
  btn.disabled = loading;
  if (text)   text.style.display   = loading ? 'none'         : 'inline';
  if (loader) loader.style.display = loading ? 'inline-flex'  : 'none';
}

function scrollToFirstError() {
  const first = document.querySelector('.has-error, .field-error:not(:empty)');
  first?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function scrollToTop() {
  $('main-content')?.scrollTo({ top: 0, behavior: 'smooth' });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    if (!file) { resolve(''); return; }
    const reader = new FileReader();
    reader.onload  = e => resolve(e.target.result.split(',')[1]);
    reader.onerror = () => reject(new Error('Gagal membaca file.'));
    reader.readAsDataURL(file);
  });
}

/* ── INIT ────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  showPage('page-login');
  console.log('%cBUMI v2.0 — Building Maintenance Integrated', 'color:#3B82F6;font-weight:700;font-size:14px;');
  console.log('%cDemo mode aktif. Ganti GAS_URL di script.js untuk koneksi ke Google Spreadsheet.', 'color:#64748B;font-size:11px;');
});
