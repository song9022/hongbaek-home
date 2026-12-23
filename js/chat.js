/* ==========================================================================
   실시간 캐릭터 대화 게시판 (말풍선 / 로그 모드 & 롤플 백업)
   ========================================================================== */
function getActiveRoom() {
  let r = state.chatRooms.find(x => x.id === currentRoomId);
  if (!r) {
    r = state.chatRooms[0];
    currentRoomId = r?.id;
  }
  return r;
}

function renderChat(root) {
  const room = getActiveRoom();
  const [c1, c2] = state.pair.chars;
  const activeOwner = getCurrentOwner();

  const msgHtml = (room?.messages || []).map(m => {
    const ch = state.pair.chars.find(x => x.id === m.speakerId);
    const avatar = ch?.avatar ? `<img src="${ch.avatar}" alt="" />` : esc((m.speakerName || '?').slice(0, 1));
    const isNarr = m.speakerId === 'narration';
    const isRight = isMyChatMsg(m);

    if (chatViewMode === 'log') {
      return `
        <div class="msg-log-row ${isNarr ? 'narration' : ''}">
          <div class="msg-avatar">${isNarr ? '▶' : avatar}</div>
          <div style="flex:1;min-width:0;">
            <div class="msg-sender">
              <span style="color:${esc(ch?.color || m.color || '#8f7df2')}">${esc(ch?.name || m.speakerName)}</span>
              <span class="msg-time">${esc(m.createdAt)}</span>
              <span class="msg-actions">
                <button class="btn btn-sm" style="padding:1px 6px;" onclick="editChatMsg('${m.id}')">수정</button>
                <button class="btn btn-sm btn-danger" style="padding:1px 6px;" onclick="deleteChatMsg('${m.id}')">삭제</button>
              </span>
            </div>
            <div style="margin-top:4px;line-height:1.7;white-space:pre-wrap;">${esc(m.text)}</div>
            ${m.image ? `<img class="msg-img" src="${m.image}" onclick="openLightbox('${m.image}')" />` : ''}
          </div>
        </div>
      `;
    }

    return `
      <div class="msg-bubble-row ${isNarr ? 'narration' : (isRight ? 'right' : 'left')}">
        ${isNarr ? '' : `<div class="msg-avatar">${avatar}</div>`}
        <div class="msg-bubble-body">
          ${isNarr ? '' : `
            <div class="msg-sender">
              <span style="color:${esc(ch?.color || m.color)}">${esc(ch?.name || m.speakerName)}</span>
              <span class="msg-time">${esc(m.createdAt)}</span>
            </div>`}
          <div class="msg-bubble">${esc(m.text)}${m.image ? `<img class="msg-img" src="${m.image}" onclick="openLightbox('${m.image}')" />` : ''}</div>
          <div class="msg-actions">
            <button class="btn btn-sm" style="padding:1px 6px;" onclick="editChatMsg('${m.id}')">수정</button>
            <button class="btn btn-sm btn-danger" style="padding:1px 6px;" onclick="deleteChatMsg('${m.id}')">삭제</button>
          </div>
        </div>
      </div>
    `;
  }).join('') || `<div class="empty-state">첫 대화를 입력해 보세요!</div>`;

  root.innerHTML = `
    <div class="section-bar">
      <div class="section-title">
        💬 실시간 캐릭터 대화 게시판
        ${activeOwner ? `<span class="tag-chip">접속: ${esc(activeOwner.ownerName)}</span>` : ''}
      </div>
      <div class="btn-row">
        <button class="btn btn-sm" onclick="toggleChatMode()">${chatViewMode === 'bubble' ? '📜 로그형 뷰로 보기' : '💬 말풍선 뷰로 보기'}</button>
        <button class="btn btn-sm" onclick="exportRoomToRpLog()">🎲 롤플 백업으로 저장</button>
        <button class="btn btn-primary btn-sm" onclick="createChatRoom()">+ 새 대화방</button>
      </div>
    </div>

    <div class="chat-layout">
      <div class="chat-rooms">
        <div style="font-family:var(--font-ui);font-size:0.78rem;font-weight:700;color:var(--text-sub);padding:4px 6px;">대화방 목록</div>
        ${state.chatRooms.map(r => `
          <div class="room-item ${r.id === currentRoomId ? 'active' : ''}" onclick="switchChatRoom('${r.id}')">
            <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(r.title)}</span>
            ${state.chatRooms.length > 1 ? `<span onclick="event.stopPropagation();deleteChatRoom('${r.id}')" style="color:var(--text-muted);font-size:0.75rem;">✕</span>` : ''}
          </div>
        `).join('')}
      </div>

      <div class="chat-main">
        <div class="chat-topbar">
          <span class="chat-title">
            <strong>${esc(room?.title || '')}</strong>
            ${room ? `<button class="btn btn-sm" onclick="renameChatRoom('${room.id}')" title="대화방 이름 바꾸기">✏️ 이름 수정</button>` : ''}
          </span>
          <span style="font-family:var(--font-ui);font-size:0.76rem;color:var(--text-muted);">Enter 전송 · Shift+Enter 줄바꿈 · 화자 클릭으로 즉시 전환</span>
        </div>
        <div class="chat-messages" id="chatMessagesBox">${msgHtml}</div>
        <div class="chat-composer">
          <div class="speaker-bar">
            <button class="speaker-chip ${chatSpeakerId === 'char_a' ? 'active' : ''}" onclick="setChatSpeaker('char_a')">
              <span class="pair-dot" style="background:${esc(c1.color)}"></span>${esc(c1.name)}
            </button>
            <button class="speaker-chip ${chatSpeakerId === 'char_b' ? 'active' : ''}" onclick="setChatSpeaker('char_b')">
              <span class="pair-dot" style="background:${esc(c2.color)}"></span>${esc(c2.name)}
            </button>
            <button class="speaker-chip ${chatSpeakerId === 'narration' ? 'active' : ''}" onclick="setChatSpeaker('narration')">
              ▶ 나레이션
            </button>
            <label class="btn btn-sm" style="margin-left:auto;cursor:pointer;">
              🖼️ 이미지
              <input type="file" accept="image/*" style="display:none" onchange="attachChatImg(this)" />
            </label>
          </div>
          ${chatPendingImage ? `<div style="display:flex;align-items:center;gap:8px;"><img src="${chatPendingImage}" style="height:54px;border-radius:8px;" /><button class="btn btn-sm btn-danger" onclick="clearChatImg()">이미지 취소</button></div>` : ''}
          <div class="composer-row">
            <textarea id="chatTextInput" class="textarea" style="min-height:46px;max-height:130px;" placeholder="대사를 입력하세요..."></textarea>
            <button class="btn btn-primary" style="height:46px;padding:0 18px;" onclick="sendChatMsg()">전송</button>
          </div>
        </div>
      </div>
    </div>
  `;

  markVisibleChatRead();

  const box = root.querySelector('#chatMessagesBox');
  if (box) box.scrollTop = box.scrollHeight;

  const input = root.querySelector('#chatTextInput');
  input?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendChatMsg();
    }
  });
}

