/* ==========================================================================
   실시간 동기화 변환기: state <-> Realtime Database 트리, 변경점 계산/병합
   - id가 있는 목록은 항목별로 저장해 두 사람이 동시에 추가/수정해도 합쳐진다.
   - id가 없는 목록은 통째로 한 값(__j)으로 저장한다.
   - 이미지 등 긴 문자열은 'pairblob:해시' 참조로 바꾸고 본문은 따로 저장한다.
   ========================================================================== */
const SyncCodec = (() => {
  const BLOB_PREFIX = 'pairblob:';
  // 기기마다 따로 두는 값 (상대에게 보내지 않음)
  const LOCAL_PATHS = new Set(['bgm/volume', 'bgm/currentTrackId', 'bgm/loop']);
  // 동시에 눌러도 합산되어야 하는 숫자
  const COUNTER_RE = /^(clickers\/[^/]+\/(count|ownerCounts\/[^/]+)|ssuls\/[^/]+\/likes)$/;

  const isObj = v => !!v && typeof v === 'object';
  const own = (o, k) => isObj(o) && Object.prototype.hasOwnProperty.call(o, k);
  const join = (p, k) => (p ? `${p}/${k}` : k);

  const encKey = (k) => {
    const s = String(k).replace(/[.$#[\]/~\x00-\x1f\x7f]/g, c => '~' + c.charCodeAt(0).toString(16).padStart(2, '0'));
    // 숫자뿐인 키는 DB가 배열로 바꿔 버리므로 표시를 붙인다
    return /^\d+$/.test(s) ? '~n' + s : s;
  };
  const decKey = k => (k.startsWith('~n') ? k.slice(2) : k.replace(/~([0-9a-f]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))));

  /* ---- 긴 문자열 참조 ---- */
  const hashByText = new Map();
  const textByHash = new Map();

  function hashText(str) {
    const run = (seed) => {
      let a = 0xdeadbeef ^ seed, b = 0x41c6ce57 ^ seed;
      for (let i = 0; i < str.length; i++) {
        const c = str.charCodeAt(i);
        a = Math.imul(a ^ c, 2654435761);
        b = Math.imul(b ^ c, 1597334677);
      }
      a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
      b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
      return (b >>> 0).toString(16).padStart(8, '0') + (a >>> 0).toString(16).padStart(8, '0');
    };
    return `h${run(1)}${run(2)}_${str.length.toString(36)}`;
  }

  function registerBlob(hash, text) {
    textByHash.set(hash, text);
    hashByText.set(text, hash);
  }

  function encString(s) {
    const big = s.length > 8000 || (s.length > 1500 && s.startsWith('data:'));
    if (!big) return s;
    let h = hashByText.get(s);
    if (!h) {
      h = hashText(s);
      registerBlob(h, s);
    }
    return BLOB_PREFIX + h;
  }
  const decString = (s) => {
    if (!s.startsWith(BLOB_PREFIX)) return s;
    const t = textByHash.get(s.slice(BLOB_PREFIX.length));
    return t === undefined ? s : t;
  };

  /* ---- 목록 순서 ---- */
  const hasIds = (arr) => {
    const seen = new Set();
    return arr.every((x) => {
      if (!isObj(x) || Array.isArray(x)) return false;
      if (typeof x.id !== 'string' && typeof x.id !== 'number') return false;
      const k = String(x.id);
      if (!k || seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  };
  const after = (a, b) => a.s > b.s || (a.s === b.s && a.k > b.k);

  function assignOrder(keys, base) {
    const items = keys.map(k => ({ k, s: isObj(base) && isObj(base[k]) && typeof base[k].__s === 'number' ? base[k].__s : null }));
    let last = null;
    items.forEach((it) => {
      if (it.s === null) return;
      if (last && !after(it, last)) it.s = null;
      else last = it;
    });
    for (let i = 0; i < items.length;) {
      if (items[i].s !== null) { i++; continue; }
      let j = i;
      while (j < items.length && items[j].s === null) j++;
      const lo = i > 0 ? items[i - 1].s : null;
      const hi = j < items.length ? items[j].s : null;
      const n = j - i;
      for (let q = 0; q < n; q++) {
        if (lo === null && hi === null) items[i + q].s = q + 1;
        else if (hi === null) items[i + q].s = Math.floor(lo) + 1 + q;
        else if (lo === null) items[i + q].s = Math.ceil(hi) - n + q;
        else items[i + q].s = lo + ((hi - lo) * (q + 1)) / (n + 1);
      }
      i = j;
    }
    const ok = items.every((it, i) => i === 0 || after(it, items[i - 1]));
    return ok ? items.map(it => it.s) : items.map((_, i) => i + 1);
  }

  /* ---- 변환 ---- */
  function encAtomic(v) {
    if (typeof v === 'string') return encString(v);
    if (Array.isArray(v)) return v.map(encAtomic);
    if (isObj(v)) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, encAtomic(x)]));
    return v;
  }
  function decAtomic(v) {
    if (typeof v === 'string') return decString(v);
    if (Array.isArray(v)) return v.map(decAtomic);
    if (isObj(v)) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, decAtomic(x)]));
    return v;
  }

  function encode(v, base, path = '') {
    if (typeof v === 'string') return encString(v);
    if (typeof v === 'number') return Number.isFinite(v) ? v : undefined;
    if (typeof v === 'boolean') return v;
    if (!isObj(v)) return undefined;

    if (Array.isArray(v)) {
      if (!hasIds(v)) return { __j: JSON.stringify(encAtomic(v)) };
      const keys = v.map(x => encKey(x.id));
      const order = assignOrder(keys, base);
      const out = { __a: 1 };
      v.forEach((x, i) => {
        const b = own(base, keys[i]) ? base[keys[i]] : undefined;
        out[keys[i]] = { ...encode(x, b, join(path, keys[i])), __s: order[i] };
      });
      return out;
    }

    const out = { __o: 1 };
    for (const [k, x] of Object.entries(v)) {
      const ek = encKey(k);
      const p = join(path, ek);
      if (LOCAL_PATHS.has(p)) continue;
      const e = encode(x, own(base, ek) ? base[ek] : undefined, p);
      if (e !== undefined) out[ek] = e;
    }
    return out;
  }

  function decode(e) {
    if (typeof e === 'string') return decString(e);
    if (!isObj(e)) return e;
    if (typeof e.__j === 'string') {
      try { return decAtomic(JSON.parse(e.__j)); } catch { return []; }
    }
    if (e.__a) {
      return Object.entries(e)
        .filter(([k, x]) => k !== '__a' && k !== '__o' && isObj(x) && x.id !== undefined)
        .map(([k, x]) => ({ k, s: typeof x.__s === 'number' ? x.__s : 0, x }))
        .sort((a, b) => (after(a, b) ? 1 : -1))
        .map(it => decode(it.x));
    }
    const out = {};
    for (const [k, x] of Object.entries(e)) {
      if (k === '__o' || k === '__s') continue;
      out[decKey(k)] = decode(x);
    }
    return out;
  }

  /* ---- 변경점 ---- */
  function diff(a, b, path = '', ops = []) {
    for (const k of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) {
      const p = join(path, k);
      const x = own(a, k) ? a[k] : undefined;
      const y = own(b, k) ? b[k] : undefined;
      if (x === y) continue;
      if (y === undefined) ops.push({ path: p, value: null });
      else if (isObj(x) && isObj(y)) diff(x, y, p, ops);
      else if (typeof x === 'number' && typeof y === 'number' && COUNTER_RE.test(p)) ops.push({ path: p, inc: y - x });
      else ops.push({ path: p, value: y });
    }
    return ops;
  }

  function apply(tree, ops) {
    const root = structuredClone(tree || {});
    for (const op of ops) {
      const parts = op.path.split('/');
      const lastKey = parts.pop();
      let node = root;
      let missing = false;
      for (const part of parts) {
        if (!own(node, part) || !isObj(node[part])) {
          if (op.value === null) { missing = true; break; }
          node[part] = {};
        }
        node = node[part];
      }
      if (missing) continue;
      if (op.inc !== undefined) node[lastKey] = (own(node, lastKey) && typeof node[lastKey] === 'number' ? node[lastKey] : 0) + op.inc;
      else if (op.value === null) delete node[lastKey];
      else node[lastKey] = structuredClone(op.value);
    }
    return root;
  }

  /* 화면 코드가 잡고 있는 객체가 끊기지 않도록, 기존 객체를 유지한 채 내용만 맞춘다 */
  function reconcile(target, source, path = '') {
    if (Array.isArray(target) && Array.isArray(source)) {
      const byId = new Map(target.filter(x => isObj(x) && x.id !== undefined).map(x => [String(x.id), x]));
      const next = source.map((s) => {
        const old = isObj(s) && s.id !== undefined ? byId.get(String(s.id)) : undefined;
        return old ? reconcile(old, s, join(path, encKey(s.id))) : s;
      });
      target.length = 0;
      for (const x of next) target.push(x);
      return target;
    }
    if (isObj(target) && isObj(source) && !Array.isArray(target) && !Array.isArray(source)) {
      for (const k of Object.keys(target)) {
        if (!own(source, k) && !LOCAL_PATHS.has(join(path, encKey(k)))) delete target[k];
      }
      for (const [k, s] of Object.entries(source)) {
        target[k] = own(target, k) ? reconcile(target[k], s, join(path, encKey(k))) : s;
      }
      return target;
    }
    return source;
  }

  /* 서버 내용을 기준으로, 이 기기에만 있는 목록 항목을 더한다 (기본 예시 항목은 제외) */
  function mergeMissing(server, local, defaults) {
    if (!isObj(server) || !isObj(local) || server.__j !== undefined || local.__j !== undefined) return server;
    const out = { ...server };
    for (const [k, x] of Object.entries(local)) {
      if (k === '__s') continue;
      const inDefault = own(defaults, k);
      if (own(server, k)) out[k] = mergeMissing(server[k], x, inDefault ? defaults[k] : undefined);
      else if (!inDefault) out[k] = x;
    }
    return out;
  }

  function blobRefs(tree, found = new Set()) {
    const scan = (v) => {
      if (typeof v === 'string') {
        if (v.includes(BLOB_PREFIX)) for (const m of v.matchAll(/pairblob:(h[0-9a-f]{32}_[0-9a-z]+)/g)) found.add(m[1]);
      } else if (isObj(v)) Object.values(v).forEach(scan);
    };
    scan(tree);
    return found;
  }

  return { encode, decode, diff, apply, reconcile, mergeMissing, blobRefs, registerBlob, hasBlob: h => textByHash.has(h), getBlob: h => textByHash.get(h) };
})();
if (typeof module !== 'undefined') module.exports = SyncCodec;
