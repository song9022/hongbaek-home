/* ==========================================================================
   CoC 7th TRPG 실시간 플레이 게시판 (시트 · 판정 주사위 · BGM · 원클릭 백업)
   ========================================================================== */
function getActiveCocRoom() {
  let r = state.coc.rooms.find(x => x.id === currentCocRoomId);
  if (!r) {
    r = state.coc.rooms[0];
    currentCocRoomId = r?.id;
  }
  return r;
}

/* CoC 7th 판정 계산기 */
function rollCoc7th(target, label = '', bonusDice = 0) {
  const tens1 = Math.floor(Math.random() * 10);
  const ones = Math.floor(Math.random() * 10);
  const makeD100 = (t, o) => (t === 0 && o === 0 ? 100 : t * 10 + o);

  let roll = makeD100(tens1, ones);
  let detail = '';

  if (bonusDice !== 0) {
    const count = Math.abs(bonusDice);
    const candidates = [roll];
    for (let i = 0; i < count; i++) {
      candidates.push(makeD100(Math.floor(Math.random() * 10), ones));
    }
    roll = bonusDice > 0 ? Math.min(...candidates) : Math.max(...candidates);
    detail = ` (${bonusDice > 0 ? '보너스' : '페널티'} [${candidates.join(', ')}] → ${roll})`;
  }

  const hard = Math.floor(target / 2);
  const extreme = Math.floor(target / 5);

  let grade = 'fail';
  let gradeText = '실패';

  if (roll === 1) {
    grade = 'crit';
    gradeText = '대성공 (Critical)!';
  } else if (roll === 100 || (target < 50 && roll >= 96)) {
    grade = 'fumble';
    gradeText = '대실패 (Fumble)!';
  } else if (roll <= extreme) {
    grade = 'extreme';
    gradeText = '극단적 성공';
  } else if (roll <= hard) {
    grade = 'hard';
    gradeText = '어려운 성공';
  } else if (roll <= target) {
    grade = 'success';
    gradeText = '보통 성공';
  }

  return { roll, target, hard, extreme, grade, gradeText, label, detail };
}

function rollDiceExpr(expr) {
  const m = expr.trim().match(/^(\d+)d(\d+)([+-]\d+)?$/i);
  if (!m) return null;
  const cnt = Math.min(30, Math.max(1, parseInt(m[1], 10)));
  const sides = Math.min(1000, Math.max(2, parseInt(m[2], 10)));
  const mod = m[3] ? parseInt(m[3], 10) : 0;
  const rolls = Array.from({ length: cnt }, () => Math.floor(Math.random() * sides) + 1);
  const total = rolls.reduce((a, b) => a + b, 0) + mod;
  return { expr: `${cnt}d${sides}${mod ? (mod > 0 ? `+${mod}` : mod) : ''}`, rolls, total };
}

