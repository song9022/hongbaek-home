/* ==========================================================================
   BGM 플레이어 (YouTube 링크 / 오디오 파일·URL 재생 & 자동재생 + 기본 루프)
   ========================================================================== */
let bgmIsPlaying = false;
let bgmAudioEl = null;
let bgmPendingAutoPlay = false;
let bgmAutoPlayBound = false;
let bgmBootstrapped = false;
let bgmAutoCheckTimer = null;

function ensureBgmState() {
  if (typeof state === 'undefined' || !state || typeof state !== 'object') {
    return { tracks: [], volume: 65, loop: true, currentTrackId: '' };
  }
  if (!state.bgm || typeof state.bgm !== 'object') {
    state.bgm = {};
  }
  if (!Array.isArray(state.bgm.tracks)) {
    state.bgm.tracks = [];
  }
  if (typeof state.bgm.volume !== 'number') {
    state.bgm.volume = 65;
  }
  // 항상 기본 루프 상태 유지
  state.bgm.loop = true;

  if (!state.bgm.currentTrackId && state.bgm.tracks.length > 0) {
    state.bgm.currentTrackId = state.bgm.tracks[0].id;
  }
  return state.bgm;
}

function extractYouTubeId(url = '') {
  const m = String(url).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([A-Za-z0-9_-]{6,})/);
  return m ? m[1] : '';
}

function getCurrentBgmTrack() {
  const bgm = ensureBgmState();
  if (!bgm.tracks.length) return null;
  const picked = bgm.tracks.find(t => t.id === bgm.currentTrackId) || bgm.tracks[0];
  if (!picked?.url) {
    const valid = bgm.tracks.find(t => t.url && t.url.trim());
    if (valid) {
      bgm.currentTrackId = valid.id;
      return valid;
    }
  }
  return picked;
}

function bindBgmFirstGesture() {
  if (bgmAutoPlayBound) return;
  bgmAutoPlayBound = true;

  const resumeOnce = () => {
    if (!bgmPendingAutoPlay) return;
    const track = getCurrentBgmTrack();
    if (!track || !track.url) return;
    bgmPendingAutoPlay = false;
    bgmIsPlaying = true;
    syncBgmEngine(true);
    if (typeof renderAll === 'function') renderAll();
  };

  document.addEventListener('pointerdown', resumeOnce, { capture: true, passive: true });
  document.addEventListener('click', resumeOnce, { capture: true, passive: true });
  document.addEventListener('keydown', resumeOnce, { capture: true, passive: true });
}

function ensureBgmAudio() {
  if (!bgmAudioEl) {
    bgmAudioEl = new Audio();
    bgmAudioEl.preload = 'auto';

    bgmAudioEl.addEventListener('ended', () => {
      const bgm = ensureBgmState();
      if (bgm.tracks.filter(t => t.url).length > 1) {
        nextBgmTrack();
      } else {
        bgmAudioEl.currentTime = 0;
        bgmAudioEl.play().catch(() => {});
      }
    });

    bgmAudioEl.addEventListener('error', () => {
      bgmIsPlaying = false;
    });
  }
  return bgmAudioEl;
}

function syncBgmEngine(forceReloadIframe = false) {
  const bgm = ensureBgmState();
  const host = document.getElementById('bgmEngineHost');
  const track = getCurrentBgmTrack();
  const vol = (bgm.volume ?? 65) / 100;
  const audio = ensureBgmAudio();

  audio.volume = Math.min(1, Math.max(0, vol));
  audio.loop = true;

  if (!track || !track.url || !bgmIsPlaying) {
    audio.pause();
    if (host) host.innerHTML = '';
    return;
  }

  const ytId = extractYouTubeId(track.url);
  if (ytId) {
    audio.pause();
    if (host) {
      const existingIframe = host.querySelector('iframe');
      const targetSrc = `https://www.youtube.com/embed/${ytId}?autoplay=1&loop=1&playlist=${ytId}&playsinline=1&rel=0`;
      if (forceReloadIframe || !existingIframe || existingIframe.dataset.ytId !== ytId) {
        host.innerHTML = `
          <iframe
            data-yt-id="${ytId}"
            width="240"
            height="140"
            src="${targetSrc}"
            title="BGM Player"
            frameborder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            referrerpolicy="strict-origin-when-cross-origin"
          ></iframe>
        `;
      }
    }
    return;
  }

  if (host) host.innerHTML = '';
  if (audio.src !== track.url) {
    audio.src = track.url;
    audio.load();
  }

  audio.play().then(() => {
    bgmPendingAutoPlay = false;
  }).catch((err) => {
    if (err?.name === 'NotAllowedError') {
      bgmPendingAutoPlay = true;
      bindBgmFirstGesture();
    } else {
      bgmIsPlaying = false;
    }
  });
}

