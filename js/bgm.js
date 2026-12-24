/* ==========================================================================
   BGM 플레이어 (YouTube 링크 / 오디오 파일·URL 재생 & 자동재생 + 기본 루프)
   ========================================================================== */
let bgmIsPlaying = false;        // 지금 재생 중(또는 사용자가 재생을 누른 상태)인가
let bgmNote = '';                // 재생이 안 될 때 플레이리스트에 보여 줄 이유
let bgmAudioEl = null;
let bgmPendingAutoPlay = false;  // 자동재생이 아직 안 돼서 첫 클릭을 기다리는 중인가
let bgmAutoPlayBound = false;
let bgmBootstrapped = false;
let bgmAutoCheckTimer = null;
let bgmYt = null;                // 유튜브 플레이어 { player, ready, id }
let bgmYtApi = null;
let bgmYtWatch = null;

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
  let u;
  try {
    u = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`);
  } catch {
    return '';
  }
  const host = u.hostname.replace(/^(www|m|music)\./, '');
  let id = '';
  if (host === 'youtu.be') id = u.pathname.split('/')[1];
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    id = u.searchParams.get('v') || u.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/]+)/)?.[1];
  }
  return /^[\w-]{11}$/.test(id || '') ? id : '';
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

// 화면 전체를 다시 그리지 않고 재생 버튼과 안내만 고친다
function paintBgm() {
  const btn = document.querySelector('.rail-bgm-play');
  if (btn) btn.textContent = bgmIsPlaying ? '⏸' : '▶';
  const note = document.getElementById('railBgmNote');
  if (note) {
    note.textContent = bgmNote;
    note.hidden = !bgmNote;
  }
  if (!bgmPendingAutoPlay) document.getElementById('bgmHint')?.classList.remove('show');
}

function setBgmStatus(playing, note = '') {
  bgmIsPlaying = playing;
  bgmNote = note;
  paintBgm();
}

// 브라우저는 페이지를 한 번 누르기 전에는 소리를 막는다 → 화면 아무 곳이나 처음 누를 때 재생
function bindBgmFirstGesture() {
  if (bgmAutoPlayBound) return;
  bgmAutoPlayBound = true;
  const resume = (e) => {
    if (!bgmPendingAutoPlay) return;
    // 스크롤이나 Esc처럼 브라우저가 '누름'으로 치지 않는 동작은 넘긴다
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    // 플레이리스트 버튼은 스스로 재생을 처리한다 (여기서도 켜면 켜지자마자 꺼진다)
    if (e.target.closest?.('#railBgmWidget')) return;
    if (!getCurrentBgmTrack()?.url) return;
    bgmPendingAutoPlay = false;
    bgmIsPlaying = true;
    syncBgmEngine();
  };
  // 아이폰은 버튼이 아닌 곳을 누르면 click이 오지 않아서 touchend도 듣는다
  for (const type of ['touchend', 'click', 'keydown']) document.addEventListener(type, resume, true);
}

function waitBgmFirstGesture() {
  bgmPendingAutoPlay = true;
  bindBgmFirstGesture();
  setBgmStatus(false);
  showBgmHint();
}

// 화면을 가리지 않는 작은 안내. 탭마다 한 번만 잠깐 보여 준다
function showBgmHint() {
  if (!getCurrentOwner() || sessionStorage.getItem('pairhome_bgm_hint')) return;
  sessionStorage.setItem('pairhome_bgm_hint', '1');
  const hint = document.createElement('div');
  hint.id = 'bgmHint';
  hint.className = 'bgm-hint show';
  hint.setAttribute('role', 'status');
  hint.textContent = '♪ 아무 곳이나 누르면 BGM이 나와요';
  document.body.appendChild(hint);
  setTimeout(() => hint.classList.remove('show'), 7000);
  setTimeout(() => hint.remove(), 7500);
}

const bgmUserTouched = () => navigator.userActivation?.hasBeenActive ?? !bgmPendingAutoPlay;

function ensureBgmAudio() {
  if (!bgmAudioEl) {
    bgmAudioEl = new Audio();
    bgmAudioEl.preload = 'auto';
    bgmAudioEl.loop = true;
    bgmAudioEl.addEventListener('playing', () => {
      bgmPendingAutoPlay = false;
      setBgmStatus(true);
    });
    bgmAudioEl.addEventListener('error', () => {
      if (bgmIsPlaying) setBgmStatus(false, '이 링크는 재생할 수 없어요. 유튜브 영상이나 mp3 파일 주소인지 확인해 주세요.');
    });
  }
  return bgmAudioEl;
}

/* ---------------- 유튜브 ---------------- */
function loadBgmYtApi() {
  if (window.YT?.Player) return Promise.resolve();
  bgmYtApi ??= new Promise((resolve, reject) => {
    window.onYouTubeIframeAPIReady = resolve;
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => {
      bgmYtApi = null;
      s.remove();
      reject(new Error('youtube api'));
    };
    document.head.appendChild(s);
  });
  return bgmYtApi;
}

const BGM_YT_ERRORS = {
  2: '유튜브 주소가 올바르지 않아요.',
  100: '삭제됐거나 비공개인 영상이에요.',
  101: '유튜브 밖에서 재생이 막혀 있거나 삭제된 영상이에요. 같은 곡의 다른 영상 링크로 바꿔 주세요.',
  150: '유튜브 밖에서 재생이 막혀 있거나 삭제된 영상이에요. 같은 곡의 다른 영상 링크로 바꿔 주세요.',
  153: '유튜브가 이 페이지에서의 재생을 거절했어요. 브라우저의 광고 차단·보안 확장 프로그램을 확인해 주세요.'
};

// 자동으로 시작되지 않으면 작은 유튜브 화면을 꺼내 직접 누를 수 있게 한다
function showBgmYt(on) {
  document.getElementById('bgmEngineHost')?.classList.toggle('show', on);
}

function onBgmYtBlocked() {
  clearTimeout(bgmYtWatch);
  if (!bgmIsPlaying) return;
  if (!bgmUserTouched()) {
    waitBgmFirstGesture();
    return;
  }
  setBgmStatus(false, '자동으로 시작되지 않았어요. 왼쪽 아래에 나온 작은 유튜브 창의 재생 버튼을 눌러 주세요.');
  showBgmYt(true);
}

function startBgmYt() {
  const yt = bgmYt;
  const want = extractYouTubeId(getCurrentBgmTrack()?.url);
  if (!yt?.ready || !want || !bgmIsPlaying) return;
  const vol = ensureBgmState().volume;
  if (vol > 0) yt.player.unMute();
  yt.player.setVolume(vol);
  if (yt.id !== want) {
    yt.id = want;
    yt.player.loadVideoById(want);
  } else {
    yt.player.playVideo();
  }
  clearTimeout(bgmYtWatch);
  bgmYtWatch = setTimeout(() => {
    if (![1, 3].includes(yt.player.getPlayerState())) onBgmYtBlocked();
  }, 5000);
}

async function playBgmYt(id) {
  if (bgmYt) return startBgmYt();
  try {
    await loadBgmYtApi();
  } catch {
    if (bgmIsPlaying) setBgmStatus(false, '유튜브에 연결하지 못했어요. 인터넷이나 광고 차단 프로그램을 확인해 주세요.');
    return;
  }
  if (bgmYt) return startBgmYt();
  const host = document.getElementById('bgmEngineHost');
  host.innerHTML = '<div></div>';
  bgmYt = { ready: false, id, player: null };
  bgmYt.player = new YT.Player(host.firstChild, {
    width: 240,
    height: 200,
    videoId: id,
    playerVars: { playsinline: 1, rel: 0 },
    events: {
      onReady: () => {
        bgmYt.ready = true;
        startBgmYt();
      },
      onStateChange: ({ data }) => {
        if (data === 1) {
          clearTimeout(bgmYtWatch);
          bgmPendingAutoPlay = false;
          showBgmYt(false);
          setBgmStatus(true);
        } else if (data === 0 && bgmIsPlaying) {
          bgmYt.player.seekTo(0);
          bgmYt.player.playVideo();
        }
      },
      onAutoplayBlocked: onBgmYtBlocked,
      onError: ({ data }) => {
        clearTimeout(bgmYtWatch);
        showBgmYt(false);
        setBgmStatus(false, BGM_YT_ERRORS[data] || '유튜브 영상을 재생하지 못했어요. 다른 링크로 바꿔 보세요.');
      }
    }
  });
}

function stopBgmYt() {
  clearTimeout(bgmYtWatch);
  showBgmYt(false);
  if (bgmYt?.ready) bgmYt.player.pauseVideo();
}

/* ---------------- 공통 재생 ---------------- */
function syncBgmEngine() {
  const track = getCurrentBgmTrack();
  const audio = ensureBgmAudio();
  audio.volume = Math.min(1, Math.max(0, (ensureBgmState().volume ?? 65) / 100));

  if (!track?.url || !bgmIsPlaying) {
    audio.pause();
    stopBgmYt();
    return;
  }

  setBgmStatus(true);
  const ytId = extractYouTubeId(track.url);
  if (ytId) {
    audio.pause();
    playBgmYt(ytId);
    return;
  }

  stopBgmYt();
  if (audio.dataset.track !== track.url) {
    audio.dataset.track = track.url;
    audio.src = track.url;
  } else if (audio.error) {
    audio.load();
  }
  audio.play().catch((err) => {
    if (err?.name === 'NotAllowedError' && bgmIsPlaying) waitBgmFirstGesture();
  });
}

function bootstrapBgmAutoPlay() {
  if (bgmBootstrapped || !getCurrentBgmTrack()?.url) return;
  bgmBootstrapped = true;
  if (bgmIsPlaying) return;
  bgmPendingAutoPlay = true;
  bindBgmFirstGesture();
  bgmIsPlaying = true;
  syncBgmEngine();
  bgmSoundAllowed.then((ok) => {
    if (!ok && bgmPendingAutoPlay && !bgmUserTouched()) waitBgmFirstGesture();
  });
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
  // 첫 클릭을 기다리는 중이면 이 클릭이 곧 재생이다
  bgmIsPlaying = bgmPendingAutoPlay || !bgmIsPlaying;
  bgmPendingAutoPlay = false;
  bgmNote = '';
  syncBgmEngine();
  paintBgm();
};

window.selectBgmTrack = async (id) => {
  const bgm = ensureBgmState();
  bgm.currentTrackId = id;
  bgmIsPlaying = true;
  bgmPendingAutoPlay = false;
  bgmNote = '';
  syncBgmEngine();
  if (typeof saveState === 'function') await saveState();
  if (typeof renderAll === 'function') renderAll();
};

window.prevBgmTrack = async () => {
  const bgm = ensureBgmState();
  const arr = bgm.tracks;
  if (!arr.length) return;
  const idx = Math.max(0, arr.findIndex(t => t.id === bgm.currentTrackId));
  bgm.currentTrackId = arr[(idx - 1 + arr.length) % arr.length].id;
  bgmIsPlaying = true;
  bgmPendingAutoPlay = false;
  bgmNote = '';
  syncBgmEngine();
  if (typeof saveState === 'function') await saveState();
  if (typeof renderAll === 'function') renderAll();
};

window.nextBgmTrack = async () => {
  const bgm = ensureBgmState();
  const arr = bgm.tracks;
  if (!arr.length) return;
  const idx = Math.max(0, arr.findIndex(t => t.id === bgm.currentTrackId));
  bgm.currentTrackId = arr[(idx + 1) % arr.length].id;
  bgmIsPlaying = true;
  bgmPendingAutoPlay = false;
  bgmNote = '';
  syncBgmEngine();
  if (typeof saveState === 'function') await saveState();
  if (typeof renderAll === 'function') renderAll();
};

let bgmVolumeSave = null;
window.setBgmVolume = (v) => {
  const bgm = ensureBgmState();
  bgm.volume = v;
  ensureBgmAudio().volume = Math.min(1, Math.max(0, v / 100));
  if (bgmYt?.ready) {
    if (v > 0) bgmYt.player.unMute();
    bgmYt.player.setVolume(v);
  }
  const bar = document.getElementById('railBgmVolume');
  if (bar) {
    bar.style.setProperty('--vol', `${v}%`);
    bar.nextElementSibling.textContent = `${v}%`;
  }
  // 끄는 동안 계속 저장하지 않고 멈췄을 때 한 번만
  clearTimeout(bgmVolumeSave);
  bgmVolumeSave = setTimeout(() => saveState(), 400);
};

// 아이폰·아이패드는 웹페이지가 음량을 바꿀 수 없다
const bgmVolumeLocked = (() => {
  const a = new Audio();
  a.volume = 0.5;
  return a.volume !== 0.5;
})();

// 누르기 전에도 소리를 낼 수 있는 브라우저인가
const bgmSoundAllowed = (async () => {
  try {
    const ctx = new AudioContext();
    if (ctx.state !== 'running') {
      await Promise.race([new Promise(r => { ctx.onstatechange = r; }), new Promise(r => setTimeout(r, 250))]);
    }
    const ok = ctx.state === 'running';
    ctx.close();
    return ok;
  } catch {
    return false;
  }
})();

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
      <div class="section-title">BGM 추가</div>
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
  if (/youtu\.?be/i.test(url.slice(0, 60)) && !extractYouTubeId(url)) return showToast('유튜브 영상 하나의 링크를 넣어 주세요. (재생목록·채널 링크는 안 돼요)');
  const title = (document.getElementById('bgm_title')?.value || '').trim() || '제목 없는 BGM';
  const artist = (document.getElementById('bgm_artist')?.value || '').trim();
  const id = uid('bgm');
  bgm.tracks = bgm.tracks.filter(t => t.url && t.url.trim());
  bgm.tracks.push({ id, title, artist, url });
  bgm.currentTrackId = id;
  bgmIsPlaying = true;
  bgmPendingAutoPlay = false;
  bgmNote = '';
  syncBgmEngine();
  if (typeof saveState === 'function') await saveState();
  closeModal();
  if (typeof renderAll === 'function') renderAll();
  showToast('BGM이 추가되었습니다.');
};

window.deleteBgmTrack = async (id) => {
  const bgm = ensureBgmState();
  const track = bgm.tracks.find(t => t.id === id);
  if (!track || !confirm(`'${track.title}' 곡을 목록에서 뺄까요?`)) return;
  bgm.tracks = bgm.tracks.filter(t => t.id !== id);
  if (!bgm.tracks.length) {
    bgm.tracks.push({ id: 'bgm_1', title: 'YouTube 또는 MP3 링크를 추가해 보세요', artist: '', url: '' });
    bgmIsPlaying = false;
  }
  bgm.currentTrackId = bgm.tracks[0].id;
  if (typeof saveState === 'function') await saveState();
  syncBgmEngine();
  if (typeof renderAll === 'function') renderAll();
};