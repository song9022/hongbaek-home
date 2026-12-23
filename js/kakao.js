/* ==========================================================================
   카톡 백업 게시판 (메뉴 id는 예전 썰 게시판의 'ssul'을 그대로 쓴다)
   - PC(.txt), 안드로이드(.txt), 아이폰(.txt), 맥(.csv) 내보내기 파일을 읽는다
   - 대화는 { n: [이름], d: [[날짜, [[이름번호, 시각, 내용], ...]], ...] } 를 JSON 한 줄로 저장한다
     (긴 문자열은 동기화 모듈이 본문을 따로 저장한다). 이름번호 -1은 입장·퇴장 같은 안내 문구
   ========================================================================== */
const KAKAO_MAX_CHARS = 8000000;
const KAKAO_STEP = 160;

/* ---------------- 파일 읽기 ---------------- */
const KakaoParser = (() => {
  const pad = n => String(n).padStart(2, '0');
  const ymd = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
  const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const AMPM = '(오전|오후|AM|PM)?';

  function time(ap, h, m) {
    let hour = Number(h);
    if (/오후|PM/i.test(ap || '') && hour < 12) hour += 12;
    if (/오전|AM/i.test(ap || '') && hour === 12) hour = 0;
    return `${pad(hour)}:${m}`;
  }
  function date(text) {
    let m = text.match(/(\d{4})\s*[년.]\s*(\d{1,2})\s*[월.]\s*(\d{1,2})/);
    if (m) return ymd(m[1], m[2], m[3]);
    m = text.match(/([A-Za-z]{3})[a-z]* (\d{1,2}), (\d{4})/);
    const month = m ? MONTHS.indexOf(m[1].toLowerCase()) + 1 : 0;
    return month ? ymd(m[3], month, m[2]) : '';
  }

  const DAY_BAR = /^-{5,}\s*(.+?)\s*-{5,}$/;
  const PC_MSG = new RegExp(`^\\[(.+?)\\] \\[${AMPM} ?(\\d{1,2}):(\\d{2}) ?${AMPM}\\] ?(.*)$`, 'i');
  const PHONE_MSG = new RegExp(`^(\\d{4}년 \\d{1,2}월 \\d{1,2}일|\\d{4}\\. ?\\d{1,2}\\. ?\\d{1,2}\\.?|[A-Za-z]{3,9} \\d{1,2}, \\d{4}(?: at|,)?) ${AMPM} ?(\\d{1,2}):(\\d{2}) ?${AMPM} ?[,:] (.*)$`, 'i');
  const DAY_LINE = new RegExp(`^(?:\\d{4}년 \\d{1,2}월 \\d{1,2}일|\\d{4}\\. ?\\d{1,2}\\. ?\\d{1,2}\\.?)(?: [월화수목금토일]요일| ${AMPM} ?\\d{1,2}:\\d{2})$`);
  const NOTICE = /(님이 (들어왔습니다|나갔습니다)|님을 (초대했습니다|내보냈습니다)|^메시지가 삭제되었습니다|^채팅방 관리자가 메시지를 가렸습니다)/;

  function csvRows(text) {
    const rows = [];
    let row = [], cell = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c !== '"') cell += c;
        else if (text[i + 1] === '"') { cell += '"'; i++; }
        else quoted = false;
      } else if (c === '"') quoted = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }

  // 결과: { title, msgs: [{ day, name('' 이면 안내), time, text }] }
  function parse(raw) {
    const text = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/\u200E/g, '').normalize('NFC');
    const msgs = [];

    if (/^"?Date"?,"?User"?,"?Message"?/i.test(text)) {
      for (const [when, name, message] of csvRows(text).slice(1)) {
        const m = (when || '').match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
        if (m) msgs.push({ day: `${m[1]}-${m[2]}-${m[3]}`, name: name || '', time: `${m[4]}:${m[5]}`, text: (message || '').trim() });
      }
      return { title: '', msgs };
    }

    let day = '', title = '', last = null, style = '';
    for (const line of text.split('\n')) {
      let m = line.match(PHONE_MSG);
      if (m && date(m[1])) {
        style = 'phone';
        day = date(m[1]);
        const cut = m[6].indexOf(' : ');
        last = { day, name: cut > 0 ? m[6].slice(0, cut) : '', time: time(m[2] || m[5], m[3], m[4]), text: cut > 0 ? m[6].slice(cut + 3) : m[6] };
        msgs.push(last);
        continue;
      }
      m = line.match(DAY_BAR);
      if (m && date(m[1])) { style = 'pc'; day = date(m[1]); last = null; continue; }
      if (style !== 'pc' && DAY_LINE.test(line.trim())) { day = date(line); last = null; continue; }
      m = day && line.match(PC_MSG);
      if (m) {
        last = { day, name: m[1], time: time(m[2] || m[5], m[3], m[4]), text: m[6] };
        msgs.push(last);
        continue;
      }
      if (style === 'pc' && NOTICE.test(line)) { msgs.push({ day, name: '', time: '', text: line.trim() }); last = null; continue; }
      if (last) last.text += `\n${line}`;
      else if (!msgs.length && !title) {
        m = line.match(/^(.+?) 님과 카카오톡 대화/) || line.match(/^(.+?)(?: \d+)? 카카오톡 대화/) || line.match(/^KakaoTalk Chats with (.+)$/i);
        if (m) title = m[1].trim();
      }
    }
    for (const x of msgs) x.text = x.text.trimEnd();
    return { title, msgs: msgs.filter(x => x.text) };
  }

  // 여러 파일로 나뉜 대화를 날짜순으로 합친다
  function merge(results) {
    const days = new Map();
    for (const r of results) {
      for (const x of r.msgs) {
        if (!days.has(x.day)) days.set(x.day, []);
        days.get(x.day).push(x);
      }
    }
    return { title: results.find(r => r.title)?.title || '', msgs: [...days.keys()].sort().flatMap(d => days.get(d)) };
  }

  function pack(msgs) {
    const names = [];
    const days = [];
    for (const x of msgs) {
      if (x.name && !names.includes(x.name)) names.push(x.name);
      if (days.at(-1)?.[0] !== x.day) days.push([x.day, []]);
      days.at(-1)[1].push([x.name ? names.indexOf(x.name) : -1, x.time, x.text]);
    }
    return { names, data: JSON.stringify({ n: names, d: days }) };
  }

  const unpack = (data) => {
    const { n, d } = JSON.parse(data);
    return d.flatMap(([day, list]) => list.map(([i, t, text]) => ({ day, name: i < 0 ? '' : n[i], time: t, text })));
  };

  async function read(file) {
    const buf = await file.arrayBuffer();
    const head = new Uint8Array(buf.slice(0, 2));
    if (head[0] === 0xff && head[1] === 0xfe) return new TextDecoder('utf-16le').decode(buf);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { return new TextDecoder('euc-kr').decode(buf); }
  }

  return { parse, merge, pack, unpack, read };
})();