window.switchChatRoom = (id) => { currentRoomId = id; renderAll(); };
window.setChatSpeaker = (id) => { chatSpeakerId = id; renderAll(); document.getElementById('chatTextInput')?.focus(); };
window.toggleChatMode = () => { chatViewMode = chatViewMode === 'bubble' ? 'log' : 'bubble'; renderAll(); };
window.attachChatImg = async (input) => {
  const f = input.files?.[0];
  if (!f) return;
  chatPendingImage = await readFileAsDataURL(f);
  renderAll();
};
window.clearChatImg = () => { chatPendingImage = ''; renderAll(); };

window.sendChatMsg = async () => {
  const input = document.getElementById('chatTextInput');
  const text = (input?.value || '').trim();
  if (!text && !chatPendingImage) return;
  const room = getActiveRoom();
  const ch = state.pair.chars.find(x => x.id === chatSpeakerId);
  room.messages.push({
    id: uid('msg'),
    ownerId: currentOwnerId || '',
    speakerId: chatSpeakerId,
    speakerName: ch ? ch.name : '▶',
    color: ch ? ch.color : '#8f7df2',
    text,
    image: chatPendingImage,
    createdAt: nowStr()
  });
  chatPendingImage = '';
  await saveState();
  renderAll();
  document.getElementById('chatTextInput')?.focus();
};

