/* ==========================================================================
   Firebase 실시간 동기화 (계정 로그인 · 변경점 저장 · 상대 변경 반영)
   ========================================================================== */
const PairSync = (() => {
  const ROOT = 'pairhome';
  const BLOB_CHUNK = 2000000;

  let auth = null, db = null, user = null;
  let startApp = null, started = false;
  let shadow = null;      // 화면의 state가 기준으로 삼는 서버 트리 (내가 보낸 변경 포함)
  let confirmed = null;   // 서버가 저장을 확인한 트리 (오프라인 변경 복구용)
  let live = false;       // 서버 데이터와 연결되어 저장을 보낼 수 있는 상태
  let linking = false;
  let connected = false;
  let pendingWrites = 0;
  let pushing = null, pushAgain = false;
  let saveTimer = null;
  let lastError = '';
  const uploaded = new Set();
  const fetching = new Map();

  /* ---------------- 로그인 화면 ---------------- */
  function gate(html) {
    const el = document.getElementById('syncGate');
    if (!el) return;
    if (html === null) {
      el.classList.remove('open');
      el.innerHTML = '';
      return;
    }
    el.innerHTML = `<div class="login-shell sync-gate-shell">${html}</div>`;
    el.classList.add('open');
  }

  const gateMessage = (title, body, buttons = '') => gate(`
    <h2 style="font-size:1.35rem;margin-bottom:10px;">${title}</h2>
    <p style="font-size:0.88rem;color:var(--text-sub);line-height:1.8;">${body}</p>
    ${buttons ? `<div class="btn-row" style="justify-content:center;margin-top:18px;">${buttons}</div>` : ''}
  `);

  const AUTH_ERRORS = {
    'auth/invalid-credential': '이메일 또는 비밀번호가 맞지 않습니다.',
    'auth/invalid-login-credentials': '이메일 또는 비밀번호가 맞지 않습니다.',
    'auth/wrong-password': '이메일 또는 비밀번호가 맞지 않습니다.',
    'auth/user-not-found': '이메일 또는 비밀번호가 맞지 않습니다.',
    'auth/invalid-email': '이메일 형식을 확인해 주세요.',
    'auth/too-many-requests': '시도가 너무 많습니다. 잠시 후 다시 시도해 주세요.',
    'auth/network-request-failed': '인터넷 연결을 확인해 주세요.',
    'auth/operation-not-allowed': 'Firebase 콘솔에서 이메일/비밀번호 로그인을 켜 주세요.'
  };

  function showLogin() {
    gate(`
      <div class="tag-chip" style="margin-bottom:10px;">✦ PAIR HOME ✦</div>
      <h2 style="font-size:1.35rem;margin-bottom:6px;">페어홈 로그인</h2>
      <p style="font-size:0.86rem;color:var(--text-sub);margin-bottom:16px;">두 사람의 계정으로만 들어올 수 있어요.</p>
      <form id="syncLoginForm" class="form-stack" style="max-width:300px;margin:0 auto;">
        <input class="input" type="email" id="syncEmail" placeholder="이메일" autocomplete="username" required />
        <input class="input" type="password" id="syncPassword" placeholder="비밀번호" autocomplete="current-password" required />
        <div id="syncLoginError" role="alert" style="font-size:0.8rem;color:#c0392b;min-height:1.2em;"></div>
        <button class="btn btn-primary" type="submit" id="syncLoginBtn">로그인</button>
      </form>
    `);
    document.getElementById('syncLoginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('syncLoginBtn');
      const err = document.getElementById('syncLoginError');
      btn.disabled = true;
      err.textContent = '';
      try {
        await auth.signInWithEmailAndPassword(
          document.getElementById('syncEmail').value.trim(),
          document.getElementById('syncPassword').value
        );
      } catch (ex) {
        err.textContent = AUTH_ERRORS[ex.code] || `로그인하지 못했습니다. (${ex.code || ex.message})`;
        btn.disabled = false;
      }
    });
  }

  function showStatus() {
    const el = document.getElementById('syncStatus');
    if (!el) return;
    let cls = 'ok', text = '실시간 연결됨';
    if (!user) { el.hidden = true; return; }
    if (lastError) { cls = 'error'; text = lastError; }
    else if (!connected) { cls = 'offline'; text = '오프라인 · 연결되면 저장돼요'; }
    else if (!live) { cls = 'busy'; text = '불러오는 중…'; }
    else if (pendingWrites || pushing) { cls = 'busy'; text = '저장 중…'; }
    el.hidden = false;
    el.className = `sync-status ${cls}`;
    el.title = text;
    el.setAttribute('aria-label', text);
    el.textContent = cls === 'ok' ? '' : text;
  }

  /* ---------------- 이 기기 저장 ---------------- */
  const saveLocal = () => saveStateToDB(state, confirmed);
  function saveLocalSoon() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveLocal, 400);
  }

  /* ---------------- 이미지·긴 글 본문 ---------------- */
  async function loadBlob(hash) {
    if (SyncCodec.hasBlob(hash)) return true;
    if (fetching.has(hash)) return fetching.get(hash);
    const job = (async () => {
      const cached = await idbGet(`blob:${hash}`);
      if (typeof cached === 'string') {
        SyncCodec.registerBlob(hash, cached);
        return true;
      }
      const v = (await db.ref(`${ROOT}/blobs/${hash}`).once('value')).val();
      if (!v || !v.n) return false;
      let text = '';
      for (let i = 0; i < v.n; i++) text += v[`c${i}`];
      SyncCodec.registerBlob(hash, text);
      uploaded.add(hash);
      idbSet(`blob:${hash}`, text);
      return true;
    })().catch(() => false).finally(() => fetching.delete(hash));
    fetching.set(hash, job);
    return job;
  }

  async function loadMissingBlobs(tree) {
    const queue = [...SyncCodec.blobRefs(tree)].filter(h => !SyncCodec.hasBlob(h));
    if (!queue.length) return;
    let dirty = false, lastPaint = Date.now();
    const paint = () => {
      if (!dirty) return;
      dirty = false;
      lastPaint = Date.now();
      refreshState();
    };
    await Promise.all(Array.from({ length: 4 }, async () => {
      while (queue.length) {
        if (await loadBlob(queue.shift())) dirty = true;
        if (Date.now() - lastPaint > 1500) paint();
      }
    }));
    paint();
  }

  // 참조로 남아 있던 문자열을 본문으로 바꿔 다시 그린다
  function refreshState() {
    SyncCodec.reconcile(state, SyncCodec.decode(SyncCodec.encode(state, shadow)));
    saveLocalSoon();
    renderRemote();
  }

  async function uploadBlob(hash) {
    if (uploaded.has(hash)) return;
    const ref = db.ref(`${ROOT}/blobs/${hash}`);
    if (!(await ref.child('n').once('value')).exists()) {
      const text = SyncCodec.getBlob(hash);
      let n = 0;
      for (let i = 0; i < text.length; n++) {
        let end = Math.min(text.length, i + BLOB_CHUNK);
        const code = text.charCodeAt(end - 1);
        if (end < text.length && code >= 0xd800 && code <= 0xdbff) end--;
        await ref.child(`c${n}`).set(text.slice(i, end));
        i = end;
      }
      await ref.child('n').set(n);
    }
    uploaded.add(hash);
    idbSet(`blob:${hash}`, SyncCodec.getBlob(hash));
  }

  /* ---------------- 보내기 ---------------- */
  function push() {
    if (!live) return Promise.resolve();
    if (pushing) {
      pushAgain = true;
      return pushing;
    }
    pushing = (async () => {
      do {
        pushAgain = false;
        await pushOnce();
      } while (pushAgain);
    })().catch(reportWriteError).finally(() => {
      pushing = null;
      showStatus();
    });
    showStatus();
    return pushing;
  }

  async function pushOnce() {
    for (;;) {
      const next = SyncCodec.encode(state, shadow);
      const ops = SyncCodec.diff(shadow, next);
      if (!ops.length) return;

      // 본문이 먼저 올라가야 상대 화면에 깨진 이미지가 보이지 않는다
      const missing = [...SyncCodec.blobRefs(ops.map(o => o.value))].filter(h => SyncCodec.hasBlob(h) && !uploaded.has(h));
      if (missing.length) {
        for (const h of missing) await uploadBlob(h);
        continue; // 올리는 동안 바뀐 내용까지 다시 계산
      }

      const updates = {};
      for (const op of ops) {
        updates[op.path] = op.inc !== undefined ? firebase.database.ServerValue.increment(op.inc) : op.value;
      }
      shadow = next;
      pendingWrites++;
      showStatus();
      db.ref(`${ROOT}/state`).update(updates).then(() => {
        lastError = '';
      }, reportWriteError).finally(() => {
        pendingWrites--;
        if (!pendingWrites) {
          confirmed = shadow;
          saveLocalSoon();
        }
        showStatus();
      });
      return;
    }
  }

  function reportWriteError(err) {
    console.error('[sync]', err);
    const denied = /permission/i.test(err?.code || err?.message || '');
    lastError = denied ? '저장 실패 · 보안 규칙을 확인해 주세요' : '저장 실패 · 새로고침해 주세요';
    showStatus();
    showToast('서버에 저장하지 못했습니다. 방금 바꾼 내용을 확인해 주세요.');
  }

  /* ---------------- 받기 ---------------- */
  function onRemote(tree) {
    if (linking) return;
    if (!tree || !tree.schema) {
      if (!live) firstUpload();
      return;
    }
    if (!live && !shadow) {
      link(tree);
      return;
    }

    const incoming = SyncCodec.diff(shadow, tree);
    if (live && !incoming.length) return;

    // 아직 보내지 않은 내 변경은 서버 내용 위에 다시 얹는다
    const mine = SyncCodec.diff(shadow, SyncCodec.encode(state, shadow));
    confirmed = pendingWrites ? SyncCodec.apply(confirmed, incoming) : tree;
    shadow = tree;
    const wasLive = live;
    live = true;
    adopt(SyncCodec.apply(tree, mine));
    if (!wasLive && mine.length) push();
  }

  function adopt(tree) {
    SyncCodec.reconcile(state, SyncCodec.decode(tree));
    fillDefaults();
    saveLocalSoon();
    showStatus();
    renderRemote();
    loadMissingBlobs(tree);
  }

  function fillDefaults() {
    const def = createDefaultState();
    for (const k of Object.keys(def)) if (state[k] === undefined) state[k] = def[k];
    dropRemovedMenus(state);
  }

  /* ---------------- 처음 연결 ---------------- */
  function firstUpload() {
    linking = true;
    gateMessage(
      '서버가 비어 있어요',
      '지금 이 브라우저에 있는 데이터를 두 사람의 공용 데이터로 올릴게요.<br>기록이 더 많은 쪽의 브라우저에서 먼저 시작하는 것이 좋아요.',
      `<button class="btn" id="syncBackupBtn">⬇️ 백업 먼저 받기</button>
       <button class="btn btn-primary" id="syncUploadBtn">이 데이터로 시작하기</button>`
    );
    document.getElementById('syncBackupBtn').onclick = () => exportBackupJson();
    document.getElementById('syncUploadBtn').onclick = async () => {
      const latest = (await db.ref(`${ROOT}/state`).once('value')).val();
      linking = false;
      if (latest && latest.schema) { link(latest); return; } // 그 사이 상대가 먼저 올림
      shadow = {};
      confirmed = {};
      live = true;
      enterApp();
      await push();
    };
  }

  async function link(tree) {
    linking = true;
    const saved = await loadStateFromDB();
    const useServer = (merged) => {
      linking = false;
      shadow = tree;
      confirmed = tree;
      live = true;
      SyncCodec.reconcile(state, SyncCodec.decode(merged));
      enterApp();
      adopt(merged);
      push();
      // 고르는 동안 서버에서 바뀐 내용 반영
      db.ref(`${ROOT}/state`).once('value').then(s => onRemote(s.val()));
    };
    if (!saved) { useServer(tree); return; }

    await idbSet(`${DB_KEY}_before_sync`, saved);
    gateMessage(
      '이 브라우저에 따로 저장된 기록이 있어요',
      '<b>합치기</b>: 서버 내용을 기준으로 하고, 이 브라우저에만 있는 항목을 더해요.<br><b>서버 내용만 사용</b>: 이 브라우저의 기록은 합치지 않아요.',
      `<button class="btn" id="syncBackupBtn">⬇️ 백업 먼저 받기</button>
       <button class="btn" id="syncServerBtn">서버 내용만 사용</button>
       <button class="btn btn-primary" id="syncMergeBtn">합치기</button>`
    );
    document.getElementById('syncBackupBtn').onclick = () => exportBackupJson();
    document.getElementById('syncServerBtn').onclick = () => useServer(tree);
    document.getElementById('syncMergeBtn').onclick = () => useServer(
      SyncCodec.mergeMissing(tree, SyncCodec.encode(state), SyncCodec.encode(defaultsWithSamples()))
    );
  }

  // 합칠 때 예전 예시 항목이 다시 들어오지 않게 한다
  function defaultsWithSamples() {
    const def = createDefaultState();
    for (const x of SAMPLE_ITEMS) x.list(def)?.push({ id: x.id });
    return def;
  }

  function enterApp() {
    gate(null);
    started = true;
    startApp();
    showStatus();
  }

  /* ---------------- 상대 변경을 화면에 반영 (입력 중인 내용 보호) ---------------- */
  let pointerDown = false, dragging = false, composing = false, renderWaiting = false;
  const settle = () => setTimeout(() => { if (renderWaiting) renderRemote(); }, 0);
  document.addEventListener('pointerdown', () => { pointerDown = true; }, true);
  for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, () => { pointerDown = false; settle(); }, true);
  document.addEventListener('dragstart', () => { dragging = true; }, true);
  for (const t of ['dragend', 'drop']) document.addEventListener(t, () => { dragging = false; settle(); }, true);
  document.addEventListener('compositionstart', () => { composing = true; }, true);
  document.addEventListener('compositionend', () => { composing = false; settle(); }, true);
  document.addEventListener('focusout', () => { composing = false; settle(); }, true);
  window.addEventListener('blur', () => { pointerDown = false; settle(); });

  const nearBottom = el => el.scrollHeight - el.scrollTop - el.clientHeight < 60;

  function renderRemote() {
    if (!started) return;
    if (pointerDown || dragging) { renderWaiting = true; return; }
    const root = document.getElementById('viewRoot');
    const active = document.activeElement;
    const typing = root.contains(active) && active.matches('input,textarea') ? active : null;

    // 대화 입력창에 쓰는 중이면 입력창은 건드리지 않고 대화 내용만 바꾼다
    const chatty = { chatTextInput: [renderChat, ['.chat-rooms', '.chat-messages', '.chat-topbar']], cocInputBox: [renderCoc, ['.coc-log-feed', '.coc-scene-banner', '.coc-layout > div:first-child']] }[typing?.id];
    if (chatty) {
      renderWaiting = false;
      const fresh = document.createElement('div');
      chatty[0](fresh);
      for (const sel of chatty[1]) {
        const from = fresh.querySelector(sel), to = root.querySelector(sel);
        if (!from || !to || from.innerHTML === to.innerHTML && from.getAttribute('style') === to.getAttribute('style')) continue;
        const stick = nearBottom(to), top = to.scrollTop;
        to.innerHTML = from.innerHTML;
        if (from.hasAttribute('style')) to.setAttribute('style', from.getAttribute('style'));
        to.scrollTop = stick ? to.scrollHeight : top;
      }
      return;
    }
    if (typing && composing) { renderWaiting = true; return; }

    renderWaiting = false;
    const fields = () => [...root.querySelectorAll('input:not([type=file]),textarea,select')];
    const keyOf = (el, i) => el.id || `#${i}`;
    const drafts = new Map();
    fields().forEach((el, i) => {
      const toggles = el.type === 'checkbox' || el.type === 'radio';
      const dirty = el.tagName === 'SELECT'
        ? !!el.selectedOptions[0] && !el.selectedOptions[0].defaultSelected && [...el.options].some(o => o.defaultSelected)
        : (toggles ? el.checked !== el.defaultChecked : el.value !== el.defaultValue);
      const focused = el === active;
      if (!dirty && !focused) return;
      let sel = null;
      if (focused) { try { sel = [el.selectionStart, el.selectionEnd]; } catch {} }
      drafts.set(keyOf(el, i), { dirty, focused, toggles, value: toggles ? el.checked : el.value, sel, tag: el.tagName });
    });
    const scrolls = ['.chat-messages', '.coc-log-feed'].map((s) => {
      const el = root.querySelector(s);
      return el && !nearBottom(el) ? [s, el.scrollTop] : null;
    }).filter(Boolean);
    const pageY = window.scrollY;

    renderAll();

    fields().forEach((el, i) => {
      const d = drafts.get(keyOf(el, i));
      if (!d || d.tag !== el.tagName) return;
      if (d.dirty) { if (d.toggles) el.checked = d.value; else el.value = d.value; }
      if (d.focused) {
        el.focus({ preventScroll: true });
        if (d.sel && d.sel[0] !== null) { try { el.setSelectionRange(d.sel[0], d.sel[1]); } catch {} }
      }
    });
    for (const [s, top] of scrolls) { const el = root.querySelector(s); if (el) el.scrollTop = top; }
    if (window.scrollY !== pageY) window.scrollTo(0, pageY);
  }

  /* ---------------- 시작 ---------------- */
  function listen() {
    db.ref('.info/connected').on('value', (s) => { connected = !!s.val(); showStatus(); });
    db.ref(`${ROOT}/state`).on('value', s => onRemote(s.val()), (err) => {
      console.error('[sync]', err);
      live = false;
      lastError = '접근 거부됨';
      showStatus();
      gateMessage(
        '이 계정은 접근 권한이 없어요',
        `Firebase 콘솔 → Realtime Database → 규칙에 아래 UID가 들어 있는지 확인하고 새로고침해 주세요.<br><code style="user-select:all;word-break:break-all;">${esc(user.uid)}</code>`,
        '<button class="btn" onclick="PairSync.signOut()">다른 계정으로 로그인</button>'
      );
    });
  }

  async function boot(start) {
    startApp = start;
    if (typeof firebase === 'undefined') {
      gateMessage('연결 프로그램을 불러오지 못했어요', '인터넷 연결을 확인하고 새로고침해 주세요.');
      return;
    }
    gateMessage('불러오는 중…', '잠시만 기다려 주세요.');
    firebase.initializeApp(FIREBASE_CONFIG);
    auth = firebase.auth();
    db = firebase.database();
    const emu = ['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).has('emulator');
    if (emu) {
      auth.useEmulator('http://127.0.0.1:9099', { disableWarnings: true });
      db.useEmulator('127.0.0.1', 9000);
    }

    auth.onAuthStateChanged(async (u) => {
      if (!u) {
        if (user) { location.reload(); return; }
        showLogin();
        return;
      }
      if (user) return;
      user = u;
      gateMessage('불러오는 중…', '두 사람의 기록을 가져오고 있어요.');
      const [saved, base] = await Promise.all([loadStateFromDB(), idbGet(`${DB_KEY}_sync`)]);
      if (saved) state = hydrateState(saved);
      if (saved && base) {
        shadow = base;
        confirmed = base;
        enterApp(); // 이전에 받은 내용을 먼저 보여 주고 뒤에서 맞춘다
      }
      listen();
    });
  }

  return {
    boot,
    push,
    saveLocal,
    signOut: () => auth.signOut(),
    ownerKey: () => (user ? `pairhome_owner_${user.uid}` : null),
    hasMissingBlobs: () => [...SyncCodec.blobRefs(SyncCodec.encode(state, shadow))].some(h => !SyncCodec.hasBlob(h)),
    isBusy: () => !!pushing || pendingWrites > 0
  };
})();