/* ---------------- 목록 ---------------- */
let kakaoDraft = null; // 가져오기 창에서 읽어 둔 대화
const kakaoDate = d => (d || '').replaceAll('-', '.');
const findKakao = id => (state.kakaoLogs || []).find(x => x.id === id);

// 카톡 이름에 연결된 오너의 닉네임 · 캐릭터 색 (연결 안 된 이름은 카톡 이름 그대로)
function kakaoPeople(k) {
  const people = {};
  state.auth.owners.slice(0, 2).forEach((o) => {
    const name = k.who?.[o.id];
    if (!name) return;
    people[name] = { nick: o.ownerName || name, color: getOwnerWithChar(o.id).charObj?.color };
  });
  return people;
}

function renderKakao(root) {
  if (kakaoPageId) {
    const k = findKakao(kakaoPageId);
    if (k) return renderKakaoPage(root, k);
    leaveKakaoPage(); // 읽는 사이 삭제된 대화
  }
  root.innerHTML = `
    <div class="section-bar">
      <div class="section-title">카톡 백업 (${(state.kakaoLogs || []).length})</div>
    </div>
    ${renderKakaoList()}
  `;
}

// 카드에 보여 줄 첫 대화 몇 줄 (긴 대화를 그릴 때마다 다시 읽지 않도록 기억해 둔다)
const kakaoPeeks = new Map();
function kakaoPeek(k) {
  if (!k.data || k.data.startsWith('pairblob:')) return [];
  const saved = kakaoPeeks.get(k.id);
  if (saved?.src === k.data) return saved.lines;
  let lines = [];
  try {
    const picked = [];
    for (const x of KakaoParser.unpack(k.data)) {
      if (!x.name || KAKAO_MEDIA.test(x.text) || /^https?:\S+$/.test(x.text)) continue;
      picked.push({ name: x.name, text: x.text.replace(/\s+/g, ' ').slice(0, 60) });
      if (picked.length === 4) break;
    }
    lines = picked;
  } catch (err) {
    console.error('[kakao]', err);
  }
  kakaoPeeks.set(k.id, { src: k.data, lines });
  return lines;
}

