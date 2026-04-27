/* ===================================================================
   Resin Art Studio â€” Admin Dashboard JavaScript
   =================================================================== */

'use strict';

// ===================================================================
// CONSTANTS & STORAGE KEYS
// ===================================================================
const KEYS = {
  VISITORS:      'hra_visitors',
  PAGE_VIEWS:    'hra_pageviews',
  SESSION_LOG:   'hra_sessions',
  ACTIVITY:      'hra_activity',
  INQUIRIES:     'hra_inquiries',
  PRODUCTS:      'hra_products',
  TESTIMONIALS:  'hra_testimonials',
  CONTENT:       'hra_content',
  NEW_INQUIRIES: 'hra_new_inq',
  CREDENTIALS:   'hra_credentials',
  GA_ID:         'hra_ga_id',
  PAGE_STATS:    'hra_page_stats',
  DEVICE_STATS:  'hra_device_stats',
};

// ===================================================================
// AUTH GUARD & SESSION
// ===================================================================
const SESSION_KEY = 'harshita_admin_session';

function requireAuth() {
  const auth = sessionStorage.getItem(SESSION_KEY);
  if (auth !== 'authenticated') {
    window.location.replace('admin-login.html');
  }
}

requireAuth();

function logout() {
  sessionStorage.clear();
  window.location.href = 'admin-login.html';
}

function forceLogout() {
  if (confirm('This will log you out immediately. Continue?')) {
    logout();
  }
}

// SHA-256 hashing
async function sha256(message) {
  const msgBuffer = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// ===================================================================
// STORAGE HELPERS
// ===================================================================
function get(key, fallback = null) {
  try {
    const val = localStorage.getItem(key);
    return val !== null ? JSON.parse(val) : fallback;
  } catch { return fallback; }
}

function set(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { console.error(e); }
}

function dateKey(date = new Date()) {
  return date.toISOString().split('T')[0];
}

// ===================================================================
// TOAST NOTIFICATIONS
// ===================================================================
function showToast(message, duration = 3000) {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.animation = 'toastOut 0.3s ease forwards';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// ===================================================================
// LIVE CLOCK
// ===================================================================
function updateClock() {
  const el = document.getElementById('topbarTime');
  if (!el) return;
  const now = new Date();
  el.textContent = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}
setInterval(updateClock, 1000);
updateClock();

// ===================================================================
// SECTION NAVIGATION
// ===================================================================
const sectionTitles = {
  dashboard: { title: 'Dashboard', breadcrumb: 'Overview Â· Analytics Â· Reports' },
  analytics:  { title: 'Analytics', breadcrumb: 'Traffic Â· Visitors Â· Devices' },
  inquiries:  { title: 'Inquiries', breadcrumb: 'Contact Form Â· Messages Â· Orders' },
  products:   { title: 'Products', breadcrumb: 'Collections Â· Manage Â· Edit' },
  content:    { title: 'Content Manager', breadcrumb: 'Pages Â· Text Â· Testimonials' },
  settings:   { title: 'Settings', breadcrumb: 'Security Â· Password Â· Notifications' },
};

function switchSection(name) {
  // Hide all
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  // Show target
  const section = document.getElementById(`section-${name}`);
  if (section) section.classList.add('active');

  const navItem = document.getElementById(`nav-${name}`);
  if (navItem) navItem.classList.add('active');

  // Update topbar
  const info = sectionTitles[name] || { title: name, breadcrumb: '' };
  document.getElementById('pageTitle').textContent = info.title;
  document.getElementById('pageBreadcrumb').textContent = info.breadcrumb;

  // Load section data
  if (name === 'dashboard') renderDashboard();
  if (name === 'analytics') renderAnalytics();
  if (name === 'inquiries') renderInquiries();
  if (name === 'products') renderProducts();
  if (name === 'content') renderContent();
  if (name === 'testimonials') renderTestimonials();
}

document.querySelectorAll('.nav-item[data-section]').forEach(item => {
  item.addEventListener('click', (e) => {
    e.preventDefault();
    switchSection(item.dataset.section);
    // Close mobile sidebar
    document.getElementById('sidebar').classList.remove('mobile-open');
  });
});

// ===================================================================
// SIDEBAR CONTROLS
// ===================================================================
document.getElementById('sidebarToggle').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('collapsed');
});

document.getElementById('mobileMenuBtn').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('mobile-open');
});

document.getElementById('logoutBtn').addEventListener('click', () => {
  if (confirm('Logout from admin panel?')) logout();
});

// ===================================================================
// NOTIFICATIONS & BADGE
// ===================================================================
function updateNotifications() {
  const newInq = get(KEYS.NEW_INQUIRIES, 0);
  const badge = document.getElementById('inquiryBadge');
  const notifCount = document.getElementById('notifCount');

  if (newInq > 0) {
    badge.textContent = newInq;
    badge.classList.add('visible');
    notifCount.textContent = newInq;
    notifCount.classList.add('visible');
  } else {
    badge.classList.remove('visible');
    notifCount.classList.remove('visible');
  }
}