window.createChatRoom = async () => {
  const title = prompt('새 대화방 이름을 입력하세요:');
  if (!title?.trim()) return;
  const id = uid('room');
  state.chatRooms.unshift({ id, title: title.trim(), messages: [] });
  currentRoomId = id;
  await saveState();
  renderAll();
};

window.deleteChatRoom = async (id) => {
  if (!confirm('이 대화방의 대화를 모두 삭제할까요?')) return;
  state.chatRooms = state.chatRooms.filter(r => r.id !== id);
  currentRoomId = state.chatRooms[0]?.id;
  await saveState();
  renderAll();
};

window.editChatMsg = async (id) => {
  const room = getActiveRoom();
  const m = room.messages.find(x => x.id === id);
  if (!m) return;
  const next = prompt('대사 수정:', m.text);
  if (next === null) return;
  m.text = next;
  await saveState();
  renderAll();
};

window.deleteChatMsg = async (id) => {
  const room = getActiveRoom();
  room.messages = room.messages.filter(x => x.id !== id);
  await saveState();
  renderAll();
};

window.exportRoomToRpLog = async () => {
  const room = getActiveRoom();
  if (!room || !room.messages.length) return showToast('저장할 대화가 없습니다.');
  const rows = room.messages.map(m => {
    const ch = state.pair.chars.find(x => x.id === m.speakerId);
    return `<div style="padding:12px 16px;border-bottom:1px solid #f0e6f6;${m.speakerId === 'narration' ? 'background:#f7f4ff;font-style:italic;' : ''}">
      <strong style="color:${esc(ch?.color || m.color)}">${esc(ch?.name || m.speakerName)}</strong>
      <span style="font-size:12px;color:#999;margin-left:8px;">${esc(m.createdAt)}</span>
      <div style="margin-top:6px;white-space:pre-wrap;line-height:1.75;">${esc(m.text)}</div>
      ${m.image ? `<img src="${m.image}" style="max-width:320px;border-radius:10px;margin-top:8px;" />` : ''}
    </div>`;
  }).join('');
  const htmlDoc = `<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><title>${esc(room.title)}</title></head>
    <body style="font-family:'Noto Sans KR',sans-serif;background:#fef8fc;color:#3e3758;max-width:760px;margin:24px auto;border-radius:16px;overflow:hidden;border:1px solid #eee;">
      <div style="padding:20px;background:#f3ecff;"><h2 style="margin:0;">${esc(room.title)}</h2></div>
      <div>${rows}</div>
    </body></html>`;
  state.rpLogs.unshift({
    id: uid('rp'),
    title: room.title,
    system: '실시간 톡 백업',
    date: nowStr().slice(0, 10),
    tags: [state.pair.pairName],
    summary: `총 ${room.messages.length}개의 대화가 백업되었습니다.`,
    password: '',
    image: '',
    htmlContent: htmlDoc
  });
  await saveState();
  showToast('롤플 백업 게시판에 저장되었습니다!');
};
/* ==========================================================================
   실시간 캐릭터 대화 게시판 (말풍선 / 로그 모드 & 롤플 백업)
   ========================================================================== */
function getActiveRoom() {
  let r = state.chatRooms.find(x => x.id === currentRoomId);
  if (!r) {
    r = state.chatRooms[0];
    currentRoomId = r?.id;
  }
  return r;
}

