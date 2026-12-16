let clickerAudioCtx = null;

function playClickerSoundFor(c) {
  if (!c) return;
  if (c.soundType === 'custom' && c.customSound) {
    const a = new Audio(c.customSound);
    a.play().catch(() => {});
    return;
  }

  try {
    if (!clickerAudioCtx) {
      clickerAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    const ctx = clickerAudioCtx;
    const now = ctx.currentTime;

    if (c.soundType === 'camera') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1450, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.045);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.055);
    } else if (c.soundType === 'bubble') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(360, now);
      osc.frequency.exponentialRampToValueAtTime(780, now + 0.07);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    } else {
      [0, 0.035].forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(idx === 0 ? 1150 : 1680, now + offset);
        osc.frequency.exponentialRampToValueAtTime(240, now + offset + 0.025);
        gain.gain.setValueAtTime(0.11, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.028);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.03);
      });
    }
  } catch {}
}

function renderFreeClickers() {
  const list = (state.clickers || []).filter(c => c.enabled !== false);
  if (!list.length) return '';

  return list.map((c, idx) => {
    const x = typeof c.x === 'number' ? c.x : (10 + idx * 16);
    const y = typeof c.y === 'number' ? c.y : 72;
    const size = typeof c.size === 'number' ? c.size : 104;

    const visual = c.image
      ? `<img id="clickerImg_${c.id}" src="${c.image}" alt="${esc(c.title || '클리커')}" />`
      : `<span class="clicker-emoji">${esc(c.emoji || '🍎')}</span>`;

    return `
      <div
        class="free-clicker-node"
        data-clicker-id="${c.id}"
        style="left:${x}%; top:${y}%;"
      >
        <div class="free-clicker-drag-bar" data-drag-id="${c.id}" title="드래그해서 위치 이동">
          <span>${c.locked ? '🔒' : '✥'} ${esc(c.title || `클리커 ${idx + 1}`)}</span>
          <button
            type="button"
            style="border:none;background:transparent;cursor:pointer;font-size:0.68rem;color:inherit;"
            onclick="event.stopPropagation();toggleClickerItemLock('${c.id}')"
          >${c.locked ? '해제' : '잠금'}</button>
        </div>

        <button
          type="button"
          class="free-clicker-btn"
          data-press-id="${c.id}"
          style="width:${size}px; height:${size}px;"
          aria-label="클리커 누르기"
        >
          ${visual}
        </button>

        <div class="free-clicker-count" id="clickerCount_${c.id}">
          ${(c.count || 0).toLocaleString()}
        </div>
      </div>
    `;
  }).join('');
}