// ===================================================================
// ANALYTICS DATA HELPERS
// ===================================================================
function getAllDailyData(days = 30) {
  const sessions = get(KEYS.SESSION_LOG, {});
  const result = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = dateKey(d);
    result.push({
      date: key,
      label: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
      visits: sessions[key]?.visits || 0,
      pageviews: sessions[key]?.pageviews || 0,
    });
  }
  return result;
}

function getTotalStats() {
  const sessions = get(KEYS.SESSION_LOG, {});
  let totalVisits = 0, totalPV = 0;
  Object.values(sessions).forEach(day => {
    totalVisits += day.visits || 0;
    totalPV += day.pageviews || 0;
  });
  return { totalVisits, totalPV };
}

function getTodayStats() {
  const sessions = get(KEYS.SESSION_LOG, {});
  const today = dateKey();
  const dayData = sessions[today] || { visits: 0, pageviews: 0 };
  return dayData;
}

// ===================================================================
// MINI CANVAS CHART (No external lib)
// ===================================================================
function drawBarChart(canvasId, labels, datasets, emptyId) {
  const canvas = document.getElementById(canvasId);
  const emptyEl = document.getElementById(emptyId);
  if (!canvas) return;

  const totalData = datasets.reduce((sum, ds) => sum + ds.data.reduce((a, b) => a + b, 0), 0);
  if (totalData === 0) {
    canvas.style.display = 'none';
    if (emptyEl) emptyEl.style.display = 'block';
    return;
  }

  canvas.style.display = 'block';
  if (emptyEl) emptyEl.style.display = 'none';

  const ctx = canvas.getContext('2d');
  const W = canvas.parentElement.offsetWidth || 400;
  const H = canvas.parentElement.offsetHeight || 220;
  canvas.width = W;
  canvas.height = H;

  const padding = { top: 20, right: 20, bottom: 40, left: 40 };
  const chartW = W - padding.left - padding.right;
  const chartH = H - padding.top - padding.bottom;
  const n = labels.length;
  const maxVal = Math.max(...datasets.flatMap(d => d.data), 1);

  ctx.clearRect(0, 0, W, H);

  // Grid lines
  ctx.strokeStyle = 'rgba(0,0,0,0.05)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = padding.top + (chartH / 4) * i;
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(W - padding.right, y);
    ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.font = '10px Poppins';
    ctx.textAlign = 'right';
    ctx.fillText(Math.round(maxVal - (maxVal / 4) * i), padding.left - 6, y + 4);
  }

  const groupW = chartW / n;
  const barW = Math.max(4, Math.min(groupW * 0.6 / datasets.length, 28));

  datasets.forEach((ds, di) => {
    ctx.fillStyle = ds.color;
    ds.data.forEach((val, i) => {
      const barH = (val / maxVal) * chartH;
      const x = padding.left + i * groupW + groupW * 0.2 + di * (barW + 2);
      const y = padding.top + chartH - barH;

      // Rounded top bar
      const r = Math.min(4, barH / 2);
      ctx.beginPath();
      ctx.moveTo(x, y + r);
      ctx.lineTo(x, y + barH);
      ctx.lineTo(x + barW, y + barH);
      ctx.lineTo(x + barW, y + r);
      ctx.arcTo(x + barW, y, x + barW - r, y, r);
      ctx.lineTo(x + r, y);
      ctx.arcTo(x, y, x, y + r, r);
      ctx.closePath();
      ctx.fill();
    });
  });

  // X labels
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.font = '9px Poppins';
  ctx.textAlign = 'center';
  const step = Math.max(1, Math.floor(n / 8));
  labels.forEach((label, i) => {
    if (i % step === 0) {
      const x = padding.left + i * groupW + groupW / 2;
      ctx.fillText(label, x, H - 8);
    }
  });
}

function drawDonutChart(canvasId, data, legendId) {
  const canvas = document.getElementById(canvasId);
  const legendEl = document.getElementById(legendId);
  if (!canvas) return;

  const total = data.reduce((sum, d) => sum + d.value, 0);
  if (total === 0) {
    if (legendEl) legendEl.innerHTML = '<span style="color:var(--text-muted);font-size:0.8rem">No data yet.</span>';
    return;
  }

  const W = 160, H = 160;
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const cx = W / 2, cy = H / 2, r = 65, innerR = 42;

  let startAngle = -Math.PI / 2;
  data.forEach(d => {
    const slice = (d.value / total) * 2 * Math.PI;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, startAngle, startAngle + slice);
    ctx.closePath();
    ctx.fillStyle = d.color;
    ctx.fill();
    startAngle += slice;
  });

  // Donut hole
  ctx.beginPath();
  ctx.arc(cx, cy, innerR, 0, 2 * Math.PI);
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  // Center label
  ctx.fillStyle = '#1a1a2e';
  ctx.font = 'bold 16px Poppins';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(total, cx, cy - 6);
  ctx.font = '9px Poppins';
  ctx.fillStyle = '#8888aa';
  ctx.fillText('visitors', cx, cy + 10);

  // Legend
  if (legendEl) {
    legendEl.innerHTML = data.map(d =>
      `<div class="legend-item">
        <div class="legend-dot" style="background:${d.color}"></div>
        <span>${d.label}: <strong>${Math.round(d.value / total * 100)}%</strong></span>
      </div>`
    ).join('');
  }
}

