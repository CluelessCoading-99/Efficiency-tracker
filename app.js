const $ = id => document.getElementById(id);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const THEMES = [
  { id: 'graphite-pro', name: 'Graphite Pro', note: 'Brushed gunmetal & silver weave', swatches: ['#10161f', '#38bdf8', '#e2e8f0'], metal: 'linear-gradient(90deg, #475569, #f1f5f9, #94a3b8)', metaColor: '#090e14' },
  { id: 'original', name: 'Petronas', note: 'Mercedes-AMG Petronas F1 · carbon weave, brushed silver & teal', swatches: ['#05080b', '#00d2be', '#cbd5e1'], metal: 'linear-gradient(90deg, #8b96a2, #e3e8ee, #00d2be)', metaColor: '#8a929a' },
  { id: 'ish', name: 'Basalt & Brass', note: 'Ish theme · Carved stone, brass rivets & arch filigree', swatches: ['#25262d', '#b77de0', '#38d6b9'], metal: 'linear-gradient(90deg, #6e5f44, #e8dec8, #a8936d)', metaColor: '#0d0a10' },
  { id: 'arctic-light', name: 'Arctic Light', note: 'Daylight sheet with crisp grid lines', swatches: ['#f8fafc', '#0284c7', '#64748b'], metal: 'linear-gradient(90deg, #94a3b8, #ffffff, #64748b)', metaColor: '#eef3f8' },
  { id: 'racing-green', name: 'Racing Green', note: 'Motorsport green weave & brass', swatches: ['#081c15', '#34d399', '#fde047'], metal: 'linear-gradient(90deg, #059669, #fde047, #ca8a04)', metaColor: '#05110d' },
  { id: 'industrial-slate', name: 'Industrial Slate', note: 'Machined pewter lines & amber', swatches: ['#141922', '#fbbf24', '#d4d4d8'], metal: 'linear-gradient(90deg, #71717a, #e4e4e7, #f59e0b)', metaColor: '#0c0f14' }
];

const THEME_STORAGE_KEY = 'workshop_tracker_theme_v1';
const BG_TEXTURE_STORAGE_KEY = 'workshop_tracker_bg_texture_v1';
const STORAGE_KEY = 'workshop_tracker_v1';

const TECHNICIANS = [
  { id: 'richard_harrison', name: 'Richard Harrison', match: 'richard harrison' },
  { id: 'adam_wells', name: 'Adam Wells', match: 'adam wells' },
  { id: 'ismaiil_edwards', name: "Isma'iil Edwards", match: "isma'iil edwards" },
  { id: 'tech_4', name: 'Technician 4 (Edit Name)', match: 'technician 4' }
];

const EV_SERVICE_ITEMS = ['Cabin / Pollen Filter', 'Brake Fluid Check', 'HV Battery & Coolant Check'];
const STD_SERVICE_ITEMS = ['Oil', 'Filter', 'Sump Plug'];

const AVAILABLE_CATEGORIES = {
  serviceA: { label: 'Service A', items: STD_SERVICE_ITEMS, evItems: EV_SERVICE_ITEMS },
  serviceB: { label: 'Service B', items: STD_SERVICE_ITEMS, evItems: EV_SERVICE_ITEMS },
  brakes: { label: 'Brake Fluid Change', items: ['N/S/F', 'O/S/F', 'N/S/R', 'O/S/R'] },
  plugs: { label: 'Spark Plugs', items: ['Plug', 'Coil'] },
  transmission: { label: 'Transmission Service', items: ['Oil', 'Filter', 'Plug & Transmission Bolts'] },
  differential: { label: 'Differential Service', items: ['Oil', 'Diff Plugs'] },
  coolant: { label: 'Coolant Change', items: ['Coolant Fluid', 'Bleed System'] },
  fuelFilter: { label: 'Fuel Filter Replacement', items: ['Filter Unit', 'Seals / Clips'] },
  airFilter: { label: 'Air Filter Replacement', items: ['Air Filter Element', 'Housing Clean'] }
};

const REPORT_BUCKETS = [
  { key: 'pdi', label: 'Sales', rule: 'Description contains "PDI", "UCI" or "UCC"', color: '#22d3ee' },
  { key: 'diagnosis', label: 'Diagnosis', rule: 'Description contains "Inv" or "Investigate"', color: '#f59e0b' },
  { key: 'service', label: 'Service', rule: 'Description or checklist contains "Service"', color: '#10b981' },
  { key: 'upsell', label: 'Upsell', rule: 'Other WIPs (e.g. approved follow-up work)', color: '#a78bfa' }
];

const BILLING_BUCKETS = [
  { key: 'retail', label: 'Retail', rule: 'Customer / retail pay (default)', color: '#34d399' },
  { key: 'warranty', label: 'Warranty / Ext / Used', rule: 'Warranty, extended or used vehicle', color: '#fb7185' }
];

let appData = { selectedTechId: TECHNICIANS[0].id, years: [2026], defaultDailyTarget: 8.0, monthSettings: {}, jobs: [], lastBackupDate: null, dismissedBackupDate: null };
try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
  if (saved && typeof saved === 'object') {
    appData = { ...appData, ...saved, years: Array.isArray(saved.years) && saved.years.length ? saved.years.map(Number) : [2026], monthSettings: saved.monthSettings || {}, jobs: Array.isArray(saved.jobs) ? saved.jobs : [] };
  }
} catch (e) {}

const getSavedThemeId = () => {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'executive-navy') return 'ish';
    if (THEMES.some(t => t.id === stored)) return stored;
  } catch (e) {}
  return 'ish';
};

const getSavedBgTextureEnabled = () => {
  try { return localStorage.getItem(BG_TEXTURE_STORAGE_KEY) !== 'false'; } catch (e) { return true; }
};

let currentThemeId = getSavedThemeId();
let bgTextureEnabled = getSavedBgTextureEnabled();

function applyBgTexture(enabled) {
  bgTextureEnabled = Boolean(enabled);
  document.body.classList.toggle('no-bg-texture', !bgTextureEnabled);
  if ($('bgTextureToggle')) $('bgTextureToggle').checked = bgTextureEnabled;
  try { localStorage.setItem(BG_TEXTURE_STORAGE_KEY, String(bgTextureEnabled)); } catch (e) {}
}

window.toggleBgTexture = enabled => {
  applyBgTexture(enabled);
  showToast(bgTextureEnabled ? 'Background texture enabled' : 'Background texture hidden', 'info', 1800);
};

function applyTheme(themeId, notify = false) {
  const normalizedId = themeId === 'executive-navy' ? 'ish' : themeId;
  const theme = THEMES.find(t => t.id === normalizedId) || THEMES[0];
  currentThemeId = theme.id;
  document.body.setAttribute('data-theme', theme.id);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', theme.metaColor);
  try { localStorage.setItem(THEME_STORAGE_KEY, theme.id); } catch (e) {}
  updateTechnicianLabels();
  renderThemeControl();
  if (notify) showToast(`Theme set to ${theme.name}`, 'success', 2000);
}

function renderThemeControl() {
  const sel = $('themeSelect');
  const preview = $('themeDropdownPreview');
  if (sel) sel.innerHTML = THEMES.map(theme => `<option value="${theme.id}" ${theme.id === currentThemeId ? 'selected' : ''}>${escapeHTML(theme.name)}</option>`).join('');
  if (preview) {
    const activeTheme = THEMES.find(t => t.id === currentThemeId) || THEMES[0];
    preview.innerHTML = `<div class="theme-preview-meta"><div class="theme-preview-sub">${escapeHTML(activeTheme.note)}</div></div><div class="theme-swatches" aria-hidden="true">${activeTheme.swatches.map(hex => `<span class="theme-swatch" style="background:${hex};"></span>`).join('')}<span class="theme-metal-strip" style="background:${activeTheme.metal};"></span></div>`;
  }
}

const selectedJobIds = new Set();
let currentRenderedJobs = [], pendingNextYear = null, lastSingleDelete = null, lastBatchDelete = null, activeView = 'tracker';

const escapeHTML = str => String(str ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const getActiveTechnician = () => TECHNICIANS.find(t => t.id === appData.selectedTechId) || TECHNICIANS[0];
const generateId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const getLocalDateISO = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const getHighestYear = () => Math.max(...(appData.years || [new Date().getFullYear()]).map(Number).filter(n => !Number.isNaN(n)));
const toggleModal = (id, show) => $(id).classList.toggle('hidden', !show);
const getSelectedPeriod = () => {
  const now = new Date();
  const year = parseInt($('yearSelect').value, 10) || now.getFullYear();
  const parsedMonth = parseInt($('monthSelect').value, 10);
  const month = Number.isNaN(parsedMonth) ? now.getMonth() : parsedMonth;
  return { year, month, monthName: MONTHS[month] || '' };
};
const ensureYearInAppData = yr => {
  const num = Number(yr);
  if (!appData.years.includes(num)) appData.years = Array.from(new Set([...appData.years.map(Number), num])).sort((a, b) => a - b);
};

function saveData() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(appData)); }
  catch (e) { showToast('Storage full or unavailable', 'error'); }
}