function renderKakaoList() {
  const list = state.kakaoLogs || [];
  return `
    <div class="kakao-list">
      ${list.map((k) => {
        const people = kakaoPeople(k);
        const me = k.who?.[currentOwnerId] || '';
        const names = k.names || [];
        return `
        <article class="kakao-card">
          <button type="button" class="kakao-card-main" onclick="openKakaoPage('${k.id}')" aria-label="${esc(k.title)} 열기">
            <span class="kakao-peek" aria-hidden="true">
              ${kakaoPeek(k).map(x => `<span class="${x.name === me ? 'mine' : ''}">${esc(x.text)}</span>`).join('') || '<span>…</span>'}
            </span>
            <span class="kakao-card-info">
              <span class="kakao-card-faces">${names.slice(0, 3).map((n) => {
                const nick = people[n]?.nick || n;
                return `<i style="background:${esc(people[n]?.color || '#a99fd0')}">${esc([...nick][0] || '?')}</i>`;
              }).join('')}</span>
              <strong>${esc(k.title)}</strong>
              <small>${esc(names.map(n => people[n]?.nick || n).join(', '))}</small>
              <small>${kakaoDate(k.from)}${k.to !== k.from ? ` ~ ${kakaoDate(k.to)}` : ''}</small>
            </span>
          </button>
          <div class="kakao-card-foot">
            <span>톡 ${(k.count || 0).toLocaleString()}개</span>
            <button type="button" onclick="openKakaoEdit('${k.id}')">수정</button>
            <button type="button" class="danger" onclick="deleteKakao('${k.id}')">삭제</button>
          </div>
        </article>`;
      }).join('')}
      <button type="button" class="kakao-add" onclick="openKakaoImport()">
        <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 9C14 9 6 15.3 6 23.2c0 5 3.4 9.5 8.5 12L13 42l7.600-4.600c1.100.1 2.200.2 3.400.2 10 0 18-6.400 18-14.400S34 9 24 9z"/><path d="M24 17v12M18 23h12"/></svg>
        <b>${list.length ? '새 대화 가져오기' : '첫 카톡 대화를 가져와 보세요'}</b>
        <small>카카오톡에서 내보낸 파일을 올리면<br/>채팅방처럼 정리해 드려요</small>
      </button>
    </div>`;
}