function renderCoc(root) {
  const room = getActiveCocRoom();
  const [c1, c2] = state.pair.chars;
  if (!room.sheets) room.sheets = createDefaultCocSheets();

  const renderCharSheet = (charObj) => {
    const sh = room.sheets[charObj.id] || createDefaultCocSheets()[charObj.id];
    const statKeys = ['STR', 'CON', 'SIZ', 'DEX', 'APP', 'INT', 'POW', 'EDU'];

    return `
      <div class="coc-sheet-card">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
          <strong style="color:${esc(charObj.color)};font-size:0.95rem;">● ${esc(charObj.name)}</strong>
          <button class="btn btn-sm" style="padding:2px 8px;font-size:0.72rem;" onclick="addCocSkillPrompt('${charObj.id}')">+ 기능</button>
        </div>

        <!-- HP / MP / SAN / 행운 -->
        <div class="coc-stat-grid">
          <div class="coc-stat-box">
            <label>HP</label>
            <input type="number" value="${sh.hp}" onchange="updateCocCoreStat('${charObj.id}','hp',+this.value)" />
          </div>
          <div class="coc-stat-box">
            <label>MP</label>
            <input type="number" value="${sh.mp}" onchange="updateCocCoreStat('${charObj.id}','mp',+this.value)" />
          </div>
          <div class="coc-stat-box">
            <label>SAN</label>
            <input type="number" value="${sh.san}" onchange="updateCocCoreStat('${charObj.id}','san',+this.value)" />
          </div>
          <div class="coc-stat-box" style="cursor:pointer;" onclick="triggerCocSkillRoll('${charObj.id}','행운',${sh.luck})" title="클릭해 행운 판정">
            <label>행운 🎲</label>
            <input type="number" value="${sh.luck}" onclick="event.stopPropagation()" onchange="updateCocCoreStat('${charObj.id}','luck',+this.value)" />
          </div>
        </div>

        <!-- 8대 특성치 (클릭 시 판정) -->
        <div class="coc-stat-grid">
          ${statKeys.map(k => `
            <div class="coc-stat-box" style="cursor:pointer;" onclick="triggerCocSkillRoll('${charObj.id}','${k}',${sh.stats[k] || 50})" title="클릭해 ${k} 판정">
              <label>${k}</label>
              <input type="number" value="${sh.stats[k] || 50}" onclick="event.stopPropagation()" onchange="updateCocSubStat('${charObj.id}','${k}',+this.value)" />
            </div>
          `).join('')}
        </div>

        <!-- 주요 기능 버튼 (원클릭 1d100 판정) -->
        <div class="coc-skill-chips">
          ${(sh.skills || []).map((sk, idx) => `
            <button
              class="coc-skill-btn"
              onclick="triggerCocSkillRoll('${charObj.id}','${esc(sk.name)}',${sk.val})"
              oncontextmenu="event.preventDefault();editCocSkill('${charObj.id}',${idx})"
              title="클릭: 판정 / 우클릭: 수치 수정·삭제"
            >${esc(sk.name)} <strong>${sk.val}</strong></button>
          `).join('')}
        </div>
      </div>
    `;
  };

  const logHtml = (room.messages || []).map(m => {
    if (m.type === 'dice') {
      return `
        <div class="coc-dice-msg">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <div>
              <strong>🎲 ${esc(m.speakerName)}</strong> — ${esc(m.text)}
              ${m.badgeText ? `<span class="coc-dice-badge ${esc(m.grade || '')}">${esc(m.badgeText)}</span>` : ''}
            </div>
            <button class="btn btn-sm btn-danger" style="padding:1px 6px;" onclick="deleteCocMsg('${m.id}')">✕</button>
          </div>
        </div>
      `;
    }

    const ch = state.pair.chars.find(x => x.id === m.speakerId);
    const isNarr = m.speakerId === 'narration';
    const avatar = ch?.avatar ? `<img src="${ch.avatar}" alt="" />` : (isNarr ? '▶' : esc((m.speakerName || '?').slice(0, 1)));

    return `
      <div class="msg-log-row ${isNarr ? 'narration' : ''}" style="background:rgba(255,255,255,0.72);">
        <div class="msg-avatar">${avatar}</div>
        <div style="flex:1;min-width:0;">
          <div class="msg-sender">
            <span style="color:${esc(ch?.color || m.color || '#8f7df2')}">${esc(ch?.name || m.speakerName)}</span>
            <span class="msg-time">${esc(m.createdAt)}</span>
            <span class="msg-actions">
              <button class="btn btn-sm btn-danger" style="padding:1px 6px;" onclick="deleteCocMsg('${m.id}')">삭제</button>
            </span>
          </div>
          <div style="margin-top:4px;line-height:1.75;white-space:pre-wrap;">${esc(m.text)}</div>
        </div>
      </div>
    `;
  }).join('') || `<div class="empty-state">첫 대사나 판정을 시작해 보세요!</div>`;

  root.innerHTML = `
    <div class="section-bar">
      <div class="section-title">CoC 7th 실시간 플레이방</div>
      <div class="btn-row">
        <select class="select" style="width:auto;padding:6px 12px;font-size:0.82rem;" onchange="switchCocRoom(this.value)">
          ${state.coc.rooms.map(r => `<option value="${r.id}" ${r.id === room.id ? 'selected' : ''}>${esc(r.title)}</option>`).join('')}
        </select>
        <button class="btn btn-sm" onclick="createCocRoom()">+ 새 세션방</button>
        <button class="btn btn-primary btn-sm" onclick="backupCocToRpLogs()">📦 롤플 백업 게시판에 저장</button>
      </div>
    </div>

    <div class="coc-layout">
      <!-- 왼쪽: 두 캐릭터 CoC 탐사자 시트 -->
      <div>
        ${renderCharSheet(c1)}
        ${renderCharSheet(c2)}
      </div>

      <!-- 오른쪽: 세션 무대 + BGM 연동 + 로그 + 입력창 -->
      <div class="coc-stage">
        <div class="coc-scene-banner">
          <div>
            <strong style="font-size:0.96rem;">${esc(room.title)}</strong>
            <span style="font-family:var(--font-mono);font-size:0.75rem;color:var(--text-sub);margin-left:8px;">${esc(room.date || '')}</span>
          </div>
          <div class="btn-row" style="gap:6px;">
            <button class="btn btn-sm" onclick="openCocRoomBgmModal()">🎵 세션 BGM 연결</button>
            <label class="btn btn-sm" style="cursor:pointer;">
              🖼️ 배경 이미지
              <input type="file" accept="image/*" style="display:none" onchange="uploadCocSceneBg(this)" />
            </label>
            ${room.bgImage ? `<button class="btn btn-sm btn-danger" onclick="clearCocSceneBg()">배경 제거</button>` : ''}
          </div>
        </div>

        ${room.bgmUrl ? `
          <div style="padding:7px 14px;background:rgba(143,125,242,0.1);display:flex;align-items:center;justify-content:space-between;gap:8px;font-family:var(--font-ui);font-size:0.78rem;">
            <span>🎵 세션 BGM: <strong>${esc(room.bgmTitle || room.bgmUrl)}</strong></span>
            <button class="btn btn-primary btn-sm" onclick="playCocRoomBgmNow()">▶ 이 세션 BGM 재생</button>
          </div>
        ` : ''}

        <div class="coc-log-feed" id="cocLogFeed" style="${room.bgImage ? `background-image:linear-gradient(rgba(255,255,255,0.45),rgba(255,255,255,0.45)),url('${room.bgImage}');` : ''}">
          ${logHtml}
        </div>

        <div class="chat-composer">
          <div class="speaker-bar">
            <button class="speaker-chip ${cocSpeakerId === 'char_a' ? 'active' : ''}" onclick="setCocSpeaker('char_a')">
              <span class="pair-dot" style="background:${esc(c1.color)}"></span>${esc(c1.name)}
            </button>
            <button class="speaker-chip ${cocSpeakerId === 'char_b' ? 'active' : ''}" onclick="setCocSpeaker('char_b')">
              <span class="pair-dot" style="background:${esc(c2.color)}"></span>${esc(c2.name)}
            </button>
            <button class="speaker-chip ${cocSpeakerId === 'narration' ? 'active' : ''}" onclick="setCocSpeaker('narration')">
              ▶ KP / 나레이션
            </button>
            <div class="btn-row" style="margin-left:auto;gap:4px;">
              <button class="btn btn-sm" onclick="quickCocRoll('1d100')">🎲 1d100</button>
              <button class="btn btn-sm" onclick="quickCocRoll('1d6')">🎲 1d6</button>
              <button class="btn btn-sm" onclick="quickCocRoll('1d3')">🎲 1d3</button>
              <button class="btn btn-sm" onclick="quickSanCheck()">🧠 이성체크</button>
            </div>
          </div>

          <div class="composer-row">
            <textarea id="cocInputBox" class="textarea" style="min-height:46px;max-height:120px;" placeholder="RP 대사 입력, 또는 /cc 65 관찰력, /ccb 65 보너스, /ccp 65 페널티, /r 1d100"></textarea>
            <button class="btn btn-primary" style="height:46px;padding:0 18px;" onclick="sendCocInput()">전송</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const feed = root.querySelector('#cocLogFeed');
  if (feed) feed.scrollTop = feed.scrollHeight;

  root.querySelector('#cocInputBox')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendCocInput();
    }
  });
}

window.switchCocRoom = (id) => { currentCocRoomId = id; renderAll(); };
window.setCocSpeaker = (id) => { cocSpeakerId = id; renderAll(); document.getElementById('cocInputBox')?.focus(); };

window.createCocRoom = async () => {
  const title = prompt('새 CoC 세션방 제목을 입력하세요:', '🐙 새 시나리오 세션');
  if (!title?.trim()) return;
  const id = uid('coc');
  state.coc.rooms.unshift({
    id,
    title: title.trim(),
    date: todayYMD(),
    bgImage: '',
    bgmTitle: '',
    bgmUrl: '',
    sheets: createDefaultCocSheets(),
    messages: []
  });
  currentCocRoomId = id;
  await saveState();
  renderAll();
};

window.updateCocCoreStat = async (charId, key, val) => {
  const room = getActiveCocRoom();
  room.sheets[charId][key] = val;
  await saveState();
};

window.updateCocSubStat = async (charId, statKey, val) => {
  const room = getActiveCocRoom();
  room.sheets[charId].stats[statKey] = val;
  await saveState();
};

window.addCocSkillPrompt = async (charId) => {
  const name = prompt('추가할 기능 이름 (예: 은밀행동, 열쇠공):');
  if (!name?.trim()) return;
  const val = parseInt(prompt('기능 목표치 (1~99):', '50'), 10);
  if (isNaN(val)) return;
  const room = getActiveCocRoom();
  room.sheets[charId].skills.push({ name: name.trim(), val });
  await saveState();
  renderAll();
};

window.editCocSkill = async (charId, idx) => {
  const room = getActiveCocRoom();
  const sk = room.sheets[charId].skills[idx];
  if (!sk) return;
  const next = prompt(`'${sk.name}' 목표치 수정 (삭제하려면 0 입력):`, String(sk.val));
  if (next === null) return;
  const num = parseInt(next, 10);
  if (num <= 0) room.sheets[charId].skills.splice(idx, 1);
  else sk.val = num;
  await saveState();
  renderAll();
};

window.triggerCocSkillRoll = async (charId, label, target) => {
  const room = getActiveCocRoom();
  const ch = state.pair.chars.find(x => x.id === charId);
  const res = rollCoc7th(target, label, 0);
  room.messages.push({
    id: uid('cm'),
    type: 'dice',
    speakerId: charId,
    speakerName: ch?.name || '탐사자',
    color: ch?.color || '#8f7df2',
    text: `[ ${label} ] 판정 (1D100 <= ${target} | 어려움 ${res.hard} / 극단 ${res.extreme}) ＞ ${res.roll}`,
    badgeText: res.gradeText,
    grade: res.grade,
    createdAt: nowStr()
  });
  await saveState();
  renderAll();
};

window.quickCocRoll = async (expr) => {
  const room = getActiveCocRoom();
  const ch = state.pair.chars.find(x => x.id === cocSpeakerId);
  const res = rollDiceExpr(expr);
  if (!res) return;
  room.messages.push({
    id: uid('cm'),
    type: 'dice',
    speakerId: cocSpeakerId,
    speakerName: ch ? ch.name : '▶ KP',
    color: ch ? ch.color : '#8f7df2',
    text: `${res.expr} ＞ [${res.rolls.join(', ')}] ＞ ${res.total}`,
    badgeText: '',
    grade: '',
    createdAt: nowStr()
  });
  await saveState();
  renderAll();
};

window.quickSanCheck = async () => {
  const room = getActiveCocRoom();
  const targetId = cocSpeakerId === 'narration' ? 'char_a' : cocSpeakerId;
  const sh = room.sheets[targetId];
  await triggerCocSkillRoll(targetId, '이성(SAN) 판정', sh.san);
};

window.sendCocInput = async () => {
  const box = document.getElementById('cocInputBox');
  const raw = (box?.value || '').trim();
  if (!raw) return;

  const room = getActiveCocRoom();
  const ch = state.pair.chars.find(x => x.id === cocSpeakerId);
  const speakerName = ch ? ch.name : '▶ KP';
  const color = ch ? ch.color : '#8f7df2';

  // /cc, /ccb, /ccp 판정 명령어 지원
  const ccMatch = raw.match(/^\/cc(b|p)?\s+(\d+)(?:\s+(.*))?$/i);
  if (ccMatch) {
    const mode = (ccMatch[1] || '').toLowerCase();
    const bonus = mode === 'b' ? 1 : (mode === 'p' ? -1 : 0);
    const target = parseInt(ccMatch[2], 10);
    const label = (ccMatch[3] || '기능').trim();
    const res = rollCoc7th(target, label, bonus);
    room.messages.push({
      id: uid('cm'),
      type: 'dice',
      speakerId: cocSpeakerId,
      speakerName,
      color,
      text: `[ ${label} ] 판정 (1D100 <= ${target})${res.detail} ＞ ${res.roll}`,
      badgeText: res.gradeText,
      grade: res.grade,
      createdAt: nowStr()
    });
    await saveState();
    renderAll();
    document.getElementById('cocInputBox')?.focus();
    return;
  }

  // /r 1d100 일반 다이스
  const rMatch = raw.match(/^\/r\s+(.+)$/i);
  if (rMatch) {
    const res = rollDiceExpr(rMatch[1]);
    if (res) {
      room.messages.push({
        id: uid('cm'),
        type: 'dice',
        speakerId: cocSpeakerId,
        speakerName,
        color,
        text: `${res.expr} ＞ [${res.rolls.join(', ')}] ＞ ${res.total}`,
        badgeText: '',
        grade: '',
        createdAt: nowStr()
      });
      await saveState();
      renderAll();
      document.getElementById('cocInputBox')?.focus();
      return;
    }
  }

  room.messages.push({
    id: uid('cm'),
    type: cocSpeakerId === 'narration' ? 'narration' : 'dialogue',
    speakerId: cocSpeakerId,
    speakerName,
    color,
    text: raw,
    createdAt: nowStr()
  });
  await saveState();
  renderAll();
  document.getElementById('cocInputBox')?.focus();
};

window.deleteCocMsg = async (id) => {
  const room = getActiveCocRoom();
  room.messages = room.messages.filter(m => m.id !== id);
  await saveState();
  renderAll();
};

window.openCocRoomBgmModal = () => {
  const room = getActiveCocRoom();
  openModal(`
    <div class="section-bar">
      <div class="section-title">세션 BGM 링크 설정</div>
      <button class="btn btn-sm" onclick="closeModal()">닫기</button>
    </div>
    <div class="form-stack">
      <div><label class="form-label">BGM 제목</label><input class="input" id="coc_bgm_title" value="${esc(room.bgmTitle || '')}" placeholder="예: 심해의 오르골" /></div>
      <div><label class="form-label">YouTube 또는 MP3 링크</label><input class="input" id="coc_bgm_url" value="${esc(room.bgmUrl || '')}" placeholder="https://youtu.be/... 또는 https://.../bgm.mp3" /></div>
      <div class="btn-row" style="justify-content:flex-end;">
        <button class="btn" onclick="closeModal()">취소</button>
        <button class="btn btn-primary" onclick="saveCocRoomBgm()">저장 및 재생</button>
      </div>
    </div>
  `);
};

window.saveCocRoomBgm = async () => {
  const room = getActiveCocRoom();
  room.bgmTitle = (document.getElementById('coc_bgm_title')?.value || '').trim();
  room.bgmUrl = (document.getElementById('coc_bgm_url')?.value || '').trim();
  await saveState();
  closeModal();
  if (room.bgmUrl) playCocRoomBgmNow();
  else renderAll();
};

window.playCocRoomBgmNow = async () => {
  const room = getActiveCocRoom();
  if (!room.bgmUrl) return;
  const id = uid('bgm');
  state.bgm.tracks.push({
    id,
    title: room.bgmTitle || `${room.title} BGM`,
    artist: 'CoC 세션',
    url: room.bgmUrl
  });
  state.bgm.currentTrackId = id;
  bgmIsPlaying = true;
  bgmPendingAutoPlay = false;
  syncBgmEngine();
  await saveState();
  renderAll();
  showToast('세션 BGM이 재생됩니다.');
};

window.uploadCocSceneBg = async (input) => {
  const f = input.files?.[0];
  if (!f) return;
  const room = getActiveCocRoom();
  room.bgImage = await readFileAsDataURL(f);
  await saveState();
  renderAll();
};

window.clearCocSceneBg = async () => {
  const room = getActiveCocRoom();
  room.bgImage = '';
  await saveState();
  renderAll();
};

/* 원클릭 백업 → 롤플 백업 게시판(state.rpLogs)에 바로 저장 */
window.backupCocToRpLogs = async () => {
  const room = getActiveCocRoom();
  if (!room || !room.messages.length) {
    return showToast('백업할 세션 로그가 없습니다.');
  }

  const rowsHtml = room.messages.map(m => {
    if (m.type === 'dice') {
      return `<div style="margin:8px 0;padding:9px 14px;border-radius:8px;background:#fff5f7;border-left:3px solid #fbb6ce;color:#831843;font-size:14px;">
        <strong>🎲 ${esc(m.speakerName)}</strong> — ${esc(m.text)} ${m.badgeText ? `<strong>[${esc(m.badgeText)}]</strong>` : ''}
      </div>`;
    }
    const isNarr = m.speakerId === 'narration';
    return `<div style="padding:14px 18px;border-bottom:1px solid rgba(0,0,0,0.06);${isNarr ? 'background:#e6f7ff;color:#0c4a6e;font-style:italic;' : ''}">
      <div style="font-weight:700;color:${esc(m.color || '#4a5568')};margin-bottom:4px;">${esc(m.speakerName)} <span style="font-size:12px;color:#9ca3af;font-weight:400;">${esc(m.createdAt)}</span></div>
      <div style="white-space:pre-wrap;line-height:1.8;">${esc(m.text)}</div>
    </div>`;
  }).join('');

  const htmlDoc = `<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><title>${esc(room.title)}</title></head>
    <body style="margin:0;padding:24px;background:#fef6fb;font-family:'Noto Sans KR',sans-serif;color:#4a5568;">
      <div style="max-width:750px;margin:0 auto;background:#fef0f5;border-radius:16px;overflow:hidden;">
        <div style="padding:20px 24px;background:rgba(0,0,0,0.06);">
          <h1 style="margin:0 0 6px;color:#ed64a6;font-size:22px;">${esc(room.title)}</h1>
          <div style="font-size:14px;color:#6b7280;">${esc(state.pair.pairName)} · ${esc(room.date || todayYMD())}</div>
        </div>
        <div>${rowsHtml}</div>
      </div>
    </body></html>`;

  state.rpLogs.unshift({
    id: uid('rp'),
    title: room.title,
    system: 'CoC 7th',
    date: room.date || todayYMD(),
    tags: [state.pair.pairName, 'CoC'],
    summary: `CoC 플레이방에서 백업됨 · 총 ${room.messages.length}개의 로그`,
    password: '',
    image: room.bgImage || '',
    htmlContent: htmlDoc
  });

  await saveState();
  showToast('롤플 백업 게시판에 저장되었습니다! 이동합니다...');
  setTimeout(() => goTab('rp'), 650);
};
/* ==========================================================================
   CoC 7th TRPG 실시간 플레이 게시판 (시트 · 판정 주사위 · BGM · 원클릭 백업)
   ========================================================================== */
function getActiveCocRoom() {
  let r = state.coc.rooms.find(x => x.id === currentCocRoomId);
  if (!r) {
    r = state.coc.rooms[0];
    currentCocRoomId = r?.id;
  }
  return r;
}

/* CoC 7th 판정 계산기 */
function rollCoc7th(target, label = '', bonusDice = 0) {
  const tens1 = Math.floor(Math.random() * 10);
  const ones = Math.floor(Math.random() * 10);
  const makeD100 = (t, o) => (t === 0 && o === 0 ? 100 : t * 10 + o);

  let roll = makeD100(tens1, ones);
  let detail = '';

  if (bonusDice !== 0) {
    const count = Math.abs(bonusDice);
    const candidates = [roll];
    for (let i = 0; i < count; i++) {
      candidates.push(makeD100(Math.floor(Math.random() * 10), ones));
    }
    roll = bonusDice > 0 ? Math.min(...candidates) : Math.max(...candidates);
    detail = ` (${bonusDice > 0 ? '보너스' : '페널티'} [${candidates.join(', ')}] → ${roll})`;
  }

  const hard = Math.floor(target / 2);
  const extreme = Math.floor(target / 5);

  let grade = 'fail';
  let gradeText = '실패';

  if (roll === 1) {
    grade = 'crit';
    gradeText = '대성공 (Critical)!';
  } else if (roll === 100 || (target < 50 && roll >= 96)) {
    grade = 'fumble';
    gradeText = '대실패 (Fumble)!';
  } else if (roll <= extreme) {
    grade = 'extreme';
    gradeText = '극단적 성공';
  } else if (roll <= hard) {
    grade = 'hard';
    gradeText = '어려운 성공';
  } else if (roll <= target) {
    grade = 'success';
    gradeText = '보통 성공';
  }

  return { roll, target, hard, extreme, grade, gradeText, label, detail };
}

function rollDiceExpr(expr) {
  const m = expr.trim().match(/^(\d+)d(\d+)([+-]\d+)?$/i);
  if (!m) return null;
  const cnt = Math.min(30, Math.max(1, parseInt(m[1], 10)));
  const sides = Math.min(1000, Math.max(2, parseInt(m[2], 10)));
  const mod = m[3] ? parseInt(m[3], 10) : 0;
  const rolls = Array.from({ length: cnt }, () => Math.floor(Math.random() * sides) + 1);
  const total = rolls.reduce((a, b) => a + b, 0) + mod;
  return { expr: `${cnt}d${sides}${mod ? (mod > 0 ? `+${mod}` : mod) : ''}`, rolls, total };
}

function renderCoc(root) {
  const room = getActiveCocRoom();
  const [c1, c2] = state.pair.chars;
  if (!room.sheets) room.sheets = createDefaultCocSheets();

  const renderCharSheet = (charObj) => {
    const sh = room.sheets[charObj.id] || createDefaultCocSheets()[charObj.id];
    const statKeys = ['STR', 'CON', 'SIZ', 'DEX', 'APP', 'INT', 'POW', 'EDU'];

    return `
      <div class="coc-sheet-card">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
          <strong style="color:${esc(charObj.color)};font-size:0.95rem;">● ${esc(charObj.name)}</strong>
          <button class="btn btn-sm" style="padding:2px 8px;font-size:0.72rem;" onclick="addCocSkillPrompt('${charObj.id}')">+ 기능</button>
        </div>

        <!-- HP / MP / SAN / 행운 -->
        <div class="coc-stat-grid">
          <div class="coc-stat-box">
            <label>HP</label>
            <input type="number" value="${sh.hp}" onchange="updateCocCoreStat('${charObj.id}','hp',+this.value)" />
          </div>
          <div class="coc-stat-box">
            <label>MP</label>
            <input type="number" value="${sh.mp}" onchange="updateCocCoreStat('${charObj.id}','mp',+this.value)" />
          </div>
          <div class="coc-stat-box">
            <label>SAN</label>
            <input type="number" value="${sh.san}" onchange="updateCocCoreStat('${charObj.id}','san',+this.value)" />
          </div>
          <div class="coc-stat-box" style="cursor:pointer;" onclick="triggerCocSkillRoll('${charObj.id}','행운',${sh.luck})" title="클릭해 행운 판정">
            <label>행운 🎲</label>
            <input type="number" value="${sh.luck}" onclick="event.stopPropagation()" onchange="updateCocCoreStat('${charObj.id}','luck',+this.value)" />
          </div>
        </div>

        <!-- 8대 특성치 (클릭 시 판정) -->
        <div class="coc-stat-grid">
          ${statKeys.map(k => `
            <div class="coc-stat-box" style="cursor:pointer;" onclick="triggerCocSkillRoll('${charObj.id}','${k}',${sh.stats[k] || 50})" title="클릭해 ${k} 판정">
              <label>${k}</label>
              <input type="number" value="${sh.stats[k] || 50}" onclick="event.stopPropagation()" onchange="updateCocSubStat('${charObj.id}','${k}',+this.value)" />
            </div>
          `).join('')}
        </div>

        <!-- 주요 기능 버튼 (원클릭 1d100 판정) -->
        <div class="coc-skill-chips">
          ${(sh.skills || []).map((sk, idx) => `
            <button
              class="coc-skill-btn"
              onclick="triggerCocSkillRoll('${charObj.id}','${esc(sk.name)}',${sk.val})"
              oncontextmenu="event.preventDefault();editCocSkill('${charObj.id}',${idx})"
              title="클릭: 판정 / 우클릭: 수치 수정·삭제"
            >${esc(sk.name)} <strong>${sk.val}</strong></button>
          `).join('')}
        </div>
      </div>
    `;
  };

  const logHtml = (room.messages || []).map(m => {
    if (m.type === 'dice') {
      return `
        <div class="coc-dice-msg">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <div>
              <strong>🎲 ${esc(m.speakerName)}</strong> — ${esc(m.text)}
              ${m.badgeText ? `<span class="coc-dice-badge ${esc(m.grade || '')}">${esc(m.badgeText)}</span>` : ''}
            </div>
            <button class="btn btn-sm btn-danger" style="padding:1px 6px;" onclick="deleteCocMsg('${m.id}')">✕</button>
          </div>
        </div>
      `;
    }

    const ch = state.pair.chars.find(x => x.id === m.speakerId);
    const isNarr = m.speakerId === 'narration';
    const avatar = ch?.avatar ? `<img src="${ch.avatar}" alt="" />` : (isNarr ? '▶' : esc((m.speakerName || '?').slice(0, 1)));

    return `
      <div class="msg-log-row ${isNarr ? 'narration' : ''}" style="background:rgba(255,255,255,0.72);">
        <div class="msg-avatar">${avatar}</div>
        <div style="flex:1;min-width:0;">
          <div class="msg-sender">
            <span style="color:${esc(ch?.color || m.color || '#8f7df2')}">${esc(ch?.name || m.speakerName)}</span>
            <span class="msg-time">${esc(m.createdAt)}</span>
            <span class="msg-actions">
              <button class="btn btn-sm btn-danger" style="padding:1px 6px;" onclick="deleteCocMsg('${m.id}')">삭제</button>
            </span>
          </div>
          <div style="margin-top:4px;line-height:1.75;white-space:pre-wrap;">${esc(m.text)}</div>
        </div>
      </div>
    `;
  }).join('') || `<div class="empty-state">첫 대사나 판정을 시작해 보세요!</div>`;

  root.innerHTML = `
    <div class="section-bar">
      <div class="section-title">CoC 7th 실시간 플레이방</div>
      <div class="btn-row">
        <select class="select" style="width:auto;padding:6px 12px;font-size:0.82rem;" onchange="switchCocRoom(this.value)">
          ${state.coc.rooms.map(r => `<option value="${r.id}" ${r.id === room.id ? 'selected' : ''}>${esc(r.title)}</option>`).join('')}
        </select>
        <button class="btn btn-sm" onclick="createCocRoom()">+ 새 세션방</button>
        <button class="btn btn-primary btn-sm" onclick="backupCocToRpLogs()">📦 롤플 백업 게시판에 저장</button>
      </div>
    </div>

    <div class="coc-layout">
      <!-- 왼쪽: 두 캐릭터 CoC 탐사자 시트 -->
      <div>
        ${renderCharSheet(c1)}
        ${renderCharSheet(c2)}
      </div>

      <!-- 오른쪽: 세션 무대 + BGM 연동 + 로그 + 입력창 -->
      <div class="coc-stage">
        <div class="coc-scene-banner">
          <div>
            <strong style="font-size:0.96rem;">${esc(room.title)}</strong>
            <span style="font-family:var(--font-mono);font-size:0.75rem;color:var(--text-sub);margin-left:8px;">${esc(room.date || '')}</span>
          </div>
          <div class="btn-row" style="gap:6px;">
            <button class="btn btn-sm" onclick="openCocRoomBgmModal()">🎵 세션 BGM 연결</button>
            <label class="btn btn-sm" style="cursor:pointer;">
              🖼️ 배경 이미지
              <input type="file" accept="image/*" style="display:none" onchange="uploadCocSceneBg(this)" />
            </label>
            ${room.bgImage ? `<button class="btn btn-sm btn-danger" onclick="clearCocSceneBg()">배경 제거</button>` : ''}
          </div>
        </div>

        ${room.bgmUrl ? `
          <div style="padding:7px 14px;background:rgba(143,125,242,0.1);display:flex;align-items:center;justify-content:space-between;gap:8px;font-family:var(--font-ui);font-size:0.78rem;">
            <span>🎵 세션 BGM: <strong>${esc(room.bgmTitle || room.bgmUrl)}</strong></span>
            <button class="btn btn-primary btn-sm" onclick="playCocRoomBgmNow()">▶ 이 세션 BGM 재생</button>
          </div>
        ` : ''}

        <div class="coc-log-feed" id="cocLogFeed" style="${room.bgImage ? `background-image:linear-gradient(rgba(255,255,255,0.45),rgba(255,255,255,0.45)),url('${room.bgImage}');` : ''}">
          ${logHtml}
        </div>

        <div class="chat-composer">
          <div class="speaker-bar">
            <button class="speaker-chip ${cocSpeakerId === 'char_a' ? 'active' : ''}" onclick="setCocSpeaker('char_a')">
              <span class="pair-dot" style="background:${esc(c1.color)}"></span>${esc(c1.name)}
            </button>
            <button class="speaker-chip ${cocSpeakerId === 'char_b' ? 'active' : ''}" onclick="setCocSpeaker('char_b')">
              <span class="pair-dot" style="background:${esc(c2.color)}"></span>${esc(c2.name)}
            </button>
            <button class="speaker-chip ${cocSpeakerId === 'narration' ? 'active' : ''}" onclick="setCocSpeaker('narration')">
              ▶ KP / 나레이션
            </button>
            <div class="btn-row" style="margin-left:auto;gap:4px;">
              <button class="btn btn-sm" onclick="quickCocRoll('1d100')">🎲 1d100</button>
              <button class="btn btn-sm" onclick="quickCocRoll('1d6')">🎲 1d6</button>
              <button class="btn btn-sm" onclick="quickCocRoll('1d3')">🎲 1d3</button>
              <button class="btn btn-sm" onclick="quickSanCheck()">🧠 이성체크</button>
            </div>
          </div>

          <div class="composer-row">
            <textarea id="cocInputBox" class="textarea" style="min-height:46px;max-height:120px;" placeholder="RP 대사 입력, 또는 /cc 65 관찰력, /ccb 65 보너스, /ccp 65 페널티, /r 1d100"></textarea>
            <button class="btn btn-primary" style="height:46px;padding:0 18px;" onclick="sendCocInput()">전송</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const feed = root.querySelector('#cocLogFeed');
  if (feed) feed.scrollTop = feed.scrollHeight;

  root.querySelector('#cocInputBox')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendCocInput();
    }
  });
}

