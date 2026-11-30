// NaFT Market web client. Vanilla ES module; all data comes from the market API.
// Rendering uses DOM nodes and textContent only (no HTML string interpolation).

const state = {token: null, user: null, display: 'JPY', personas: [], status: null, timer: null};
const CODE_JA = {
  ASSET_NOT_TRADABLE: 'この資産は現在取引できません', PRICING_HALTED: '価格情報の期限切れ・異常・ペッグ乖離のため新規決済を停止中です', MARKET_HALTED: '市場は緊急停止中です',
  INSUFFICIENT_FUNDS: '模擬残高が不足しています', INSUFFICIENT_ASSET_BALANCE: '保有数量が不足しています（既に出品中の数量は拘束されています）', INDIVISIBLE_LOT_REQUIRES_FULL_QUANTITY: '分割不可のロットは全数量でのみ注文できます',
  ROLE_BLOCKED: 'この操作の権限がありません', UNAUTHENTICATED: 'ログインしてください', QUOTE_EXPIRED: '見積の有効期限が切れました。再取得してください', QUOTE_MISMATCH: '見積と注文内容が一致しません',
  REVERIFICATION_PRECONDITIONS_UNMET: '再開の前提条件を満たしていません', DOUBLE_COUNTING_BLOCKED: '同じ研究Claimに基づく有効な資産が既にあります（二重計上防止）', EVIDENCE_ALREADY_IMPORTED: 'この証憑パッケージは取り込み済みです',
  EVIDENCE_VERIFICATION_FAILED: '証憑の検証に失敗しました', PREDECESSOR_PACKAGE_NOT_IMPORTED: '前の版のパッケージが取り込まれていません', DUPLICATE_REGISTRY_SERIAL: '同じ合成シリアルが既にあります',
  RATE_LIMITED: 'リクエストが多すぎます。少し待ってください', EVENT_ALREADY_RELAYED: 'このイベントは中継済みです', SETTLEMENT_NOT_RETRYABLE: 'この決済は再試行できません',
  SETTLEMENT_NOT_ON_HOLD: 'この決済は保留中ではありません', ASSET_STILL_SUSPENDED: '資産が取引停止中のため解除できません（先に再検証で再開してください）', REVERIFICATION_ALREADY_CLOSED: 'この再検証依頼は既に完了しています',
  ORDER_NOT_CANCELLABLE: 'この注文は取り消せません', JOURNAL_UNAVAILABLE: '記録用ジャーナルが書き込み停止中のため受け付けできません（運用者による再起動と検証が必要です）',
  INVALID_PRICE_OR_QUANTITY: '価格と数量は正の値を入力してください', INVALID_QUANTITY: '数量の形式が正しくありません', EVIDENCE_NOT_FOUND: '証憑が見つかりません（または閲覧権限がありません）'
};
/** Japanese for machine reasons; the code stays visible in parentheses for support and audit. */
const REASON_JA = {MARKET_HALTED: '市場の緊急停止', MARKET_SUSPENDED: '取引停止中', MARKET_DELISTED: '上場廃止', REGISTRY_MOCK_CANCELLED: '模擬登録簿で取消', RIGHTS_RIGHTS_EXPIRED: '権利確認の期限切れ',
  RIGHTS_RIGHTS_DISPUTED: '権利に係争', RIGHTS_CONFIRMATION_EXPIRED: '権利確認の期限切れ', RETIRED: '償却済み', DOUBLE_COUNTING_RISK: '二重計上の疑い', EVIDENCE_PACKAGE_MISSING: '証憑なし',
  EVIDENCE_REVOKED: '証憑が失効', EVIDENCE_STALE: '証憑に変更あり', EVIDENCE_SUPERSEDED: '証憑に後継あり', EVIDENCE_NOT_ELIGIBLE: '証憑が不適格', RISK_FLAGS: 'リスクフラグ', EVIDENCE_SOURCE_SILENT: '証憑の発信元と通信断',
  ASSET_SUSPENDED: '資産の取引停止', SIMULATED_FAILURE_INJECTED: '模擬障害の注入', ASSET_NOT_SETTLEABLE: '資産の条件を満たさない', USER: '利用者による取消', SELF_TRADE_PREVENTED: '自己取引防止'};
const reasonJa = code => { const base = String(code).split(':')[0]; return (REASON_JA[code] || REASON_JA[base] || code) + (REASON_JA[code] || REASON_JA[base] ? '（' + code + '）' : ''); };
const reasonsJa = list => list.map(reasonJa).join('、');
const EVENT_JA = {METHODOLOGY_CHANGED: '方法論の変更', EVIDENCE_UPDATED: '証憑の更新', EVIDENCE_REVOKED: '証憑の失効', FIELD_IDENTITY_CHANGED: '圃場同一性の変更', ACTIVITY_CHANGED: '活動データの変更',
  PARAMETER_CHANGED: '係数・パラメータの変更', HUMAN_ATTESTATION_STALE: '人の確認が古い', PACKAGE_SUPERSEDED: 'パッケージの置き換え', REGISTRY_STATUS_CHANGED: '登録簿状態の変更', OWNERSHIP_VERIFICATION_EXPIRED: '権利確認の期限切れ'};
const ALERT_JA = {IMPACT_EVENT: ['NaFT 変更イベント', null], SETTLED_TRADE_RISK_NOTICE: ['決済済み約定へのリスク通知', '決済済みの約定の裏付け証憑が変わりました。約定記録は変更しません（調査と訂正の履歴のみ）。'],
  SETTLEMENT_HELD: ['決済を保留', '資産の条件（証憑・権利など）が満たされなくなったため、受け渡しを保留しました。条件の回復後に解除するか、巻き戻してください。'],
  MARKET_HALT: ['市場の緊急停止', null], MARKET_RESUMED: ['市場の再開', null]};
const LEVEL_JA = {HIGH: '高', MEDIUM: '中', LOW: '低', INFO: '情報'};
const LIQUIDITY_JA = {SUFFICIENT_AT_QUOTE_TIME: '見積時点で十分', PARTIAL: '一部のみ', NONE: 'なし'};
/** Thousands separators for decimal strings (no float conversion). */
const num = v => typeof v === 'string' && /^-?[0-9]+(\.[0-9]+)?$/.test(v) ? v.replace(/^(-?[0-9]+)/, i => i.replace(/\B(?=([0-9]{3})+(?![0-9]))/g, ',')) : v;
const STATUS_JA = {LISTABLE: '取引可能', SUSPENDED: '取引停止中', DELISTED: '上場廃止', CURRENT: '最新', STALE: '古い版（変更あり）', REVOKED: '失効', SUPERSEDED: '後継あり',
  OPEN: '未約定', PARTIALLY_FILLED: '一部約定', FILLED: '約定済み', CANCELLED: '取消', SETTLED: '決済済み（模擬）', PENDING: '決済待ち', FAILED_RETRYABLE: '決済失敗（再試行可）', ON_HOLD: '保留（リスク対応中）', UNWOUND: '巻き戻し済み',
  MOCK_ISSUED: '模擬発行済み', MOCK_CANCELLED: '模擬取消', MOCK_RIGHTS_CONFIRMED: '模擬確認済み', RIGHTS_EXPIRED: '確認期限切れ', NOT_CERTIFIED: '未認証', ACTIVE: '有効', PARTIALLY_RETIRED: '一部償却', RETIRED: '償却済み',
  LOW_SYNTHETIC_UNIQUE: '低（合成・一意）', FLAGGED: '要確認', SEMANTIC_CHANGE: '検証内容の変更', PROVENANCE_ONLY: '来歴のみの変更', AUTO_REEVALUATED: '自動評価で問題なし', EVIDENCE_REQUIRED: '証憑不足',
  HUMAN_REVIEW_REQUIRED: '人の判断が必要', UNSUPPORTED: '未対応', RESOLVED_RESUME: '再開', AUTO_ELIGIBILITY_RECONFIRMED: '自動で適格性を再確認'};