// ========== BILLING TYPE TOGGLE ==========
window.setBillingType = type => {
  const isWarranty = type === 'warranty';
  $('billingTypeInput').value = isWarranty ? 'warranty' : 'retail';
  $('btnBillingRetail').className = 'billing-pill-btn' + (!isWarranty ? ' active-retail' : '');
  $('btnBillingWarranty').className = 'billing-pill-btn' + (isWarranty ? ' active-warranty' : '');
};

const normalizeBillingType = job => (job?.billingType === 'warranty' ? 'warranty' : 'retail');

window.toggleJobBillingType = id => {
  const job = appData.jobs.find(j => String(j.id) === String(id));
  if (!job) return;
  const nextType = normalizeBillingType(job) === 'warranty' ? 'retail' : 'warranty';
  job.billingType = nextType;
  saveData();
  refreshUI();
  showToast(`WIP #${job.wip} set to ${nextType === 'warranty' ? 'Warranty / Ext / Used' : 'Retail'}`, 'success', 2200);
};

// ========== VIEW SWITCHER & TIME PERIOD REPORTS ==========
window.switchView = view => {
  activeView = view === 'report' ? 'report' : 'tracker';
  $('trackerView').classList.toggle('hidden', activeView !== 'tracker');
  $('reportView').classList.toggle('hidden', activeView !== 'report');
  $('tabTrackerBtn').classList.toggle('active', activeView === 'tracker');
  $('tabReportBtn').classList.toggle('active', activeView === 'report');
  if (activeView === 'report') renderMonthlyReport();
};

function getJobReportCategories(job) {
  const text = String(job?.desc || '').toLowerCase();
  const hasServiceChecklist = Boolean(job?.categories && (job.categories.serviceA || job.categories.serviceB));
  const matches = [];
  if (/\b(?:pdi|uci|ucc)\b/i.test(text)) matches.push('pdi');
  if (/\binv\b|\binvestigat/i.test(text)) matches.push('diagnosis');
  if (/\bservice\b/i.test(text) || hasServiceChecklist) matches.push('service');
  return matches.length ? matches : ['upsell'];
}

function renderPieSlices(svgEl, slices, totalValue, r = 44) {
  const circumference = 2 * Math.PI * r;
  if (!totalValue) {
    svgEl.innerHTML = `<circle cx="60" cy="60" r="${r}" fill="none" stroke="rgba(148, 163, 184, 0.22)" stroke-width="18"></circle>`;
    return;
  }
  let cumulativeFraction = 0;
  svgEl.innerHTML = slices.map(s => {
    if (!s.value) return '';
    const dashLen = (s.value / totalValue) * circumference;
    const dashOffset = -cumulativeFraction * circumference;
    cumulativeFraction += s.value / totalValue;
    return `<circle cx="60" cy="60" r="${r}" fill="none" stroke="${s.color}" stroke-width="18" stroke-dasharray="${dashLen.toFixed(2)} ${circumference.toFixed(2)}" stroke-dashoffset="${dashOffset.toFixed(2)}"></circle>`;
  }).join('');
}

function renderBreakdownSection({ svgId, legendId, bodyId, footId, buckets, stats, totalHits, totalReq, totalGiven }) {
  renderPieSlices($(svgId), buckets.map(b => ({ value: stats[b.key].count, color: b.color })), totalHits);
  $(legendId).innerHTML = buckets.map(b => {
    const count = stats[b.key].count;
    const pct = totalHits > 0 ? ((count / totalHits) * 100).toFixed(1) : '0.0';
    return `<div class="legend-card"><div class="legend-left"><span class="legend-swatch" style="background:${b.color};"></span><div><div class="legend-name">${escapeHTML(b.label)}</div><div class="legend-rule">${escapeHTML(b.rule)}</div></div></div><div class="legend-right tabular"><div class="legend-count">${count} WIP${count === 1 ? '' : 's'}</div><div class="legend-pct">${pct}%</div></div></div>`;
  }).join('');
  $(bodyId).innerHTML = buckets.map(b => {
    const s = stats[b.key];
    const pct = totalHits > 0 ? ((s.count / totalHits) * 100).toFixed(1) + '%' : '0.0%';
    return `<tr><td><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${b.color};margin-right:7px;"></span>${escapeHTML(b.label)}</td><td>${s.count}</td><td>${pct}</td><td>${s.reqHrs.toFixed(1)}h</td><td>${s.givenHrs.toFixed(1)}h</td></tr>`;
  }).join('');
  $(footId).innerHTML = `<tr><td>Total</td><td>${totalHits}</td><td>${totalHits > 0 ? '100.0%' : '0.0%'}</td><td>${totalReq.toFixed(1)}h</td><td>${totalGiven.toFixed(1)}h</td></tr>`;
}

function renderMonthlyReport() {
  const { year, month: m, monthName } = getSelectedPeriod();
  const { monthJobs, totalReq, totalGiven } = getMonthTotals(year, m);

  $('reportPeriodSummary').textContent = `${monthName} ${year} — Pie Summary`;
  $('reportHeading').textContent = `${monthName} ${year} WIP Breakdown`;
  $('reportTotalBadge').textContent = `${monthJobs.length} WIP${monthJobs.length === 1 ? '' : 's'}`;
  $('pieCenterTotal').textContent = String(monthJobs.length);

  const sectionStats = { pdi: { count: 0, reqHrs: 0, givenHrs: 0 }, diagnosis: { count: 0, reqHrs: 0, givenHrs: 0 }, service: { count: 0, reqHrs: 0, givenHrs: 0 }, upsell: { count: 0, reqHrs: 0, givenHrs: 0 } };
  let totalSliceHits = 0, totalSectionReq = 0, totalSectionGiven = 0;

  monthJobs.forEach(job => {
    const req = parseFloat(job.reqHrs) || 0;
    const given = (job.givenHrs !== null && job.givenHrs !== '') ? (parseFloat(job.givenHrs) || 0) : 0;
    getJobReportCategories(job).forEach(key => {
      sectionStats[key].count += 1; sectionStats[key].reqHrs += req; sectionStats[key].givenHrs += given;
      totalSliceHits += 1; totalSectionReq += req; totalSectionGiven += given;
    });
  });

  renderBreakdownSection({ svgId: 'wipPieSvg', legendId: 'reportLegend', bodyId: 'reportTableBody', footId: 'reportTableFoot', buckets: REPORT_BUCKETS, stats: sectionStats, totalHits: totalSliceHits, totalReq: totalSectionReq, totalGiven: totalSectionGiven });

  const combinedCount = monthJobs.filter(j => getJobReportCategories(j).length > 1).length;
  $('reportTotalsNote').textContent = `Distinct WIPs in ${monthName}: ${monthJobs.length} (${totalSliceHits} section match${totalSliceHits === 1 ? '' : 'es'}${combinedCount ? `, ${combinedCount} multi-category WIP${combinedCount === 1 ? '' : 's'}` : ''}) · Time period hours: ${totalReq.toFixed(1)}h req / ${totalGiven.toFixed(1)}h given.`;

  $('billingReportHeading').textContent = `Retail vs. Warranty / Ext / Used (${monthName})`;
  $('billingTotalBadge').textContent = `${monthJobs.length} WIP${monthJobs.length === 1 ? '' : 's'}`;
  $('billingPieCenterTotal').textContent = String(monthJobs.length);

  const billingStats = { retail: { count: 0, reqHrs: 0, givenHrs: 0 }, warranty: { count: 0, reqHrs: 0, givenHrs: 0 } };
  monthJobs.forEach(job => {
    const bKey = normalizeBillingType(job);
    const req = parseFloat(job.reqHrs) || 0;
    const given = (job.givenHrs !== null && job.givenHrs !== '') ? (parseFloat(job.givenHrs) || 0) : 0;
    billingStats[bKey].count += 1; billingStats[bKey].reqHrs += req; billingStats[bKey].givenHrs += given;
  });

  renderBreakdownSection({ svgId: 'billingPieSvg', legendId: 'billingLegend', bodyId: 'billingTableBody', footId: 'billingTableFoot', buckets: BILLING_BUCKETS, stats: billingStats, totalHits: monthJobs.length, totalReq, totalGiven });
}