window.switchCocRoom = (id) => { currentCocRoomId = id; renderAll(); };
window.setCocSpeaker = (id) => { cocSpeakerId = id; renderAll(); document.getElementById('cocInputBox')?.focus(); };

window.createCocRoom = async () => {
  const title = prompt('새 CoC 세션방 제목을 입력하세요:', '🐙 새 시나리오 세션');
  if (!title?.trim()) return;
  const id = uid('coc');
  state.coc.rooms.unshift({
    id,
    title: title.trim(),
    date: todayYMD(),
    bgImage: '',
    bgmTitle: '',
    bgmUrl: '',
    sheets: createDefaultCocSheets(),
    messages: []
  });
  currentCocRoomId = id;
  await saveState();
  renderAll();
};

window.updateCocCoreStat = async (charId, key, val) => {
  const room = getActiveCocRoom();
  room.sheets[charId][key] = val;
  await saveState();
};

window.updateCocSubStat = async (charId, statKey, val) => {
  const room = getActiveCocRoom();
  room.sheets[charId].stats[statKey] = val;
  await saveState();
};

window.addCocSkillPrompt = async (charId) => {
  const name = prompt('추가할 기능 이름 (예: 은밀행동, 열쇠공):');
  if (!name?.trim()) return;
  const val = parseInt(prompt('기능 목표치 (1~99):', '50'), 10);
  if (isNaN(val)) return;
  const room = getActiveCocRoom();
  room.sheets[charId].skills.push({ name: name.trim(), val });
  await saveState();
  renderAll();
};