/* ---------------- 가져오기 · 수정 ---------------- */
window.openKakaoImport = () => {
  kakaoDraft = null;
  openModal(`
    <div class="section-bar"><div class="section-title">카톡 대화 가져오기</div><button class="btn btn-sm" onclick="closeModal()">닫기</button></div>
    <div class="form-stack">
      <div>
        <label class="form-label" for="kk_file">내보낸 대화 파일 (.txt, .csv · 여러 개로 나뉘었으면 한꺼번에 선택)</label>
        <input class="input" type="file" id="kk_file" accept=".txt,.csv,text/plain,text/csv" multiple onchange="readKakaoFiles(this.files)" />
      </div>
      <details class="kakao-help">
        <summary>대화 파일은 어디서 받나요?</summary>
        <p><b>휴대폰</b> 채팅방 메뉴(≡) → 설정(⚙) → 대화 내용 내보내기 → 텍스트만<br/><b>PC</b> 채팅방 메뉴(≡) → 대화 내용 → 대화 내보내기<br/>메뉴 이름은 카카오톡 버전에 따라 조금 다를 수 있어요. 사진은 파일에 들어 있지 않아 "사진"이라고만 표시돼요.</p>
      </details>
      <div id="kakaoImportBody"></div>
    </div>
  `);
};

window.readKakaoFiles = async (files) => {
  const body = document.getElementById('kakaoImportBody');
  if (!files?.length || !body) return;
  body.innerHTML = '<div class="empty-state">대화를 읽고 있어요…</div>';
  kakaoDraft = null;
  let merged = null;
  try {
    const sorted = [...files].sort((a, b) => a.name.localeCompare(b.name, 'ko', { numeric: true }));
    const parsed = [];
    for (const f of sorted) parsed.push(KakaoParser.parse(await KakaoParser.read(f)));
    merged = KakaoParser.merge(parsed);
  } catch (err) {
    console.error('[kakao]', err);
  }
  if (!body.isConnected) return;
  if (!merged?.msgs.length) {
    body.innerHTML = '<div class="empty-state">대화를 찾지 못했어요. 카카오톡에서 내보낸 텍스트 파일이 맞는지 확인해 주세요.</div>';
    return;
  }
  kakaoDraft = merged;
  const names = [...new Set(merged.msgs.map(x => x.name).filter(Boolean))];
  const from = merged.msgs[0].day;
  const to = merged.msgs.at(-1).day;

  const who = guessKakaoWho(names, merged.title);
  body.innerHTML = `
    <div class="form-stack">
      <div><label class="form-label" for="kk_title">제목</label><input class="input" id="kk_title" value="${esc(merged.title ? `${merged.title} 카톡` : '카톡 대화')}" /></div>
      ${kakaoWhoHtml(names, who)}
      <div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <div><label class="form-label" for="kk_from">시작 날짜</label><input class="input" type="date" id="kk_from" min="${from}" max="${to}" value="${from}" onchange="countKakaoDraft()" /></div>
          <div><label class="form-label" for="kk_to">끝 날짜</label><input class="input" type="date" id="kk_to" min="${from}" max="${to}" value="${to}" onchange="countKakaoDraft()" /></div>
        </div>
        <p class="kakao-count" id="kakaoCount"></p>
      </div>
      <div class="btn-row" style="justify-content:flex-end;">
        <button class="btn" onclick="closeModal()">취소</button>
        <button class="btn btn-primary" id="kk_save" onclick="saveKakaoImport()">가져오기</button>
      </div>
    </div>`;
  countKakaoDraft();
};

// 누가 누구인지 정해 두면, 보는 사람의 톡이 오른쪽에 나오고 홈페이지 닉네임으로 보인다
function kakaoWhoHtml(names, who) {
  return `
    <div>
      <div class="form-label">카톡 이름 연결 (대화에서는 홈페이지 닉네임으로 보여요)</div>
      <div class="kakao-who">
        ${state.auth.owners.slice(0, 2).map(o => `
          <div>
            <select class="select" id="kk_who_${o.id}" aria-label="${esc(o.ownerName)}의 카톡 이름" onchange="pickKakaoWho('${o.id}')">
              <option value="">카톡 이름 선택</option>
              ${names.map(n => `<option value="${esc(n)}" ${who?.[o.id] === n ? 'selected' : ''}>${esc(n)}</option>`).join('')}
            </select>
            <span>→ <b>${esc(o.ownerName)}</b></span>
          </div>`).join('')}
      </div>
    </div>`;
}

