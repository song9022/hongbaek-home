/* ==========================================================================
   IndexedDB 영구 저장소 & 공통 유틸리티
   ========================================================================== */
const DB_NAME = 'HongBaekPairHomeDB';
const DB_STORE = 'stateStore';
const DB_KEY = 'pairhome_v2';

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(DB_STORE)) {
        req.result.createObjectStore(DB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function loadStateFromDB() {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readonly');
      const req = tx.objectStore(DB_STORE).get(DB_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch (e) {
    try {
      const raw = localStorage.getItem(DB_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
}

async function saveStateToDB(data) {
  try {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).put(data, DB_KEY);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  } catch (e) {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(data));
    } catch {}
  }
}

async function saveState() {
  await saveStateToDB(state);
}

/* 공통 유틸리티 */
const uid = (p = 'id') => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

const esc = (s = '') => String(s).replace(/[&<>"']/g, m => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[m]));

const nowStr = () => {
  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const todayYMD = () => {
  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

function showToast(msg) {
  const el = document.getElementById('toastEl');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove('show'), 2200);
}

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsText(file, 'utf-8');
  });
}

/* 공통 모달 & 라이트박스 */
function openModal(html, wide = false) {
  const box = document.getElementById('modalBox');
  if (!box) return;
  box.className = wide ? 'modal-box wide' : 'modal-box';
  box.innerHTML = html;
  document.getElementById('modalBackdrop')?.classList.add('open');
}

function closeModal() {
  document.getElementById('modalBackdrop')?.classList.remove('open');
}

window.openLightbox = (src, title = '') => {
  openModal(`
    <div class="section-bar">
      <div class="section-title">${esc(title || '이미지 보기')}</div>
      <button class="btn btn-sm" onclick="closeModal()">닫기</button>
    </div>
    <img src="${src}" style="max-width:100%;max-height:76vh;display:block;margin:0 auto;border-radius:14px;" />
  `, true);
};

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('modalBackdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'modalBackdrop') closeModal();
  });
});
/* ==========================================================================
   IndexedDB 영구 저장소 & 공통 유틸리티
   ========================================================================== */
const DB_NAME = 'HongBaekPairHomeDB';
const DB_STORE = 'stateStore';
const DB_KEY = 'pairhome_v2';

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(DB_STORE)) {
        req.result.createObjectStore(DB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function loadStateFromDB() {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readonly');
      const req = tx.objectStore(DB_STORE).get(DB_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch (e) {
    try {
      const raw = localStorage.getItem(DB_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
}

async function saveStateToDB(data) {
  try {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).put(data, DB_KEY);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  } catch (e) {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(data));
    } catch {}
  }
}

async function saveState() {
  await saveStateToDB(state);
}

/* 공통 유틸리티 */
const uid = (p = 'id') => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

const esc = (s = '') => String(s).replace(/[&<>"']/g, m => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[m]));

const nowStr = () => {
  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const todayYMD = () => {
  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

function showToast(msg) {
  const el = document.getElementById('toastEl');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove('show'), 2200);
}

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsText(file, 'utf-8');
  });
}

/* 공통 모달 & 라이트박스 */
function openModal(html, wide = false) {
  const box = document.getElementById('modalBox');
  if (!box) return;
  box.className = wide ? 'modal-box wide' : 'modal-box';
  box.innerHTML = html;
  document.getElementById('modalBackdrop')?.classList.add('open');
}

function closeModal() {
  document.getElementById('modalBackdrop')?.classList.remove('open');
}

window.openLightbox = (src, title = '') => {
  openModal(`
    <div class="section-bar">
      <div class="section-title">${esc(title || '이미지 보기')}</div>
      <button class="btn btn-sm" onclick="closeModal()">닫기</button>
    </div>
    <img src="${src}" style="max-width:100%;max-height:76vh;display:block;margin:0 auto;border-radius:14px;" />
  `, true);
};

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('modalBackdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'modalBackdrop') closeModal();
  });
});