window.editCocSkill = async (charId, idx) => {
  const room = getActiveCocRoom();
  const sk = room.sheets[charId].skills[idx];
  if (!sk) return;
  const next = prompt(`'${sk.name}' 목표치 수정 (삭제하려면 0 입력):`, String(sk.val));
  if (next === null) return;
  const num = parseInt(next, 10);
  if (num <= 0) room.sheets[charId].skills.splice(idx, 1);
  else sk.val = num;
  await saveState();
  renderAll();
};

window.triggerCocSkillRoll = async (charId, label, target) => {
  const room = getActiveCocRoom();
  const ch = state.pair.chars.find(x => x.id === charId);
  const res = rollCoc7th(target, label, 0);
  room.messages.push({
    id: uid('cm'),
    type: 'dice',
    speakerId: charId,
    speakerName: ch?.name || '탐사자',
    color: ch?.color || '#8f7df2',
    text: `[ ${label} ] 판정 (1D100 <= ${target} | 어려움 ${res.hard} / 극단 ${res.extreme}) ＞ ${res.roll}`,
    badgeText: res.gradeText,
    grade: res.grade,
    createdAt: nowStr()
  });
  await saveState();
  renderAll();
};

window.quickCocRoll = async (expr) => {
  const room = getActiveCocRoom();
  const ch = state.pair.chars.find(x => x.id === cocSpeakerId);
  const res = rollDiceExpr(expr);
  if (!res) return;
  room.messages.push({
    id: uid('cm'),
    type: 'dice',
    speakerId: cocSpeakerId,
    speakerName: ch ? ch.name : '▶ KP',
    color: ch ? ch.color : '#8f7df2',
    text: `${res.expr} ＞ [${res.rolls.join(', ')}] ＞ ${res.total}`,
    badgeText: '',
    grade: '',
    createdAt: nowStr()
  });
  await saveState();
  renderAll();
};