// 두 사람뿐인 대화는 한 명을 고르면 나머지도 정해진다
window.pickKakaoWho = (ownerId) => {
  const picked = document.getElementById(`kk_who_${ownerId}`);
  const other = state.auth.owners.slice(0, 2).find(o => o.id !== ownerId);
  const rest = other && document.getElementById(`kk_who_${other.id}`);
  if (!rest || !picked.value) return;
  const names = [...picked.options].map(x => x.value).filter(Boolean);
  if (names.length === 2) rest.value = names.find(n => n !== picked.value);
  else if (rest.value === picked.value) rest.value = '';
};

// 카톡 이름에 홈페이지 닉네임이나 캐릭터 이름이 들어 있으면 미리 연결해 둔다
function guessKakaoWho(names, title) {
  const owners = state.auth.owners.slice(0, 2);
  const who = {};
  // 1:1 대화 파일의 제목은 상대 이름이라, 나머지 한 명이 파일을 올린 사람이다
  if (names.length === 2 && names.includes(title)) {
    owners.forEach((o) => { who[o.id] = o.id === currentOwnerId ? names.find(n => n !== title) : title; });
    return who;
  }
  for (const o of owners) {
    const keys = [o.ownerName, getOwnerWithChar(o.id).charObj?.name].filter(Boolean);
    const hits = names.filter(n => keys.some(key => n.includes(key)));
    if (hits.length === 1 && !Object.values(who).includes(hits[0])) who[o.id] = hits[0];
  }
  const found = owners.filter(o => who[o.id]);
  if (names.length === 2 && owners.length === 2 && found.length === 1) {
    who[owners.find(o => o !== found[0]).id] = names.find(n => n !== who[found[0].id]);
  }
  return who;
}
const readKakaoWho = () => Object.fromEntries(
  state.auth.owners.slice(0, 2).map(o => [o.id, document.getElementById(`kk_who_${o.id}`).value])
);

const pickKakaoDraft = () => {
  const from = document.getElementById('kk_from').value || '0000';
  const to = document.getElementById('kk_to').value || '9999';
  return kakaoDraft.msgs.filter(x => x.day >= from && x.day <= to);
};
window.countKakaoDraft = () => {
  document.getElementById('kakaoCount').textContent = `이 기간의 톡 ${pickKakaoDraft().length.toLocaleString()}개를 가져와요.`;
};

window.saveKakaoImport = async () => {
  if (!kakaoDraft) return;
  const msgs = pickKakaoDraft();
  if (!msgs.length) return showToast('이 기간에는 톡이 없어요.');
  const { names, data } = KakaoParser.pack(msgs);
  if (data.length > KAKAO_MAX_CHARS) return showToast('대화가 너무 길어요. 기간을 나눠서 가져와 주세요.');
  state.kakaoLogs = state.kakaoLogs || [];
  state.kakaoLogs.unshift({
    id: uid('kakao'),
    title: document.getElementById('kk_title').value.trim() || '카톡 대화',
    who: readKakaoWho(),
    names,
    from: msgs[0].day,
    to: msgs.at(-1).day,
    count: msgs.filter(x => x.name).length,
    createdAt: nowStr(),
    data
  });
  kakaoDraft = null;
  await saveState();
  closeModal();
  renderAll();
  showToast('카톡 대화를 가져왔습니다.');
};

window.openKakaoEdit = (id) => {
  const k = findKakao(id);
  if (!k) return;
  openModal(`
    <div class="section-bar"><div class="section-title">카톡 대화 수정</div><button class="btn btn-sm" onclick="closeModal()">닫기</button></div>
    <div class="form-stack">
      <div><label class="form-label" for="kk_title">제목</label><input class="input" id="kk_title" value="${esc(k.title)}" /></div>
      ${kakaoWhoHtml(k.names || [], k.who)}
      <div class="btn-row" style="justify-content:flex-end;">
        <button class="btn" onclick="closeModal()">취소</button>
        <button class="btn btn-primary" onclick="saveKakaoEdit('${id}')">저장</button>
      </div>
    </div>
  `);
};