window.printMonthlyReport = () => {
  const { year, month: m, monthName } = getSelectedPeriod();
  const { monthJobs, totalReq, totalGiven } = getMonthTotals(year, m);
  const retailCount = monthJobs.filter(j => normalizeBillingType(j) === 'retail').length;
  const warrantyCount = monthJobs.length - retailCount;

  $('printReportHeader').innerHTML = `<div class="print-sheet-title">Time Period Pie Chart Report — ${escapeHTML(monthName + ' ' + year)}</div><div class="print-sheet-meta">Technician: <strong>${escapeHTML(getActiveTechnician().name)}</strong> &bull; Printed: ${escapeHTML(getLocalDateISO())}</div><div class="print-sheet-totals"><span><strong>Distinct WIPs:</strong> ${monthJobs.length}</span><span><strong>Retail:</strong> ${retailCount}</span><span><strong>Warranty / Ext / Used:</strong> ${warrantyCount}</span><span><strong>Requested:</strong> ${totalReq.toFixed(1)}h</span><span><strong>Given:</strong> ${totalGiven.toFixed(1)}h</span></div>`;
  document.body.classList.add('print-report-mode');
  window.print();
};

// ========== UK BANK HOLIDAYS (England & Wales) ==========
function easterSunday(year) {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  return new Date(year, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1);
}

function getUKBankHolidays(year) {
  const subWeekend = (m, day) => { const d = new Date(year, m, day); if (d.getDay() === 0) d.setDate(day + 1); else if (d.getDay() === 6) d.setDate(day + 2); return d; };
  const shiftToMonday = (m, day, step) => { const d = new Date(year, m, day); while (d.getDay() !== 1) d.setDate(d.getDate() + step); return d; };
  const easter = easterSunday(year);
  const goodFriday = new Date(easter); goodFriday.setDate(easter.getDate() - 2);
  const easterMonday = new Date(easter); easterMonday.setDate(easter.getDate() + 1);
  const xmas = subWeekend(11, 25);
  let boxing = subWeekend(11, 26);
  if (boxing.getTime() === xmas.getTime()) { boxing = new Date(xmas); boxing.setDate(xmas.getDate() + 1); }
  return [subWeekend(0, 1), goodFriday, easterMonday, shiftToMonday(4, 1, 1), shiftToMonday(4, 31, -1), shiftToMonday(7, 31, -1), xmas, boxing].map(getLocalDateISO);
}

function countBankHolidaysInMonth(year, month) {
  return getUKBankHolidays(year).filter(iso => { const d = new Date(iso + 'T00:00:00'); return d.getFullYear() === year && d.getMonth() === month && d.getDay() !== 0 && d.getDay() !== 6; }).length;
}

// ========== TOASTS & MODALS ==========
function showToast(message, type = 'info', duration = 3200, actionLabel = null, actionFn = null) {
  const toast = document.createElement('div');
  toast.className = 'toast ' + type;
  const msgSpan = document.createElement('span');
  msgSpan.className = 'toast-message';
  msgSpan.textContent = message;
  toast.appendChild(msgSpan);
  if (actionLabel && actionFn) {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'toast-action'; btn.textContent = actionLabel;
    btn.onclick = () => { actionFn(); toast.remove(); };
    toast.appendChild(btn);
  }
  $('toastContainer').appendChild(toast);
  setTimeout(() => { toast.style.cssText = 'opacity:0;transform:translateY(8px);transition:all 0.25s ease'; setTimeout(() => toast.remove(), 260); }, duration);
}

function customConfirm(title, message) {
  return new Promise(resolve => {
    $('confirmTitle').textContent = title; $('confirmMessage').textContent = message;
    toggleModal('confirmModal', true);
    const cleanup = res => { toggleModal('confirmModal', false); $('confirmOkBtn').onclick = $('confirmCancelBtn').onclick = null; resolve(res); };
    $('confirmOkBtn').onclick = () => cleanup(true); $('confirmCancelBtn').onclick = () => cleanup(false);
  });
}

function customPrompt(title, message, defaultValue = '', multiline = false) {
  return new Promise(resolve => {
    $('promptTitle').textContent = title; $('promptMessage').textContent = message;
    const active = multiline ? $('promptTextarea') : $('promptInput');
    const inactive = multiline ? $('promptInput') : $('promptTextarea');
    inactive.classList.add('hidden'); active.classList.remove('hidden'); active.value = defaultValue;
    toggleModal('promptModal', true);
    setTimeout(() => active.focus(), 50);
    const cleanup = res => { toggleModal('promptModal', false); $('promptOkBtn').onclick = $('promptCancelBtn').onclick = active.onkeydown = null; resolve(res); };
    $('promptOkBtn').onclick = () => cleanup(active.value); $('promptCancelBtn').onclick = () => cleanup(null);
    active.onkeydown = e => { if (!multiline && e.key === 'Enter') cleanup(active.value); if (e.key === 'Escape') cleanup(null); };
  });
}

window.openSettingsModal = () => { renderThemeControl(); applyBgTexture(bgTextureEnabled); updateBackupStatusDisplay(); toggleModal('settingsModal', true); };
window.openCsvInfoSplash = () => { updateTechnicianLabels(); toggleModal('csvInfoSplash', true); };
window.closeAddYearSplash = () => { pendingNextYear = null; toggleModal('addYearSplash', false); };

document.querySelectorAll('.modal-backdrop').forEach(modal => {
  modal.addEventListener('click', e => { if (e.target === modal) { modal.classList.add('hidden'); if (modal.id === 'addYearSplash') pendingNextYear = null; } });
});

// ========== TECHNICIANS & BACKUPS ==========
function renderTechnicianOptions() {
  $('technicianSelect').innerHTML = TECHNICIANS.map(t => `<option value="${t.id}" ${t.id === appData.selectedTechId ? 'selected' : ''}>${escapeHTML(t.name)}</option>`).join('');
  updateTechnicianLabels();
}

function updateTechnicianLabels() {
  const tech = getActiveTechnician();
  $('activeTechBanner').textContent = `Technician: ${tech.name}`;
  $('csvTechHint').textContent = `Only imports rows matching ${tech.name} (5 columns: Technician, WIP, Date, Requested_Hrs, Given_Hrs).`;
  ['csvPreviewTech1', 'csvPreviewTech2', 'csvPreviewTech3'].forEach(id => { if ($(id)) $(id).textContent = tech.name; });
}

$('technicianSelect').addEventListener('change', () => { appData.selectedTechId = $('technicianSelect').value; saveData(); updateTechnicianLabels(); showToast('Technician switched to ' + getActiveTechnician().name, 'success'); });

function updateBackupStatusDisplay() { $('lastBackupStatus').textContent = appData.lastBackupDate ? 'Last JSON backup: ' + appData.lastBackupDate : 'Last JSON backup: Not backed up yet'; }

function checkTuesdayFridayBackupReminder() {
  const now = new Date(), day = now.getDay(), todayStr = getLocalDateISO(now);
  if ((day === 2 || day === 5) && appData.lastBackupDate !== todayStr && appData.dismissedBackupDate !== todayStr) {
    const dayName = day === 2 ? 'Tuesday' : 'Friday';
    $('backupReminderTitle').textContent = dayName + ' JSON Backup Reminder';
    $('backupReminderText').textContent = `It is ${dayName}! Save a quick JSON backup so your hours stay safe.`;
    $('backupReminderBanner').classList.remove('hidden');
  } else {
    $('backupReminderBanner').classList.add('hidden');
  }
}

window.dismissBackupBannerToday = () => { appData.dismissedBackupDate = getLocalDateISO(); saveData(); $('backupReminderBanner').classList.add('hidden'); };

window.performJsonBackup = () => {
  const todayStr = getLocalDateISO();
  appData.lastBackupDate = todayStr; saveData(); updateBackupStatusDisplay(); checkTuesdayFridayBackupReminder();
  downloadFile(JSON.stringify(appData, null, 2), `workshop_backup_${todayStr}.json`, 'application/json');
  showToast('JSON backup downloaded', 'success');
};

// ========== TIME PERIOD & YEAR NAVIGATION ==========
function updateAddYearButtonState() {
  const selectedYr = parseInt($('yearSelect').value, 10), highestYr = getHighestYear();
  const canAdd = selectedYr === highestYr && !appData.years.includes(highestYr + 1);
  $('addYearBtn').classList.toggle('locked', !canAdd);
  $('addYearBtn').title = canAdd ? `Add year ${highestYr + 1}` : `Switch to ${highestYr} to add next year`;
}

window.requestAddNextYear = () => {
  const selectedYr = parseInt($('yearSelect').value, 10), highestYr = getHighestYear();
  if (selectedYr !== highestYr) return showToast(`Switch to ${highestYr} first to add the next year`, 'warning');
  const nextYr = highestYr + 1;
  if (appData.years.includes(nextYr)) return;
  pendingNextYear = nextYr;
  $('addYearSplashTitle').textContent = `Add Year ${nextYr}?`;
  $('addYearSplashMessage').textContent = `Add ${nextYr} to your time period options?`;
  toggleModal('addYearSplash', true);
};