function renderChat(root) {
  const room = getActiveRoom();
  const [c1, c2] = state.pair.chars;
  const activeOwner = getCurrentOwner();

  const msgHtml = (room?.messages || []).map(m => {
    const ch = state.pair.chars.find(x => x.id === m.speakerId);
    const avatar = ch?.avatar ? `<img src="${ch.avatar}" alt="" />` : esc((m.speakerName || '?').slice(0, 1));
    const isNarr = m.speakerId === 'narration';
    const isRight = isMyChatMsg(m);

    if (chatViewMode === 'log') {
      return `
        <div class="msg-log-row ${isNarr ? 'narration' : ''}">
          <div class="msg-avatar">${isNarr ? '▶' : avatar}</div>
          <div style="flex:1;min-width:0;">
            <div class="msg-sender">
              <span style="color:${esc(ch?.color || m.color || '#8f7df2')}">${esc(ch?.name || m.speakerName)}</span>
              <span class="msg-time">${esc(m.createdAt)}</span>
              <span class="msg-actions">
                <button class="btn btn-sm" style="padding:1px 6px;" onclick="editChatMsg('${m.id}')">수정</button>
                <button class="btn btn-sm btn-danger" style="padding:1px 6px;" onclick="deleteChatMsg('${m.id}')">삭제</button>
              </span>
            </div>
            <div style="margin-top:4px;line-height:1.7;white-space:pre-wrap;">${esc(m.text)}</div>
            ${m.image ? `<img class="msg-img" src="${m.image}" onclick="openLightbox('${m.image}')" />` : ''}
          </div>
        </div>
      `;
    }

    return `
      <div class="msg-bubble-row ${isNarr ? 'narration' : (isRight ? 'right' : 'left')}">
        ${isNarr ? '' : `<div class="msg-avatar">${avatar}</div>`}
        <div class="msg-bubble-body">
          ${isNarr ? '' : `
            <div class="msg-sender">
              <span style="color:${esc(ch?.color || m.color)}">${esc(ch?.name || m.speakerName)}</span>
              <span class="msg-time">${esc(m.createdAt)}</span>
            </div>`}
          <div class="msg-bubble">${esc(m.text)}${m.image ? `<img class="msg-img" src="${m.image}" onclick="openLightbox('${m.image}')" />` : ''}</div>
          <div class="msg-actions">
            <button class="btn btn-sm" style="padding:1px 6px;" onclick="editChatMsg('${m.id}')">수정</button>
            <button class="btn btn-sm btn-danger" style="padding:1px 6px;" onclick="deleteChatMsg('${m.id}')">삭제</button>
          </div>
        </div>
      </div>
    `;
  }).join('') || `<div class="empty-state">첫 대화를 입력해 보세요!</div>`;

  root.innerHTML = `
    <div class="section-bar">
      <div class="section-title">
        💬 실시간 캐릭터 대화 게시판
        ${activeOwner ? `<span class="tag-chip">접속: ${esc(activeOwner.ownerName)}</span>` : ''}
      </div>
      <div class="btn-row">
        <button class="btn btn-sm" onclick="toggleChatMode()">${chatViewMode === 'bubble' ? '📜 로그형 뷰로 보기' : '💬 말풍선 뷰로 보기'}</button>
        <button class="btn btn-sm" onclick="exportRoomToRpLog()">🎲 롤플 백업으로 저장</button>
        <button class="btn btn-primary btn-sm" onclick="createChatRoom()">+ 새 대화방</button>
      </div>
    </div>

    <div class="chat-layout">
      <div class="chat-rooms">
        <div style="font-family:var(--font-ui);font-size:0.78rem;font-weight:700;color:var(--text-sub);padding:4px 6px;">대화방 목록</div>
        ${state.chatRooms.map(r => `
          <div class="room-item ${r.id === currentRoomId ? 'active' : ''}" onclick="switchChatRoom('${r.id}')">
            <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(r.title)}</span>
            ${state.chatRooms.length > 1 ? `<span onclick="event.stopPropagation();deleteChatRoom('${r.id}')" style="color:var(--text-muted);font-size:0.75rem;">✕</span>` : ''}
          </div>
        `).join('')}
      </div>

      <div class="chat-main">
        <div class="chat-topbar">
          <span class="chat-title">
            <strong>${esc(room?.title || '')}</strong>
            ${room ? `<button class="btn btn-sm" onclick="renameChatRoom('${room.id}')" title="대화방 이름 바꾸기">✏️ 이름 수정</button>` : ''}
          </span>
          <span style="font-family:var(--font-ui);font-size:0.76rem;color:var(--text-muted);">Enter 전송 · Shift+Enter 줄바꿈 · 화자 클릭으로 즉시 전환</span>
        </div>
        <div class="chat-messages" id="chatMessagesBox">${msgHtml}</div>
        <div class="chat-composer">
          <div class="speaker-bar">
            <button class="speaker-chip ${chatSpeakerId === 'char_a' ? 'active' : ''}" onclick="setChatSpeaker('char_a')">
              <span class="pair-dot" style="background:${esc(c1.color)}"></span>${esc(c1.name)}
            </button>
            <button class="speaker-chip ${chatSpeakerId === 'char_b' ? 'active' : ''}" onclick="setChatSpeaker('char_b')">
              <span class="pair-dot" style="background:${esc(c2.color)}"></span>${esc(c2.name)}
            </button>
            <button class="speaker-chip ${chatSpeakerId === 'narration' ? 'active' : ''}" onclick="setChatSpeaker('narration')">
              ▶ 나레이션
            </button>
            <label class="btn btn-sm" style="margin-left:auto;cursor:pointer;">
              🖼️ 이미지
              <input type="file" accept="image/*" style="display:none" onchange="attachChatImg(this)" />
            </label>
          </div>
          ${chatPendingImage ? `<div style="display:flex;align-items:center;gap:8px;"><img src="${chatPendingImage}" style="height:54px;border-radius:8px;" /><button class="btn btn-sm btn-danger" onclick="clearChatImg()">이미지 취소</button></div>` : ''}
          <div class="composer-row">
            <textarea id="chatTextInput" class="textarea" style="min-height:46px;max-height:130px;" placeholder="대사를 입력하세요..."></textarea>
            <button class="btn btn-primary" style="height:46px;padding:0 18px;" onclick="sendChatMsg()">전송</button>
          </div>
        </div>
      </div>
    </div>
  `;

  markVisibleChatRead();

  const box = root.querySelector('#chatMessagesBox');
  if (box) box.scrollTop = box.scrollHeight;

  const input = root.querySelector('#chatTextInput');
  input?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendChatMsg();
    }
  });
}

