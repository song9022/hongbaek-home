/* ==========================================================================
   테마, 별가루, 파비콘, 커스텀 커서, 폴더형 왼쪽 메뉴(로고 포함), 상단 헤더
   ========================================================================== */
let stars = [];
let starAnimId = null;
let cursorTrailEl = null;

function applyFavicon() {
  const link = document.getElementById('dynamicFavicon');
  if (!link) return;
  if (state.site.favicon) {
    link.href = state.site.favicon;
    return;
  }
  if (state.site.logoImage) {
    link.href = state.site.logoImage;
    return;
  }
  const em = state.site.logoEmoji || '🌌';
  link.href = `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>${encodeURIComponent(em)}</text></svg>`;
}

function makeEmojiCursorDataUrl(emoji) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'><text x='2' y='24' font-size='22'>${emoji}</text></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 4 4, auto`;
}

function applyCursor() {
  const type = state.theme.cursorType || 'default';
  const customImg = state.theme.cursorImage || '';

  if (type === 'star') {
    document.body.style.cursor = makeEmojiCursorDataUrl('✦');
  } else if (type === 'heart') {
    document.body.style.cursor = makeEmojiCursorDataUrl('🩷');
  } else if (type === 'sparkle') {
    document.body.style.cursor = makeEmojiCursorDataUrl('🪄');
  } else if (type === 'custom' && customImg) {
    document.body.style.cursor = `url("${customImg}") 4 4, auto`;
  } else {
    document.body.style.cursor = '';
  }
}

function initCursorFollower() {
  if (cursorTrailEl) return;
  cursorTrailEl = document.createElement('div');
  cursorTrailEl.id = 'cursorFollower';
  cursorTrailEl.style.cssText = `
    position:fixed; left:0; top:0; z-index:450; pointer-events:none;
    font-size:15px; opacity:0; transform:translate(-50%,-50%);
    transition:opacity 0.15s ease;
  `;
  document.body.appendChild(cursorTrailEl);

  window.addEventListener('pointermove', (e) => {
    const t = state.theme.cursorType;
    if (t === 'star' || t === 'heart' || t === 'sparkle') {
      cursorTrailEl.textContent = t === 'star' ? '✧' : (t === 'heart' ? '♡' : '✦');
      cursorTrailEl.style.left = (e.clientX + 12) + 'px';
      cursorTrailEl.style.top = (e.clientY + 12) + 'px';
      cursorTrailEl.style.opacity = '0.72';
    } else {
      cursorTrailEl.style.opacity = '0';
    }
  });
}

/* 글씨체: 이름은 여기, 실제 글꼴 연결은 style.css의 .font-* 에 있다 */
const SITE_FONTS = [
  ['chosun', '고운바탕 (감성 명조)'],
  ['chosunilbo', '조선일보명조체 (신문 명조)'],
  ['ridi', '리디바탕체 (전자책 명조)'],
  ['dodum', '고운돋움 (부드러운 손글씨)'],
  ['noto', '노토산스 (깔끔한 고딕)'],
  ['pretendard', '프리텐다드체 (또렷한 고딕)'],
  ['esamanru', '이사만루체 (도톰한 고딕)']
];
const siteFontOptions = current => SITE_FONTS.map(([id, name]) => `<option value="${id}" ${id === (current || 'chosun') ? 'selected' : ''}>${name}</option>`).join('');

// 프리텐다드는 쓰는 글자만 나눠 받는 목록 파일이 커서, 고른 사람만 받는다
function loadSiteFont(id) {
  if (id !== 'pretendard' || document.getElementById('pretendardCss')) return;
  const link = document.createElement('link');
  link.id = 'pretendardCss';
  link.rel = 'stylesheet';
  link.href = 'https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.css';
  document.head.appendChild(link);
}

window.previewSiteFont = (id) => {
  loadSiteFont(id);
  document.getElementById('fontPreview').className = `font-preview font-${id}`;
};

function applyTheme() {
  const t = state.theme;
  loadSiteFont(t.font);
  document.body.className = `font-${t.font || 'chosun'}`;
  if (t.name === 'peach') document.body.classList.add('theme-peach');
  else if (t.name === 'mint') document.body.classList.add('theme-mint');
  else if (t.name === 'night') document.body.classList.add('theme-night');
  if (currentTab === 'home') document.body.classList.add('is-home');

  applyFavicon();
  applyCursor();

  const bgLayer = document.getElementById('customBgLayer');
  const bgOverlay = document.getElementById('customBgOverlay');
  if (t.bgImage) {
    bgLayer.style.backgroundImage = `url("${t.bgImage}")`;
    bgLayer.style.filter = `blur(${t.blur || 0}px)`;
    bgOverlay.style.background = `rgba(255, 255, 255, ${(t.overlay ?? 20) / 100})`;
  } else {
    bgLayer.style.backgroundImage = '';
    bgLayer.style.filter = '';
    bgOverlay.style.background = 'transparent';
  }

  const canvas = document.getElementById('stardustCanvas');
  if (t.stardust) {
    canvas.style.display = 'block';
    startStardust();
  } else {
    canvas.style.display = 'none';
    if (starAnimId) cancelAnimationFrame(starAnimId);
    starAnimId = null;
  }
}