// ===================================================================
// DASHBOARD RENDER
// ===================================================================
async function renderDashboard() {
  const { totalVisits: localVisits, totalPV: localPV } = getTotalStats();
  const todayData = getTodayStats();
  const inquiries = get(KEYS.INQUIRIES, []);
  const newInq = get(KEYS.NEW_INQUIRIES, 0);
  const sessions = get(KEYS.SESSION_LOG, {});

  // Fetch real global actual data from API instead of local placeholder stats
  let globalVisits = localVisits;
  let globalPV = localPV;
  
  try {
    const vRes = await fetch('https://api.counterapi.dev/v1/resinart_studio/visitors');
    if (vRes.ok) { const vData = await vRes.json(); globalVisits = vData.count; }
  } catch(e) {}
  
  try {
    const pRes = await fetch('https://api.counterapi.dev/v1/resinart_studio/pageviews');
    if (pRes.ok) { const pData = await pRes.json(); globalPV = pData.count; }
  } catch(e) {}

  // Stats cards
  animateCount('stat-visitors', globalVisits);
  animateCount('stat-pageviews', globalPV);
  document.getElementById('stat-visitors').textContent = globalVisits;
  document.getElementById('stat-pageviews').textContent = globalPV;
  document.getElementById('stat-inquiries').textContent = inquiries.length;
  document.getElementById('stat-visitors-change').textContent = `+${todayData.visits || 0} today`;
  document.getElementById('stat-pv-change').textContent = `+${todayData.pageviews || 0} today`;

  const newInqEl = document.getElementById('stat-inq-change');
  newInqEl.textContent = `+${newInq} new`;
  newInqEl.className = `stat-change ${newInq > 0 ? 'positive' : 'neutral'}`;

  // Avg session (simulated from data)
  const days = Object.keys(sessions).length;
  const avgSess = days > 0 ? Math.round(totalPV / Math.max(totalVisits, 1) * 45) : 0;
  document.getElementById('stat-session').textContent = avgSess + 's';

  // Chart (7 days)
  const chartDays = 7;
  const data7 = getAllDailyData(chartDays);
  drawBarChart('visitorChart', data7.map(d => d.label),
    [
      { data: data7.map(d => d.visits), color: '#C5A044' },
      { data: data7.map(d => d.pageviews), color: 'rgba(232,160,191,0.6)' }
    ],
    'chartEmpty'
  );

  // Activity
  renderActivity();

  // Top pages
  renderTopPages();

  updateNotifications();
}

function animateCount(elId, target) {
  const el = document.getElementById(elId);
  if (!el || target === 0) return;
  let current = 0;
  const step = target / 40;
  const timer = setInterval(() => {
    current = Math.min(current + step, target);
    el.textContent = Math.floor(current);
    if (current >= target) clearInterval(timer);
  }, 20);
}

function renderActivity() {
  const activities = get(KEYS.ACTIVITY, []);
  const el = document.getElementById('activityList');
  if (!el) return;

  if (activities.length === 0) {
    el.innerHTML = `<div class="empty-state"><span>ðŸ”</span><p>No activity yet. Visit your website to generate data.</p></div>`;
    return;
  }

  el.innerHTML = activities.slice(-8).reverse().map(a => `
    <div class="activity-item">
      <div class="activity-icon">${a.icon || 'ðŸ“„'}</div>
      <div class="activity-text">
        <strong>${a.title}</strong>
        <span>${a.time}</span>
      </div>
    </div>
  `).join('');
}

function renderTopPages() {
  const pageStats = get(KEYS.PAGE_STATS, {});
  const el = document.getElementById('topPages');
  if (!el) return;

  const entries = Object.entries(pageStats).sort((a, b) => b[1] - a[1]);
  if (entries.length === 0) {
    el.innerHTML = `<div class="empty-state"><span>ðŸ“„</span><p>No page data yet.</p></div>`;
    return;
  }

  const maxViews = entries[0][1];
  el.innerHTML = entries.slice(0, 6).map(([name, views]) => `
    <div class="top-page-item">
      <span class="top-page-name">${name}</span>
      <div class="top-page-bar-wrap">
        <div class="top-page-bar" style="width:${(views / maxViews * 100)}%"></div>
      </div>
      <span class="top-page-views">${views}</span>
    </div>
  `).join('');
}

// ===================================================================
// ANALYTICS RENDER
// ===================================================================
let currentAnalyticsPeriod = 'daily';