window.quickSanCheck = async () => {
  const room = getActiveCocRoom();
  const targetId = cocSpeakerId === 'narration' ? 'char_a' : cocSpeakerId;
  const sh = room.sheets[targetId];
  await triggerCocSkillRoll(targetId, '이성(SAN) 판정', sh.san);
};

window.sendCocInput = async () => {
  const box = document.getElementById('cocInputBox');
  const raw = (box?.value || '').trim();
  if (!raw) return;

  const room = getActiveCocRoom();
  const ch = state.pair.chars.find(x => x.id === cocSpeakerId);
  const speakerName = ch ? ch.name : '▶ KP';
  const color = ch ? ch.color : '#8f7df2';

  // /cc, /ccb, /ccp 판정 명령어 지원
  const ccMatch = raw.match(/^\/cc(b|p)?\s+(\d+)(?:\s+(.*))?$/i);
  if (ccMatch) {
    const mode = (ccMatch[1] || '').toLowerCase();
    const bonus = mode === 'b' ? 1 : (mode === 'p' ? -1 : 0);
    const target = parseInt(ccMatch[2], 10);
    const label = (ccMatch[3] || '기능').trim();
    const res = rollCoc7th(target, label, bonus);
    room.messages.push({
      id: uid('cm'),
      type: 'dice',
      speakerId: cocSpeakerId,
      speakerName,
      color,
      text: `[ ${label} ] 판정 (1D100 <= ${target})${res.detail} ＞ ${res.roll}`,
      badgeText: res.gradeText,
      grade: res.grade,
      createdAt: nowStr()
    });
    await saveState();
    renderAll();
    document.getElementById('cocInputBox')?.focus();
    return;
  }

  // /r 1d100 일반 다이스
  const rMatch = raw.match(/^\/r\s+(.+)$/i);
  if (rMatch) {
    const res = rollDiceExpr(rMatch[1]);
    if (res) {
      room.messages.push({
        id: uid('cm'),
        type: 'dice',
        speakerId: cocSpeakerId,
        speakerName,
        color,
        text: `${res.expr} ＞ [${res.rolls.join(', ')}] ＞ ${res.total}`,
        badgeText: '',
        grade: '',
        createdAt: nowStr()
      });
      await saveState();
      renderAll();
      document.getElementById('cocInputBox')?.focus();
      return;
    }
  }

  room.messages.push({
    id: uid('cm'),
    type: cocSpeakerId === 'narration' ? 'narration' : 'dialogue',
    speakerId: cocSpeakerId,
    speakerName,
    color,
    text: raw,
    createdAt: nowStr()
  });
  await saveState();
  renderAll();
  document.getElementById('cocInputBox')?.focus();
};