window.switchChatRoom = (id) => { currentRoomId = id; renderAll(); };
window.setChatSpeaker = (id) => { chatSpeakerId = id; renderAll(); document.getElementById('chatTextInput')?.focus(); };
window.toggleChatMode = () => { chatViewMode = chatViewMode === 'bubble' ? 'log' : 'bubble'; renderAll(); };
window.attachChatImg = async (input) => {
  const f = input.files?.[0];
  if (!f) return;
  chatPendingImage = await readFileAsDataURL(f);
  renderAll();
};
window.clearChatImg = () => { chatPendingImage = ''; renderAll(); };

window.sendChatMsg = async () => {
  const input = document.getElementById('chatTextInput');
  const text = (input?.value || '').trim();
  if (!text && !chatPendingImage) return;
  const room = getActiveRoom();
  const ch = state.pair.chars.find(x => x.id === chatSpeakerId);
  room.messages.push({
    id: uid('msg'),
    ownerId: currentOwnerId || '',
    speakerId: chatSpeakerId,
    speakerName: ch ? ch.name : '▶',
    color: ch ? ch.color : '#8f7df2',
    text,
    image: chatPendingImage,
    createdAt: nowStr()
  });
  chatPendingImage = '';
  await saveState();
  renderAll();
  document.getElementById('chatTextInput')?.focus();
};

