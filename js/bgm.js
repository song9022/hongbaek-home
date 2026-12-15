/* ==========================================================================
   BGM 플레이어 (YouTube 링크 / 오디오 파일·URL 재생 & 탭 전환 연속 재생)
   ========================================================================== */
let bgmIsPlaying = false;
let bgmAudioEl = null;

function extractYouTubeId(url = '') {
  const m = String(url).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([A-Za-z0-9_-]{6,})/);
  return m ? m[1] : '';
}

function getCurrentBgmTrack() {
  if (!state.bgm.tracks.length) return null;
  return state.bgm.tracks.find(t => t.id === state.bgm.currentTrackId) || state.bgm.tracks[0];
}

function syncBgmEngine() {
  const host = document.getElementById('bgmEngineHost');
  if (!host) return;
  const track = getCurrentBgmTrack();
  const vol = (state.bgm.volume ?? 65) / 100;

  if (bgmAudioEl) {
    bgmAudioEl.volume = vol;
    bgmAudioEl.loop = !!state.bgm.loop;
  }

  if (!track || !track.url || !bgmIsPlaying) {
    if (bgmAudioEl) bgmAudioEl.pause();
    host.innerHTML = '';
    return;
  }

  const ytId = extractYouTubeId(track.url);
  if (ytId) {
    if (bgmAudioEl) bgmAudioEl.pause();
    const loopParam = state.bgm.loop ? `&loop=1&playlist=${ytId}` : '';
    host.innerHTML = `<iframe src="https://www.youtube.com/embed/${ytId}?autoplay=1${loopParam}" allow="autoplay; encrypted-media"></iframe>`;
  } else {
    host.innerHTML = '';
    if (!bgmAudioEl) {
      bgmAudioEl = new Audio();
    }
    if (bgmAudioEl.src !== track.url) {
      bgmAudioEl.src = track.url;
    }
    bgmAudioEl.volume = vol;
    bgmAudioEl.loop = !!state.bgm.loop;
    bgmAudioEl.play().catch(() => {});
  }
}