window.confirmAddNextYear = () => {
  const expected = getHighestYear() + 1;
  if (pendingNextYear === expected && !appData.years.includes(expected)) {
    ensureYearInAppData(expected); saveData(); renderYearOptions(expected); refreshUI();
    showToast(`Year ${expected} added`, 'success');
  }
  closeAddYearSplash();
};

window.shiftMonth = delta => {
  let y = parseInt($('yearSelect').value, 10), m = parseInt($('monthSelect').value, 10) + delta;
  if (m < 0) { m = 11; y--; }
  if (m > 11) { m = 0; y++; }
  const minYear = Math.min(...appData.years), maxYear = Math.max(...appData.years);
  if (y < minYear) return showToast(`Earliest configured year is ${minYear}`, 'warning');
  if (y > maxYear) return showToast(`Use + on ${maxYear} to add ${y}`, 'warning');
  $('monthSelect').value = String(m); $('yearSelect').value = String(y);
  selectedJobIds.clear(); refreshUI();
};

window.jumpToToday = () => {
  const now = new Date(), y = now.getFullYear(), m = now.getMonth();
  const wasNew = !appData.years.includes(y);
  ensureYearInAppData(y);
  if (wasNew) { saveData(); renderYearOptions(y); } else $('yearSelect').value = String(y);
  $('monthSelect').value = String(m);
  selectedJobIds.clear(); refreshUI(); showToast('Jumped to current time period', 'info');
};

function renderYearOptions(selectedYear) {
  const sel = $('yearSelect');
  sel.innerHTML = appData.years.map(yr => `<option value="${yr}" ${Number(yr) === Number(selectedYear) ? 'selected' : ''}>${yr}</option>`).join('');
  if (!sel.value && sel.options.length) sel.selectedIndex = sel.options.length - 1;
  updateAddYearButtonState();
}

// ========== DYNAMIC CHECKLIST FORM ==========
function renderCategorySelectorForm(savedSelections = {}) {
  $('categoryCheckboxesContainer').innerHTML = '';
  $('dynamicChecklistsContainer').innerHTML = '';

  Object.entries(AVAILABLE_CATEGORIES).forEach(([catKey, catData]) => {
    const isCatSelected = savedSelections[catKey] !== undefined;
    const catLabel = document.createElement('label');
    catLabel.className = 'checkbox-label';
    catLabel.innerHTML = `<input type="checkbox" name="mainCat" value="${catKey}" ${isCatSelected ? 'checked' : ''} onchange="handleCategoryToggle()" /><span>${escapeHTML(catData.label)}</span>`;
    $('categoryCheckboxesContainer').appendChild(catLabel);

    if (!isCatSelected) return;
    const subBox = document.createElement('div');
    subBox.className = 'sub-options-box';
    const savedItems = savedSelections[catKey] || {};
    const hasEvSupport = Array.isArray(catData.evItems);
    const isEv = hasEvSupport && Boolean(savedItems['isEV']);
    const activeItems = isEv ? catData.evItems : catData.items;

    const evToggleHTML = hasEvSupport ? `<div style="margin-bottom:8px;padding-bottom:8px;border-bottom:1px solid var(--border);"><label class="checkbox-label" style="font-weight:700;color:var(--cyan);"><input type="checkbox" id="evToggle_${catKey}" ${isEv ? 'checked' : ''} onchange="handleServiceEvToggle('${catKey}')" /><span>Electric Vehicle</span></label></div>` : '';
    const checkboxesHTML = activeItems.map(item => `<label class="checkbox-label"><input type="checkbox" name="sub_${catKey}" value="${escapeHTML(item)}" ${savedItems[item] ? 'checked' : ''} /><span>${escapeHTML(item)}</span></label>`).join('');
    const extraContent = catKey === 'brakes' ? `<div class="nested-section"><label class="checkbox-label" style="font-weight:600;color:var(--cyan);margin-bottom:6px;"><input type="checkbox" id="gwagonToggle" ${savedItems['isGWagon'] ? 'checked' : ''} onchange="handleGWagonToggle()" /><span>G Wagon Model</span></label><div id="gwagonDiffContainer" class="${savedItems['isGWagon'] ? '' : 'hidden'}" style="padding-left:12px;border-left:2px solid var(--cyan);"><span class="sub-options-title" style="font-size:0.72rem;margin-top:4px;">G Wagon Differential Locks</span><div class="checkbox-grid"><label class="checkbox-label"><input type="checkbox" name="sub_${catKey}" value="Diff Lock Front" ${savedItems['Diff Lock Front'] ? 'checked' : ''} /><span>Diff Lock Front</span></label><label class="checkbox-label"><input type="checkbox" name="sub_${catKey}" value="Diff Lock Rear" ${savedItems['Diff Lock Rear'] ? 'checked' : ''} /><span>Diff Lock Rear</span></label></div></div></div>` : '';

    subBox.innerHTML = `<span class="sub-options-title">${escapeHTML(catData.label)} Items</span>${evToggleHTML}<div class="checkbox-grid">${checkboxesHTML}</div>${extraContent}`;
    $('dynamicChecklistsContainer').appendChild(subBox);
  });
}

window.handleCategoryToggle = () => renderCategorySelectorForm(collectCurrentFormSelections());
window.handleServiceEvToggle = catKey => {
  const selections = collectCurrentFormSelections(), evCb = $(`evToggle_${catKey}`);
  if (selections[catKey] && evCb) { if (evCb.checked) selections[catKey]['isEV'] = true; else delete selections[catKey]['isEV']; }
  renderCategorySelectorForm(selections);
};
window.handleGWagonToggle = () => {
  const diff = $('gwagonDiffContainer'), toggle = $('gwagonToggle');
  if (diff && toggle) { diff.classList.toggle('hidden', !toggle.checked); if (!toggle.checked) diff.querySelectorAll('input[type="checkbox"]').forEach(cb => cb.checked = false); }
};

function collectCurrentFormSelections() {
  const selections = {};
  $('categoryCheckboxesContainer').querySelectorAll('input[name="mainCat"]:checked').forEach(cb => {
    const catKey = cb.value; selections[catKey] = {};
    $('dynamicChecklistsContainer').querySelectorAll(`input[name="sub_${catKey}"]:checked`).forEach(sub => selections[catKey][sub.value] = true);
    if (AVAILABLE_CATEGORIES[catKey]?.evItems && $(`evToggle_${catKey}`)?.checked) selections[catKey]['isEV'] = true;
    if (catKey === 'brakes' && $('gwagonToggle')?.checked) selections[catKey]['isGWagon'] = true;
  });
  return selections;
}

// ========== TELEMETRY & CALCULATIONS ==========
function getWeekdaysInMonth(year, month) {
  let count = 0; const days = new Date(year, month + 1, 0).getDate();
  for (let d = 1; d <= days; d++) { const dow = new Date(year, month, d).getDay(); if (dow !== 0 && dow !== 6) count++; }
  return count;
}

function getMonthConfig(year, month) {
  const key = `${year}-${month}`;
  if (!appData.monthSettings[key]) {
    const prev = appData.monthSettings[`${month === 0 ? year - 1 : year}-${month === 0 ? 11 : month - 1}`];
    appData.monthSettings[key] = { dailyTarget: prev ? prev.dailyTarget : (appData.defaultDailyTarget || 8.0), extraDays: 0, holidayDays: 0, sickDays: 0 };
  }
  return appData.monthSettings[key];
}

function getMonthTotals(year, month) {
  const config = getMonthConfig(year, month);
  const baseWeekdays = getWeekdaysInMonth(year, month);
  const bankHolidays = countBankHolidaysInMonth(year, month);
  const effectiveDays = Math.max(0, baseWeekdays + (parseFloat(config.extraDays) || 0) - (parseFloat(config.holidayDays) || 0) - bankHolidays);
  const targetHours = effectiveDays * (parseFloat(config.dailyTarget) || 8.0);
  const monthJobs = (appData.jobs || []).filter(job => {
    if (!job.date) return false;
    const d = new Date(job.date + 'T00:00:00');
    return !Number.isNaN(d.getTime()) && d.getFullYear() === year && d.getMonth() === month;
  });
  let totalReq = 0, totalGiven = 0;
  monthJobs.forEach(j => { totalReq += parseFloat(j.reqHrs) || 0; if (j.givenHrs !== null && j.givenHrs !== '') totalGiven += parseFloat(j.givenHrs) || 0; });
  return { totalReq, totalGiven, targetHours, baseWeekdays, effectiveDays, config, monthJobs, bankHolidays };
}