async function renderAnalytics() {
  const period = currentAnalyticsPeriod;
  const days = period === 'daily' ? 7 : period === 'weekly' ? 28 : 90;
  const data = getAllDailyData(days);
  const { totalVisits: localVisits, totalPV: localPV } = getTotalStats();
  const deviceStats = get(KEYS.DEVICE_STATS, { mobile: 0, desktop: 0, tablet: 0 });
  const totalDevices = deviceStats.mobile + deviceStats.desktop + (deviceStats.tablet || 0);

  let globalVisits = localVisits;
  let globalPV = localPV;
  
  try {
    const vRes = await fetch('https://api.counterapi.dev/v1/resinart_studio/visitors');
    if (vRes.ok) { const vData = await vRes.json(); globalVisits = vData.count; }
    
    const pRes = await fetch('https://api.counterapi.dev/v1/resinart_studio/pageviews');
    if (pRes.ok) { const pData = await pRes.json(); globalPV = pData.count; }
  } catch(e) {}

  document.getElementById('an-unique').textContent = globalVisits;
  document.getElementById('an-pv').textContent = globalPV;

  const sessions = get(KEYS.SESSION_LOG, {});
  const dayCount = Object.keys(sessions).length;
  // Use globalVisits conditionally, or fallback to sensible stat calculation
  const returnRate = dayCount > 1 ? Math.min(Math.round(dayCount / Math.max(localVisits, 1) * 100), 60) : 0;
  document.getElementById('an-return').textContent = returnRate + '%';

  const mobilePercent = totalDevices > 0 ? Math.round(deviceStats.mobile / totalDevices * 100) : 0;
  document.getElementById('an-mobile').textContent = mobilePercent + '%';

  // Analytics chart
  setTimeout(() => {
    drawBarChart('analyticsChart',
      data.map(d => d.label),
      [
        { data: data.map(d => d.visits), color: '#C5A044' },
        { data: data.map(d => d.pageviews), color: 'rgba(232,160,191,0.5)' }
      ],
      'analyticsChartEmpty'
    );
  }, 50);

  // Traffic breakdown by page
  const pageStats = get(KEYS.PAGE_STATS, {});
  const trafficEl = document.getElementById('trafficBreakdown');
  const entries = Object.entries(pageStats).sort((a, b) => b[1] - a[1]);
  const totalPageViews = entries.reduce((sum, [, v]) => sum + v, 0);

  if (entries.length > 0 && trafficEl) {
    trafficEl.innerHTML = entries.slice(0, 7).map(([name, views]) => {
      const pct = totalPageViews > 0 ? Math.round(views / totalPageViews * 100) : 0;
      return `<div class="traffic-item">
        <span class="traffic-name">${name}</span>
        <div class="traffic-bar-wrap"><div class="traffic-bar" style="width:${pct}%"></div></div>
        <span class="traffic-percent">${pct}%</span>
      </div>`;
    }).join('');
  } else if (trafficEl) {
    trafficEl.innerHTML = `<div class="empty-state"><span>ðŸ“</span><p>No data yet.</p></div>`;
  }

  // Device donut
  drawDonutChart('deviceChart', [
    { label: 'Mobile', value: deviceStats.mobile || 0, color: '#C5A044' },
    { label: 'Desktop', value: deviceStats.desktop || 0, color: 'rgba(232,160,191,0.8)' },
    { label: 'Tablet', value: deviceStats.tablet || 0, color: '#3498db' },
  ], 'deviceLegend');
}

document.querySelectorAll('.period-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.period-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    currentAnalyticsPeriod = tab.dataset.range;
    renderAnalytics();
  });
});

document.querySelectorAll('.chart-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.chart-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    const days = parseInt(tab.dataset.period);
    const data = getAllDailyData(days);
    drawBarChart('visitorChart',
      data.map(d => d.label),
      [
        { data: data.map(d => d.visits), color: '#C5A044' },
        { data: data.map(d => d.pageviews), color: 'rgba(232,160,191,0.6)' }
      ],
      'chartEmpty'
    );
  });
});

// ===================================================================
// INQUIRIES
// ===================================================================
let currentFilter = 'all';

function renderInquiries() {
  const inquiries = get(KEYS.INQUIRIES, []);
  const filtered = currentFilter === 'all' ? inquiries
    : inquiries.filter(inq => inq.status === currentFilter);

  document.getElementById('inquiryCountLabel').textContent =
    `${filtered.length} inquir${filtered.length === 1 ? 'y' : 'ies'}`;

  const listEl = document.getElementById('inquiriesList');

  if (filtered.length === 0) {
    listEl.innerHTML = `
      <div class="empty-state large">
        <span>ðŸ’¬</span>
        <h3>No Inquiries Yet</h3>
        <p>When visitors fill out the contact form on your website, their messages will appear here.</p>
      </div>`;
    return;
  }

  listEl.innerHTML = filtered.slice().reverse().map(inq => `
    <div class="inquiry-card ${inq.status || 'unread'}" onclick="openInquiry('${inq.id}')">
      <div class="inquiry-avatar">${(inq.name || 'A')[0].toUpperCase()}</div>
      <div class="inquiry-body">
        <div class="inquiry-name">${inq.name || 'Unknown'}</div>
        <div class="inquiry-product">${inq.product || 'General Inquiry'}</div>
        <div class="inquiry-preview">${inq.message || ''}</div>
      </div>
      <div class="inquiry-meta">
        <div class="inquiry-time">${formatTime(inq.timestamp)}</div>
        <span class="inquiry-status ${inq.status || 'unread'}">${inq.status === 'read' ? 'âœ… Read' : 'ðŸ”´ New'}</span>
      </div>
    </div>
  `).join('');
}

function formatTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  const now = new Date();
  const diff = now - d;
  if (diff < 60000) return 'Just now';
  if (diff < 3600000) return Math.floor(diff / 60000) + 'm ago';
  if (diff < 86400000) return Math.floor(diff / 3600000) + 'h ago';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

function openInquiry(id) {
  const inquiries = get(KEYS.INQUIRIES, []);
  const inq = inquiries.find(i => i.id === id);
  if (!inq) return;

  // Mark as read
  inq.status = 'read';
  set(KEYS.INQUIRIES, inquiries);

  // Reduce new count
  const newCount = Math.max(0, get(KEYS.NEW_INQUIRIES, 0) - 1);
  set(KEYS.NEW_INQUIRIES, newCount);
  updateNotifications();
  renderInquiries();

  // Open modal
  document.getElementById('inquiryModalBody').innerHTML = `
    <div class="inquiry-detail-row"><strong>Name</strong><span>${inq.name || 'â€”'}</span></div>
    <div class="inquiry-detail-row"><strong>Phone</strong><span>${inq.phone || 'â€”'}</span></div>
    <div class="inquiry-detail-row"><strong>Email</strong><span>${inq.email || 'â€”'}</span></div>
    <div class="inquiry-detail-row"><strong>Product</strong><span>${inq.product || 'â€”'}</span></div>
    <div class="inquiry-detail-row"><strong>Message</strong><span>${inq.message || 'â€”'}</span></div>
    <div class="inquiry-detail-row"><strong>Received</strong><span>${inq.timestamp ? new Date(inq.timestamp).toLocaleString('en-IN') : 'â€”'}</span></div>
  `;

  const phone = (inq.phone || '').replace(/\D/g, '');
  const waMsg = encodeURIComponent(`Hi ${inq.name || 'there'}! ðŸ‘‹ Thank you for your interest in Resin Art Studio. I saw your inquiry about "${inq.product || 'our products'}". Let me help you! ðŸ˜Š`);
  document.getElementById('replyWhatsApp').href =
    phone ? `https://wa.me/91${phone}?text=${waMsg}` : `https://wa.me/919960262666`;
  document.getElementById('replyEmail').href =
    inq.email ? `mailto:${inq.email}?subject=Re: Your Inquiry at Resin Art Studio&body=Hi ${inq.name},` : '#';

  openModal('inquiryModal');
}

document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    renderInquiries();
  });
});

function clearAllInquiries() {
  if (!confirm('Delete ALL inquiries? This cannot be undone.')) return;
  set(KEYS.INQUIRIES, []);
  set(KEYS.NEW_INQUIRIES, 0);
  updateNotifications();
  renderInquiries();
  showToast('ðŸ—‘ All inquiries cleared.');
}

