/* ==========================================================================
   휴대폰 전용 동작 (모양은 style.css 맨 아래 "휴대폰 화면"에 있다)
   ========================================================================== */
const isPhoneLayout = () => window.matchMedia('(max-width: 860px)').matches;
const isTouchDevice = () => window.matchMedia('(hover: none)').matches;

// 메뉴를 길게 누르면 아이콘 변경 창이 뜨는 것은 마우스 우클릭용이라 손가락에서는 막는다
document.addEventListener('contextmenu', (e) => {
  if (!isTouchDevice() || !e.target.closest?.('#sidebarNav')) return;
  e.preventDefault();
  e.stopPropagation();
}, true);

// 톡을 한 번 누르면 수정·삭제 버튼을 보여 준다
document.addEventListener('click', (e) => {
  if (!isTouchDevice() || e.target.closest?.('.msg-actions, .msg-img')) return;
  const row = e.target.closest?.('.msg-bubble-row, .msg-log-row');
  document.querySelectorAll('.is-tapped').forEach(el => el !== row && el.classList.remove('is-tapped'));
  if (row?.classList.toggle('is-tapped')) row.scrollIntoView({ block: 'nearest' });
});

// 폴라로이드를 옆으로 밀어 넘긴다
let polaroidSwipe = null;
document.addEventListener('touchstart', (e) => {
  const t = e.touches[0];
  polaroidSwipe = e.touches.length === 1 && e.target.closest?.('.polaroid-card.is-main') ? { x: t.clientX, y: t.clientY } : null;
}, { passive: true });
document.addEventListener('touchend', (e) => {
  if (!polaroidSwipe) return;
  const t = e.changedTouches[0];
  const dx = t.clientX - polaroidSwipe.x;
  const dy = t.clientY - polaroidSwipe.y;
  polaroidSwipe = null;
  if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.5 || (state.polaroids?.length || 0) < 2) return;
  if (e.cancelable) e.preventDefault(); // 사진 고르기 창이 같이 열리지 않게 한다
  stepPolaroid(dx < 0 ? 1 : -1);
}, { passive: false });