const CAT_JA = {AGRI_CARBON: '農業由来カーボン', RICE_METHANE: '水田メタン削減', BIOCHAR: 'バイオ炭', SOIL_CARBON: '土壌炭素', FOREST_REMOVAL: '森林吸収', BLUE_CARBON: 'ブルーカーボン', OTHER_NATURE: 'その他の自然資本'};
const ja = v => STATUS_JA[v] || v;

// ------------------------------------------------------------------ DOM helpers
function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children.flat(Infinity)) { if (c === null || c === undefined || c === false) continue; el.append(c instanceof Node ? c : document.createTextNode(String(c))); }
  return el;
}
const svg = (tag, attrs) => { const el = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v)); return el; };
/** Element.append renders null as text; drop empty children instead. */
const put = (parent, ...nodes) => parent.append(...nodes.flat(Infinity).filter(x => x !== null && x !== undefined && x !== false));
const badge = (text, kind = 'info') => h('span', {class: 'badge ' + kind}, text);
const statusBadge = s => badge(ja(s), ['LISTABLE', 'CURRENT', 'SETTLED', 'FILLED', 'AUTO_REEVALUATED', 'RESOLVED_RESUME', 'AUTO_ELIGIBILITY_RECONFIRMED'].includes(s) ? 'ok' : ['SUSPENDED', 'REVOKED', 'DELISTED', 'FAILED_RETRYABLE', 'ON_HOLD', 'EVIDENCE_REQUIRED'].includes(s) ? 'danger' : ['STALE', 'PARTIALLY_FILLED', 'OPEN', 'PENDING', 'HUMAN_REVIEW_REQUIRED'].includes(s) ? 'warn' : 'info');
const term = (label, explain) => h('span', null, label, h('span', {class: 'explain'}, explain));
const short = hash => hash ? hash.slice(0, 10) + '…' + hash.slice(-6) : '—';
const fmtTime = iso => iso ? new Date(iso).toLocaleString('ja-JP') : '—';
/**
 * headers: 'label' | {label, sub, num}. With opts.stack the table becomes one card per row on
 * narrow screens; each cell carries its column name in data-label for that layout.
 */
function table(headers, rows, opts = {}) {
  if (!rows.length) return h('div', {class: 'empty'}, opts.empty || 'データがありません');
  const text = x => typeof x === 'string' ? x : (x.label || '') + (x.sub ? ' ' + x.sub : '');
  for (const tr of rows) [...tr.children].forEach((td, i) => {
    if (headers[i] !== undefined) td.setAttribute('data-label', text(headers[i]));
    if (opts.stack) { const cell = h('div', {class: 'cell'}); cell.append(...td.childNodes); td.append(cell); }
  });
  return h('div', {class: 'table-wrap' + (opts.stack ? ' stack' : '')}, h('table', {class: opts.class || null, 'data-testid': opts.testid || null},
    h('thead', null, h('tr', null, headers.map(x => typeof x === 'string' ? h('th', {scope: 'col'}, x)            // note: 'str'.sub is a String method, so test the type first
      : h('th', {class: x.num ? 'num' : null, scope: 'col'}, x.label, x.sub ? h('span', {class: 'explain nowrap'}, x.sub) : null)))),
    h('tbody', null, rows)));
}
function toast(message, error = false) {
  const t = document.getElementById('toast');
  t.textContent = message; t.className = 'toast show' + (error ? ' error' : '');
  t.dataset.seq = String(Number(t.dataset.seq || 0) + 1);            // lets tests and assistive tooling tell a new message from an old one
  clearTimeout(t._timer); t._timer = setTimeout(() => { t.className = 'toast'; }, error ? 10000 : 6000);
}
function errorText(e) {
  const base = CODE_JA[e.code] || e.code || '失敗しました';
  const detail = Array.isArray(e.detail) ? '（' + e.detail.join(', ') + '）' : '';
  return base + detail + ' [' + (e.code || 'ERROR') + ']';
}

// ------------------------------------------------------------------ API
function newKey() {
  if (crypto.randomUUID) return 'ui-' + crypto.randomUUID();
  const b = new Uint8Array(16); crypto.getRandomValues(b); return 'ui-' + Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
}
async function api(method, path, body) {
  const headers = {accept: 'application/json'};
  if (state.token) headers.authorization = 'Bearer ' + state.token;
  if (method === 'POST') { headers['content-type'] = 'application/json'; headers['idempotency-key'] = newKey(); }
  const res = await fetch(path, {method, headers, body: method === 'POST' ? JSON.stringify(body || {}) : undefined});
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const err = new Error((data.error && data.error.code) || 'HTTP_' + res.status); err.code = data.error && data.error.code; err.detail = data.error && data.error.detail; throw err; }
  return data;
}
/** Runs an action with the button disabled (prevents double submission) and reports the outcome. */
async function act(button, fn, okMessage) {
  if (button) button.disabled = true;
  let r;
  try { r = await fn(); }
  catch (e) { toast(errorText(e), true); if (button) button.disabled = false; return null; }
  let message = '完了しました';
  try { if (okMessage) message = typeof okMessage === 'function' ? okMessage(r) : okMessage; } catch { /* the action succeeded; only the summary text failed */ }
  toast(message);
  await render();
  return r;
}
const has = role => !!state.user && state.user.roles.includes(role);
const needLogin = what => h('div', {class: 'notice warn'}, what + 'には上部の「利用者」からサンドボックスの利用者を選んでください。');

// ------------------------------------------------------------------ status strip
async function renderStatus() {
  try { state.status = await api('GET', '/api/v1/market/status'); } catch { return; }
  const s = state.status, strip = document.getElementById('status-strip');
  strip.replaceChildren(
    s.halted ? badge('市場 緊急停止中：' + s.halt_reason, 'danger') : badge('市場 稼働中（サンドボックス）', 'ok'),
    badge('決済方式：' + (s.settlement_mode === 'SIMULATED' ? '模擬決済のみ' : s.settlement_mode), 'syn'),
    ...Object.values(s.pricing_health).map(p => badge(p.currency + ' 価格健全性：' + (p.status === 'OK' ? '正常' : '停止（' + p.reasons.join(', ') + '）'), p.status === 'OK' ? 'ok' : 'danger')),
    s.feeds.fx ? h('span', {class: 'muted fx-note', title: s.feeds.fx.source}, 'USD/JPY 仮定値 ' + s.feeds.fx.rate + '（市場データではありません・期限 ' + fmtTime(s.feeds.fx.expires_at) + '）') : badge('為替仮定値なし', 'danger'),
    ...s.sources.filter(x => x.gap_open).map(x => badge('イベント欠落：' + x.source + ' #' + x.missing.join(','), 'danger')));
}