function exportInquiries() {
  const inquiries = get(KEYS.INQUIRIES, []);
  if (inquiries.length === 0) { showToast('No inquiries to export.'); return; }

  const csv = [
    ['Name', 'Phone', 'Email', 'Product', 'Message', 'Status', 'Received'].join(','),
    ...inquiries.map(inq => [
      `"${inq.name || ''}"`,
      `"${inq.phone || ''}"`,
      `"${inq.email || ''}"`,
      `"${inq.product || ''}"`,
      `"${(inq.message || '').replace(/"/g, '""')}"`,
      inq.status || 'unread',
      inq.timestamp ? new Date(inq.timestamp).toLocaleString() : '',
    ].join(','))
  ].join('\n');

  const blob = new Blob([csv], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `inquiries_${dateKey()}.csv`;
  a.click();
  showToast('ðŸ“¥ Inquiries exported as CSV!');
}

// ===================================================================
// PRODUCTS
// ===================================================================
const DEFAULT_PRODUCTS = [
  { id: 'p1', name: 'Customized Frames', category: 'Frames', price: '3,500', desc: 'Wedding, anniversary & memory frames with dried flowers, gold flakes & personal photos', icon: 'ðŸ–¼' },
  { id: 'p2', name: 'Name Plates', category: 'Name Plates', price: '3,500', desc: 'Elegant resin name plates with gold lettering, floral embellishments & Lord Ganesha motifs', icon: 'ðŸ¡' },
  { id: 'p3', name: 'Phone Cases', category: 'Phone Cases', price: '499', desc: 'Custom phone cases with real flowers, gold flakes, photos & personalized designs', icon: 'ðŸ“±' },
  { id: 'p4', name: 'Keychains', category: 'Keychains', price: '69', desc: 'Letter keychains, name keychains, bangles & accessories with resin art finish', icon: 'ðŸ”‘' },
  { id: 'p5', name: 'Handmade Gifts', category: 'Gifts', price: '199', desc: 'Birthdays, anniversaries, baby showers â€” unique handmade gifts for every occasion', icon: 'ðŸŽ' },
  { id: 'p6', name: 'Home DÃ©cor', category: 'Home DÃ©cor', price: '699', desc: 'Resin torans, wall art, decorative pieces & elegant home accents', icon: 'ðŸ ' },
];

let editingProductId = null;

function renderProducts() {
  if (!get(KEYS.PRODUCTS)) set(KEYS.PRODUCTS, DEFAULT_PRODUCTS);
  const products = get(KEYS.PRODUCTS, DEFAULT_PRODUCTS);
  const grid = document.getElementById('productsAdminGrid');
  if (!grid) return;

  grid.innerHTML = products.map(p => `
    <div class="product-admin-card">
      <div class="product-admin-icon">${p.icon || 'ðŸŽ¨'}</div>
      <div class="product-admin-name">${p.name}</div>
      <div class="product-admin-cat">${p.category}</div>
      <div class="product-admin-price">From â‚¹${p.price}</div>
      <div class="product-admin-actions">
        <button class="btn-edit" onclick="editProductModal('${p.id}')">âœï¸ Edit</button>
        <button class="btn-delete-prod" onclick="deleteProduct('${p.id}')">ðŸ—‘</button>
      </div>
    </div>
  `).join('');
}

function addProductModal() {
  editingProductId = null;
  document.getElementById('productModalTitle').textContent = 'ðŸŽ¨ Add New Product';
  document.getElementById('pm-name').value = '';
  document.getElementById('pm-desc').value = '';
  document.getElementById('pm-price').value = '';
  document.getElementById('pm-category').value = 'Frames';
  openModal('productModal');
}

function editProductModal(id) {
  const products = get(KEYS.PRODUCTS, DEFAULT_PRODUCTS);
  const p = products.find(prod => prod.id === id);
  if (!p) return;
  editingProductId = id;
  document.getElementById('productModalTitle').textContent = 'âœï¸ Edit Product';
  document.getElementById('pm-name').value = p.name;
  document.getElementById('pm-desc').value = p.desc;
  document.getElementById('pm-price').value = p.price;
  document.getElementById('pm-category').value = p.category;
  openModal('productModal');
}

function saveProduct() {
  const name = document.getElementById('pm-name').value.trim();
  if (!name) { showToast('Please enter a product name.'); return; }

  const products = get(KEYS.PRODUCTS, DEFAULT_PRODUCTS);
  const icons = { Frames: 'ðŸ–¼', 'Name Plates': 'ðŸ¡', 'Phone Cases': 'ðŸ“±', Keychains: 'ðŸ”‘', Gifts: 'ðŸŽ', 'Home DÃ©cor': 'ðŸ ', Other: 'ðŸŽ¨' };
  const category = document.getElementById('pm-category').value;

  if (editingProductId) {
    const idx = products.findIndex(p => p.id === editingProductId);
    if (idx >= 0) {
      products[idx] = { ...products[idx], name, desc: document.getElementById('pm-desc').value, price: document.getElementById('pm-price').value, category, icon: icons[category] || 'ðŸŽ¨' };
    }
  } else {
    products.push({
      id: 'p' + Date.now(),
      name,
      desc: document.getElementById('pm-desc').value,
      price: document.getElementById('pm-price').value,
      category,
      icon: icons[category] || 'ðŸŽ¨',
    });
  }

  set(KEYS.PRODUCTS, products);
  closeModal('productModal');
  renderProducts();
  showToast('âœ… Product saved successfully!');
}

function deleteProduct(id) {
  if (!confirm('Delete this product?')) return;
  const products = get(KEYS.PRODUCTS, DEFAULT_PRODUCTS).filter(p => p.id !== id);
  set(KEYS.PRODUCTS, products);
  renderProducts();
  showToast('ðŸ—‘ Product deleted.');
}

// ===================================================================
// CONTENT EDITOR
// ===================================================================
const DEFAULT_CONTENT = {
  tagline: 'Turning Memories into Timeless Art',
  herodesc: 'Every piece is a story â€” handcrafted with love, preserved in crystal-clear resin.',
  about: 'At Resin Art Studio, we believe that art isn\'t just about aesthetics â€” it\'s about preserving emotions.',
  phone: '919960262666',
  instagram: '@resin_art_studio',
  email: 'Sidh12bhagwat@gmail.com',
};

function renderContent() {
  const content = get(KEYS.CONTENT, DEFAULT_CONTENT);
  document.getElementById('ed-tagline').value = content.tagline || DEFAULT_CONTENT.tagline;
  document.getElementById('ed-herodesc').value = content.herodesc || DEFAULT_CONTENT.herodesc;
  document.getElementById('ed-about').value = content.about || DEFAULT_CONTENT.about;
  document.getElementById('ed-phone').value = content.phone || DEFAULT_CONTENT.phone;
  document.getElementById('ed-instagram').value = content.instagram || DEFAULT_CONTENT.instagram;
  document.getElementById('ed-email').value = content.email || DEFAULT_CONTENT.email;

  renderTestimonials();
}

function saveContent() {
  const content = {
    tagline: document.getElementById('ed-tagline').value,
    herodesc: document.getElementById('ed-herodesc').value,
    about: document.getElementById('ed-about').value,
    phone: document.getElementById('ed-phone').value,
    instagram: document.getElementById('ed-instagram').value,
    email: document.getElementById('ed-email').value,
  };
  set(KEYS.CONTENT, content);
  const status = document.getElementById('saveStatus');
  status.textContent = 'âœ… Content saved! Refresh your website to see changes.';
  setTimeout(() => status.textContent = '', 4000);
  showToast('âœ… Content saved successfully!');
}

function resetContent() {
  if (!confirm('Reset all content to default values?')) return;
  set(KEYS.CONTENT, DEFAULT_CONTENT);
  renderContent();
  showToast('â†© Content reset to defaults.');
}

// ===================================================================
// TESTIMONIALS
// ===================================================================
const DEFAULT_TESTIMONIALS = [
  { id: 't1', name: 'Sneha Patil', product: 'Wedding Frame', text: 'Absolutely magnificent! This studio truly turns memories into art.', rating: 5 },
  { id: 't2', name: 'Rajesh & Priya Verma', product: 'Name Plate', text: 'The resin name plate for our new home is stunning! Everyone asks where we got it.', rating: 5 },
  { id: 't3', name: 'Ananya Sharma', product: 'Custom Phone Cases', text: 'Got matching cases for my sister\'s birthday â€” she absolutely loved them!', rating: 5 },
  { id: 't4', name: 'Meera Kulkarni', product: 'Regular Customer', text: 'This is my go-to gift studio now for every occasion!', rating: 5 },
];

function renderTestimonials() {
  if (!get(KEYS.TESTIMONIALS)) set(KEYS.TESTIMONIALS, DEFAULT_TESTIMONIALS);
  const testimonials = get(KEYS.TESTIMONIALS, DEFAULT_TESTIMONIALS);
  const el = document.getElementById('testimonialManager');
  if (!el) return;

  el.innerHTML = testimonials.map(t => `
    <div class="testimonial-admin-item">
      <div class="ta-info">
        <div class="ta-stars">${'â˜…'.repeat(t.rating)}${'â˜†'.repeat(5 - t.rating)}</div>
        <div class="ta-name">${t.name} â€” <em>${t.product}</em></div>
        <div class="ta-text">"${t.text}"</div>
      </div>
      <button class="btn-del-testimonial" onclick="deleteTestimonial('${t.id}')">ðŸ—‘</button>
    </div>
  `).join('');
}

function addTestimonialModal() {
  document.getElementById('tm-name').value = '';
  document.getElementById('tm-product').value = '';
  document.getElementById('tm-text').value = '';
  document.getElementById('tm-rating').value = '5';
  openModal('testimonialModal');
}

function saveTestimonial() {
  const name = document.getElementById('tm-name').value.trim();
  const text = document.getElementById('tm-text').value.trim();
  if (!name || !text) { showToast('Please fill in name and review.'); return; }

  const testimonials = get(KEYS.TESTIMONIALS, DEFAULT_TESTIMONIALS);
  testimonials.push({
    id: 't' + Date.now(),
    name,
    product: document.getElementById('tm-product').value,
    text,
    rating: parseInt(document.getElementById('tm-rating').value),
  });
  set(KEYS.TESTIMONIALS, testimonials);
  closeModal('testimonialModal');
  renderTestimonials();
  showToast('â­ Testimonial added!');
}

function deleteTestimonial(id) {
  if (!confirm('Delete this testimonial?')) return;
  const testimonials = get(KEYS.TESTIMONIALS, DEFAULT_TESTIMONIALS).filter(t => t.id !== id);
  set(KEYS.TESTIMONIALS, testimonials);
  renderTestimonials();
  showToast('ðŸ—‘ Testimonial deleted.');
}

// ===================================================================
// SETTINGS
// ===================================================================
let CURRENT_USER_HASH = '8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918'; // 'admin'
let CURRENT_PASS_HASH = '5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8'; // 'password'

// Load saved credentials
(() => {
  const saved = get(KEYS.CREDENTIALS);
  if (saved) {
    CURRENT_USER_HASH = saved.userHash;
    CURRENT_PASS_HASH = saved.passHash;
  }
})();

document.getElementById('changePasswordForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const alertEl = document.getElementById('pwAlert');

  const currentPass = document.getElementById('currentPass').value;
  const newUsername = document.getElementById('newUsername').value.trim();
  const newPass = document.getElementById('newPass').value;
  const confirmPass = document.getElementById('confirmPass').value;

  const currentPassHash = await sha256(currentPass);
  if (currentPassHash !== CURRENT_PASS_HASH) {
    alertEl.style.display = 'block';
    alertEl.style.background = 'rgba(231,76,60,0.1)';
    alertEl.style.color = '#e74c3c';
    alertEl.style.border = '1px solid rgba(231,76,60,0.2)';
    alertEl.style.borderRadius = '8px';
    alertEl.style.padding = '10px 14px';
    alertEl.textContent = 'âŒ Current password is incorrect.';
    return;
  }

  if (newPass.length < 8) {
    alertEl.style.display = 'block';
    alertEl.style.color = '#e74c3c';
    alertEl.textContent = 'âŒ New password must be at least 8 characters.';
    return;
  }

  if (newPass !== confirmPass) {
    alertEl.style.display = 'block';
    alertEl.style.color = '#e74c3c';
    alertEl.textContent = 'âŒ Passwords do not match.';
    return;
  }

  const newUserHash = newUsername ? await sha256(newUsername) : CURRENT_USER_HASH;
  const newPassHash = await sha256(newPass);

  set(KEYS.CREDENTIALS, { userHash: newUserHash, passHash: newPassHash });
  CURRENT_USER_HASH = newUserHash;
  CURRENT_PASS_HASH = newPassHash;

  alertEl.style.display = 'block';
  alertEl.style.background = 'rgba(39,174,96,0.1)';
  alertEl.style.border = '1px solid rgba(39,174,96,0.2)';
  alertEl.style.color = '#27ae60';
  alertEl.textContent = 'âœ… Credentials updated! Use new credentials next time you login.';
  document.getElementById('changePasswordForm').reset();
  showToast('âœ… Admin credentials updated successfully!');
});

