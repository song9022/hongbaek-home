/* ==========================================================================
   테마, 별가루 애니메이션, 왼쪽 투명 세로 메뉴, 상단 헤더
   ========================================================================== */
let stars = [];
let starAnimId = null;

function applyTheme() {
  const t = state.theme;
  document.body.className = `font-${t.font || 'chosun'}`;
  if (t.name === 'peach') document.body.classList.add('theme-peach');
  else if (t.name === 'mint') document.body.classList.add('theme-mint');
  else if (t.name === 'night') document.body.classList.add('theme-night');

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

function renderSidebar() {
  const nav = document.getElementById('sidebarNav');
  nav.innerHTML = state.menus.map(m => `
    <button
      class="nav-btn ${currentTab === m.id ? 'active' : ''}"
      data-id="${m.id}"
      data-tooltip="${esc(m.name)} (우클릭: 아이콘 변경)"
      aria-label="${esc(m.name)}"
    >
      ${m.iconImage
        ? `<img class="nav-icon-img" src="${m.iconImage}" alt="${esc(m.name)}" />`
        : `<span class="nav-icon-emoji">${esc(m.emoji)}</span>`
      }
    </button>
  `).join('');

  nav.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      currentTab = btn.dataset.id;
      renderAll();
    });
    // 우클릭으로 해당 메뉴 아이콘 이미지 바로 변경
    btn.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      quickIconTargetMenuId = btn.dataset.id;
      document.getElementById('quickIconInput').click();
    });
  });
}

function renderHeader() {
  const [c1, c2] = state.pair.chars;
  document.title = `${state.site.title} — ${state.pair.pairName}`;
  document.getElementById('siteHeader').innerHTML = `
    <div class="site-brand">
      <div class="site-logo">
        ${state.site.logoImage ? `<img src="${state.site.logoImage}" alt="logo" />` : esc(state.site.logoEmoji || '🌌')}
      </div>
      <div>
        <div class="site-title">${esc(state.site.title)}</div>
        <div class="site-subtitle">${esc(state.site.subtitle)}</div>
      </div>
    </div>
    <div class="header-pair-pills">
      <span class="pair-pill"><span class="pair-dot" style="background:${esc(c1.color)}"></span>${esc(c1.name)}</span>
      <span style="color:var(--text-muted);font-size:0.85rem;">×</span>
      <span class="pair-pill"><span class="pair-dot" style="background:${esc(c2.color)}"></span>${esc(c2.name)}</span>
    </div>
  `;
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('quickIconInput')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file || !quickIconTargetMenuId) return;
    const dataUrl = await readFileAsDataURL(file);
    const menu = state.menus.find(m => m.id === quickIconTargetMenuId);
    if (menu) {
      menu.iconImage = dataUrl;
      await saveState();
      renderAll();
      showToast(`'${menu.name}' 메뉴 아이콘이 변경되었습니다.`);
    }
    e.target.value = '';
  });
});