// ------------------------------------------------------------------ views
function priceCell(book, display) {
  if (!book.best_ask) return '—';
  const est = book.best_ask_display && book.best_ask_display[display];
  return h('span', null, h('span', {class: 'nowrap'}, num(book.best_ask)), est && display !== undefined ? h('span', {class: 'explain nowrap'}, '≈ ' + num(est) + ' ' + state.display + '（推計）') : null);
}
async function renderMarket(view) {
  const filters = {category: sessionStorage.getItem('f-cat') || '', q: sessionStorage.getItem('f-q') || ''};
  const qs = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString();
  const {assets} = await api('GET', '/api/v1/market/assets' + (qs ? '?' + qs : ''));
  const cat = h('select', {id: 'filter-category', onchange: e => { sessionStorage.setItem('f-cat', e.target.value); render(); }}, h('option', {value: ''}, 'すべてのカテゴリ'),
    Object.entries(CAT_JA).map(([k, v]) => h('option', {value: k, selected: filters.category === k}, v)));
  const search = h('input', {id: 'filter-q', type: 'search', placeholder: '名称・地域・方法論で検索', value: filters.q});
  const listed = assets.filter(a => a.tradability.tradable).length, suspended = assets.filter(a => a.market_status === 'SUSPENDED').length;
  put(view, 
    h('h1', null, 'マーケット概要'),
    h('p', {class: 'lead'}, '一次産業・自然資本の環境価値（合成）を、証憑の来歴と再検証状態とともに一覧します。価格は模擬決済単位で表示し、表示通貨は推計です。'),
    h('div', {class: 'grid three'},
      h('div', {class: 'card tight kpi'}, h('span', {class: 'muted small'}, '登録資産（合成）'), h('b', {'data-testid': 'kpi-assets'}, String(assets.length))),
      h('div', {class: 'card tight kpi'}, h('span', {class: 'muted small'}, '取引可能'), h('b', null, String(listed))),
      h('div', {class: 'card tight kpi'}, h('span', {class: 'muted small'}, '取引停止中（再検証待ち）'), h('b', {'data-testid': 'kpi-suspended'}, String(suspended)))),
    h('div', {class: 'card', style: null},
      h('div', {class: 'toolbar'}, h('label', {class: 'field'}, 'カテゴリ', cat), h('label', {class: 'field'}, '検索', search),
        h('button', {class: 'secondary', onclick: () => { sessionStorage.setItem('f-q', search.value.slice(0, 80)); render(); }}, '検索')),
      table(['資産', 'カテゴリ', '方法論・ビンテージ', '地域', {label: '最良売気配', sub: 'SIM-USDC', num: true}, {label: '最良売気配', sub: 'SIM-JPYC', num: true}, '直近約定', '状態', ''],
        assets.map(a => h('tr', {'data-asset': a.asset_id},
          h('td', null, h('a', {href: '#/asset/' + a.asset_id}, a.title), h('span', {class: 'explain'}, a.asset_id + ' · ', badge('合成資産', 'syn'))),
          h('td', null, CAT_JA[a.category]), h('td', null, a.methodology_key, h('span', {class: 'explain'}, String(a.vintage) + '年')), h('td', null, a.country + ' ' + a.region),
          h('td', {class: 'num'}, priceCell(a.books['SIM-USDC'], state.display)), h('td', {class: 'num'}, priceCell(a.books['SIM-JPYC'], state.display)),
          h('td', {class: 'nowrap'}, a.last_trade ? num(a.last_trade.price) + ' ' + a.last_trade.currency : '約定なし'),
          h('td', null, statusBadge(a.market_status), a.tradability.tradable ? null : h('span', {class: 'explain', 'data-testid': 'suspension-reason'}, reasonsJa(a.tradability.reasons))),
          h('td', null, h('a', {class: 'btn-link', href: '#/trade/' + a.asset_id, 'aria-label': a.title + ' を取引'}, '取引'))
        )), {testid: 'asset-table', empty: '資産がありません', stack: true})));
}

