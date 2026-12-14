/* ==========================================================================
   초기 데이터, 기본 메뉴, 전역 상태 관리
   ========================================================================== */
const DEFAULT_HOME_APPLE_ICON = "data:image/webp;base64,UklGRpYEAABXRUJQVlA4WAoAAAAwAAAAHwAAHwAASUNDUMgBAAAAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADZBTFBISgAAAAEPMP8REYJRbFttfvoSCUj50n6kIQUJLEm96cVBRP8nQHoVSRQpU+UFl8GfEmgAjWAZbAZbn/y8XtlpBs2gCXwEF6ATKCSbSFABVlA4IFYCAABwCwCdASogACAAPkEYikOioaEb/VQAKAQEtgBWGUI68854oOgrphkz9ADpVbMDkB+V94MoHgBpJpi3i++mfYG6NPoAfrgQEGTpScybGvG5+BHP+hznCyRA91gQKC5rnBjkvblAAP7++kTuH5isKy1FiNK7r5N10k8rVk05BCd7FXc4XC3bMEFyQnjq6cMfCE3deOSI/BXP2iC0MZ/XF+Dcn+yRdo6e53uazRumbHrKv/MXvJ2IXSphhXBlfnj6/b97V58snWqomW6fry2LV0S220Vo3cimvAalsu2jbbnlf/T5VkceK6Tbi7p3rJVNfW4IcX/gfb3t19Nj+7ZtBcgJKaseneRi0sP9GYx1I/gFAHxdjAvEavBR/40OjnZLwzQQvXNjNuuQSjqNfxNCx/4pr8A8L46iXNpyMpnzOPqvOU/03ibr32PWT9QD1XU2tAHAgV8k8OzP9OfzMWvnPx/yr3WYbeVRuaUY+7Gsh1KxbY9Kg3iY7XnXi9rbpz2//jy3/jR/8TdmA5KkETUr6UzE3VSuKj9pXnR3IGdOJUFoK/9zzv6S0LnPzNddK5aniKCp1eO8d0WdiOVITSU7lmEmp3KaL1Ie/+SNU24y6cyKaGh/I+G/dzFbGJmccxeJcQCaD5B5fqECkS5FlnTkHaP9v6s93l+F+kYuQ/SKEQimNPG/LS+6e+B+O80GxlAp2pBdxK9ei25nVdXhj7FO0SH1AjFTStR7QsGFTmew/OMifR75ZUq3mjinlwhqMCFBnkBZbUxlUbpPR+7t+qOcR3dll6UAGVAA";

const DEFAULT_MENUS = [
  { id: 'home',     name: '홈',          emoji: '🏠', iconImage: DEFAULT_HOME_APPLE_ICON },
  { id: 'myroom',   name: '마이홈',      emoji: '🛋️', iconImage: '' },
  { id: 'profile',  name: '프로필',      emoji: '🪪', iconImage: '' },
  { id: 'chat',     name: '실시간 톡',   emoji: '💬', iconImage: '' },
  { id: 'au',       name: 'AU 백업',     emoji: '🌌', iconImage: '' },
  { id: 'timeline', name: '타임라인',    emoji: '⏳', iconImage: '' },
  { id: 'rp',       name: '롤플 / TRPG', emoji: '🎲', iconImage: '' },
  { id: 'ssul',     name: '썰 피드',     emoji: '🫧', iconImage: '' },
  { id: 'gallery',  name: '이미지',      emoji: '🎨', iconImage: '' },
  { id: 'settings', name: '설정 & 백업', emoji: '⚙️', iconImage: '' }
];