function saveGASettings() {
  const gaId = document.getElementById('ga-id').value.trim();
  set(KEYS.GA_ID, gaId);
  const status = document.getElementById('gaStatus');
  if (gaId) {
    status.textContent = `âœ… Google Analytics ID "${gaId}" saved. Add the GA snippet to your index.html for it to work.`;
    showToast('âœ… GA settings saved!');
  } else {
    status.textContent = 'â„¹ï¸ GA ID cleared.';
  }
}

// ===================================================================
// MODALS
// ===================================================================
function openModal(id) {
  document.getElementById(id).classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeModal(id) {
  document.getElementById(id).classList.remove('active');
  document.body.style.overflow = '';
}

document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal(overlay.id);
  });
});

// ===================================================================
// DATA EXPORT (full analytics)
// ===================================================================
function exportData() {
  const data = {
    exportDate: new Date().toISOString(),
    visitors: getTotalStats(),
    todayVisitors: getTodayStats(),
    inquiries: get(KEYS.INQUIRIES, []),
    pageStats: get(KEYS.PAGE_STATS, {}),
    sessionLog: get(KEYS.SESSION_LOG, {}),
    deviceStats: get(KEYS.DEVICE_STATS, {}),
  };

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `analytics_export_${dateKey()}.json`;
  a.click();
  showToast('ðŸ“¥ Analytics data exported!');
}