window.saveKakaoEdit = async (id) => {
  const k = findKakao(id);
  if (k) {
    k.title = document.getElementById('kk_title').value.trim() || k.title;
    k.who = readKakaoWho();
    await saveState();
  }
  closeModal();
  renderAll();
  showToast(k ? '수정되었습니다.' : '상대가 이미 삭제한 대화입니다.');
};

window.deleteKakao = async (id) => {
  if (!confirm('이 카톡 대화를 삭제할까요?')) return;
  state.kakaoLogs = state.kakaoLogs.filter(x => x.id !== id);
  await saveState();
  renderAll();
};

/* ---------------- 대화 읽기 페이지 ---------------- */
let kakaoPageId = '';
let kakaoListScroll = 0;
let kakaoView = null; // { id, src, msgs, me, start, end, query, hits, hit }

function renderKakaoPage(root, k) {
  const loading = k.data.startsWith('pairblob:');
  let page = root.querySelector('.kakao-page');
  if (page?.dataset.id !== k.id) {
    root.innerHTML = `
      <article class="kakao-page" data-id="${esc(k.id)}">
        <div class="rp-page-bar">
          <button type="button" class="btn btn-sm" onclick="closeKakaoPage()">← 목록으로</button>
          <button type="button" class="btn btn-sm" onclick="openKakaoEdit('${k.id}')">수정</button>
        </div>
        <section class="kakao-room">
          <header class="kakao-head">
            <div class="kakao-title"></div>
            <div class="kakao-tools">
              <input type="date" id="kakaoJump" aria-label="날짜로 이동" min="${esc(k.from)}" max="${esc(k.to)}" value="${esc(k.from)}" onchange="jumpKakaoDate(this.value)" />
              <span class="kakao-search">
                <input type="search" id="kakaoSearch" placeholder="대화 검색" aria-label="대화 검색" oninput="searchKakao(this.value)" />
                <span id="kakaoHits"></span>
                <button type="button" onclick="stepKakaoHit(-1)" aria-label="이전 검색 결과">▲</button>
                <button type="button" onclick="stepKakaoHit(1)" aria-label="다음 검색 결과">▼</button>
              </span>
            </div>
          </header>
          <div class="kakao-scroll" tabindex="0"></div>
        </section>
      </article>`;
    page = root.querySelector('.kakao-page');
    kakaoView = null;
    page.querySelector('.kakao-scroll').addEventListener('scroll', onKakaoScroll, { passive: true });
    page.querySelector('#kakaoSearch').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) stepKakaoHit(e.shiftKey ? -1 : 1);
    });
  }
  page.querySelector('.kakao-title').innerHTML = `<strong>${esc(k.title)}</strong><small>${kakaoDate(k.from)}${k.to !== k.from ? ` ~ ${kakaoDate(k.to)}` : ''} · ${(k.count || 0).toLocaleString()}개</small>`;

  const box = page.querySelector('.kakao-scroll');
  if (loading) {
    box.innerHTML = '<div class="kakao-wait">대화를 불러오는 중이에요…</div>';
    return;
  }
  const me = k.who?.[currentOwnerId] || '';
  const people = kakaoPeople(k);
  const look = JSON.stringify(people);
  if (kakaoView?.src === k.data && kakaoView.me === me && kakaoView.look === look) return; // 읽던 위치를 그대로 둔다
  const keep = kakaoView ? topKakaoIndex() : Number(localStorage.getItem(`pairhome_kakao_pos_${k.id}`)) || 0;
  kakaoView = { id: k.id, src: k.data, msgs: KakaoParser.unpack(k.data), me, people, look, start: 0, end: 0, query: '', hits: [], hit: -1 };
  page.querySelector('#kakaoSearch').value = '';
  page.querySelector('#kakaoHits').textContent = '';
  showKakaoAt(Math.min(keep, kakaoView.msgs.length - 1), 'start');
}

