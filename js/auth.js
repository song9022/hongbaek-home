/* ==========================================================================
   2인 오너 로그인 / 계정 전환 / 프로필 연동
   ========================================================================== */
function getCurrentOwner() {
  return state.auth.owners.find(o => o.id === currentOwnerId) || null;
}

function getOwnerWithChar(ownerId) {
  const owner = state.auth.owners.find(o => o.id === ownerId) || state.auth.owners[0];
  const charObj = state.pair.chars.find(c => c.id === owner.charId) || state.pair.chars[0];
  return { owner, charObj };
}

function syncSpeakersToOwner(owner) {
  if (!owner) return;
  chatSpeakerId = owner.charId;
  cocSpeakerId = owner.charId;
}

let pendingLoginOwnerId = null;

function renderLoginOverlay(forceOpen = false) {
  const el = document.getElementById('loginOverlay');
  if (!el) return;

  const shouldShow = forceOpen || (state.auth.requireLogin && !getCurrentOwner());
  if (!shouldShow) {
    el.classList.remove('open');
    return;
  }

  if (!pendingLoginOwnerId) {
    pendingLoginOwnerId = currentOwnerId || state.auth.owners[0].id;
  }
  const selected = getOwnerWithChar(pendingLoginOwnerId);
  const needsPin = !!(selected.owner.pin && selected.owner.pin.trim());

  el.innerHTML = `
    <div class="login-shell">
      <div class="tag-chip" style="margin-bottom:10px;">✦ ${esc(state.pair.pairName)} PAIR HOME LOGIN ✦</div>
      <h2 style="font-size:1.45rem;margin-bottom:6px;">어느 오너로 입장할까요?</h2>
      <p style="font-size:0.86rem;color:var(--text-sub);">계정을 선택하면 실시간 톡·CoC 플레이방·클리커 기록이 해당 캐릭터 오너로 자동 분리됩니다.</p>

      <div class="login-cards">
        ${state.auth.owners.map(o => {
          const ch = state.pair.chars.find(c => c.id === o.charId) || state.pair.chars[0];
          const isSel = pendingLoginOwnerId === o.id;
          return `
            <div class="owner-login-card ${isSel ? 'selected' : ''}" onclick="selectLoginOwner('${o.id}')">
              <div class="owner-avatar-lg" style="border-color:${esc(ch.color)}">
                ${ch.avatar ? `<img src="${ch.avatar}" alt="${esc(ch.name)}" />` : `<span style="color:${esc(ch.color)}">${esc(ch.name.slice(0, 1))}</span>`}
              </div>
              <div style="font-weight:700;font-size:1.05rem;">
                <span class="pair-dot" style="display:inline-block;background:${esc(ch.color)};margin-right:5px;"></span>${esc(ch.name)}
              </div>
              <div style="font-family:var(--font-ui);font-size:0.82rem;color:var(--text-sub);font-weight:600;">
                오너: ${esc(o.ownerName)}
              </div>
              ${o.statusMsg ? `<div style="font-size:0.78rem;color:var(--text-muted);margin-top:2px;">“${esc(o.statusMsg)}”</div>` : ''}
              <div style="font-family:var(--font-ui);font-size:0.7rem;color:var(--text-muted);">
                ${o.pin ? '🔒 PIN 잠금 사용 중' : '🔓 바로 입장 가능'}
                ${o.lastLogin ? ` · 최근 ${esc(o.lastLogin.slice(5))}` : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>

      ${needsPin ? `
        <div style="max-width:280px;margin:0 auto 14px;">
          <input type="password" id="loginPinInput" class="input" placeholder="${esc(selected.owner.ownerName)} PIN 입력" style="text-align:center;" />
        </div>
      ` : ''}

      <div class="btn-row" style="justify-content:center;">
        <button class="btn btn-primary" style="padding:10px 26px;font-size:0.9rem;" onclick="confirmOwnerLogin()">
          ${esc(selected.charObj.name)} (${esc(selected.owner.ownerName)})로 입장하기
        </button>
        ${forceOpen && getCurrentOwner() ? `<button class="btn" onclick="closeLoginOverlay()">취소</button>` : ''}
      </div>
    </div>
  `;

  el.classList.add('open');

  document.getElementById('loginPinInput')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') confirmOwnerLogin();
  });
}

window.selectLoginOwner = (ownerId) => {
  pendingLoginOwnerId = ownerId;
  renderLoginOverlay(true);
};

window.closeLoginOverlay = () => {
  document.getElementById('loginOverlay')?.classList.remove('open');
};

window.confirmOwnerLogin = async () => {
  const { owner, charObj } = getOwnerWithChar(pendingLoginOwnerId);
  if (owner.pin && owner.pin.trim()) {
    const entered = (document.getElementById('loginPinInput')?.value || '').trim();
    if (entered !== owner.pin.trim()) {
      showToast('PIN 번호가 일치하지 않습니다.');
      return;
    }
  }
  currentOwnerId = owner.id;
  sessionStorage.setItem('pairhome_owner_id', owner.id);
  owner.lastLogin = nowStr();
  syncSpeakersToOwner(owner);
  await saveState();
  closeLoginOverlay();
  renderAll();
  showToast(`${charObj.name} 오너(${owner.ownerName})로 로그인되었습니다.`);
};

window.openOwnerQuickMenu = () => {
  const active = getCurrentOwner();
  if (!active) {
    renderLoginOverlay(true);
    return;
  }
  const { owner, charObj } = getOwnerWithChar(active.id);
  openModal(`
    <div class="section-bar">
      <div class="section-title">👤 현재 접속 오너</div>
      <button class="btn btn-sm" onclick="closeModal()">닫기</button>
    </div>
    <div style="display:flex;align-items:center;gap:16px;margin-bottom:16px;">
      <div class="owner-avatar-lg" style="border-color:${esc(charObj.color)}">
        ${charObj.avatar ? `<img src="${charObj.avatar}" alt="" />` : esc(charObj.name.slice(0, 1))}
      </div>
      <div>
        <div style="font-size:1.12rem;font-weight:700;">${esc(charObj.name)} </div>
        <div style="font-family:var(--font-ui);font-size:0.86rem;color:var(--text-sub);margin-top:2px;">오너 이름: ${esc(owner.ownerName)}</div>
        <div style="font-family:var(--font-ui);font-size:0.75rem;color:var(--text-muted);margin-top:3px;">최근 접속: ${esc(owner.lastLogin || '방금')}</div>
      </div>
    </div>
    <div class="form-stack">
      <div>
        <label class="form-label">내 오너 상태 한마디 (대문/로그인 화면 표시)</label>
        <input class="input" id="quickStatusInput" value="${esc(owner.statusMsg || '')}" placeholder="상태 메시지를 입력하세요..." />
      </div>
      <div class="btn-row" style="justify-content:space-between;margin-top:6px;">
        <div class="btn-row">
          <button class="btn btn-sm" onclick="closeModal();renderLoginOverlay(true);">🔄 다른 오너로 전환</button>
          <button class="btn btn-sm btn-danger" onclick="logoutOwner()">로그아웃</button>
        </div>
        <button class="btn btn-primary btn-sm" onclick="saveQuickOwnerStatus()">상태 저장</button>
      </div>
    </div>
  `);
};

window.saveQuickOwnerStatus = async () => {
  const owner = getCurrentOwner();
  if (!owner) return;
  owner.statusMsg = document.getElementById('quickStatusInput').value.trim();
  await saveState();
  closeModal();
  renderAll();
  showToast('상태 메시지가 업데이트되었습니다.');
};

window.logoutOwner = () => {
  currentOwnerId = null;
  sessionStorage.removeItem('pairhome_owner_id');
  closeModal();
  renderLoginOverlay(true);
};
/* ==========================================================================
   2인 오너 로그인 / 계정 전환 / 프로필 연동
   ========================================================================== */
function getCurrentOwner() {
  return state.auth.owners.find(o => o.id === currentOwnerId) || null;
}

function getOwnerWithChar(ownerId) {
  const owner = state.auth.owners.find(o => o.id === ownerId) || state.auth.owners[0];
  const charObj = state.pair.chars.find(c => c.id === owner.charId) || state.pair.chars[0];
  return { owner, charObj };
}

function syncSpeakersToOwner(owner) {
  if (!owner) return;
  chatSpeakerId = owner.charId;
  cocSpeakerId = owner.charId;
}

let pendingLoginOwnerId = null;

function renderLoginOverlay(forceOpen = false) {
  const el = document.getElementById('loginOverlay');
  if (!el) return;

  const shouldShow = forceOpen || (state.auth.requireLogin && !getCurrentOwner());
  if (!shouldShow) {
    el.classList.remove('open');
    return;
  }

  if (!pendingLoginOwnerId) {
    pendingLoginOwnerId = currentOwnerId || state.auth.owners[0].id;
  }
  const selected = getOwnerWithChar(pendingLoginOwnerId);
  const needsPin = !!(selected.owner.pin && selected.owner.pin.trim());

  el.innerHTML = `
    <div class="login-shell">
      <div class="tag-chip" style="margin-bottom:10px;">✦ ${esc(state.pair.pairName)} PAIR HOME LOGIN ✦</div>
      <h2 style="font-size:1.45rem;margin-bottom:6px;">어느 오너로 입장할까요?</h2>
      <p style="font-size:0.86rem;color:var(--text-sub);">계정을 선택하면 실시간 톡·CoC 플레이방·클리커 기록이 해당 캐릭터 오너로 자동 분리됩니다.</p>

      <div class="login-cards">
        ${state.auth.owners.map(o => {
          const ch = state.pair.chars.find(c => c.id === o.charId) || state.pair.chars[0];
          const isSel = pendingLoginOwnerId === o.id;
          return `
            <div class="owner-login-card ${isSel ? 'selected' : ''}" onclick="selectLoginOwner('${o.id}')">
              <div class="owner-avatar-lg" style="border-color:${esc(ch.color)}">
                ${ch.avatar ? `<img src="${ch.avatar}" alt="${esc(ch.name)}" />` : `<span style="color:${esc(ch.color)}">${esc(ch.name.slice(0, 1))}</span>`}
              </div>
              <div style="font-weight:700;font-size:1.05rem;">
                <span class="pair-dot" style="display:inline-block;background:${esc(ch.color)};margin-right:5px;"></span>${esc(ch.name)}
              </div>
              <div style="font-family:var(--font-ui);font-size:0.82rem;color:var(--text-sub);font-weight:600;">
                오너: ${esc(o.ownerName)}
              </div>
              ${o.statusMsg ? `<div style="font-size:0.78rem;color:var(--text-muted);margin-top:2px;">“${esc(o.statusMsg)}”</div>` : ''}
              <div style="font-family:var(--font-ui);font-size:0.7rem;color:var(--text-muted);">
                ${o.pin ? '🔒 PIN 잠금 사용 중' : '🔓 바로 입장 가능'}
                ${o.lastLogin ? ` · 최근 ${esc(o.lastLogin.slice(5))}` : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>

      ${needsPin ? `
        <div style="max-width:280px;margin:0 auto 14px;">
          <input type="password" id="loginPinInput" class="input" placeholder="${esc(selected.owner.ownerName)} PIN 입력" style="text-align:center;" />
        </div>
      ` : ''}

      <div class="btn-row" style="justify-content:center;">
        <button class="btn btn-primary" style="padding:10px 26px;font-size:0.9rem;" onclick="confirmOwnerLogin()">
          ${esc(selected.charObj.name)} (${esc(selected.owner.ownerName)})로 입장하기
        </button>
        ${forceOpen && getCurrentOwner() ? `<button class="btn" onclick="closeLoginOverlay()">취소</button>` : ''}
      </div>
    </div>
  `;

  el.classList.add('open');

  document.getElementById('loginPinInput')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') confirmOwnerLogin();
  });
}

window.selectLoginOwner = (ownerId) => {
  pendingLoginOwnerId = ownerId;
  renderLoginOverlay(true);
};

window.closeLoginOverlay = () => {
  document.getElementById('loginOverlay')?.classList.remove('open');
};

window.confirmOwnerLogin = async () => {
  const { owner, charObj } = getOwnerWithChar(pendingLoginOwnerId);
  if (owner.pin && owner.pin.trim()) {
    const entered = (document.getElementById('loginPinInput')?.value || '').trim();
    if (entered !== owner.pin.trim()) {
      showToast('PIN 번호가 일치하지 않습니다.');
      return;
    }
  }
  currentOwnerId = owner.id;
  sessionStorage.setItem('pairhome_owner_id', owner.id);
  owner.lastLogin = nowStr();
  syncSpeakersToOwner(owner);
  await saveState();
  closeLoginOverlay();
  renderAll();
  showToast(`${charObj.name} 오너(${owner.ownerName})로 로그인되었습니다.`);
};

window.openOwnerQuickMenu = () => {
  const active = getCurrentOwner();
  if (!active) {
    renderLoginOverlay(true);
    return;
  }
  const { owner, charObj } = getOwnerWithChar(active.id);
  openModal(`
    <div class="section-bar">
      <div class="section-title">👤 현재 접속 오너</div>
      <button class="btn btn-sm" onclick="closeModal()">닫기</button>
    </div>
    <div style="display:flex;align-items:center;gap:16px;margin-bottom:16px;">
      <div class="owner-avatar-lg" style="border-color:${esc(charObj.color)}">
        ${charObj.avatar ? `<img src="${charObj.avatar}" alt="" />` : esc(charObj.name.slice(0, 1))}
      </div>
      <div>
        <div style="font-size:1.12rem;font-weight:700;">${esc(charObj.name)} </div>
        <div style="font-family:var(--font-ui);font-size:0.86rem;color:var(--text-sub);margin-top:2px;">오너 이름: ${esc(owner.ownerName)}</div>
        <div style="font-family:var(--font-ui);font-size:0.75rem;color:var(--text-muted);margin-top:3px;">최근 접속: ${esc(owner.lastLogin || '방금')}</div>
      </div>
    </div>
    <div class="form-stack">
      <div>
        <label class="form-label">내 오너 상태 한마디 (대문/로그인 화면 표시)</label>
        <input class="input" id="quickStatusInput" value="${esc(owner.statusMsg || '')}" placeholder="상태 메시지를 입력하세요..." />
      </div>
      <div class="btn-row" style="justify-content:space-between;margin-top:6px;">
        <div class="btn-row">
          <button class="btn btn-sm" onclick="closeModal();renderLoginOverlay(true);">🔄 다른 오너로 전환</button>
          <button class="btn btn-sm btn-danger" onclick="logoutOwner()">로그아웃</button>
        </div>
        <button class="btn btn-primary btn-sm" onclick="saveQuickOwnerStatus()">상태 저장</button>
      </div>
    </div>
  `);
};

window.saveQuickOwnerStatus = async () => {
  const owner = getCurrentOwner();
  if (!owner) return;
  owner.statusMsg = document.getElementById('quickStatusInput').value.trim();
  await saveState();
  closeModal();
  renderAll();
  showToast('상태 메시지가 업데이트되었습니다.');
};

window.logoutOwner = () => {
  currentOwnerId = null;
  sessionStorage.removeItem('pairhome_owner_id');
  closeModal();
  renderLoginOverlay(true);
};