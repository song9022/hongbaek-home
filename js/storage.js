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

async function saveStateToDB(data, syncBase = null) {
  try {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).put(data, DB_KEY);
      // 서버와 마지막으로 맞춘 내용 (오프라인에서 바꾼 부분을 나중에 찾아내는 기준)
      if (syncBase) tx.objectStore(DB_STORE).put(syncBase, `${DB_KEY}_sync`);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  } catch (e) {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(data));
    } catch {}
  }
}

async function idbGet(key) {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const req = db.transaction(DB_STORE, 'readonly').objectStore(DB_STORE).get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return undefined;
  }
}

async function idbSet(key, value) {
  try {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).put(value, key);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  } catch {}
}

// 이 기기에 저장하고, 바뀐 부분만 서버로 보낸다 (오프라인에서도 멈추지 않도록 전송은 기다리지 않음)
async function saveState() {
  PairSync.push();
  await PairSync.saveLocal();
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

// 큰 사진은 줄여서 읽는다 (서버 용량과 로딩 속도를 위해)
async function readFileAsDataURL(file) {
  if (file && file.size > 400000 && /^image\/(jpeg|png|webp)$/.test(file.type)) {
    try {
      const bmp = await createImageBitmap(file);
      const ratio = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(bmp.width * ratio);
      canvas.height = Math.round(bmp.height * ratio);
      canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
      const small = canvas.toDataURL('image/webp', 0.88);
      if (small.length < file.size * 1.33) return small;
    } catch {}
  }
  return readRawDataURL(file);
}

function readRawDataURL(file) {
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

// 한글을 조합하는 중에 누른 Enter는 글자를 확정하는 것이므로 보내지 않는다
const isSendKey = e => e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229;

// 저장된 값과 다르게 고친 입력칸인가
function isFieldEdited(el) {
  if (el.type === 'file') return el.files.length > 0;
  if (el.type === 'checkbox' || el.type === 'radio') return el.checked !== el.defaultChecked;
  if (el.tagName === 'SELECT') {
    const first = [...el.options].find(o => o.defaultSelected) || el.options[0];
    return !!first && el.selectedOptions[0] !== first;
  }
  // 줄바꿈 표기나 색상값의 대소문자 차이는 고친 것으로 치지 않는다
  const norm = v => (el.type === 'color' ? v.toLowerCase() : v.replace(/\r\n?/g, '\n'));
  return norm(el.value) !== norm(el.defaultValue);
}

// 바깥을 누르거나 Esc·뒤로 가기로 닫을 때, 적던 내용이 있으면 먼저 물어본다
function dismissModal() {
  const edited = [...document.querySelectorAll('#modalBox input:not([type=hidden]), #modalBox textarea, #modalBox select')].some(isFieldEdited);
  if (!edited || confirm('적던 내용이 있어요. 저장하지 않고 닫을까요?')) closeModal();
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
  const backdrop = document.getElementById('modalBackdrop');
  // 창 안에서 글자를 끌다가 바깥에서 손을 떼는 것은 닫기로 보지 않는다
  let pressedOutside = false;
  backdrop?.addEventListener('pointerdown', (e) => { pressedOutside = e.target === backdrop; });
  backdrop?.addEventListener('click', (e) => {
    if (e.target === backdrop && pressedOutside) dismissModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !e.isComposing && backdrop?.classList.contains('open')) dismissModal();
  });
});