function bindClickerEvents() {
  const canvas = document.getElementById('homeCanvasArea');
  if (!canvas) return;

  canvas.querySelectorAll('.free-clicker-node').forEach(node => {
    const id = node.dataset.clickerId;
    const c = (state.clickers || []).find(x => x.id === id);
    if (!c) return;

    const handle = node.querySelector('[data-drag-id]');
    const btn = node.querySelector('[data-press-id]');

    let dragging = false;
    let startX = 0, startY = 0;
    let origX = 0, origY = 0;

    handle?.addEventListener('pointerdown', (e) => {
      if (e.target.tagName === 'BUTTON') return;
      if (c.locked) {
        showToast('위치가 잠겨 있습니다. [해제]를 눌러 이동하세요.');
        return;
      }
      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      origX = c.x ?? 10;
      origY = c.y ?? 72;
      handle.setPointerCapture(e.pointerId);
    });

    handle?.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const rect = canvas.getBoundingClientRect();
      const dxPct = ((e.clientX - startX) / Math.max(1, rect.width)) * 100;
      const dyPct = ((e.clientY - startY) / Math.max(1, rect.height)) * 100;
      c.x = Math.max(0, Math.min(82, +(origX + dxPct).toFixed(2)));
      c.y = Math.max(0, Math.min(86, +(origY + dyPct).toFixed(2)));
      node.style.left = c.x + '%';
      node.style.top = c.y + '%';
    });

    handle?.addEventListener('pointerup', async () => {
      if (!dragging) return;
      dragging = false;
      await saveState();
    });

    btn?.addEventListener('pointerdown', async (e) => {
      btn.classList.add('pressed');
      if (c.pressedImage) {
        const imgEl = document.getElementById(`clickerImg_${c.id}`);
        if (imgEl) imgEl.src = c.pressedImage;
      }
      playClickerSoundFor(c);

      c.count = (c.count || 0) + 1;
      const activeOwnerId = currentOwnerId || 'owner_a';
      c.ownerCounts = c.ownerCounts || { owner_a: 0, owner_b: 0 };
      c.ownerCounts[activeOwnerId] = (c.ownerCounts[activeOwnerId] || 0) + 1;

      const pops = c.popTexts?.length ? c.popTexts : ['찰칵!'];
      const popEl = document.createElement('div');
      popEl.className = 'clicker-pop';
      popEl.textContent = pops[c.count % pops.length];
      popEl.style.left = (e.clientX || window.innerWidth / 2) + 'px';
      popEl.style.top = ((e.clientY || window.innerHeight / 2) - 14) + 'px';
      document.body.appendChild(popEl);
      setTimeout(() => popEl.remove(), 680);

      const lbl = document.getElementById(`clickerCount_${c.id}`);
      if (lbl) lbl.textContent = c.count.toLocaleString();

      await saveState();
    });

    const release = () => {
      btn?.classList.remove('pressed');
      if (c.image) {
        const imgEl = document.getElementById(`clickerImg_${c.id}`);
        if (imgEl) imgEl.src = c.image;
      }
    };
    btn?.addEventListener('pointerup', release);
    btn?.addEventListener('pointerleave', release);
    btn?.addEventListener('pointercancel', release);
  });
}

window.toggleClickerItemLock = async (id) => {
  const c = (state.clickers || []).find(x => x.id === id);
  if (!c) return;
  c.locked = !c.locked;
  await saveState();
  renderAll();
};
let clickerAudioCtx = null;

function playClickerSoundFor(c) {
  if (!c) return;
  if (c.soundType === 'custom' && c.customSound) {
    const a = new Audio(c.customSound);
    a.play().catch(() => {});
    return;
  }

  try {
    if (!clickerAudioCtx) {
      clickerAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    const ctx = clickerAudioCtx;
    const now = ctx.currentTime;

    if (c.soundType === 'camera') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1450, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.045);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.055);
    } else if (c.soundType === 'bubble') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(360, now);
      osc.frequency.exponentialRampToValueAtTime(780, now + 0.07);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    } else {
      [0, 0.035].forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(idx === 0 ? 1150 : 1680, now + offset);
        osc.frequency.exponentialRampToValueAtTime(240, now + offset + 0.025);
        gain.gain.setValueAtTime(0.11, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.028);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.03);
      });
    }
  } catch {}
}

function renderFreeClickers() {
  const list = (state.clickers || []).filter(c => c.enabled !== false);
  if (!list.length) return '';

  return list.map((c, idx) => {
    const x = typeof c.x === 'number' ? c.x : (10 + idx * 16);
    const y = typeof c.y === 'number' ? c.y : 72;
    const size = typeof c.size === 'number' ? c.size : 104;

    const visual = c.image
      ? `<img id="clickerImg_${c.id}" src="${c.image}" alt="${esc(c.title || '클리커')}" />`
      : `<span class="clicker-emoji">${esc(c.emoji || '🍎')}</span>`;

    return `
      <div
        class="free-clicker-node"
        data-clicker-id="${c.id}"
        style="left:${x}%; top:${y}%;"
      >
        <div class="free-clicker-drag-bar" data-drag-id="${c.id}" title="드래그해서 위치 이동">
          <span>${c.locked ? '🔒' : '✥'} ${esc(c.title || `클리커 ${idx + 1}`)}</span>
          <button
            type="button"
            style="border:none;background:transparent;cursor:pointer;font-size:0.68rem;color:inherit;"
            onclick="event.stopPropagation();toggleClickerItemLock('${c.id}')"
          >${c.locked ? '해제' : '잠금'}</button>
        </div>

        <button
          type="button"
          class="free-clicker-btn"
          data-press-id="${c.id}"
          style="width:${size}px; height:${size}px;"
          aria-label="클리커 누르기"
        >
          ${visual}
        </button>

        <div class="free-clicker-count" id="clickerCount_${c.id}">
          ${(c.count || 0).toLocaleString()}
        </div>
      </div>
    `;
  }).join('');
}