function clearAnalytics() {
  if (!confirm('This will reset ALL visitor analytics. Continue?')) return;
  localStorage.removeItem(KEYS.VISITORS);
  localStorage.removeItem(KEYS.PAGE_VIEWS);
  localStorage.removeItem(KEYS.SESSION_LOG);
  localStorage.removeItem(KEYS.ACTIVITY);
  localStorage.removeItem(KEYS.PAGE_STATS);
  localStorage.removeItem(KEYS.DEVICE_STATS);
  renderDashboard();
  showToast('ðŸ—‘ Analytics data cleared.');
}

// ===================================================================
// REFRESH
// ===================================================================
document.getElementById('refreshBtn').addEventListener('click', () => {
  const active = document.querySelector('.section.active');
  const id = active ? active.id.replace('section-', '') : 'dashboard';
  switchSection(id);
  document.getElementById('refreshBtn').textContent = 'âœ…';
  setTimeout(() => document.getElementById('refreshBtn').textContent = 'ðŸ”„', 1500);
  showToast('ðŸ”„ Data refreshed!');
});

// ===================================================================
// CHECK FOR NEW INQUIRIES (Polling)
// ===================================================================
function pollNewInquiries() {
  const newInq = get(KEYS.NEW_INQUIRIES, 0);
  if (newInq > 0) {
    const notifEnabled = document.getElementById('notif-inquiry')?.checked;
    if (notifEnabled) updateNotifications();
  }
}
setInterval(pollNewInquiries, 10000);

// ===================================================================
// INITIAL LOAD
// ===================================================================
window.addEventListener('DOMContentLoaded', () => {
  // Load saved GA ID
  const gaId = get(KEYS.GA_ID, '');
  if (gaId && document.getElementById('ga-id')) {
    document.getElementById('ga-id').value = gaId;
  }

  // Load saved credentials
  const savedCreds = get(KEYS.CREDENTIALS);
  if (savedCreds) {
    // Update login page credentials silently on next load (they're in localStorage)
  }

  // Render default section
  renderDashboard();
  updateNotifications();

  // Animate stat numbers on dashboard load
  setTimeout(() => {
    document.querySelectorAll('.stat-value').forEach(el => {
      const val = parseInt(el.textContent);
      if (!isNaN(val) && val > 0) animateCount(el.id, val);
    });
  }, 200);

  console.log('âœ… Admin Dashboard loaded â€” Resin Art Studio');
});

