const clockEl    = document.getElementById('clock');
const timeInput   = document.getElementById('timeInput');
const labelInput  = document.getElementById('labelInput');
const addBtn      = document.getElementById('addBtn');
const alarmList   = document.getElementById('alarmList');
const emptyState  = document.getElementById('emptyState');
const toastEl     = document.getElementById('toast');

let alarms = JSON.parse(localStorage.getItem('alarms') || '[]');
let ringingId = null;
let toastTimer = null;

// ── Clock ──────────────────────────────────────────────
function updateClock() {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  const s = String(now.getSeconds()).padStart(2, '0');
  clockEl.textContent = `${h}:${m}:${s}`;
  checkAlarms(h, m, s);
}

setInterval(updateClock, 1000);
updateClock();

// ── Alarm check ────────────────────────────────────────
function checkAlarms(h, m, s) {
  if (s !== '00') return;
  const hhmm = `${h}:${m}`;
  alarms.forEach(a => {
    if (a.enabled && a.time === hhmm && ringingId !== a.id) {
      ring(a);
    }
  });
}

function ring(alarm) {
  ringingId = alarm.id;
  const item = document.getElementById(`alarm-${alarm.id}`);
  if (item) item.classList.add('ringing');
  showToast(`⏰ ${alarm.time}${alarm.label ? ' — ' + alarm.label : ''}`);
  playBeep();
  setTimeout(() => {
    ringingId = null;
    if (item) item.classList.remove('ringing');
  }, 10000);
}

// ── Beep (Web Audio API) ───────────────────────────────
function playBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const beepCount = 3;
    for (let i = 0; i < beepCount; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.4, ctx.currentTime + i * 0.5);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.5 + 0.4);
      osc.start(ctx.currentTime + i * 0.5);
      osc.stop(ctx.currentTime + i * 0.5 + 0.4);
    }
    setTimeout(() => ctx.close(), 2000);
  } catch (_) {}
}

// ── Add alarm ──────────────────────────────────────────
addBtn.addEventListener('click', addAlarm);
timeInput.addEventListener('keydown', e => { if (e.key === 'Enter') addAlarm(); });
labelInput.addEventListener('keydown', e => { if (e.key === 'Enter') addAlarm(); });

function addAlarm() {
  const time = timeInput.value;
  if (!time) { showToast('Set a time first'); return; }
  const label = labelInput.value.trim();
  const alarm = { id: Date.now(), time, label, enabled: true };
  alarms.push(alarm);
  alarms.sort((a, b) => a.time.localeCompare(b.time));
  save();
  render();
  timeInput.value = '';
  labelInput.value = '';
  showToast('Alarm added');
}

// ── Toggle / Delete ────────────────────────────────────
function toggleAlarm(id) {
  const a = alarms.find(x => x.id === id);
  if (a) a.enabled = !a.enabled;
  save();
  render();
}

function deleteAlarm(id) {
  alarms = alarms.filter(x => x.id !== id);
  save();
  render();
  showToast('Alarm removed');
}

// ── Render ─────────────────────────────────────────────
function render() {
  const items = alarmList.querySelectorAll('.alarm-item');
  items.forEach(el => el.remove());

  emptyState.style.display = alarms.length === 0 ? '' : 'none';

  alarms.forEach(a => {
    const li = document.createElement('li');
    li.className = `alarm-item${a.enabled ? '' : ' off'}`;
    li.id = `alarm-${a.id}`;
    li.innerHTML = `
      <span class="alarm-time">${a.time}</span>
      <span class="alarm-label">${escHtml(a.label)}</span>
      <label class="toggle" aria-label="Toggle alarm">
        <input type="checkbox" ${a.enabled ? 'checked' : ''}
               onchange="toggleAlarm(${a.id})" />
        <span class="toggle-track"></span>
      </label>
      <button class="delete-btn" onclick="deleteAlarm(${a.id})"
              aria-label="Delete alarm">✕</button>
    `;
    alarmList.appendChild(li);
  });
}

// ── Helpers ────────────────────────────────────────────
function save() {
  localStorage.setItem('alarms', JSON.stringify(alarms));
}

function showToast(msg) {
  clearTimeout(toastTimer);
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
}

function escHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

render();