function bindClickerEvents() {
  const canvas = document.getElementById('homeCanvasArea');
  if (!canvas) return;

  canvas.querySelectorAll('.free-clicker-node').forEach(node => {
    const id = node.dataset.clickerId;
    const c = (state.clickers || []).find(x => x.id === id);
    if (!c) return;

    const handle = node.querySelector('[data-drag-id]');
    const btn = node.querySelector('[data-press-id]');

    let dragging = false;
    let startX = 0, startY = 0;
    let origX = 0, origY = 0;

    handle?.addEventListener('pointerdown', (e) => {
      if (e.target.tagName === 'BUTTON') return;
      if (c.locked) {
        showToast('위치가 잠겨 있습니다. [해제]를 눌러 이동하세요.');
        return;
      }
      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      origX = c.x ?? 10;
      origY = c.y ?? 72;
      handle.setPointerCapture(e.pointerId);
    });

    handle?.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const rect = canvas.getBoundingClientRect();
      const dxPct = ((e.clientX - startX) / Math.max(1, rect.width)) * 100;
      const dyPct = ((e.clientY - startY) / Math.max(1, rect.height)) * 100;
      c.x = Math.max(0, Math.min(82, +(origX + dxPct).toFixed(2)));
      c.y = Math.max(0, Math.min(86, +(origY + dyPct).toFixed(2)));
      node.style.left = c.x + '%';
      node.style.top = c.y + '%';
    });

    handle?.addEventListener('pointerup', async () => {
      if (!dragging) return;
      dragging = false;
      await saveState();
    });

    btn?.addEventListener('pointerdown', async (e) => {
      btn.classList.add('pressed');
      if (c.pressedImage) {
        const imgEl = document.getElementById(`clickerImg_${c.id}`);
        if (imgEl) imgEl.src = c.pressedImage;
      }
      playClickerSoundFor(c);

      c.count = (c.count || 0) + 1;
      const activeOwnerId = currentOwnerId || 'owner_a';
      c.ownerCounts = c.ownerCounts || { owner_a: 0, owner_b: 0 };
      c.ownerCounts[activeOwnerId] = (c.ownerCounts[activeOwnerId] || 0) + 1;

      const pops = c.popTexts?.length ? c.popTexts : ['찰칵!'];
      const popEl = document.createElement('div');
      popEl.className = 'clicker-pop';
      popEl.textContent = pops[c.count % pops.length];
      popEl.style.left = (e.clientX || window.innerWidth / 2) + 'px';
      popEl.style.top = ((e.clientY || window.innerHeight / 2) - 14) + 'px';
      document.body.appendChild(popEl);
      setTimeout(() => popEl.remove(), 680);

      const lbl = document.getElementById(`clickerCount_${c.id}`);
      if (lbl) lbl.textContent = c.count.toLocaleString();

      await saveState();
    });

    const release = () => {
      btn?.classList.remove('pressed');
      if (c.image) {
        const imgEl = document.getElementById(`clickerImg_${c.id}`);
        if (imgEl) imgEl.src = c.image;
      }
    };
    btn?.addEventListener('pointerup', release);
    btn?.addEventListener('pointerleave', release);
    btn?.addEventListener('pointercancel', release);
  });
}

window.toggleClickerItemLock = async (id) => {
  const c = (state.clickers || []).find(x => x.id === id);
  if (!c) return;
  c.locked = !c.locked;
  await saveState();
  renderAll();
};