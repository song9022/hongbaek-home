/* ==========================================================================
   실시간 톡 새 메시지 알림 (메인홈 카드 · 읽은 위치는 오너별로 서버에 저장)
   ========================================================================== */
const lastChatMsgId = room => room.messages?.at(-1)?.id || '';

// 오너별 { 대화방id: 마지막으로 읽은 톡 id }. 처음에는 지금까지의 톡을 모두 읽은 것으로 본다
function getChatReadMarks() {
  if (!getCurrentOwner()) return null;
  state.chatRead = state.chatRead || {};
  if (!state.chatRead[currentOwnerId]) {
    state.chatRead[currentOwnerId] = Object.fromEntries(state.chatRooms.map(r => [r.id, lastChatMsgId(r)]));
    saveState();
  }
  return state.chatRead[currentOwnerId];
}

// uid()로 만든 id에 들어 있는 작성 시각
const chatMsgTime = id => parseInt(String(id || '').split('_')[1] || '0', 36) || 0;

function getUnreadChats() {
  const marks = getChatReadMarks();
  if (!marks) return [];
  return state.chatRooms.map((room) => {
    const list = room.messages || [];
    const mark = marks[room.id];
    const at = list.findIndex(m => m.id === mark);
    // 마지막으로 읽은 톡이 삭제됐으면 작성 시각으로 비교한다
    const rest = at >= 0 ? list.slice(at + 1) : list.filter(m => chatMsgTime(m.id) > chatMsgTime(mark));
    return { room, msgs: rest.filter(m => !isMyChatMsg(m)) };
  }).filter(x => x.msgs.length);
}

function markChatRead(room) {
  const marks = room && getChatReadMarks();
  if (!marks || marks[room.id] === lastChatMsgId(room)) return;
  marks[room.id] = lastChatMsgId(room);
  saveState();
}

// 톡 화면을 실제로 보고 있을 때만 읽은 것으로 처리한다
function markVisibleChatRead() {
  if ((currentTab === 'chat' || isMiniChatOpen()) && document.visibilityState === 'visible') markChatRead(getActiveRoom());
}
document.addEventListener('visibilitychange', () => {
  markVisibleChatRead();
  if (currentTab === 'home' && document.visibilityState === 'visible' && isMiniChatOpen()) renderAll();
});

function renderChatNotice() {
  return getUnreadChats().map(({ room, msgs }) => {
    const m = msgs[msgs.length - 1];
    const ch = state.pair.chars.find(x => x.id === m.speakerId);
    const name = ch?.name || m.speakerName || '▶';
    return `
      <div class="chat-notice" role="status">
        <button type="button" class="chat-notice-main" onclick="openUnreadChat('${room.id}')">
          <span class="msg-avatar">${ch?.avatar ? `<img src="${ch.avatar}" alt="" />` : esc(name.slice(0, 1))}</span>
          <span class="chat-notice-body">
            <span class="chat-notice-head">💬 새 톡 <b>${msgs.length}</b>개 · ${esc(room.title)}</span>
            <span class="chat-notice-text"><strong>${esc(name)}</strong> ${esc(m.text || (m.image ? '(사진)' : ''))}</span>
          </span>
          <span class="chat-notice-time">${esc((m.createdAt || '').slice(5))}</span>
        </button>
        <button type="button" class="btn btn-sm" onclick="dismissUnreadChat('${room.id}')">읽음</button>
      </div>`;
  }).join('');
}

window.openUnreadChat = (id) => {
  currentRoomId = id;
  goTab('chat');
};

window.dismissUnreadChat = (id) => {
  markChatRead(state.chatRooms.find(r => r.id === id));
  renderAll();
};