function refreshUI() {
  updateAddYearButtonState();
  const { year, month: m } = getSelectedPeriod();
  const { totalReq, totalGiven, targetHours, baseWeekdays, effectiveDays, config, monthJobs, bankHolidays } = getMonthTotals(year, m);
  const prev = getMonthTotals(m === 0 ? year - 1 : year, m === 0 ? 11 : m - 1);

  const reqPct = targetHours > 0 ? (totalReq / targetHours) * 100 : 0;
  const givenPct = targetHours > 0 ? (totalGiven / targetHours) * 100 : 0;
  const convPct = totalReq > 0 ? (totalGiven / totalReq) * 100 : 0;
  const remaining = Math.max(0, targetHours - totalGiven);

  const formatDelta = (curr, prevVal) => {
    if (prevVal === 0 && curr === 0) return { text: '—', cls: 'flat' };
    const diff = curr - prevVal;
    if (Math.abs(diff) < 0.15) return { text: '≈ same as last period', cls: 'flat' };
    return { text: `${diff > 0 ? '+' : ''}${diff.toFixed(1)}% vs last period`, cls: diff > 0 ? 'up' : 'down' };
  };

  const reqDelta = formatDelta(reqPct, prev.targetHours > 0 ? (prev.totalReq / prev.targetHours) * 100 : 0);
  const givenDelta = formatDelta(givenPct, prev.targetHours > 0 ? (prev.totalGiven / prev.targetHours) * 100 : 0);

  const reqWidth = Math.min(100, Math.max(0, reqPct));
  const givenWidth = Math.min(100, Math.max(0, givenPct));

  $('reqPercent').textContent = reqPct.toFixed(1) + '%'; $('reqDelta').textContent = reqDelta.text; $('reqDelta').className = 'kpi-delta tabular ' + reqDelta.cls;
  $('reqBar').style.width = reqWidth + '%'; $('reqSubtext').textContent = `${totalReq.toFixed(1)} / ${targetHours.toFixed(1)} hrs`;
  if ($('reqMarker')) $('reqMarker').style.left = reqWidth + '%';

  $('givenPercent').textContent = givenPct.toFixed(1) + '%'; $('givenDelta').textContent = givenDelta.text; $('givenDelta').className = 'kpi-delta tabular ' + givenDelta.cls;
  $('givenBar').style.width = givenWidth + '%'; $('givenSubtext').textContent = `${totalGiven.toFixed(1)} / ${targetHours.toFixed(1)} hrs`;
  if ($('givenMarker')) $('givenMarker').style.left = givenWidth + '%';

  if ($('chartTargetLabel')) $('chartTargetLabel').textContent = `Target: ${targetHours.toFixed(1)}h`;
  $('conversionBadge').textContent = `Conv: ${convPct.toFixed(0)}%`;
  $('baseDaysDisplay').textContent = baseWeekdays + 'd';
  $('netDaysSub').textContent = effectiveDays !== baseWeekdays ? `${effectiveDays}d net` : 'All working';
  $('adjTargetDisplay').textContent = targetHours.toFixed(1) + 'h';
  $('remainingHrsDisplay').textContent = remaining.toFixed(1) + 'h';
  $('remainingCell').classList.toggle('complete', remaining <= 0 && targetHours > 0);

  const noteEl = $('bankHolidayNote');
  if (bankHolidays > 0) { noteEl.textContent = `${bankHolidays} UK Bank Holiday${bankHolidays > 1 ? 's' : ''} deducted (${baseWeekdays} weekdays → ${effectiveDays} net working days)`; noteEl.classList.remove('hidden'); }
  else noteEl.classList.add('hidden');

  $('dailyTargetInput').value = config.dailyTarget; $('extraDaysInput').value = config.extraDays; $('holidayDaysInput').value = config.holidayDays; $('sickDaysInput').value = config.sickDays;

  renderJobList(monthJobs, year, m);
  if (activeView === 'report') renderMonthlyReport();
}

// ========== VEHICLE HISTORY & JOB LIST ==========
function getPriorVehicleVisits(job) {
  const reg = (job?.reg || '').trim().toUpperCase();
  if (!reg || reg === 'UNKNOWN') return [];
  return (appData.jobs || []).filter(j => String(j.id) !== String(job.id) && (j.reg || '').trim().toUpperCase() === reg).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}