function startStardust() {
  const canvas = document.getElementById('stardustCanvas');
  const ctx = canvas.getContext('2d');
  const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  resize();
  window.onresize = resize;

  if (!stars.length) {
    stars = Array.from({ length: 58 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: Math.random() * 2.1 + 0.7,
      vy: -(Math.random() * 0.28 + 0.08),
      a: Math.random() * Math.PI * 2
    }));
  }

  if (starAnimId) cancelAnimationFrame(starAnimId);
  const draw = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const s of stars) {
      s.y += s.vy;
      s.a += 0.02;
      if (s.y < -6) {
        s.y = canvas.height + 6;
        s.x = Math.random() * canvas.width;
      }
      const alpha = 0.25 + Math.abs(Math.sin(s.a)) * 0.65;
      ctx.beginPath();
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    starAnimId = requestAnimationFrame(draw);
  };
  draw();
}

let openFolderId = null;

function renderSidebar() {
  const nav = document.getElementById('sidebarNav');
  const logoInner = state.site.logoImage
    ? `<img src="${state.site.logoImage}" alt="홈 로고" />`
    : esc(state.site.logoEmoji || '🌌');

  const logoHtml = `
    <button
      class="nav-logo-btn"
      id="sidebarLogoBtn"
      title="홈 메인으로 이동 (우클릭: 로고 이미지 변경)"
      aria-label="홈 메인으로 이동"
    >${logoInner}</button>
  `;

  const menuById = new Map(state.menus.map(m => [m.id, m]));
  const folders = state.menuFolders || DEFAULT_MENU_FOLDERS;

  const foldersHtml = folders.map(fld => {
    const childMenus = (fld.items || [])
      .filter(id => id !== 'home' && id !== 'settings')
      .map(id => menuById.get(id))
      .filter(Boolean);
    if (!childMenus.length) return '';

    const hasActive = childMenus.some(m => m.id === currentTab);
    const isOpen = openFolderId === fld.id;
    const fldIcon = fld.iconImage
      ? `<img class="nav-folder-icon" src="${fld.iconImage}" alt="${esc(fld.name)}" />`
      : `<span class="nav-folder-icon">${esc(fld.emoji || '📁')}</span>`;

    const itemsHtml = childMenus.map(m => `
      <button
        type="button"
        class="nav-btn ${currentTab === m.id ? 'active' : ''}"
        data-id="${m.id}"
        data-tooltip="${esc(m.name)}"
        title="${esc(m.name)}"
        aria-label="${esc(m.name)}"
      >
        ${m.iconImage
          ? `<img class="nav-icon-img" src="${m.iconImage}" alt="${esc(m.name)}" />`
          : `<span class="nav-icon-emoji">${esc(m.emoji)}</span>`
        }
      </button>
    `).join('');

    return `
      <div class="nav-folder-group ${isOpen ? 'is-open' : ''}">
        <button
          type="button"
          class="nav-folder-btn ${hasActive ? 'has-active' : ''}"
          data-folder-id="${fld.id}"
          data-tooltip="${esc(fld.name)}"
          title="${esc(fld.name)}"
          aria-expanded="${isOpen}"
        >
          ${fldIcon}
          <span class="nav-folder-name"><b>${esc(fld.name)}</b><i aria-hidden="true"></i></span>
        </button>
        <div class="nav-folder-items">
          ${itemsHtml}
        </div>
      </div>
    `;
  }).join('');

  // 설정은 폴더 없이 단독 아이콘으로 표시
  const settingsMenu = menuById.get('settings') || { id: 'settings', name: '설정 & 백업', emoji: '⚙️', iconImage: '' };
  const settingsHtml = `
    <button
      type="button"
      class="nav-btn ${currentTab === 'settings' ? 'active' : ''} ${isBackupDue() ? 'needs-backup' : ''}"
      data-id="settings"
      title="${esc(settingsMenu.name)}${isBackupDue() ? ' · 백업할 때가 됐어요' : ''}"
      data-tooltip="${esc(settingsMenu.name)}"
      aria-label="${esc(settingsMenu.name)}"
      style="margin-top: 8px;"
    >
      ${settingsMenu.iconImage
        ? `<img class="nav-icon-img" src="${settingsMenu.iconImage}" alt="${esc(settingsMenu.name)}" />`
        : `<span class="nav-icon-emoji">${esc(settingsMenu.emoji)}</span>`
      }
      ${isBackupDue() ? '<span class="backup-dot"></span>' : ''}
    </button>
  `;

  nav.innerHTML = logoHtml + foldersHtml + settingsHtml;

  document.getElementById('sidebarLogoBtn')?.addEventListener('click', () => goTab('home'));

  document.getElementById('sidebarLogoBtn')?.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    quickIconTargetMenuId = '__site_logo__';
    document.getElementById('quickIconInput').click();
  });

  // 메뉴 폴더 클릭 시 아래쪽에 리스트 펼치기 / 한 번 더 클릭 시 접기
  nav.querySelectorAll('.nav-folder-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const clickedId = btn.dataset.folderId;
      openFolderId = openFolderId === clickedId ? null : clickedId;
      renderSidebar();
    });
    btn.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      quickIconTargetMenuId = `__folder__:${btn.dataset.folderId}`;
      document.getElementById('quickIconInput').click();
    });
  });

  nav.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (isPhoneLayout()) openFolderId = null; // 휴대폰에서는 고르면 메뉴를 접는다
      goTab(btn.dataset.id);
    });
    btn.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      quickIconTargetMenuId = btn.dataset.id;
      document.getElementById('quickIconInput').click();
    });
  });
}