function bootstrapBgmAutoPlay() {
  const track = getCurrentBgmTrack();
  if (!track || !track.url) return;

  bgmBootstrapped = true;
  const ytId = extractYouTubeId(track.url);
  if (ytId) {
    bgmPendingAutoPlay = true;
    bgmIsPlaying = true;
    syncBgmEngine(true);
    bindBgmFirstGesture();
  } else {
    bgmIsPlaying = true;
    syncBgmEngine();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  setTimeout(bootstrapBgmAutoPlay, 350);
});

window.scheduleBgmAutoPlayCheck = () => {
  if (bgmBootstrapped) return;
  if (bgmAutoCheckTimer) clearTimeout(bgmAutoCheckTimer);
  bgmAutoCheckTimer = setTimeout(() => {
    if (!bgmBootstrapped) {
      bootstrapBgmAutoPlay();
    }
  }, 200);
};

window.toggleBgmPlay = () => {
  const track = getCurrentBgmTrack();
  if (!track || !track.url) {
    openBgmAddModal();
    return;
  }
  bgmIsPlaying = !bgmIsPlaying;
  bgmPendingAutoPlay = false;
  syncBgmEngine(bgmIsPlaying);
  if (typeof renderAll === 'function') renderAll();
};

window.selectBgmTrack = async (id) => {
  const bgm = ensureBgmState();
  bgm.currentTrackId = id;
  bgmIsPlaying = true;
  bgmPendingAutoPlay = false;
  if (typeof saveState === 'function') await saveState();
  syncBgmEngine(true);
  if (typeof renderAll === 'function') renderAll();
};

window.prevBgmTrack = async () => {
  const bgm = ensureBgmState();
  const arr = bgm.tracks;
  if (!arr.length) return;
  const idx = Math.max(0, arr.findIndex(t => t.id === bgm.currentTrackId));
  bgm.currentTrackId = arr[(idx - 1 + arr.length) % arr.length].id;
  if (typeof saveState === 'function') await saveState();
  syncBgmEngine(true);
  if (typeof renderAll === 'function') renderAll();
};

window.nextBgmTrack = async () => {
  const bgm = ensureBgmState();
  const arr = bgm.tracks;
  if (!arr.length) return;
  const idx = Math.max(0, arr.findIndex(t => t.id === bgm.currentTrackId));
  bgm.currentTrackId = arr[(idx + 1) % arr.length].id;
  if (typeof saveState === 'function') await saveState();
  syncBgmEngine(true);
  if (typeof renderAll === 'function') renderAll();
};

window.setBgmVolume = async (v) => {
  const bgm = ensureBgmState();
  bgm.volume = v;
  if (typeof saveState === 'function') await saveState();
  syncBgmEngine(false);
};

window.onBgmFilePick = async (input) => {
  const file = input?.files?.[0];
  if (!file) return;
  const u = await readFileAsDataURL(file);
  const urlInput = document.getElementById('bgm_url');
  const titleInput = document.getElementById('bgm_title');
  if (urlInput) urlInput.value = u;
  if (titleInput && !titleInput.value) {
    titleInput.value = file.name.replace(/\.[^.]+$/, '');
  }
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
      <div><label class="form-label">또는 로컬 오디오 파일 선택</label><input class="input" type="file" accept="audio/*" onchange="onBgmFilePick(this)" /></div>
      <div class="btn-row" style="justify-content:flex-end;">
        <button class="btn" onclick="closeModal()">취소</button>
        <button class="btn btn-primary" onclick="saveBgmTrack()">추가 및 재생</button>
      </div>
    </div>
  `);
};

window.saveBgmTrack = async () => {
  const bgm = ensureBgmState();
  const url = (document.getElementById('bgm_url')?.value || '').trim();
  if (!url) return showToast('재생할 링크나 파일을 입력하세요.');
  const title = (document.getElementById('bgm_title')?.value || '').trim() || '제목 없는 BGM';
  const artist = (document.getElementById('bgm_artist')?.value || '').trim();
  const id = uid('bgm');
  bgm.tracks = bgm.tracks.filter(t => t.url && t.url.trim());
  bgm.tracks.push({ id, title, artist, url });
  bgm.currentTrackId = id;
  bgmIsPlaying = true;
  bgmPendingAutoPlay = false;
  if (typeof saveState === 'function') await saveState();
  syncBgmEngine(true);
  closeModal();
  if (typeof renderAll === 'function') renderAll();
  showToast('BGM이 추가되었습니다.');
};

window.deleteBgmTrack = async (id) => {
  const bgm = ensureBgmState();
  bgm.tracks = bgm.tracks.filter(t => t.id !== id);
  if (!bgm.tracks.length) {
    bgm.tracks.push({ id: 'bgm_1', title: 'YouTube 또는 MP3 링크를 추가해 보세요', artist: '', url: '' });
    bgmIsPlaying = false;
  }
  bgm.currentTrackId = bgm.tracks[0].id;
  if (typeof saveState === 'function') await saveState();
  syncBgmEngine(false);
  if (typeof renderAll === 'function') renderAll();
};