function buildPrintVehicleHistoryHTML(job) {
  const reg = (job?.reg || '').trim().toUpperCase();
  if (!reg || reg === 'UNKNOWN') return `<div class="print-vehicle-history"><div class="print-vh-empty">No registration recorded for vehicle history lookup.</div></div>`;
  const prior = getPriorVehicleVisits(job);
  if (!prior.length) return `<div class="print-vehicle-history"><div class="print-vh-title">Previous Visits for ${escapeHTML(reg)}</div><div class="print-vh-empty">No earlier logged visits found for this vehicle.</div></div>`;
  const rows = prior.map(v => {
    const req = (parseFloat(v.reqHrs) || 0).toFixed(1) + 'h';
    const given = (v.givenHrs === null || v.givenHrs === '') ? 'Pending' : (parseFloat(v.givenHrs) || 0).toFixed(1) + 'h';
    const typeLabel = normalizeBillingType(v) === 'warranty' ? 'Warranty (W)' : 'Retail';
    const noteSuffix = v.comment?.trim() ? ` — Note: ${v.comment.trim()}` : '';
    return `<tr><td>${escapeHTML(v.date || '')}</td><td>#${escapeHTML(v.wip || '')}</td><td>${escapeHTML(typeLabel)}</td><td>${escapeHTML((v.desc || '') + noteSuffix)}</td><td>${escapeHTML(req)}</td><td>${escapeHTML(given)}</td></tr>`;
  }).join('');
  return `<div class="print-vehicle-history"><div class="print-vh-title">Previous Visits for ${escapeHTML(reg)} (${prior.length} earlier job${prior.length === 1 ? '' : 's'})</div><table class="print-vh-table tabular"><thead><tr><th>Date</th><th>WIP #</th><th>Type</th><th>Description</th><th>Req</th><th>Given</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function renderJobList(monthJobs, selectedYear, selectedMonth) {
  const filter = $('filterSelect').value, sort = $('sortSelect').value;
  const rawQuery = $('searchInput').value.trim().toLowerCase(), compactQuery = rawQuery.replace(/\s+/g, ''), isSearching = compactQuery.length > 0;
  $('clearSearchBtn').classList.toggle('hidden', !isSearching);

  const todayStr = getLocalDateISO();
  const filtered = (isSearching ? (appData.jobs || []) : monthJobs).filter(job => {
    const isPending = job.givenHrs === null || job.givenHrs === '';
    const diff = Math.abs((parseFloat(job.reqHrs) || 0) - (parseFloat(job.givenHrs) || 0));
    if (!isSearching) {
      if (filter === 'today' && job.date !== todayStr) return false;
      if (filter === 'pending' && !isPending) return false;
      if (filter === 'flagged' && (isPending || diff <= 0.20)) return false;
      return true;
    }
    return (job.wip || '').toLowerCase().replace(/\s+/g, '').includes(compactQuery) ||
           (job.reg || '').toLowerCase().replace(/\s+/g, '').includes(compactQuery) ||
           (job.desc || '').toLowerCase().includes(rawQuery) ||
           (job.comment || '').toLowerCase().includes(rawQuery);
  });

  filtered.sort((a, b) => {
    if (sort === 'date-desc') return (b.date || '').localeCompare(a.date || '');
    if (sort === 'date-asc') return (a.date || '').localeCompare(b.date || '');
    if (sort === 'wip') return String(a.wip).localeCompare(String(b.wip), undefined, { numeric: true });
    if (sort === 'reg') return String(a.reg || '').localeCompare(String(b.reg || ''));
    if (sort === 'diff-desc') return Math.abs((parseFloat(b.givenHrs) || 0) - (parseFloat(b.reqHrs) || 0)) - Math.abs((parseFloat(a.givenHrs) || 0) - (parseFloat(a.reqHrs) || 0));
    return 0;
  });

  currentRenderedJobs = filtered;

  // Today's hours pill (only when the "Today" filter is active and not searching)
  // The pill lives in the spare cell of the checklist grid on the Log New Job form
  let pill = $('todayHoursPill');
  const pillHost = $('categoryCheckboxesContainer');
  if (!pill) { pill = document.createElement('div'); pill.id = 'todayHoursPill'; pill.className = 'today-hours-pill tabular hidden'; }
  if (pill.parentNode !== pillHost) pillHost.appendChild(pill);   // re-attach if the checklist grid was rebuilt
  if (pill) {
    const showPill = filter === 'today' && !isSearching;
    pill.classList.toggle('hidden', !showPill);
    if (showPill) {
      const now = new Date(), cfg = getMonthConfig(now.getFullYear(), now.getMonth());
      const dayTarget = parseFloat(cfg.dailyTarget) || 8.0;
      const dayReq = filtered.reduce((t, j) => t + (parseFloat(j.reqHrs) || 0), 0);
      const dayGiven = filtered.reduce((t, j) => t + (parseFloat(j.givenHrs) || 0), 0);
      const pct = Math.max(0, Math.min(100, dayTarget > 0 ? (dayReq / dayTarget) * 100 : 0));
      pill.style.setProperty('--pct', pct.toFixed(1) + '%');
      pill.classList.toggle('is-full', dayReq >= dayTarget && dayTarget > 0);
      pill.innerHTML = `<span class="thp-label">Today</span><span class="thp-main">${dayReq.toFixed(1)} / ${dayTarget.toFixed(1)}h</span><span class="thp-sub">${dayGiven.toFixed(1)}h given</span>`;
      pill.title = `Requested ${dayReq.toFixed(2)}h of ${dayTarget.toFixed(1)}h daily target · Given ${dayGiven.toFixed(2)}h`;
    }
  }
  $('searchScopeNote').classList.toggle('hidden', !isSearching);
  if (isSearching) $('searchScopeText').textContent = `Showing ${filtered.length} match(es) across all logged entries`;

  const visibleIds = new Set(filtered.map(j => String(j.id)));
  Array.from(selectedJobIds).forEach(id => { if (!visibleIds.has(String(id))) selectedJobIds.delete(id); });

  const listEl = $('jobList');
  if (!filtered.length) { listEl.innerHTML = '<div class="empty-state"><strong>No jobs found</strong>Try changing the filter or search.</div>'; updateBatchBar(); return; }

  listEl.innerHTML = filtered.map(job => {
    const idStr = String(job.id), safeId = escapeHTML(idStr);
    const isPending = job.givenHrs === null || job.givenHrs === '';
    const req = parseFloat(job.reqHrs) || 0, given = isPending ? 0 : parseFloat(job.givenHrs) || 0;
    const signed = given - req, abs = Math.abs(signed);

    let flagClass = 'flag-green', flagBadge = '<span class="flag-badge badge-green">Close ≤0.2h</span>';
    if (isPending) { flagClass = 'pending'; flagBadge = '<span class="flag-badge badge-amber">Pending</span>'; }
    else if (abs === 0) flagBadge = '<span class="flag-badge badge-green">Exact Match</span>';
    else if (signed > 0) { flagClass = abs > 0.50 ? 'flag-blue' : 'flag-blue-soft'; flagBadge = `<span class="flag-badge badge-${abs > 0.50 ? 'blue' : 'blue-soft'}">Over +${abs.toFixed(2)}h</span>`; }
    else if (abs > 0.50) { flagClass = 'flag-red'; flagBadge = `<span class="flag-badge badge-red">Under -${abs.toFixed(2)}h</span>`; }
    else if (abs > 0.20) { flagClass = 'flag-amber'; flagBadge = `<span class="flag-badge badge-amber">Under -${abs.toFixed(2)}h</span>`; }

    const isWarranty = normalizeBillingType(job) === 'warranty';
    const billingToggleBtn = isWarranty
      ? `<button type="button" class="billing-card-btn warranty" onclick="toggleJobBillingType('${safeId}')" title="Click to switch to Retail">🛡️ Warranty / Ext / Used</button>`
      : `<button type="button" class="billing-card-btn retail" onclick="toggleJobBillingType('${safeId}')" title="Click to switch to Warranty / Ext / Used">💷 Retail</button>`;

    const tags = job.categories ? Object.entries(job.categories).map(([catKey, itemsObj]) => {
      const catName = AVAILABLE_CATEGORIES[catKey]?.label || catKey;
      const checkedItems = Object.entries(itemsObj).filter(([name, checked]) => checked && name !== 'isGWagon' && name !== 'isEV').map(([name]) => name);
      const evTag = itemsObj['isEV'] ? ' [EV]' : '';
      const gwagonTag = (catKey === 'brakes' && itemsObj['isGWagon']) ? ' [G Wagon]' : '';
      return `<span class="tag">✓ ${escapeHTML(catName + evTag + gwagonTag + (checkedItems.length ? `: ${checkedItems.join(', ')}` : ''))}</span>`;
    }).join('') : '';

    const jd = new Date((job.date || '') + 'T00:00:00');
    const outsidePeriod = isSearching && !Number.isNaN(jd.getTime()) && (jd.getFullYear() !== selectedYear || jd.getMonth() !== selectedMonth);
    const isSelected = selectedJobIds.has(idStr);

    return `
      <div class="job-item ${flagClass}${isSelected ? ' is-selected-for-print' : ''}" data-job-id="${safeId}">
        <div class="job-top">
          <div class="job-title-group">
            <input type="checkbox" class="job-checkbox" value="${safeId}" ${isSelected ? 'checked' : ''} onchange="toggleJobSelection('${safeId}', this)" />
            <span class="wip-pill tabular" onclick="editJobComment('${safeId}')" title="Add/edit comment">WIP #${escapeHTML(job.wip)}${isWarranty ? ' <span class="wip-warranty-tag">(W)</span>' : ''}</span>
            <a class="reg-link" onclick="showVehicleHistory('${escapeHTML((job.reg || '').replace(/'/g, "\\'"))}')" title="View vehicle history">${escapeHTML(job.reg || '')}</a>
            ${billingToggleBtn}${flagBadge}${outsidePeriod ? ' <span class="flag-badge badge-blue-soft" style="font-size:0.64rem;">Other Time Period</span>' : ''}
          </div>
          <span style="font-size:0.78rem;color:var(--muted);white-space:nowrap;">${escapeHTML(job.date)}</span>
        </div>
        <div class="job-desc">${escapeHTML(job.desc || '')}</div>
        ${job.comment?.trim() ? `<div class="speech-bubble" onclick="editJobComment('${safeId}')" title="Edit comment">💬 ${escapeHTML(job.comment)}</div>` : ''}
        ${tags ? `<div class="job-checklist-tags">${tags}</div>` : ''}
        <div class="job-metrics tabular">
          <div>Shouted / Called: <strong>${req.toFixed(1)}h</strong> · Paid / Given: ${isPending ? '<span style="color:var(--amber)">Pending</span>' : `<strong style="color:var(--emerald-bright)">${given.toFixed(1)}h</strong>`}</div>
          <div class="job-actions">
            ${isPending ? `<button type="button" class="btn-quick-given" onclick="quickSetGiven('${safeId}')">Set Given</button>` : ''}
            <button type="button" onclick="duplicateJob('${safeId}')" class="btn-secondary" title="Load as template for a new job">Copy</button>
            <button type="button" onclick="editJob('${safeId}')" class="btn-secondary">Edit</button>
            <button type="button" onclick="deleteJob('${safeId}')" class="btn-del">Del</button>
          </div>
        </div>
        ${buildPrintVehicleHistoryHTML(job)}
      </div>`;
  }).join('');

  updateBatchBar();
}

window.clearSearchAndReset = () => { $('searchInput').value = ''; refreshUI(); };
let _searchTimer;
$('searchInput').addEventListener('input', () => { clearTimeout(_searchTimer); _searchTimer = setTimeout(refreshUI, 100); });
$('clearSearchBtn').addEventListener('click', clearSearchAndReset);
['sortSelect', 'yearSelect', 'monthSelect', 'filterSelect'].forEach(id => $(id).addEventListener('change', () => { selectedJobIds.clear(); refreshUI(); }));

window.toggleJobSelection = (id, checkbox) => {
  const idStr = String(id);
  checkbox.checked ? selectedJobIds.add(idStr) : selectedJobIds.delete(idStr);
  checkbox.closest('.job-item')?.classList.toggle('is-selected-for-print', checkbox.checked);
  updateBatchBar();
};

function updateBatchBar() {
  const count = selectedJobIds.size;
  $('batchActionsBar').classList.toggle('hidden', count === 0);
  if (count > 0) $('selectedCountText').textContent = `${count} job(s) selected`;
  else $('printHistoryCheckbox').checked = false;
  $('headerPrintBtn').textContent = count > 0 ? `🖨️ Print Selected (${count})` : '🖨️ Print List';
}

window.selectAllVisibleJobs = () => {
  const checkboxes = Array.from(document.querySelectorAll('.job-checkbox'));
  if (!checkboxes.length) return;
  const selectAll = !checkboxes.every(cb => cb.checked);
  checkboxes.forEach(cb => {
    cb.checked = selectAll;
    selectAll ? selectedJobIds.add(String(cb.value)) : selectedJobIds.delete(String(cb.value));
    cb.closest('.job-item')?.classList.toggle('is-selected-for-print', selectAll);
  });
  updateBatchBar();
};

window.clearSelectedJobs = () => {
  if (!selectedJobIds.size) return;
  selectedJobIds.clear(); $('printHistoryCheckbox').checked = false;
  document.querySelectorAll('.job-checkbox').forEach(cb => cb.checked = false);
  document.querySelectorAll('.job-item.is-selected-for-print').forEach(card => card.classList.remove('is-selected-for-print'));
  updateBatchBar();
};

window.printJobs = () => {
  const hasSelection = selectedJobIds.size > 0;
  const jobsToPrint = hasSelection ? currentRenderedJobs.filter(j => selectedJobIds.has(String(j.id))) : currentRenderedJobs;
  if (!jobsToPrint.length) return showToast('No jobs visible to print', 'warning');

  let totalShouted = 0, totalPaid = 0, pendingCount = 0;
  jobsToPrint.forEach(j => { totalShouted += parseFloat(j.reqHrs) || 0; if (j.givenHrs === null || j.givenHrs === '') pendingCount++; else totalPaid += parseFloat(j.givenHrs) || 0; });

  const netDiff = totalPaid - totalShouted;
  const { year, monthName } = getSelectedPeriod();
  const includeHistory = hasSelection && $('printHistoryCheckbox').checked;
  const filterLabel = hasSelection ? `Selected Jobs (${jobsToPrint.length})${includeHistory ? ' + Vehicle History' : ''}` : `${$('filterSelect').options[$('filterSelect').selectedIndex]?.textContent || 'Job List'} (${jobsToPrint.length} jobs)`;

  $('printSheetHeader').innerHTML = `<div class="print-sheet-title">Workshop Job Sheet — ${escapeHTML(filterLabel)}</div><div class="print-sheet-meta">Technician: <strong>${escapeHTML(getActiveTechnician().name)}</strong> &bull; Time Period: <strong>${escapeHTML(monthName + ' ' + year)}</strong> &bull; Printed: ${escapeHTML(getLocalDateISO())}</div><div class="print-sheet-totals"><span><strong>Total Shouted:</strong> ${totalShouted.toFixed(1)}h</span><span><strong>Total Paid:</strong> ${totalPaid.toFixed(1)}h</span><span><strong>Net Variance:</strong> ${netDiff > 0 ? '+' : ''}${netDiff.toFixed(2)}h</span>${pendingCount > 0 ? `<span><strong>Pending:</strong> ${pendingCount}</span>` : ''}</div>`;
  document.body.classList.remove('print-report-mode');
  document.body.classList.toggle('print-selected-only', hasSelection);
  document.body.classList.toggle('print-include-history', includeHistory);
  window.print();
};

window.addEventListener('afterprint', () => document.body.classList.remove('print-selected-only', 'print-report-mode', 'print-include-history'));

window.deleteSelectedJobs = async () => {
  if (!selectedJobIds.size || !await customConfirm('Delete jobs?', `Delete ${selectedJobIds.size} selected job(s)?`)) return;
  lastBatchDelete = appData.jobs.filter(j => selectedJobIds.has(String(j.id)));
  appData.jobs = appData.jobs.filter(j => !selectedJobIds.has(String(j.id)));
  selectedJobIds.clear(); saveData(); refreshUI();
  showToast(`${lastBatchDelete.length} job(s) deleted`, 'warning', 5500, 'Undo', () => {
    if (lastBatchDelete) { appData.jobs.push(...lastBatchDelete); lastBatchDelete = null; saveData(); refreshUI(); showToast('Jobs restored', 'success'); }
  });
};

window.editJobComment = async id => {
  const job = appData.jobs.find(j => String(j.id) === String(id));
  if (!job) return;
  const newComment = await customPrompt(`Comment for WIP #${job.wip}`, 'Enter or edit notes:', job.comment || '', true);
  if (newComment !== null) { job.comment = newComment.replace(/\r\n/g, '\n').trim(); saveData(); refreshUI(); showToast('Comment saved', 'success'); }
};

