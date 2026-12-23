/* ==========================================================================
   메인홈 구석의 미니 톡 (실시간 톡 게시판과 같은 대화를 작게 보고 바로 답장)
   입력창은 처음 한 번만 만들고 다시 그리지 않아, 상대 톡이 와도 쓰던 글이 남는다
   ========================================================================== */
const MINI_CHAT_MAX = 60;
let miniChatOpen = localStorage.getItem('pairhome_mini_chat') === '1';

const isMiniChatOpen = () => miniChatOpen && currentTab === 'home' && !!getCurrentOwner();

function buildMiniChat(box) {
  box.innerHTML = `
    <button type="button" class="mini-chat-toggle" onclick="toggleMiniChat(true)" aria-label="실시간 톡 열기" title="실시간 톡">
      <svg width="25" height="25" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3C6.5 3 2 6.6 2 11.1c0 2.7 1.6 5 4.1 6.5L5.4 21l4-2.1c.8.2 1.7.3 2.6.3 5.5 0 10-3.6 10-8.1S17.5 3 12 3z"/></svg>
      <span class="mini-chat-badge" hidden></span>
    </button>
    <section class="mini-chat-panel" aria-label="미니 톡" hidden>
      <header class="mini-chat-head">
        <select aria-label="대화방 고르기" onchange="switchMiniChatRoom(this.value)"></select>
        <button type="button" class="mini-chat-other" onclick="openOtherUnread()" title="다른 대화방의 새 톡 보기" hidden></button>
        <button type="button" onclick="goTab('chat')">크게 보기</button>
        <button type="button" onclick="toggleMiniChat(false)" aria-label="미니 톡 접기">✕</button>
      </header>
      <div class="mini-chat-list"></div>
      <div class="mini-chat-form">
        <div class="mini-chat-speakers"></div>
        <div class="mini-chat-row">
          <textarea id="miniChatInput" rows="1" placeholder="톡 보내기" aria-label="톡 입력"></textarea>
          <button type="button" onclick="sendMiniChat()">전송</button>
        </div>
      </div>
    </section>
  `;
  box.querySelector('textarea').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      sendMiniChat();
    }
  });
}

function renderMiniChat(toBottom = false) {
  const box = document.getElementById('miniChat');
  const visible = currentTab === 'home' && !!getCurrentOwner();
  box.hidden = !visible;
  if (!visible) return;
  if (!box.firstElementChild) buildMiniChat(box);

  const panel = box.querySelector('.mini-chat-panel');
  const wasHidden = panel.hidden;
  panel.hidden = !miniChatOpen;
  box.querySelector('.mini-chat-toggle').hidden = miniChatOpen;

  // 접혀 있으면 전체, 열려 있으면 보고 있지 않은 다른 방의 새 톡 개수를 보여 준다
  const room = getActiveRoom();
  const unread = new Map(getUnreadChats().filter(x => !miniChatOpen || x.room !== room).map(x => [x.room.id, x.msgs.length]));
  const total = [...unread.values()].reduce((a, b) => a + b, 0);
  const badge = box.querySelector(miniChatOpen ? '.mini-chat-other' : '.mini-chat-badge');
  badge.hidden = !total;
  badge.textContent = total > 99 ? '99+' : total;
  if (!miniChatOpen) return;

  const setHtml = (sel, html) => {
    const el = box.querySelector(sel);
    if (el._html === html) return false;
    el.innerHTML = el._html = html;
    return true;
  };
  setHtml('.mini-chat-head select', state.chatRooms.map(r => `<option value="${r.id}">${esc(r.title)}${unread.has(r.id) ? ` (${unread.get(r.id)})` : ''}</option>`).join(''));
  box.querySelector('.mini-chat-head select').value = room?.id || '';
  setHtml('.mini-chat-speakers', [...state.pair.chars.slice(0, 2), { id: 'narration', name: '나레이션' }].map(c => `
    <button type="button" class="${chatSpeakerId === c.id ? 'active' : ''}" onclick="setMiniChatSpeaker('${c.id}')">${esc(c.name)}</button>
  `).join(''));

  const list = box.querySelector('.mini-chat-list');
  const stick = toBottom || wasHidden || list.dataset.room !== room?.id || list.scrollHeight - list.scrollTop - list.clientHeight < 60;
  const top = list.scrollTop;
  list.dataset.room = room?.id || '';
  setHtml('.mini-chat-list', (room?.messages || []).slice(-MINI_CHAT_MAX).map((m) => {
    const ch = state.pair.chars.find(x => x.id === m.speakerId);
    const narr = m.speakerId === 'narration';
    return `
      <div class="mini-msg ${narr ? 'narration' : isMyChatMsg(m) ? 'mine' : ''}">
        ${narr ? '' : `<small><b style="color:${esc(ch?.color || m.color)}">${esc(ch?.name || m.speakerName)}</b>${esc((m.createdAt || '').slice(5))}</small>`}
        ${m.text ? `<p>${esc(m.text)}</p>` : ''}
        ${m.image ? `<img src="${m.image}" alt="첨부 이미지" onclick="openLightbox(this.src)" />` : ''}
      </div>`;
  }).join('') || '<div class="mini-chat-empty">첫 톡을 보내 보세요!</div>');
  list.scrollTop = stick ? list.scrollHeight : top;
}

window.toggleMiniChat = (open) => {
  miniChatOpen = open;
  localStorage.setItem('pairhome_mini_chat', open ? '1' : '0');
  // 새 톡이 있는 방부터 연다
  if (open) {
    const unread = getUnreadChats();
    if (unread.length && !unread.some(x => x.room.id === currentRoomId)) currentRoomId = unread[0].room.id;
  }
  renderAll();
  // 휴대폰에서는 키보드가 대화를 가리지 않도록 입력창을 누를 때만 띄운다
  if (open && !isTouchDevice()) document.getElementById('miniChatInput').focus();
};

window.openOtherUnread = () => {
  const other = getUnreadChats().find(x => x.room.id !== currentRoomId);
  if (other) switchMiniChatRoom(other.room.id);
};

window.switchMiniChatRoom = (id) => {
  currentRoomId = id;
  renderAll();
};

window.setMiniChatSpeaker = (id) => {
  chatSpeakerId = id;
  renderMiniChat();
  document.getElementById('miniChatInput').focus();
};

window.sendMiniChat = async () => {
  const input = document.getElementById('miniChatInput');
  const text = input.value.trim();
  if (!text || !getActiveRoom()) return;
  input.value = '';
  addChatMsg(text);
  renderMiniChat(true);
  input.focus();
  await saveState();
};