function renderHeader() {
  const [c1, c2] = state.pair.chars;
  const activeOwner = getCurrentOwner();
  let ownerChipHtml = '';

  if (activeOwner) {
    const { owner, charObj } = getOwnerWithChar(activeOwner.id);
    ownerChipHtml = `
      <button class="owner-badge-btn" onclick="openOwnerQuickMenu()" title="계정 전환 / 상태 수정">
        <span class="owner-mini-avatar" style="border:1.5px solid ${esc(charObj.color)}">
          ${charObj.avatar ? `<img src="${charObj.avatar}" alt="" />` : esc(charObj.name.slice(0, 1))}
        </span>
        <span><strong>${esc(charObj.name)}</strong> · ${esc(owner.ownerName)}</span>
      </button>
    `;
  } else {
    ownerChipHtml = `
      <button class="owner-badge-btn" onclick="renderLoginOverlay(true)">
        <span>🔑 오너 로그인</span>
      </button>
    `;
  }

  document.title = `${state.site.title} — ${state.pair.pairName}`;
  document.getElementById('siteHeader').innerHTML = `
    <div class="site-brand">
      <div>
        <div class="site-title">${esc(state.site.title)}</div>
        <div class="site-subtitle">${esc(state.site.subtitle)}</div>
      </div>
    </div>
    <div class="header-right-bar">
      <span class="pair-pill"><span class="pair-dot" style="background:${esc(c1.color)}"></span>${esc(c1.name)}</span>
      <span style="color:var(--text-muted);font-size:0.8rem;">×</span>
      <span class="pair-pill"><span class="pair-dot" style="background:${esc(c2.color)}"></span>${esc(c2.name)}</span>
      ${ownerChipHtml}
    </div>
  `;
}

document.addEventListener('DOMContentLoaded', () => {
  initCursorFollower();
  document.getElementById('quickIconInput')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file || !quickIconTargetMenuId) return;
    const dataUrl = await readFileAsDataURL(file);

    if (quickIconTargetMenuId === '__site_logo__') {
      state.site.logoImage = dataUrl;
      await saveState();
      renderAll();
      showToast('메뉴 상단 로고 이미지가 변경되었습니다.');
    } else if (quickIconTargetMenuId.startsWith('__folder__:')) {
      const folderId = quickIconTargetMenuId.replace('__folder__:', '');
      const fld = (state.menuFolders || []).find(f => f.id === folderId);
      if (fld) {
        fld.iconImage = dataUrl;
        await saveState();
        renderAll();
        showToast(`'${fld.name}' 폴더 아이콘이 변경되었습니다.`);
      }
    } else {
      const menu = state.menus.find(m => m.id === quickIconTargetMenuId);
      if (menu) {
        menu.iconImage = dataUrl;
        await saveState();
        renderAll();
        showToast(`'${menu.name}' 메뉴 아이콘이 변경되었습니다.`);
      }
    }
    e.target.value = '';
  });
});