function chart(trades) {
  const points = trades.slice().reverse();
  if (points.length < 2) return h('div', {class: 'empty'}, points.length ? '約定が1件のみのため推移図は表示しません（約定価格：' + points[0].price + '）' : 'この通貨での約定履歴はまだありません');
  const prices = points.map(t => Number(t.price)), min = Math.min(...prices), max = Math.max(...prices), span = max - min || 1, W = 600, H = 160;
  const el = svg('svg', {class: 'chart', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': '約定価格の推移（サンドボックスの実約定のみ）'});
  const coords = prices.map((p, i) => [20 + i * (W - 40) / (prices.length - 1), H - 20 - (p - min) / span * (H - 40)]);
  el.append(svg('polyline', {points: coords.map(c => c.join(',')).join(' '), fill: 'none', stroke: '#1f8a5b', 'stroke-width': 2.5}));
  for (const [x, y] of coords) el.append(svg('circle', {cx: x, cy: y, r: 3, fill: '#0f3d2e'}));
  const label = (text, y) => { const t = svg('text', {x: 4, y, 'font-size': 11, fill: '#44536a'}); t.textContent = text; return t; };
  el.append(label('高 ' + max, 14), label('安 ' + min, H - 4));
  return h('div', null, el, h('p', {class: 'explain'}, '描画のみ浮動小数点を使用しています。記録された約定価格は正確な10進数です。'));
}
async function renderTrade(view, assetId) {
  const {assets} = await api('GET', '/api/v1/market/assets');
  if (!assetId) assetId = (assets.find(a => a.tradability.tradable) || assets[0] || {}).asset_id;
  if (!assetId) { put(view, h('h1', null, '取引'), h('div', {class: 'empty'}, '資産がありません')); return; }
  const currency = sessionStorage.getItem('trade-cur') || 'SIM-USDC';
  const [{asset}, book, {trades}] = await Promise.all([api('GET', '/api/v1/market/assets/' + assetId), api('GET', '/api/v1/market/orderbook/' + assetId + '?currency=' + currency), api('GET', '/api/v1/market/trades?asset_id=' + assetId)]);
  const picker = h('select', {id: 'trade-asset', onchange: e => { location.hash = '#/trade/' + e.target.value; }}, assets.map(a => h('option', {value: a.asset_id, selected: a.asset_id === assetId}, a.asset_id + ' ' + a.title)));
  const curSel = h('select', {id: 'trade-currency', onchange: e => { sessionStorage.setItem('trade-cur', e.target.value); render(); }}, ['SIM-USDC', 'SIM-JPYC'].map(c => h('option', {value: c, selected: c === currency}, c)));
  let side = 'BUY';
  const price = h('input', {id: 'order-price', inputmode: 'decimal', placeholder: '例 14.20', value: book.asks[0] && side === 'BUY' ? book.asks[0].price : ''});
  const qty = h('input', {id: 'order-qty', inputmode: 'decimal', placeholder: asset.divisible ? '例 10' : '全数量 ' + asset.quantity_total, value: asset.divisible ? '' : asset.quantity_total});
  const quoteBox = h('div', {'data-testid': 'quote-box'});
  let quote = null;
  const buyBtn = h('button', {class: 'active buy-side', type: 'button'}, '買い'), sellBtn = h('button', {class: 'sell-side', type: 'button'}, '売り（出品）');
  const setSide = s => { side = s; buyBtn.className = s === 'BUY' ? 'active buy-side' : 'buy-side'; sellBtn.className = s === 'SELL' ? 'active sell-side' : 'sell-side'; quote = null; quoteBox.replaceChildren(); };
  buyBtn.addEventListener('click', () => setSide('BUY')); sellBtn.addEventListener('click', () => setSide('SELL'));
  const quoteBtn = h('button', {class: 'secondary', id: 'btn-quote', type: 'button', onclick: async () => {
    try {
      const r = await api('POST', '/api/v1/quotes', {asset_id: assetId, side, currency, quantity: qty.value.trim(), ...(price.value.trim() ? {limit_price: price.value.trim()} : {})});
      quote = r.result;
      quoteBox.replaceChildren(h('div', {class: 'quote'},
        h('b', null, '決済見積（参考・申込ではありません）'),
        h('dl', {class: 'kv'},
          h('dt', null, '約定可能数量（見積時点）'), h('dd', null, quote.executable_quantity_estimate + ' / ' + quote.quantity + '（' + (LIQUIDITY_JA[quote.liquidity] || quote.liquidity) + '）'),
          h('dt', null, '想定約定代金'), h('dd', null, num(quote.estimated_notional) + ' ' + currency),
          h('dt', null, '手数料'), h('dd', null, num(quote.fee) + ' ' + currency + '（' + quote.fee_bps + ' bps、切り上げ）'),
          h('dt', null, '最終支払見積額'), h('dd', {'data-testid': 'quote-total'}, h('b', null, num(quote.estimated_total) + ' ' + currency), h('span', {class: 'explain'}, '≈ ' + (num(quote.display_values[state.display]) || '—') + ' ' + state.display + '（仮定為替による推計）')),
          h('dt', null, 'ペッグ乖離'), h('dd', null, quote.peg_deviation_bps === null ? '—' : quote.peg_deviation_bps + ' bps'),
          h('dt', null, '価格の出所'), h('dd', {class: 'small'}, quote.price_source),
          h('dt', null, '有効期限・信頼度'), h('dd', null, fmtTime(quote.quote_expires_at) + ' ・ 信頼度 ' + (LEVEL_JA[quote.quote_confidence] || quote.quote_confidence)),
          h('dt', null, '現在決済可能か'), h('dd', null, quote.settlement_allowed_now ? badge('可能', 'ok') : badge('不可（' + (quote.pricing_health.reasons.join(', ') || '資産または市場の状態') + '）', 'danger')))));
    } catch (e) { toast(errorText(e), true); }
  }}, '見積を取得');
  const orderBtn = h('button', {class: 'buy', id: 'btn-order', type: 'button', onclick: e => act(e.target, async () => {
    const body = {asset_id: assetId, side, currency, price: price.value.trim(), quantity: qty.value.trim()};
    if (quote && quote.side === side && quote.quantity === body.quantity && quote.currency === currency) body.quote_id = quote.quote_id;
    return api('POST', '/api/v1/orders', body);
  }, r => r.result.trades.length ? r.result.trades.length + '件約定しました（' + r.result.trades.map(t => t.price + '×' + t.quantity + ' ' + ja(t.settlement_status)).join('、') + '）' : '注文を受け付けました（' + ja(r.result.order.status) + '）')}, '注文を発行');
  const bookTable = (rows, cls) => table([{label: '価格', num: true}, {label: '数量', num: true}, ''], rows.map(r => h('tr', null, h('td', {class: 'num price'}, num(r.price)), h('td', {class: 'num'}, r.remaining), h('td', null, r.own ? badge('自社', 'info') : ''))), {class: cls, empty: '注文なし'});
  put(view, 
    h('h1', null, '取引'),
    h('div', {class: 'toolbar'}, h('label', {class: 'field'}, '資産', picker), h('label', {class: 'field'}, '決済通貨', curSel), h('a', {href: '#/asset/' + assetId}, '資産詳細・証憑を見る')),
    asset.tradability.tradable ? null : h('div', {class: 'notice danger', 'data-testid': 'trade-suspended'}, h('b', null, 'この資産は現在取引停止中です。'), ' 理由：' + reasonsJa(asset.tradability.reasons) + (asset.suspension ? ' ／ 変更イベント：' + asset.suspension.reasons.map(r => (EVENT_JA[r.event_type] || r.event_type) + '（' + ja(r.classification) + '）').join('、') : '')),
    h('div', {class: 'grid two'},
      h('div', {class: 'card'}, h('h2', null, asset.title), h('p', {class: 'small muted'}, asset.methodology_key + ' ・ ' + asset.vintage + '年 ・ ' + asset.region + ' ・ ' + (asset.divisible ? '分割可能ロット（部分約定可）' : '分割不可ロット（全数量のみ）')),
        h('h3', null, '約定価格の推移（' + currency + '）'), chart(trades.filter(t => t.currency === currency)),
        h('h3', null, 'オーダーブック（' + currency + '）'),
        h('div', {class: 'split'}, h('div', {class: 'bids'}, h('b', {class: 'small'}, '買い気配'), bookTable(book.bids, 'bids')), h('div', {class: 'asks'}, h('b', {class: 'small'}, '売り気配'), bookTable(book.asks, 'asks')))),
      h('div', {class: 'card'}, h('h2', null, '注文'),
        !state.user ? needLogin('注文') : h('div', null,
          h('div', {class: 'segmented'}, buyBtn, sellBtn),
          h('div', {class: 'toolbar'}, h('label', {class: 'field'}, '指値（1 ' + asset.unit + 'あたり ' + currency + '）', price), h('label', {class: 'field'}, '数量（' + asset.unit + '）', qty)),
          h('div', {class: 'row-actions'}, quoteBtn, orderBtn), quoteBox,
          h('p', {class: 'explain'}, '約定は価格優先・時間優先で、待機中の注文の価格で成立します。同じ組織どうしの注文は約定しません（自己取引防止）。決済は内部台帳上の模擬単位で行われ、実際の送金はありません。')))),
    h('div', {class: 'card'}, h('h2', null, '約定履歴（この資産）'),
      table(['約定ID', '通貨', {label: '価格', num: true}, {label: '数量', num: true}, '決済', '日時'], trades.map(t => h('tr', null, h('td', {class: 'mono id'}, t.trade_id), h('td', null, t.currency), h('td', {class: 'num'}, num(t.price)), h('td', {class: 'num'}, t.quantity), h('td', null, statusBadge(t.settlement_status)), h('td', null, fmtTime(t.executed_at)))),
        {testid: 'trade-history', empty: 'まだ約定はありません', stack: true})));
}

async function renderAsset(view, assetId) {
  const {asset: a} = await api('GET', '/api/v1/market/assets/' + assetId);
  const row = (label, explain, value) => [h('dt', null, term(label, explain)), h('dd', null, value)];
  put(view, h('h1', null, a.title), h('p', {class: 'lead'}, a.asset_id + ' ・ ', badge('合成資産（研究用サンドボックス）', 'syn'), ' ', statusBadge(a.market_status)),
    h('div', {class: 'notice'}, h('b', null, '研究用推計値と取引可能な合成資産は別物です。'), ' この資産の数量は登録者が宣言した合成の数量で、NaFT の研究推計値から作られていません（research_estimate：' + a.research_estimate.status + '）。正式な認証・登録簿上の発行・法的権利を示すものではありません。'),
    a.suspension ? h('div', {class: 'notice danger', 'data-testid': 'asset-suspension'}, h('b', null, '取引停止中：'), a.suspension.reasons.map(r => (EVENT_JA[r.event_type] || r.event_type) + ' ' + r.event_type + '（' + ja(r.classification) + (r.safe_mode ? '・安全側停止 ' + r.safe_mode : '') + '）').join('、'), h('br'), '再検証依頼：' + (a.open_reverifications.join(', ') || 'なし')) : null,
    h('div', {class: 'grid two'},
      h('div', {class: 'card'}, h('h2', null, '状態（それぞれ独立に管理）'), h('dl', {class: 'kv'},
        row('取引可能性', 'すべての状態から導出', a.tradability.tradable ? badge('取引可能', 'ok') : h('span', null, badge('取引不可', 'danger'), ' ' + reasonsJa(a.tradability.reasons))),
        row('認証状態', '正式な認証制度による認証', statusBadge(a.certification_status)),
        row('登録簿上の発行', '合成レジストリの模擬状態', statusBadge(a.registry_issuance_status)),
        row('権利確認', '模擬確認。法的な権原確認ではありません', h('span', null, statusBadge(a.legal_rights_status), ' 期限 ' + fmtTime(a.rights_expires_at))),
        row('償却', 'サンドボックス内の模擬償却', h('span', null, statusBadge(a.retirement_status), ' ' + a.retired_quantity + ' / ' + a.quantity_total + ' ' + a.unit)),
        row('二重計上リスク', '同じ研究Claimを複数資産に使わない', statusBadge(a.double_counting_risk)),
        row('最終再検証', '証憑の再確認で取引を再開した日時', fmtTime(a.last_reverified_at)),
        row('リスクフラグ', '', a.risk_flags.length ? a.risk_flags.join(', ') : 'なし'))),
      h('div', {class: 'card'}, h('h2', null, '属性'), h('dl', {class: 'kv'},
        row('カテゴリ', 'カテゴリ登録は方法論対応を意味しません', CAT_JA[a.category]),
        row('数量', a.divisible ? '分割可能（部分約定可）' : '分割不可（全数量のみ）', a.quantity_total + ' ' + a.unit),
        row('国・地域', '', a.country + ' ' + a.region), row('ビンテージ', '', String(a.vintage)),
        row('方法論・版', '完全一致の版で固定', h('span', {class: 'mono'}, a.methodology_key)),
        row('プロジェクトID', '', a.project_id), row('恒久圃場参照', '圃場IDの擬似化参照。座標は保持しません', h('span', {class: 'mono'}, a.permanent_field_ref || '—')),
        row('登録簿ID・シリアル', '合成レジストリ', h('span', {class: 'mono'}, a.registry.registry_id + ' / ' + a.registry.registry_serial)),
        row('参考価格', '利用者が入力した仮定値。市場価格ではありません', a.reference_price ? a.reference_price.value + ' JPY（' + a.reference_price.kind + '）' : '—'),
        row('出品者', '', a.seller_display_name)))),
    h('div', {class: 'card'}, h('h2', null, '証憑（NaFT dMRV Core）'), h('dl', {class: 'kv'},
      row('研究Claim ID', 'NaFT の研究上の評価単位', h('span', {class: 'mono'}, a.evidence.research_claim_id)),
      row('証憑パッケージ', 'SHA-256（正規化JSON）', h('a', {class: 'mono', href: '#/evidence/' + a.evidence.package_hash, 'data-testid': 'evidence-link'}, a.evidence.package_hash)),
      row('パッケージ状態', '', h('span', null, statusBadge(a.evidence.status), ' ', a.evidence.eligible ? badge('取引適格', 'ok') : badge('不適格', 'danger'), ' ', a.evidence.evaluation_status ? ja(a.evidence.evaluation_status) : '')),
      row('証憑の履歴', '再検証で後継パッケージに付け替えた履歴', h('ol', null, a.evidence.history.map(x => h('li', {class: 'small'}, h('span', {class: 'mono'}, short(x.package_hash)), ' ' + fmtTime(x.linked_at) + ' ' + x.reason))))),
      h('p', {class: 'explain'}, 'ハッシュの一致は、取り込んだバイト列が独立に固定した値と同じであることだけを示します。観測の真正性・科学的妥当性・権利保有の証明ではありません。')),
    h('p', null, h('a', {href: '#/trade/' + a.asset_id}, 'この資産を取引する →')));
}

async function renderSeller(view) {
  put(view, h('h1', null, '出品管理'), h('p', {class: 'lead'}, '証憑の取り込み（検証）、合成資産の登録、出品と販売状況を管理します。'));
  if (!has('SELLER')) { put(view, needLogin('出品管理（出品者の利用者）')); return; }
  const [catalog, {evidence}, portfolio, {assets}] = await Promise.all([api('GET', '/api/v1/evidence/catalog'), api('GET', '/api/v1/evidence'), api('GET', '/api/v1/portfolio'), api('GET', '/api/v1/market/assets')]);
  const mine = assets.filter(a => a.seller_display_name && evidence.some(e => e.package_hash === a.evidence.package_hash));
  const usable = evidence.filter(e => e.status === 'CURRENT' && e.kind === 'NAFT_COMPILER_PACKAGE' && !assets.some(a => a.evidence.research_claim_id === e.claim_ids[0] && a.market_status !== 'DELISTED'));
  const pkgSel = h('select', {id: 'reg-package'}, usable.map(e => h('option', {value: e.package_hash}, e.claim_ids[0] + ' ・ ' + e.methodology_key + ' ・ ' + short(e.package_hash))));
  const f = {title: h('input', {id: 'reg-title', value: '合成 環境価値ロット', maxlength: 120}), category: h('select', {id: 'reg-category'}, Object.entries(CAT_JA).map(([k, v]) => h('option', {value: k}, v))),
    quantity: h('input', {id: 'reg-quantity', value: '10', inputmode: 'decimal'}), serial: h('input', {id: 'reg-serial', value: 'SYN-UI-' + Date.now().toString(36).toUpperCase()}),
    region: h('input', {id: 'reg-region', value: '合成 地域'}), vintage: h('input', {id: 'reg-vintage', value: '2026', inputmode: 'numeric'}), divisible: h('input', {id: 'reg-divisible', type: 'checkbox', checked: true}),
    ref: h('input', {id: 'reg-ref', value: '2000', inputmode: 'numeric'})};
  put(view, 
    h('div', {class: 'card'}, h('h2', null, '1. NaFT 証憑パッケージの取り込み'),
      h('p', {class: 'small muted'}, 'ソース：' + catalog.source_repository + ' @ ' + (catalog.source_commit || '').slice(0, 12) + '。取り込み時に、スキーマ、SHA-256、独立経路で固定したハッシュとソースコミット、方法論の版、証憑マニフェスト、来歴グラフ、人の判断の結び付きを検査します。'),
      table(['研究Claim', '方法論', '評価', '前の版', '状態', ''], catalog.packages.map(p => h('tr', null,
        h('td', {class: 'mono'}, p.claim_id), h('td', null, p.methodology_key), h('td', null, statusBadge(p.evaluation_status)), h('td', {class: 'mono'}, p.supersedes ? short(p.supersedes) : '—'),
        h('td', null, p.imported ? badge('取り込み済み', 'ok') : badge('未取り込み', 'info')),
        h('td', null, p.imported ? '' : h('button', {class: 'small', 'data-import': p.package_hash, onclick: e => act(e.target, () => api('POST', '/api/v1/evidence/import', {bundle_package_hash: p.package_hash}),
          r => '検証して取り込みました（' + r.result.checks.filter(c => c.pass).length + '/' + r.result.checks.length + ' 項目合格）' + (r.result.progressed_reverifications.length ? '・自動再開 ' + r.result.progressed_reverifications.length + '件' : ''))}, '検証して取り込む')))), {testid: 'evidence-catalog'})),
    h('div', {class: 'card'}, h('h2', null, '2. 合成資産の登録'),
      h('div', {class: 'notice'}, '数量は研究推計値から自動計算されません。登録者が宣言する合成の数量です。1つの研究Claimに有効な資産は1つだけです（二重計上防止）。'),
      usable.length ? h('div', null, h('div', {class: 'toolbar'}, h('label', {class: 'field'}, '証憑パッケージ', pkgSel), h('label', {class: 'field'}, 'カテゴリ', f.category), h('label', {class: 'field'}, '名称', f.title)),
        h('div', {class: 'toolbar'}, h('label', {class: 'field'}, '数量（tCO2e・整数）', f.quantity), h('label', {class: 'field'}, '合成シリアル', f.serial), h('label', {class: 'field'}, '地域', f.region), h('label', {class: 'field'}, 'ビンテージ', f.vintage),
          h('label', {class: 'field'}, '参考価格 JPY（仮定値）', f.ref), h('label', {class: 'field'}, '分割可能', f.divisible)),
        h('button', {id: 'btn-register', onclick: e => act(e.target, () => {
          const e2 = evidence.find(x => x.package_hash === pkgSel.value);
          return api('POST', '/api/v1/assets', {category: f.category.value, title: f.title.value, quantity: f.quantity.value.trim(), quantity_decimals: 0, unit: 'tCO2e', country: 'JP', region: f.region.value, vintage: Number.parseInt(f.vintage.value, 10),
            project_id: 'PRJ-SYN-UI', registry_serial: f.serial.value.trim(), divisible: f.divisible.checked, reference_price_jpy: f.ref.value.trim() || undefined,
            evidence: {kind: 'NAFT_COMPILER_PACKAGE', package_hash: e2.package_hash, research_claim_id: e2.claim_ids[0]}});
        }, r => r.result.asset.asset_id + ' を登録しました')}, '合成資産を登録')) : h('div', {class: 'empty'}, '登録に使える取り込み済みパッケージがありません（取り込むか、既存資産を確認してください）')),
    h('div', {class: 'card'}, h('h2', null, '3. 出品・販売状況'),
      table(['注文', '資産', '売買', {label: '価格', num: true}, {label: '残数量', num: true}, '状態', ''], portfolio.orders.map(o => h('tr', null, h('td', {class: 'mono id'}, o.order_id + (o.listing_id ? ' / ' + o.listing_id : '')), h('td', {class: 'nowrap'}, o.asset_id),
        h('td', null, o.side === 'SELL' ? '売り（出品）' : '買い'), h('td', {class: 'num nowrap'}, num(o.price) + ' ' + o.currency), h('td', {class: 'num'}, o.remaining + ' / ' + o.quantity), h('td', null, statusBadge(o.status), o.cancel_reason ? h('span', {class: 'explain'}, reasonJa(o.cancel_reason)) : null),
        h('td', null, ['OPEN', 'PARTIALLY_FILLED'].includes(o.status) ? h('button', {class: 'small secondary', onclick: e => act(e.target, () => api('POST', '/api/v1/orders/' + o.order_id + '/cancel', {}), '取り消しました')}, '取消') : ''))), {stack: true}),
      h('h3', null, '決済履歴'), settlementTable(portfolio.settlements)),
    h('div', {class: 'card'}, h('h2', null, '自社が登録した資産'),
      table(['資産', '状態', '権利確認', ''], mine.map(a => h('tr', null, h('td', null, h('a', {href: '#/asset/' + a.asset_id}, a.asset_id + ' ' + a.title)), h('td', null, statusBadge(a.market_status)), h('td', null, statusBadge(a.legal_rights_status)),
        h('td', null, a.legal_rights_status !== 'MOCK_RIGHTS_CONFIRMED' ? h('button', {class: 'small', onclick: e => act(e.target, () => api('POST', '/api/v1/assets/' + a.asset_id + '/reconfirm-rights', {}), '模擬権利確認を更新しました')}, '模擬権利確認を更新') : ''))))));
}
function settlementTable(rows) {
  return table(['決済ID', '資産', '通貨', {label: '買い手支払', num: true}, {label: '売り手受取', num: true}, {label: '手数料', num: true}, '状態', ''], rows.map(s => h('tr', null,
    h('td', {class: 'mono id'}, s.settlement_id), h('td', {class: 'nowrap'}, s.asset_id), h('td', null, s.currency), h('td', {class: 'num'}, num(s.buyer_pays)), h('td', {class: 'num'}, num(s.seller_receives)), h('td', {class: 'num'}, num(s.fees)),
    h('td', null, statusBadge(s.status), s.status === 'ON_HOLD' && s.attempts.length ? h('span', {class: 'explain'}, reasonJa(s.attempts[s.attempts.length - 1].reason)) : null), h('td', null, s.status === 'FAILED_RETRYABLE' ? h('button', {class: 'small', onclick: e => act(e.target, () => api('POST', '/api/v1/settlements/simulate', {settlement_id: s.settlement_id}), r => '模擬決済：' + ja(r.result.settlement.status))}, '模擬決済を再試行') : ''))),
    {testid: 'settlements', empty: '決済はありません', stack: true});
}

async function renderPortfolio(view) {
  put(view, h('h1', null, 'ポートフォリオ'));
  if (!state.user) { put(view, needLogin('ポートフォリオ')); return; }
  const p = await api('GET', '/api/v1/portfolio');
  const assetSel = h('select', {id: 'retire-asset'}, p.holdings.filter(x => x.available !== '0').map(x => h('option', {value: x.asset_id}, x.asset_id + ' ' + x.title + '（' + x.available + '）')));
  const retireQty = h('input', {id: 'retire-qty', value: '1', inputmode: 'decimal'}), note = h('input', {id: 'retire-note', value: '合成 サンドボックス償却', maxlength: 200});
  put(view, h('p', {class: 'lead'}, state.user.display_name + '（' + p.tenant_id + '）の保有・残高・取引履歴です。'),
    h('div', {class: 'grid three'}, Object.entries(p.wallet).map(([code, b]) => h('div', {class: 'card tight kpi', 'data-testid': 'wallet-' + code},
      h('span', {class: 'muted small'}, code + ' 利用可能'), h('b', null, num(b.available)), h('span', {class: 'explain'}, '拘束中 ' + num(b.reserved) + ' ・ ' + b.label)))),
    h('div', {class: 'card'}, h('h2', null, '保有資産'), table(['資産', {label: '利用可能', num: true}, {label: '拘束中（出品中）', num: true}, '状態'], p.holdings.map(x => h('tr', null, h('td', null, h('a', {href: '#/asset/' + x.asset_id}, x.asset_id + ' ' + x.title)),
      h('td', {class: 'num'}, x.available + ' ' + x.unit), h('td', {class: 'num'}, x.reserved), h('td', null, statusBadge(x.market_status)))), {testid: 'holdings', empty: '保有資産はありません', stack: true})),
    h('div', {class: 'card'}, h('h2', null, '模擬償却'), h('p', {class: 'small muted'}, 'サンドボックス内の償却記録です。登録簿上の償却ではありません。'),
      p.holdings.some(x => x.available !== '0') ? h('div', {class: 'toolbar'}, h('label', {class: 'field'}, '資産', assetSel), h('label', {class: 'field'}, '数量', retireQty), h('label', {class: 'field'}, '受益者メモ', note),
        h('button', {onclick: e => act(e.target, () => api('POST', '/api/v1/retirements/simulate', {asset_id: assetSel.value, quantity: retireQty.value.trim(), beneficiary_note: note.value}), r => r.result.retirement.retirement_id + '（模擬償却）を記録しました')}, '模擬償却する')) : h('div', {class: 'empty'}, '償却できる保有はありません'),
      table(['償却ID', '資産', {label: '数量', num: true}, 'メモ', '状態'], p.retirements.map(r => h('tr', null, h('td', {class: 'mono'}, r.retirement_id), h('td', null, r.asset_id), h('td', {class: 'num'}, r.quantity), h('td', null, r.beneficiary_note), h('td', {class: 'small'}, r.status))), {empty: '償却履歴はありません'})),
    h('div', {class: 'card'}, h('h2', null, '約定履歴'), table(['約定ID', '資産', '自社', {label: '価格', num: true}, {label: '数量', num: true}, '決済', '日時'], p.trades.map(t => h('tr', null, h('td', {class: 'mono id'}, t.trade_id), h('td', {class: 'nowrap'}, t.asset_id), h('td', null, t.my_side === 'BUY' ? '買い' : '売り'),
      h('td', {class: 'num nowrap'}, num(t.price) + ' ' + t.currency), h('td', {class: 'num'}, t.quantity), h('td', null, statusBadge(t.settlement_status)), h('td', null, fmtTime(t.executed_at)))), {testid: 'my-trades', empty: '約定はありません', stack: true})),
    h('div', {class: 'card'}, h('h2', null, '決済'), settlementTable(p.settlements)),
    h('div', {class: 'card'}, h('h2', null, '注文'), table(['注文', '資産', '売買', {label: '価格', num: true}, {label: '残/数量', num: true}, '状態', ''], p.orders.map(o => h('tr', null, h('td', {class: 'mono id'}, o.order_id), h('td', {class: 'nowrap'}, o.asset_id), h('td', null, o.side === 'BUY' ? '買い' : '売り'), h('td', {class: 'num nowrap'}, num(o.price) + ' ' + o.currency),
      h('td', {class: 'num'}, o.remaining + ' / ' + o.quantity), h('td', null, statusBadge(o.status), o.cancel_reason ? h('span', {class: 'explain'}, reasonJa(o.cancel_reason)) : null),
      h('td', null, ['OPEN', 'PARTIALLY_FILLED'].includes(o.status) ? h('button', {class: 'small secondary', onclick: e => act(e.target, () => api('POST', '/api/v1/orders/' + o.order_id + '/cancel', {}), '取り消しました')}, '取消') : ''))), {stack: true}))
  );
}

async function renderEvidence(view, hash) {
  put(view, h('h1', null, '証憑エクスプローラー'), h('p', {class: 'lead'}, '専門ユーザー向け：NaFT dMRV Core から取り込んだ証憑パッケージの来歴・方法論の版・ハッシュ・再検証の理由を表示します。農業者の情報と圃場の識別子は表示しません。'));
  if (!state.user) { put(view, needLogin('証憑エクスプローラー')); return; }
  const {evidence} = await api('GET', '/api/v1/evidence');
  put(view, h('div', {class: 'card'}, table(['パッケージ', '種類', '研究Claim', '方法論', '評価', '状態', '系譜'], evidence.map(e => h('tr', null,
    h('td', null, h('a', {class: 'mono', href: '#/evidence/' + e.package_hash}, short(e.package_hash))), h('td', {class: 'small'}, e.kind), h('td', {class: 'mono'}, e.claim_ids.join(', ')), h('td', null, e.methodology_key),
    h('td', null, statusBadge(e.evaluation_status)), h('td', null, statusBadge(e.status)), h('td', {class: 'small'}, (e.supersedes ? '← ' + short(e.supersedes) : '') + (e.superseded_by ? ' → ' + short(e.superseded_by) : '')))), {testid: 'evidence-list'})));
  if (!hash) return;
  const {evidence: d} = await api('GET', '/api/v1/evidence/' + hash);
  const types = {};
  if (d.graph) for (const n of d.graph.nodes) types[n.type] = (types[n.type] || 0) + 1;
  put(view, h('div', {class: 'card', 'data-testid': 'evidence-detail'}, h('h2', null, 'パッケージ詳細'), h('dl', {class: 'kv'},
    h('dt', null, 'SHA-256'), h('dd', {class: 'mono'}, d.package_hash), h('dt', null, 'ソース'), h('dd', {class: 'mono'}, d.source_repository + ' @ ' + (d.source_commit || '—')),
    h('dt', null, '状態'), h('dd', null, statusBadge(d.status), ' ', d.revocation ? '失効イベント ' + d.revocation.event_id : ''), h('dt', null, '評価（NaFT）'), h('dd', null, statusBadge(d.evaluation_status), ' 未解決：' + (d.outstanding.map(o => o.code).join(', ') || 'なし')),
    h('dt', null, '不足証憑'), h('dd', null, d.missing_evidence.join(', ') || 'なし'),
    h('dt', null, '人の判断'), h('dd', null, d.human_decisions.length ? d.human_decisions.map(x => x.exception_code + ' ' + x.decision + (x.binding_valid ? '（結び付き有効・人物は未検証）' : '（無効）')).join('、') : 'なし'),
    h('dt', null, '系譜'), h('dd', {class: 'small'}, '前：' + (d.supersedes || '—'), h('br'), '後継：' + (d.superseded_by || '—'), h('br'), '起点：' + d.lineage_root),
    h('dt', null, '証憑'), h('dd', {class: 'mono'}, d.evidence_ids.join(', ') || '—'), h('dt', null, '紐づく市場資産'), h('dd', null, d.linked_assets.join(', ') || 'なし'),
    h('dt', null, '来歴グラフ'), h('dd', null, d.graph ? Object.entries(types).map(([k, v]) => k + ' ' + v).join(' ・ ') + '（辺 ' + d.graph.edges.length + '）' : '公開グラフなし（BlueCarbonレシート）')),
    d.graph ? h('details', null, h('summary', null, '依存関係（辺の一覧）'), table(['依存元', '依存先', '種類'], d.graph.edges.map(e => h('tr', null, h('td', {class: 'mono'}, e.from), h('td', {class: 'mono'}, e.to), h('td', null, e.type))))) : null,
    h('p', {class: 'explain'}, d.boundary)));
}

async function renderRisk(view) {
  put(view, h('h1', null, 'リスク・監査コンソール'), h('p', {class: 'lead'}, '取引停止の対象、影響を受けた証憑、再検証待ち、保留中の決済、監査イベントと管理者の判断。'));
  if (!(has('RISK_OFFICER') || has('MARKET_ADMIN'))) { put(view, needLogin('リスク・監査コンソール（リスク管理者または市場管理者）')); return; }
  const [{alerts}, {reverifications}, audit, inv, catalog, {assets}, {settlements: held}] = await Promise.all([api('GET', '/api/v1/risk/alerts'), api('GET', '/api/v1/risk/reverifications'), api('GET', '/api/v1/audit/events?limit=40'), api('GET', '/api/v1/admin/invariants'),
    api('GET', '/api/v1/evidence/catalog'), api('GET', '/api/v1/market/assets'), api('GET', '/api/v1/risk/held-settlements')]);
  if (has('MARKET_ADMIN')) {
    const reason = h('input', {id: 'halt-reason', value: 'サンドボックスでの緊急停止訓練', maxlength: 200});
    put(view, h('div', {class: 'card'}, h('h2', null, 'NaFT dMRV 変更イベントの中継'),
      h('p', {class: 'small muted'}, '読み込み済みの NaFT バンドル（' + (catalog.source_commit || '').slice(0, 12) + '）の影響解析イベントを、署名付きの内部経路で市場へ送ります。影響範囲は NaFT の解析結果と各パッケージの来歴グラフから絞り込みます。'),
      table(['イベント', '種類', 'Claim数', ''], catalog.events.map(e => h('tr', null, h('td', {class: 'mono id'}, e.event_id), h('td', null, EVENT_JA[e.type] || e.type, h('span', {class: 'explain'}, e.type)), h('td', {class: 'num'}, String(e.claims)),
        h('td', null, e.relayed ? badge('中継済み', 'ok') : h('button', {class: 'small danger', 'data-relay': e.event_id, onclick: ev => act(ev.target, () => api('POST', '/api/v1/admin/naft/relay-event', {bundle_event_id: e.event_id}),
          r => '影響を受けた資産 ' + r.result.affected_assets.length + '件を停止（' + (r.result.affected_assets.join(', ') || 'なし') + '）' + (r.result.safe_mode ? '・安全側停止 ' + r.result.safe_mode : ''))}, '中継する')))), {testid: 'relay-events'}),
      h('h3', null, '緊急市場停止'), h('div', {class: 'toolbar'}, h('label', {class: 'field'}, '理由', reason),
        state.status && state.status.halted ? h('button', {onclick: e => act(e.target, () => api('POST', '/api/v1/admin/market/resume', {reason: reason.value}), '市場を再開しました')}, '市場を再開') : h('button', {class: 'danger', onclick: e => act(e.target, () => api('POST', '/api/v1/admin/market/halt', {reason: reason.value}), '市場を緊急停止しました')}, '緊急停止'))));
  }
  const decisionRow = r => {
    const reason = h('input', {value: '', placeholder: '判断理由（20文字以上）', maxlength: 2000, 'data-reason': r.request_id, 'aria-label': r.request_id + ' の判断理由'});
    const decide = d => e => act(e.target, () => api('POST', '/api/v1/risk/reverifications/' + r.request_id + '/decision', {decision: d, reason: reason.value}), x => r.request_id + '：' + ja(x.result.status));
    return h('tr', {'data-rv': r.request_id}, h('td', {class: 'mono id'}, r.request_id), h('td', {class: 'nowrap'}, h('a', {href: '#/asset/' + r.asset_id}, r.asset_id)), h('td', null, EVENT_JA[r.event_type] || r.event_type, h('span', {class: 'explain'}, r.event_type + ' ・ ' + ja(r.classification) + (r.requires_human ? '・人の判断が必要' : '・自動再確認対象'))),
      h('td', null, r.status === 'OPEN' ? badge('再検証待ち', 'warn') : statusBadge(r.status), r.unmet_preconditions && r.unmet_preconditions.length ? h('span', {class: 'explain'}, '未充足：' + r.unmet_preconditions.join(', ')) : r.status === 'OPEN' ? h('span', {class: 'explain'}, '前提条件はすべて充足') : null),
      h('td', null, r.status === 'OPEN' && has('RISK_OFFICER') ? h('div', null, reason, h('div', {class: 'row-actions'}, h('button', {class: 'small', 'data-resume': r.request_id, onclick: decide('RESUME')}, '再開'), h('button', {class: 'small secondary', onclick: decide('REQUEST_MORE_EVIDENCE')}, '追加証憑を要求'), h('button', {class: 'small danger', onclick: decide('DELIST')}, '上場廃止'))) : (r.decided_by ? '判断者 ' + r.decided_by : '')));
  };
  const heldRow = st => {
    const reason = h('input', {value: '', placeholder: '判断理由（20文字以上）', maxlength: 2000, 'data-held-reason': st.settlement_id, 'aria-label': st.settlement_id + ' の判断理由'});
    const resolve = action => e => act(e.target, () => api('POST', '/api/v1/settlements/' + st.settlement_id + '/resolve', {action, reason: reason.value}), x => st.settlement_id + '：' + ja(x.result.settlement.status));
    return h('tr', {'data-held': st.settlement_id}, h('td', {class: 'mono id'}, st.settlement_id), h('td', {class: 'nowrap'}, h('a', {href: '#/asset/' + st.asset_id}, st.asset_id), h('span', {class: 'explain'}, ja(st.asset_market_status))),
      h('td', {class: 'num nowrap'}, num(st.buyer_pays) + ' ' + st.currency, h('span', {class: 'explain'}, '数量 ' + st.quantity)), h('td', null, st.hold_reason ? reasonJa(st.hold_reason) : '—'),
      h('td', null, has('RISK_OFFICER') ? h('div', null, reason, h('div', {class: 'row-actions'},
        h('button', {class: 'small', 'data-release': st.settlement_id, disabled: !st.release_allowed, title: st.release_allowed ? null : '資産が取引停止中のため解除できません', onclick: resolve('RELEASE')}, '解除して決済'),
        h('button', {class: 'small danger', 'data-unwind': st.settlement_id, onclick: resolve('UNWIND')}, '巻き戻す'))) : '—'));
  };
  const suspended = assets.filter(a => a.market_status === 'SUSPENDED');
  put(view, 
    h('div', {class: 'grid three'}, h('div', {class: 'card tight kpi'}, h('span', {class: 'muted small'}, '取引停止中の資産'), h('b', {'data-testid': 'risk-suspended'}, String(suspended.length))),
      h('div', {class: 'card tight kpi'}, h('span', {class: 'muted small'}, '再検証待ち'), h('b', null, String(reverifications.filter(r => r.status === 'OPEN').length))),
      h('div', {class: 'card tight kpi'}, h('span', {class: 'muted small'}, '台帳保存則・監査連鎖'), h('b', {'data-testid': 'invariants'}, inv.ok ? '整合' : '不整合'))),
    h('div', {class: 'card'}, h('h2', null, '再検証依頼'), table(['依頼', '資産', '変更イベント', '状態', '判断'], reverifications.map(decisionRow), {testid: 'reverifications', empty: '再検証依頼はありません', stack: true})),
    h('div', {class: 'card'}, h('h2', null, '保留中の決済'), h('p', {class: 'small muted'}, '受け渡しを止めている模擬決済です。資産が再開され条件が戻っていれば「解除して決済」、取引を成立させない場合は「巻き戻す」（双方へ返却）を選びます。約定記録は変更しません。'),
      table(['決済', '資産', {label: '買い手支払', num: true}, '保留理由', '判断'], held.map(heldRow), {testid: 'held-settlements', empty: '保留中の決済はありません', stack: true})),
    h('div', {class: 'card'}, h('h2', null, 'アラート・リスク通知'), table(['ID', '種類', '重要度', '内容', '日時'], alerts.slice(0, 50).map(a => { const [kindJa, msgJa] = ALERT_JA[a.kind] || [a.kind, null]; return h('tr', null, h('td', {class: 'mono id'}, a.alert_id), h('td', null, kindJa, h('span', {class: 'explain'}, a.kind)), h('td', null, badge(LEVEL_JA[a.severity] || a.severity, a.severity === 'HIGH' ? 'danger' : a.severity === 'MEDIUM' ? 'warn' : 'info')),
      h('td', {class: 'small'}, (msgJa || a.message || '') + (a.trade_id ? '（約定 ' + a.trade_id + ' は変更されません）' : '') + (a.affected_assets ? ' 対象：' + (a.affected_assets.join(', ') || 'なし') : ''), msgJa && a.message ? h('span', {class: 'explain'}, '原文：' + a.message) : null), h('td', null, fmtTime(a.created_at))); }), {testid: 'alerts', empty: 'アラートはありません', stack: true})),
    h('div', {class: 'card'}, h('h2', null, '監査イベント'), h('p', {class: 'small'}, '連鎖検証：', audit.verification.status === 'VALID' ? badge('VALID（' + audit.verification.entries + '件）', 'ok') : badge('BROKEN', 'danger')),
      table(['#', '日時', '実行者', '操作', '対象'], audit.events.map(e => h('tr', null, h('td', null, String(e.seq)), h('td', {class: 'nowrap'}, fmtTime(e.at)), h('td', {class: 'mono id'}, e.actor), h('td', null, e.action), h('td', {class: 'mono'}, e.subject || '—'))), {testid: 'audit', stack: true})));
}

// ------------------------------------------------------------------ routing
const ROUTES = {market: renderMarket, trade: renderTrade, asset: renderAsset, seller: renderSeller, portfolio: renderPortfolio, evidence: renderEvidence, risk: renderRisk};
const TITLES = {market: 'マーケット', trade: '取引', asset: '資産詳細', seller: '出品管理', portfolio: 'ポートフォリオ', evidence: '証憑エクスプローラー', risk: 'リスク・監査'};
let navigated = false;
async function render() {
  const [, name = 'market', arg] = (location.hash || '#/market').split('/');
  const fn = ROUTES[name] || renderMarket;
  document.title = (TITLES[name] || TITLES.market) + (arg ? ' ' + decodeURIComponent(arg).slice(0, 20) : '') + ' — NaFT Market（研究用サンドボックス）';
  document.querySelectorAll('[data-nav]').forEach(a => { if (a.dataset.nav === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('active', a.dataset.nav === name));
  const view = document.getElementById('view'), next = document.createElement('div');
  try { await fn(next, arg ? decodeURIComponent(arg) : undefined); }
  catch (e) { next.replaceChildren(h('div', {class: 'notice danger'}, '読み込みに失敗しました：' + errorText(e))); }
  view.replaceChildren(next);
  if (navigated) { navigated = false; view.focus({preventScroll: true}); window.scrollTo(0, 0); }   // screen readers start at the new page
  renderStatus();
}
async function login(userId) {
  if (!userId) { if (state.token) await api('POST', '/api/v1/session/logout', {}).catch(() => {}); state.token = null; state.user = null; try { sessionStorage.removeItem('nftm-token'); } catch {} return render(); }
  const r = await api('POST', '/api/v1/session/demo-login', {user_id: userId});
  state.token = r.token; state.user = r.user;
  try { sessionStorage.setItem('nftm-token', r.token); } catch {}
  toast(r.user.display_name + ' としてサンドボックスに入りました');
  return render();
}
async function boot() {
  const {personas} = await api('GET', '/api/v1/sandbox/personas');
  state.personas = personas;
  const sel = document.getElementById('persona');
  for (const p of personas) sel.append(h('option', {value: p.user_id}, p.display_name));
  try {
    const saved = sessionStorage.getItem('nftm-token');
    if (saved) { state.token = saved; const me = await api('GET', '/api/v1/session/me'); state.user = me.user; sel.value = me.user.user_id; }
  } catch { state.token = null; }
  sel.addEventListener('change', e => login(e.target.value).catch(err => toast(errorText(err), true)));
  const cur = document.getElementById('display-currency');
  try { state.display = sessionStorage.getItem('nftm-display') || 'JPY'; } catch {}
  cur.value = state.display;
  cur.addEventListener('change', e => { state.display = e.target.value; try { sessionStorage.setItem('nftm-display', state.display); } catch {} render(); });
  window.addEventListener('hashchange', () => { navigated = true; render(); });
  const skip = document.getElementById('skip');
  if (skip) skip.addEventListener('click', () => document.getElementById('view').focus());
  await render();
}
boot();