window.deleteCocMsg = async (id) => {
  const room = getActiveCocRoom();
  room.messages = room.messages.filter(m => m.id !== id);
  await saveState();
  renderAll();
};

window.openCocRoomBgmModal = () => {
  const room = getActiveCocRoom();
  openModal(`
    <div class="section-bar">
      <div class="section-title">세션 BGM 링크 설정</div>
      <button class="btn btn-sm" onclick="closeModal()">닫기</button>
    </div>
    <div class="form-stack">
      <div><label class="form-label">BGM 제목</label><input class="input" id="coc_bgm_title" value="${esc(room.bgmTitle || '')}" placeholder="예: 심해의 오르골" /></div>
      <div><label class="form-label">YouTube 또는 MP3 링크</label><input class="input" id="coc_bgm_url" value="${esc(room.bgmUrl || '')}" placeholder="https://youtu.be/... 또는 https://.../bgm.mp3" /></div>
      <div class="btn-row" style="justify-content:flex-end;">
        <button class="btn" onclick="closeModal()">취소</button>
        <button class="btn btn-primary" onclick="saveCocRoomBgm()">저장 및 재생</button>
      </div>
    </div>
  `);
};

window.saveCocRoomBgm = async () => {
  const room = getActiveCocRoom();
  room.bgmTitle = (document.getElementById('coc_bgm_title')?.value || '').trim();
  room.bgmUrl = (document.getElementById('coc_bgm_url')?.value || '').trim();
  await saveState();
  closeModal();
  if (room.bgmUrl) playCocRoomBgmNow();
  else renderAll();
};