window.quickSetGiven = async id => {
  const job = appData.jobs.find(j => String(j.id) === String(id));
  if (!job) return;
  const val = await customPrompt('Set Given Hours', `WIP #${job.wip} — Requested: ${job.reqHrs}h`, String(job.reqHrs || ''), false);
  if (val === null) return;
  const num = parseFloat(val);
  if (isNaN(num) || num < 0) return showToast('Invalid hours value', 'error');
  job.givenHrs = num; saveData(); refreshUI(); showToast('Given hours updated', 'success');
};

window.showVehicleHistory = reg => {
  if (!reg) return;
  const jobs = (appData.jobs || []).filter(j => (j.reg || '').toUpperCase() === reg.toUpperCase()).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  $('historyTitle').textContent = 'History — ' + reg.toUpperCase();
  $('historyContent').innerHTML = !jobs.length
    ? '<p class="hint">No previous jobs found for this registration.</p>'
    : jobs.map(j => {
        const given = (j.givenHrs === null || j.givenHrs === '') ? 'Pending' : parseFloat(j.givenHrs).toFixed(1) + 'h';
        const bLabel = normalizeBillingType(j) === 'warranty' ? 'Warranty / Ext / Used (W)' : 'Retail';
        return `<div class="history-item"><strong>${escapeHTML(j.date)}</strong> · WIP #${escapeHTML(j.wip)} · ${escapeHTML(bLabel)}<br>${escapeHTML(j.desc || '')}<br>Shouted: ${parseFloat(j.reqHrs).toFixed(1)}h · Paid: ${given}</div>`;
      }).join('');
  toggleModal('historyModal', true);
};

function populateJobForm(job, isDuplicate = false) {
  switchView('tracker');
  $('editJobId').value = isDuplicate ? '' : String(job.id);
  $('jobDate').value = isDuplicate ? getLocalDateISO() : job.date;
  $('wipInput').value = job.wip; $('regInput').value = job.reg;
  setBillingType(normalizeBillingType(job)); renderCategorySelectorForm(job.categories || {});
  $('descInput').value = job.desc; $('reqHrsInput').value = job.reqHrs;
  $('givenHrsInput').value = isDuplicate ? '' : (job.givenHrs !== null ? job.givenHrs : '');
  $('formTitle').textContent = isDuplicate ? `Duplicating WIP #${job.wip} (new entry)` : `Editing WIP #${job.wip}`;
  $('cancelEditBtn').classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

window.duplicateJob = id => { const job = appData.jobs.find(j => String(j.id) === String(id)); if (job) { populateJobForm(job, true); showToast(`Loaded WIP #${job.wip} into form`, 'info'); } };
window.editJob = id => { const job = appData.jobs.find(j => String(j.id) === String(id)); if (job) populateJobForm(job, false); };

window.deleteJob = id => {
  const idx = appData.jobs.findIndex(j => String(j.id) === String(id));
  if (idx === -1) return;
  const job = appData.jobs[idx];
  lastSingleDelete = { job: JSON.parse(JSON.stringify(job)), index: idx };
  appData.jobs.splice(idx, 1); selectedJobIds.delete(String(id)); saveData(); refreshUI();
  showToast(`WIP #${job.wip} deleted`, 'warning', 6000, 'Undo', () => {
    if (lastSingleDelete) { appData.jobs.splice(Math.min(lastSingleDelete.index, appData.jobs.length), 0, lastSingleDelete.job); lastSingleDelete = null; saveData(); refreshUI(); showToast('Job restored', 'success'); }
  });
};

function resetForm() {
  $('editJobId').value = $('wipInput').value = $('regInput').value = $('descInput').value = $('reqHrsInput').value = $('givenHrsInput').value = '';
  setBillingType('retail'); renderCategorySelectorForm({});
  $('formTitle').textContent = 'Log New Job'; $('cancelEditBtn').classList.add('hidden');
}

$('cancelEditBtn').addEventListener('click', resetForm);
// Registration box: force capitals as you type (keeps the cursor where it was)
$('regInput').addEventListener('input', e => {
  const el = e.target, start = el.selectionStart, end = el.selectionEnd, up = el.value.toUpperCase();
  if (el.value !== up) { el.value = up; try { el.setSelectionRange(start, end); } catch (_) {} }
});

$('saveSettingsBtn').addEventListener('click', () => {
  const { year, month: m } = getSelectedPeriod();
  const config = getMonthConfig(year, m);
  config.dailyTarget = parseFloat($('dailyTargetInput').value) || 8.0;
  config.extraDays = parseFloat($('extraDaysInput').value) || 0;
  config.holidayDays = parseFloat($('holidayDaysInput').value) || 0;
  config.sickDays = parseFloat($('sickDaysInput').value) || 0;
  saveData(); refreshUI(); showToast('Time period target settings updated', 'success');
});

$('jobForm').addEventListener('submit', async e => {
  e.preventDefault();
  const isEdit = Boolean($('editJobId').value), id = String($('editJobId').value || generateId()), wip = $('wipInput').value.trim();
  if (!isEdit) {
    const dup = appData.jobs.find(j => String(j.wip).trim() === wip);
    if (dup && !await customConfirm('Duplicate WIP?', `WIP #${wip} is already logged (dated ${dup.date}). Log additional hours under this WIP anyway? Both entries' hours will count toward totals.`)) return;
  }
  const existingIdx = appData.jobs.findIndex(j => String(j.id) === id), givenVal = $('givenHrsInput').value.trim();
  const jobRecord = {
    id, date: $('jobDate').value, wip, reg: $('regInput').value.trim().toUpperCase(),
    billingType: normalizeBillingType({ billingType: $('billingTypeInput').value }),
    categories: collectCurrentFormSelections(), desc: $('descInput').value.trim(),
    reqHrs: parseFloat($('reqHrsInput').value), givenHrs: givenVal === '' ? null : parseFloat(givenVal),
    comment: existingIdx > -1 ? (appData.jobs[existingIdx].comment || '') : ''
  };
  if (existingIdx > -1) appData.jobs[existingIdx] = jobRecord; else appData.jobs.push(jobRecord);

  const jobDateObj = new Date(jobRecord.date + 'T00:00:00');
  if (!Number.isNaN(jobDateObj.getTime())) {
    const jy = jobDateObj.getFullYear(), jm = jobDateObj.getMonth(), wasNew = !appData.years.includes(jy);
    ensureYearInAppData(jy);
    if (wasNew) renderYearOptions(jy); else $('yearSelect').value = String(jy);
    $('monthSelect').value = String(jm);
  }
  saveData(); resetForm(); refreshUI();
  showToast(isEdit ? 'Job entry updated' : 'Job entry logged', 'success');
});

// ========== CSV & JSON IMPORT/EXPORT ==========
function parseCSVLine(line) {
  const result = []; let current = '', inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') { if (inQuotes && line[i + 1] === '"') { current += '"'; i++; } else inQuotes = !inQuotes; }
    else if (ch === ',' && !inQuotes) { result.push(current.trim()); current = ''; }
    else current += ch;
  }
  result.push(current.trim());
  return result;
}