function renderBgmWidget() {
  const track = getCurrentBgmTrack();
  return `
    <div class="soft-widget" id="bgmWidgetBox">
      <div class="section-bar" style="margin-bottom:10px;">
        <div class="section-title" style="font-size:0.98rem;">🎵 BGM</div>
        <button class="btn btn-sm" onclick="openBgmAddModal()">+ 곡 추가</button>
      </div>

      <div class="bgm-cover-row">
        <div class="bgm-disc ${bgmIsPlaying ? 'spinning' : ''}">${bgmIsPlaying ? '🎶' : '💿'}</div>
        <div style="flex:1;min-width:0;">
          <div style="font-weight:700;font-size:0.88rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(track?.title || '재생할 곡 없음')}</div>
          <div style="font-family:var(--font-ui);font-size:0.75rem;color:var(--text-sub);">${esc(track?.artist || (track?.url ? '연결됨' : '링크를 추가해 주세요'))}</div>
        </div>
      </div>

      <div class="bgm-controls">
        <button class="btn btn-sm" onclick="prevBgmTrack()" title="이전 곡">⏮</button>
        <button class="btn btn-primary btn-sm" style="padding:6px 16px;" onclick="toggleBgmPlay()">
          ${bgmIsPlaying ? '⏸ 일시정지' : '▶ 재생'}
        </button>
        <button class="btn btn-sm" onclick="nextBgmTrack()" title="다음 곡">⏭</button>
        <button class="btn btn-sm" onclick="toggleBgmLoop()" title="반복 재생">${state.bgm.loop ? '🔁 ON' : '➡️ 1회'}</button>
      </div>

      <div style="display:flex;align-items:center;gap:8px;font-family:var(--font-ui);font-size:0.74rem;color:var(--text-sub);">
        <span>🔊</span>
        <input type="range" min="0" max="100" value="${state.bgm.volume ?? 65}" oninput="setBgmVolume(+this.value)" style="flex:1;" />
        <span>${state.bgm.volume ?? 65}%</span>
      </div>

      <div class="bgm-track-list">
        ${state.bgm.tracks.map(t => `
          <div class="bgm-track-item ${t.id === track?.id ? 'active' : ''}" onclick="selectBgmTrack('${t.id}')">
            <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">♪ ${esc(t.title)}</span>
            ${state.bgm.tracks.length > 1 ? `<span onclick="event.stopPropagation();deleteBgmTrack('${t.id}')" style="color:var(--text-muted);">✕</span>` : ''}
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

window.toggleBgmPlay = () => {
  const track = getCurrentBgmTrack();
  if (!track || !track.url) {
    openBgmAddModal();
    return;
  }
  bgmIsPlaying = !bgmIsPlaying;
  syncBgmEngine();
  renderAll();
};

window.selectBgmTrack = async (id) => {
  state.bgm.currentTrackId = id;
  bgmIsPlaying = true;
  await saveState();
  syncBgmEngine();
  renderAll();
};

window.prevBgmTrack = async () => {
  const arr = state.bgm.tracks;
  if (!arr.length) return;
  const idx = Math.max(0, arr.findIndex(t => t.id === state.bgm.currentTrackId));
  state.bgm.currentTrackId = arr[(idx - 1 + arr.length) % arr.length].id;
  await saveState();
  syncBgmEngine();
  renderAll();
};

window.nextBgmTrack = async () => {
  const arr = state.bgm.tracks;
  if (!arr.length) return;
  const idx = Math.max(0, arr.findIndex(t => t.id === state.bgm.currentTrackId));
  state.bgm.currentTrackId = arr[(idx + 1) % arr.length].id;
  await saveState();
  syncBgmEngine();
  renderAll();
};

window.toggleBgmLoop = async () => {
  state.bgm.loop = !state.bgm.loop;
  await saveState();
  syncBgmEngine();
  renderAll();
};

window.setBgmVolume = async (v) => {
  state.bgm.volume = v;
  await saveState();
  syncBgmEngine();
};

window.openBgmAddModal = () => {
  openModal(`
    <div class="section-bar">
      <div class="section-title">🎵 BGM 추가</div>
      <button class="btn btn-sm" onclick="closeModal()">닫기</button>
    </div>
    <div class="form-stack">
      <div><label class="form-label">곡 제목</label><input class="input" id="bgm_title" placeholder="예: 밤바람 BGM" /></div>
      <div><label class="form-label">아티스트 / 메모</label><input class="input" id="bgm_artist" placeholder="예: 페어 테마" /></div>
      <div><label class="form-label">YouTube URL 또는 MP3/오디오 URL</label><input class="input" id="bgm_url" placeholder="https://youtu.be/... 또는 https://.../song.mp3" /></div>
      <div><label class="form-label">또는 로컬 오디오 파일 선택</label><input class="input" type="file" accept="audio/*" onchange="readFileAsDataURL(this.files[0]).then(u => { document.getElementById('bgm_url').value = u; if (!document.getElementById('bgm_title').value) document.getElementById('bgm_title').value = this.files[0].name.replace(/\.[^.]+$/, ''); })" /></div>
      <div class="btn-row" style="justify-content:flex-end;">
        <button class="btn" onclick="closeModal()">취소</button>
        <button class="btn btn-primary" onclick="saveBgmTrack()">추가 및 재생</button>
      </div>
    </div>
  `);
};

window.saveBgmTrack = async () => {
  const url = (document.getElementById('bgm_url')?.value || '').trim();
  if (!url) return showToast('재생할 링크나 파일을 입력하세요.');
  const title = (document.getElementById('bgm_title')?.value || '').trim() || '제목 없는 BGM';
  const artist = (document.getElementById('bgm_artist')?.value || '').trim();
  const id = uid('bgm');
  state.bgm.tracks.push({ id, title, artist, url });
  state.bgm.currentTrackId = id;
  bgmIsPlaying = true;
  await saveState();
  syncBgmEngine();
  closeModal();
  renderAll();
  showToast('BGM이 추가되었습니다.');
};

window.deleteBgmTrack = async (id) => {
  state.bgm.tracks = state.bgm.tracks.filter(t => t.id !== id);
  if (!state.bgm.tracks.length) {
    state.bgm.tracks.push({ id: 'bgm_1', title: '곡을 추가해 보세요', artist: '', url: '' });
    bgmIsPlaying = false;
  }
  state.bgm.currentTrackId = state.bgm.tracks[0].id;
  await saveState();
  syncBgmEngine();
  renderAll();
};