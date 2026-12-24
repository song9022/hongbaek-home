/* ==========================================================================
   메인 라우터 & 초기 실행
   ========================================================================== */
window.goTab = (id) => {
  const moved = id !== currentTab;
  leaveRpPage();
  leaveKakaoPage();
  currentTab = id;
  if (moved) {
    // 뒤로 가기로 돌아올 때 보던 위치까지 되살린다
    history.replaceState({ ...history.state, y: window.scrollY }, '');
    history.pushState({ tab: id }, '');
  }
  renderAll();
  if (moved) window.scrollTo(0, 0);
};

const currentView = () => ({
  tab: currentTab,
  ...(rpPageId && { rp: rpPageId }),
  ...(kakaoPageId && { kakao: kakaoPageId })
});

// 새로고침·뒤로 가기 때 브라우저가 기억한 화면으로 맞춘다
function applyView(view) {
  currentTab = state.menus.some(m => m.id === view?.tab) ? view.tab : 'home';
  rpPageId = currentTab === 'rp' && view.rp || '';
  rpUnlockedId = '';
  rpHistoryLength = history.length;
  kakaoPageId = currentTab === 'ssul' && view.kakao || '';
  kakaoView = null;
}

window.addEventListener('popstate', (e) => {
  if (!getCurrentOwner()) return;
  // 창이 떠 있으면 뒤로 가기는 창만 닫는다
  if (document.getElementById('modalBackdrop')?.classList.contains('open')) {
    history.pushState(currentView(), '');
    return dismissModal();
  }
  const before = currentView();
  applyView(e.state);
  renderAll();
  const reading = rpPageId || kakaoPageId;
  const y = reading ? 0 : before.rp && currentTab === 'rp' ? rpListScroll : before.kakao && currentTab === 'ssul' ? kakaoListScroll : e.state?.y || 0;
  window.scrollTo(0, y);
});

function renderAll() {
  keepSettingsDrafts();
  if (currentTab !== 'rp' && rpPageId) leaveRpPage();
  if (currentTab !== 'ssul' && kakaoPageId) leaveKakaoPage();
  applyTheme();
  renderSidebar();
  renderHeader();

  const root = document.getElementById('viewRoot');
  const viewMap = {
    home: renderHome,
    myroom: renderMyroom,
    profile: renderProfile,
    chat: renderChat,
    calendar: renderCalendar,
    todo: renderTodo,
    coc: renderCoc,
    au: renderAU,
    rp: renderRp,
    ssul: renderKakao,
    gallery: renderGallery,
    settings: renderSettings
  };

  (viewMap[currentTab] || renderHome)(root);
  if (currentTab === 'settings') restoreSettingsDrafts(root);
  fitMyroomStages();
  renderMiniChat();
}

// 계정 로그인과 데이터 준비가 끝나면 PairSync가 호출한다
PairSync.boot(() => {
  if (state.chatRooms?.[0]) currentRoomId = state.chatRooms[0].id;
  if (state.coc?.rooms?.[0]) currentCocRoomId = state.coc.rooms[0].id;

  // 이 계정이 전에 고른 오너로 자동 입장
  if (!getCurrentOwner()) currentOwnerId = localStorage.getItem(PairSync.ownerKey());
  const activeOwner = getCurrentOwner();
  if (activeOwner) syncSpeakersToOwner(activeOwner);

  applyView(history.state);
  history.replaceState(currentView(), '');

  renderAll();
  renderLoginOverlay(false);
  scheduleBgmAutoPlayCheck();
});