window.createChatRoom = async () => {
  const title = prompt('새 대화방 이름을 입력하세요:');
  if (!title?.trim()) return;
  const id = uid('room');
  state.chatRooms.unshift({ id, title: title.trim(), messages: [] });
  currentRoomId = id;
  await saveState();
  renderAll();
};

window.deleteChatRoom = async (id) => {
  if (!confirm('이 대화방의 대화를 모두 삭제할까요?')) return;
  state.chatRooms = state.chatRooms.filter(r => r.id !== id);
  currentRoomId = state.chatRooms[0]?.id;
  await saveState();
  renderAll();
};

window.editChatMsg = async (id) => {
  const room = getActiveRoom();
  const m = room.messages.find(x => x.id === id);
  if (!m) return;
  const next = prompt('대사 수정:', m.text);
  if (next === null) return;
  m.text = next;
  await saveState();
  renderAll();
};

window.deleteChatMsg = async (id) => {
  const room = getActiveRoom();
  room.messages = room.messages.filter(x => x.id !== id);
  await saveState();
  renderAll();
};

window.exportRoomToRpLog = async () => {
  const room = getActiveRoom();
  if (!room || !room.messages.length) return showToast('저장할 대화가 없습니다.');
  const rows = room.messages.map(m => {
    const ch = state.pair.chars.find(x => x.id === m.speakerId);
    return `<div style="padding:12px 16px;border-bottom:1px solid #f0e6f6;${m.speakerId === 'narration' ? 'background:#f7f4ff;font-style:italic;' : ''}">
      <strong style="color:${esc(ch?.color || m.color)}">${esc(ch?.name || m.speakerName)}</strong>
      <span style="font-size:12px;color:#999;margin-left:8px;">${esc(m.createdAt)}</span>
      <div style="margin-top:6px;white-space:pre-wrap;line-height:1.75;">${esc(m.text)}</div>
      ${m.image ? `<img src="${m.image}" style="max-width:320px;border-radius:10px;margin-top:8px;" />` : ''}
    </div>`;
  }).join('');
  const htmlDoc = `<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><title>${esc(room.title)}</title></head>
    <body style="font-family:'Noto Sans KR',sans-serif;background:#fef8fc;color:#3e3758;max-width:760px;margin:24px auto;border-radius:16px;overflow:hidden;border:1px solid #eee;">
      <div style="padding:20px;background:#f3ecff;"><h2 style="margin:0;">${esc(room.title)}</h2></div>
      <div>${rows}</div>
    </body></html>`;
  state.rpLogs.unshift({
    id: uid('rp'),
    title: room.title,
    system: '실시간 톡 백업',
    date: nowStr().slice(0, 10),
    tags: [state.pair.pairName],
    summary: `총 ${room.messages.length}개의 대화가 백업되었습니다.`,
    password: '',
    image: '',
    htmlContent: htmlDoc
  });
  await saveState();
  showToast('롤플 백업 게시판에 저장되었습니다!');
};

window.renameChatRoom = async (id) => {
  const before = state.chatRooms.find(r => r.id === id);
  if (!before) return;
  const title = prompt('대화방 이름을 수정하세요:', before.title);
  if (!title?.trim() || title.trim() === before.title) return;
  before.title = title.trim();
  await saveState();
  renderAll();
  showToast('대화방 이름이 변경되었습니다.');
};

// 내가 보낸 톡인지 (보낸 계정 기록이 없는 예전 톡은 내 캐릭터의 말이면 내 것으로 본다)
function isMyChatMsg(m) {
  if (m.ownerId && currentOwnerId) return m.ownerId === currentOwnerId;
  return m.speakerId === (getCurrentOwner()?.charId || 'char_a');
}