function createDefaultState() {
  return {
    schema: 'pairhome-v2',
    site: {
      title: '나의 파스텔 우주',
      subtitle: '홍사일 & 백기현 — 별빛과 기록이 머무는 페어홈',
      logoEmoji: '🌌',
      logoImage: ''
    },
    theme: {
      name: 'pastel-space',
      stardust: true,
      font: 'chosun',
      bgImage: '',
      overlay: 20,
      blur: 0
    },
    menus: structuredClone(DEFAULT_MENUS),
    frontpageHtml: `<style>
  .fp-hero {
    padding: 26px 24px;
    border-radius: 20px;
    background: linear-gradient(135deg, rgba(226, 214, 255, 0.58), rgba(255, 224, 240, 0.52), rgba(208, 236, 255, 0.52));
    border: 1px solid rgba(255, 255, 255, 0.85);
    text-align: center;
    margin-bottom: 16px;
  }
  .fp-badge {
    display: inline-block;
    padding: 4px 12px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.78);
    color: #7b66d6;
    font-size: 0.78rem;
    font-weight: 600;
    margin-bottom: 10px;
  }
  .fp-hero h2 { margin: 0 0 8px; font-size: 1.45rem; color: #3e3758; }
  .fp-hero p  { margin: 0; font-size: 0.9rem; color: #6d648a; }
  .fp-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 14px;
  }
  .fp-card {
    padding: 18px;
    border-radius: 16px;
    background: rgba(255, 255, 255, 0.62);
    border: 1px solid rgba(255, 255, 255, 0.85);
  }
  .fp-card h3 { margin: 0 0 6px; font-size: 0.96rem; color: #4b416c; }
  .fp-card p  { margin: 0; font-size: 0.84rem; color: #746c92; line-height: 1.6; }
</style>
<div class="fp-hero">
  <span class="fp-badge">✦ HONG × BAEK ARCHIVE ✦</span>
  <h2>별빛과 이야기가 차곡차곡 쌓이는 곳</h2>
  <p>오른쪽 위 <strong>&lt;/&gt; 대문 HTML 편집</strong> 버튼으로 자유롭게 꾸밀 수 있으며, 마이홈은 방 꾸미기 탭과 실시간 동기화됩니다.</p>
</div>
<div class="fp-grid">
  <div class="fp-card">
    <h3>📝 페어 기록 &amp; 실시간 대화</h3>
    <p>홍사일과 백기현의 프로필, AU, 타임라인, 썰, 이미지를 백업하고 실시간 대화방에서 롤플을 이어갈 수 있습니다.</p>
  </div>
  <div class="fp-card">
    <h3>🎲 TRPG 로그 &amp; JSON 복원</h3>
    <p>설정 탭에서 기존 백업 JSON(<code>pastel-home-backup-2026-12-15.json</code>)을 불러오면 기존 로그와 이미지가 그대로 복원됩니다.</p>
  </div>
</div>`,
    myroom: {
      title: '홍백의 작은 방',
      syncToHome: true,
      bgColor: 'linear-gradient(160deg, #f3ecff 0%, #ffeef7 55%, #e4f3ff 100%)',
      bgImage: '',
      items: [
        { id: 'rm_1', name: '초승달', kind: 'emoji', src: '🌙', x: 10, y: 12, w: 11, rot: -8, opacity: 95, flipX: false, locked: false, hidden: false },
        { id: 'rm_2', name: '소파',   kind: 'emoji', src: '🛋️', x: 38, y: 54, w: 22, rot: 0,  opacity: 100, flipX: false, locked: false, hidden: false },
        { id: 'rm_3', name: '와인',   kind: 'emoji', src: '🍷', x: 65, y: 62, w: 10, rot: 0,  opacity: 100, flipX: false, locked: false, hidden: false },
        { id: 'rm_4', name: '화분',   kind: 'emoji', src: '🪴', x: 16, y: 58, w: 13, rot: 0,  opacity: 100, flipX: false, locked: false, hidden: false }
      ]
    },
    pair: {
      pairName: '홍백',
      summary: '베란다에서 함께 밤바람을 쐬며 와인을 나누는 두 사람의 아카이브.',
      relationNotes: '호칭, 관계성 키워드, 함께 겪은 사건 등을 자유롭게 기록해 두세요.',
      chars: [
        {
          id: 'char_a',
          name: '홍사일',
          enName: 'Hong Sa-il',
          color: '#c32828',
          avatar: '',
          age: '',
          height: '',
          birthday: '',
          keywords: '대형견, 직진, 다정',
          quote: '“내가 좋아하는 건 언제나 형밖에 없어요.”',
          bio: '백기현을 유독 잘 따르며 감정에 솔직한 편. 프로필 수정 버튼으로 세부 설정을 채워보세요.'
        },
        {
          id: 'char_b',
          name: '백기현',
          enName: 'Baek Ki-hyun',
          color: '#c4b1a0',
          avatar: '',
          age: '',
          height: '',
          birthday: '',
          keywords: '여유, 어른스러움, 은근한 애정',
          quote: '“가끔 이렇게 밤바람 쐬는 것도 좋네.”',
          bio: '차분하고 여유로워 보이지만 사일에게 약한 구석이 있다. 프로필 수정 버튼으로 세부 설정을 채워보세요.'
        }
      ]
    },
    chatRooms: [
      {
        id: 'room_default',
        title: '🌙 베란다 밤바람 톡',
        messages: [
          { id: 'm1', speakerId: 'narration', speakerName: '▶', color: '#8f7df2', text: '평화로운 밤, 베란다에 선선한 바람이 불어옵니다.', image: '', createdAt: '2026-12-15 02:30' },
          { id: 'm2', speakerId: 'char_b', speakerName: '백기현', color: '#c4b1a0', text: '가끔 이렇게 밤바람 쐬는 것도 좋네.', image: '', createdAt: '2026-12-15 02:31' },
          { id: 'm3', speakerId: 'char_a', speakerName: '홍사일', color: '#c32828', text: '형이랑 같이 있으니까 더 좋아요. 와인 한 잔 더 따를까요?', image: '', createdAt: '2026-12-15 02:32' }
        ]
      }
    ],
    aus: [
      {
        id: 'au_1',
        title: '기본 세계관 (본편)',
        tags: ['현대', '동거', '일상'],
        cover: '',
        summary: '두 사람이 함께 살아가는 본편 세계관 설정과 주요 에피소드를 기록합니다.',
        content: '여기에 AU 세계관 설정, 직업, 만남의 계기, 차이점 등을 자유롭게 적어둘 수 있습니다.'
      }
    ],
    timeline: [
      {
        id: 'tl_1',
        date: '2026-11-25',
        category: 'TRPG',
        title: 'CoC 시나리오 「어느 쪽이 좋아?」 (돗치스키)',
        content: 'KPC 백기현 / PC 홍사일 — 베란다에서 와인을 마시던 밤에 벌어진 기묘한 사건과 무사 귀환.',
        image: ''
      }
    ],
    rpLogs: [],
    ssuls: [
      {
        id: 'ssul_1',
        content: '여기에 짧은 썰이나 대사 조각, 떠올랐던 장면들을 타임라인처럼 편하게 백업해 둘 수 있어요. #홍백 #일상',
        images: [],
        pinned: true,
        likes: 1,
        liked: false,
        createdAt: '2026-12-15 02:35'
      }
    ],
    gallery: []
  };
}

/* 전역 상태 변수 */
let state = createDefaultState();
let currentTab = 'home';
let currentRoomId = 'room_default';
let chatViewMode = 'bubble'; // 'bubble' | 'log'
let chatSpeakerId = 'char_a';
let chatPendingImage = '';
let selectedRoomItemId = null;
let ssulSearch = '';
let galleryTagFilter = '전체';
let timelineCatFilter = '전체';
let quickIconTargetMenuId = null;