// Returns a YYYY-MM-DD string, or null when the date can't be understood.
// It NEVER falls back to today's date, so a bad cell can't silently re-date a job.
function normalizeCSVDate(rawDate) {
  let s = String(rawDate ?? '').replace(/^\uFEFF/, '').replace(/^"|"$/g, '').trim();
  if (!s) return null;
  const iso = (y, m, d) => {
    y = Number(y); m = Number(m); d = Number(d);
    if (y < 100) y += 2000;
    const t = new Date(y, m - 1, d);
    if (t.getFullYear() !== y || t.getMonth() !== m - 1 || t.getDate() !== d) return null;
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  };
  s = s.replace(/[T\s]+\d{1,2}:\d{2}(:\d{2})?(\.\d+)?\s*(am|pm)?Z?$/i, '').trim(); // drop any time part
  let m;
  if ((m = s.match(/^(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})$/))) return iso(m[1], m[2], m[3]);          // 2026-12-08
  if ((m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2}|\d{4})$/))) return iso(m[3], m[2], m[1]);   // UK: 08/12/2026
  if (/^\d{5}(\.\d+)?$/.test(s)) {                                                                       // Excel serial number
    const t = new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(s)) * 86400000);
    return iso(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
  }
  if (/[a-z]/i.test(s)) {                                                                                  // 8 Dec 2026 / 8th December 2026
    const d = new Date(s.replace(/(\d)(st|nd|rd|th)\b/i, '$1'));
    if (!Number.isNaN(d.getTime())) return iso(d.getFullYear(), d.getMonth() + 1, d.getDate());
  }
  return null;
}

function detectCSVDelimiter(text) {
  const firstLine = (text.split(/\r?\n/).find(l => l.trim().length > 0) || '');
  return (firstLine.match(/;/g) || []).length > (firstLine.match(/,/g) || []).length ? ';' : ',';
}

function parseCSVRows(text) {
  const delim = detectCSVDelimiter(text);
  return text.split(/\r?\n/).map(line => line.trim()).filter(Boolean).map(line => {
    if (delim === ',') return parseCSVLine(line);
    return line.split(delim).map(cell => cell.trim().replace(/^"(.*)"$/, '$1'));
  });
}

$('importCsvBtn').addEventListener('click', () => {
  const file = $('csvFileInput').files[0];
  if (!file) return showToast('Choose a CSV file first', 'warning');
  const activeTech = getActiveTechnician();
  const reader = new FileReader();
  reader.onload = e => {
    const rows = parseCSVRows(String(e.target.result).replace(/^\uFEFF/, ''));
    if (!rows.length) return showToast('CSV file is empty', 'error');
    const firstCells = rows[0].map(c => c.toLowerCase());
    const hasHeader = firstCells.includes('technician') || firstCells.includes('wip') || firstCells.includes('requested_hrs') || firstCells.includes('given_hrs');
    const dataRows = hasHeader ? rows.slice(1) : rows;
    let updated = 0, added = 0, skippedTech = 0, badDates = 0;

    dataRows.forEach(cols => {
      if (cols.length < 4) return;
      const techCol = (cols[0] || '').trim().toLowerCase(), wip = (cols[1] || '').trim();
      if (!wip) return;
      if (techCol !== activeTech.match) { skippedTech++; return; }
      const dateStr = normalizeCSVDate(cols[2] || ''), reqHrs = parseFloat(cols[3]) || 0;
      const givenRaw = (cols[4] ?? '').trim(), givenHrs = givenRaw === '' ? null : (parseFloat(givenRaw) || 0);
      const existing = appData.jobs.find(j => String(j.wip).trim() === wip);
      if (existing) {
        if (givenHrs !== null) existing.givenHrs = givenHrs;
        if (reqHrs > 0 && (!existing.reqHrs || existing.reqHrs === 0)) existing.reqHrs = reqHrs;
        // Existing jobs keep the date they were logged with - the CSV only fills in hours.
        updated++;
      } else {
        if (!dateStr) badDates++;
        appData.jobs.push({ id: generateId(), date: dateStr || getLocalDateISO(), wip, reg: 'UNKNOWN', billingType: 'retail', desc: 'Imported via CSV', reqHrs, givenHrs, categories: {}, comment: '' });
        added++;
      }
    });

    saveData(); refreshUI(); $('csvFileInput').value = '';
    const msg = `CSV for ${activeTech.name}: ${updated} updated, ${added} added` + (skippedTech ? ` (${skippedTech} other tech row(s) skipped)` : '') + (badDates ? ` - ${badDates} new row(s) had an unreadable date and were set to today` : '');
    showToast(msg, (updated + added) > 0 ? 'success' : 'warning', 4500);
  };
  reader.readAsText(file);
});

function downloadFile(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType }), url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = filename; a.click(); URL.revokeObjectURL(url);
}

$('exportJsonBtn').addEventListener('click', performJsonBackup);

$('exportCsvBtn').addEventListener('click', () => {
  const techName = getActiveTechnician().name, headers = ['Technician', 'WIP', 'Date', 'Funding_Type', 'Requested_Hrs', 'Given_Hrs', 'Description', 'Comment'];
  const rows = appData.jobs.map(j => [techName, j.wip, j.date, normalizeBillingType(j) === 'warranty' ? 'Warranty' : 'Retail', j.reqHrs, j.givenHrs ?? '', j.desc || '', j.comment || ''].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','));
  downloadFile([headers.join(','), ...rows].join('\n'), `workshop_jobs_${getLocalDateISO()}.csv`, 'text/csv');
  showToast('CSV exported', 'success');
});

$('importJsonBtn').addEventListener('click', async () => {
  const file = $('jsonFileInput').files[0];
  if (!file) return showToast('Select a JSON backup file first', 'warning');
  if (!await customConfirm('Restore backup?', 'This will replace current jobs and settings with the selected JSON backup.')) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const parsed = JSON.parse(e.target.result);
      if (!parsed || !Array.isArray(parsed.jobs)) return showToast('Invalid backup file structure', 'error');
      appData = { ...appData, ...parsed, years: Array.isArray(parsed.years) && parsed.years.length ? parsed.years.map(Number) : [new Date().getFullYear()], monthSettings: parsed.monthSettings || {}, jobs: parsed.jobs };
      saveData(); renderTechnicianOptions(); renderYearOptions(getHighestYear()); updateBackupStatusDisplay(); checkTuesdayFridayBackupReminder(); refreshUI();
      $('jsonFileInput').value = ''; showToast('JSON backup restored successfully', 'success');
    } catch (err) { showToast('Could not parse JSON file', 'error'); }
  };
  reader.readAsText(file);
});

// ========== INITIALIZATION ==========
(function init() {
  applyTheme(currentThemeId, false);
  applyBgTexture(bgTextureEnabled);
  $('monthSelect').innerHTML = MONTHS.map((name, idx) => `<option value="${idx}">${name}</option>`).join('');
  const now = new Date();
  ensureYearInAppData(now.getFullYear());
  renderTechnicianOptions();
  renderYearOptions(now.getFullYear());
  $('monthSelect').value = String(now.getMonth());
  $('jobDate').value = getLocalDateISO(now);
  setBillingType('retail');
  renderCategorySelectorForm({});
  updateBackupStatusDisplay();
  checkTuesdayFridayBackupReminder();
  refreshUI();
})();