const KAKAO_MEDIA = /^(사진( \d+장)?|동영상|이모티콘|음성메시지|삭제된 메시지입니다\.?|<?(사진|동영상) 읽지 않음>?|Photos?( \d+)?|Video|Emoticons?|(보이스톡|페이스톡|그룹콜)( .*)?|파일: .+|[0-9a-f]{32,}\.\w{3,4})$/;
const KAKAO_WEEK = ['일', '월', '화', '수', '목', '금', '토'];

function kakaoText(text, query) {
  const mark = (s) => {
    if (!query) return esc(s);
    const low = s.toLowerCase();
    let out = '', at = 0;
    for (let i = low.indexOf(query); i >= 0; i = low.indexOf(query, at)) {
      out += `${esc(s.slice(at, i))}<mark>${esc(s.slice(i, i + query.length))}</mark>`;
      at = i + query.length;
    }
    return out + esc(s.slice(at));
  };
  return text.split(/(https?:\/\/[^\s<>"']+)/).map((s, i) => (
    i % 2 ? `<a href="${esc(s)}" target="_blank" rel="noopener noreferrer">${mark(s)}</a>` : mark(s)
  )).join('');
}

function kakaoRows(from, to) {
  const { msgs, me, people, query } = kakaoView;
  const same = (a, b) => a && b && a.name && a.name === b.name && a.day === b.day && a.time === b.time;
  const clock = (t) => {
    const [h, m] = t.split(':');
    return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${m}`;
  };
  let html = '';
  for (let i = from; i < to; i++) {
    const x = msgs[i];
    if (x.day !== msgs[i - 1]?.day) {
      const [y, m, d] = x.day.split('-').map(Number);
      html += `<div class="kakao-day"><span>${y}년 ${m}월 ${d}일 ${KAKAO_WEEK[new Date(y, m - 1, d).getDay()]}요일</span></div>`;
    }
    if (!x.name) {
      html += `<div class="kakao-notice" data-i="${i}">${kakaoText(x.text, query)}</div>`;
      continue;
    }
    const mine = x.name === me;
    const first = !same(msgs[i - 1], x);
    const who = people[x.name];
    const nick = who?.nick || x.name;
    const media = KAKAO_MEDIA.test(x.text);
    html += `
      <div class="kakao-msg ${mine ? 'mine' : ''} ${first ? 'first' : ''}" data-i="${i}">
        <span class="kakao-face" ${first ? `style="background:${esc(who?.color || '#a99fd0')}"` : ''}>${first ? esc([...nick][0]) : ''}</span>
        <div>
          ${first ? `<b>${esc(nick)}</b>` : ''}
          <div class="kakao-line"><p class="${media ? 'media' : ''}">${kakaoText(x.text, query)}</p>${same(x, msgs[i + 1]) ? '' : `<time>${clock(x.time)}</time>`}</div>
        </div>
      </div>`;
  }
  return html;
}

const kakaoBox = () => document.querySelector('.kakao-scroll');

// i번째 톡 주변만 그리고 그 위치로 옮긴다 (대화가 아주 길어도 느려지지 않게)
function showKakaoAt(i, block = 'center') {
  const v = kakaoView;
  const box = kakaoBox();
  v.start = Math.max(0, i - KAKAO_STEP / 2);
  v.end = Math.min(v.msgs.length, v.start + KAKAO_STEP);
  box.innerHTML = kakaoRows(v.start, v.end);
  const el = box.querySelector(`[data-i="${i}"]`);
  const before = block === 'start' ? 44 : (box.clientHeight - el.offsetHeight) / 2;
  box.scrollTop = i === 0 ? 0 : el.offsetTop - before;
  onKakaoScroll(); // 스크롤 값이 그대로면 이벤트가 오지 않으므로 직접 부른다
  return el;
}

function growKakao() {
  const v = kakaoView;
  const box = kakaoBox();
  if (v.end < v.msgs.length && box.scrollHeight - box.scrollTop - box.clientHeight < 900) {
    const next = Math.min(v.msgs.length, v.end + KAKAO_STEP);
    box.insertAdjacentHTML('beforeend', kakaoRows(v.end, next));
    v.end = next;
  }
  if (v.start > 0 && box.scrollTop < 700) {
    const prev = Math.max(0, v.start - KAKAO_STEP);
    const height = box.scrollHeight;
    const top = box.scrollTop;
    box.insertAdjacentHTML('afterbegin', kakaoRows(prev, v.start));
    v.start = prev;
    box.scrollTop = top + box.scrollHeight - height;
  }
}

// 화면 맨 위에 보이는 톡의 번호
function topKakaoIndex() {
  const box = kakaoBox();
  const rows = box.querySelectorAll('[data-i]');
  let lo = 0, hi = rows.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (rows[mid].offsetTop + rows[mid].offsetHeight <= box.scrollTop + 44) lo = mid + 1;
    else hi = mid;
  }
  return Number(rows[lo]?.dataset.i) || 0;
}

let kakaoScrollTimer = 0;
function onKakaoScroll() {
  if (!kakaoView) return;
  growKakao();
  clearTimeout(kakaoScrollTimer);
  kakaoScrollTimer = setTimeout(() => {
    if (!kakaoView || !kakaoBox()) return;
    const i = topKakaoIndex();
    localStorage.setItem(`pairhome_kakao_pos_${kakaoView.id}`, i);
    const jump = document.getElementById('kakaoJump');
    if (document.activeElement !== jump) jump.value = kakaoView.msgs[i].day;
  }, 200);
}

window.jumpKakaoDate = (day) => {
  if (!kakaoView || !day) return;
  const i = kakaoView.msgs.findIndex(x => x.day >= day);
  if (i < 0) return;
  showKakaoAt(i, 'start');
  if (kakaoView.msgs[i].day !== day) showToast(`그날은 톡이 없어서 ${kakaoDate(kakaoView.msgs[i].day)}로 이동했어요.`);
};

let kakaoSearchTimer = 0;
window.searchKakao = (raw) => {
  clearTimeout(kakaoSearchTimer);
  kakaoSearchTimer = setTimeout(() => {
    const v = kakaoView;
    if (!v || !kakaoBox()) return;
    const at = topKakaoIndex();
    v.query = raw.trim().toLowerCase();
    v.hits = v.query ? v.msgs.flatMap((x, i) => (x.text.toLowerCase().includes(v.query) ? [i] : [])) : [];
    v.hit = v.hits.findIndex(i => i >= at);
    if (v.hit < 0) v.hit = v.hits.length - 1;
    if (v.hits.length) showKakaoHit();
    else {
      showKakaoAt(at, 'start');
      document.getElementById('kakaoHits').textContent = v.query ? '없음' : '';
    }
  }, 250);
};

function showKakaoHit() {
  const v = kakaoView;
  showKakaoAt(v.hits[v.hit]).classList.add('hit');
  document.getElementById('kakaoHits').textContent = `${v.hit + 1}/${v.hits.length}`;
}

window.stepKakaoHit = (delta) => {
  const v = kakaoView;
  if (!v?.hits.length) return;
  v.hit = (v.hit + delta + v.hits.length) % v.hits.length;
  showKakaoHit();
};

window.openKakaoPage = (id) => {
  if (!findKakao(id)) return;
  kakaoListScroll = window.scrollY;
  kakaoPageId = id;
  history.pushState({ kakao: id }, '');
  renderAll();
  window.scrollTo(0, 0);
};

function leaveKakaoPage() {
  kakaoPageId = '';
  kakaoView = null;
  if (history.state?.kakao) history.replaceState(null, '');
}

window.closeKakaoPage = () => {
  if (history.state?.kakao) return history.back();
  leaveKakaoPage();
  renderAll();
  window.scrollTo(0, kakaoListScroll);
};

if (typeof window.addEventListener === 'function') window.addEventListener('popstate', (e) => {
  if (!getCurrentOwner()) return;
  const id = e.state?.kakao || '';
  if (!id && !kakaoPageId) return;
  kakaoPageId = id;
  kakaoView = null;
  if (id) currentTab = 'ssul';
  renderAll();
  window.scrollTo(0, id ? 0 : kakaoListScroll);
});