window.playCocRoomBgmNow = async () => {
  const room = getActiveCocRoom();
  if (!room.bgmUrl) return;
  const id = uid('bgm');
  state.bgm.tracks.push({
    id,
    title: room.bgmTitle || `${room.title} BGM`,
    artist: 'CoC 세션',
    url: room.bgmUrl
  });
  state.bgm.currentTrackId = id;
  bgmIsPlaying = true;
  bgmPendingAutoPlay = false;
  syncBgmEngine();
  await saveState();
  renderAll();
  showToast('세션 BGM이 재생됩니다.');
};

window.uploadCocSceneBg = async (input) => {
  const f = input.files?.[0];
  if (!f) return;
  const room = getActiveCocRoom();
  room.bgImage = await readFileAsDataURL(f);
  await saveState();
  renderAll();
};

window.clearCocSceneBg = async () => {
  const room = getActiveCocRoom();
  room.bgImage = '';
  await saveState();
  renderAll();
};

/* 원클릭 백업 → 롤플 백업 게시판(state.rpLogs)에 바로 저장 */
window.backupCocToRpLogs = async () => {
  const room = getActiveCocRoom();
  if (!room || !room.messages.length) {
    return showToast('백업할 세션 로그가 없습니다.');
  }

  const rowsHtml = room.messages.map(m => {
    if (m.type === 'dice') {
      return `<div style="margin:8px 0;padding:9px 14px;border-radius:8px;background:#fff5f7;border-left:3px solid #fbb6ce;color:#831843;font-size:14px;">
        <strong>🎲 ${esc(m.speakerName)}</strong> — ${esc(m.text)} ${m.badgeText ? `<strong>[${esc(m.badgeText)}]</strong>` : ''}
      </div>`;
    }
    const isNarr = m.speakerId === 'narration';
    return `<div style="padding:14px 18px;border-bottom:1px solid rgba(0,0,0,0.06);${isNarr ? 'background:#e6f7ff;color:#0c4a6e;font-style:italic;' : ''}">
      <div style="font-weight:700;color:${esc(m.color || '#4a5568')};margin-bottom:4px;">${esc(m.speakerName)} <span style="font-size:12px;color:#9ca3af;font-weight:400;">${esc(m.createdAt)}</span></div>
      <div style="white-space:pre-wrap;line-height:1.8;">${esc(m.text)}</div>
    </div>`;
  }).join('');

  const htmlDoc = `<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><title>${esc(room.title)}</title></head>
    <body style="margin:0;padding:24px;background:#fef6fb;font-family:'Noto Sans KR',sans-serif;color:#4a5568;">
      <div style="max-width:750px;margin:0 auto;background:#fef0f5;border-radius:16px;overflow:hidden;">
        <div style="padding:20px 24px;background:rgba(0,0,0,0.06);">
          <h1 style="margin:0 0 6px;color:#ed64a6;font-size:22px;">${esc(room.title)}</h1>
          <div style="font-size:14px;color:#6b7280;">${esc(state.pair.pairName)} · ${esc(room.date || todayYMD())}</div>
        </div>
        <div>${rowsHtml}</div>
      </div>
    </body></html>`;

  state.rpLogs.unshift({
    id: uid('rp'),
    title: room.title,
    system: 'CoC 7th',
    date: room.date || todayYMD(),
    tags: [state.pair.pairName, 'CoC'],
    summary: `CoC 플레이방에서 백업됨 · 총 ${room.messages.length}개의 로그`,
    password: '',
    image: room.bgImage || '',
    htmlContent: htmlDoc
  });

  await saveState();
  showToast('롤플 백업 게시판에 저장되었습니다! 이동합니다...');
  setTimeout(() => goTab('rp'), 650);
};