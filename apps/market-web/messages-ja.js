// Japanese display text for the NaFT Market web client.
// Display text only: internal state codes, API fields and error codes stay unchanged and are
// shown in parentheses where support or audit needs them. Nothing here affects business logic.

/** API error codes → what happened and what the user can do next. */
export const CODE_JA = {
  ASSET_NOT_TRADABLE: 'この資産は現在取引できません。資産の詳細で停止の理由を確認してください',
  PRICING_HALTED: '価格の前提（為替とペッグの仮定値）が期限切れか異常なため、新しい注文と決済を止めています。市場管理者が仮定値を更新するまでお待ちください',
  MARKET_HALTED: '市場は緊急停止中です。市場管理者が再開するまで注文と決済を受け付けません',
  INSUFFICIENT_FUNDS: '模擬残高が足りません。数量か指値を見直してください',
  INSUFFICIENT_ASSET_BALANCE: '売却に使える保有数量が足りません。出品中の数量は拘束されているため使えません',
  INDIVISIBLE_LOT_REQUIRES_FULL_QUANTITY: '分割できないロットです。全数量で注文してください',
  ROLE_BLOCKED: 'この利用者には、この操作の権限がありません',
  UNAUTHENTICATED: '画面上部の「利用者」でサンドボックスの利用者を選んでください',
  QUOTE_EXPIRED: '見積の有効期限が切れました。見積を取り直してください',
  QUOTE_MISMATCH: '見積と注文の内容（資産、売買、通貨、数量）が一致しません。見積を取り直してください',
  REVERIFICATION_PRECONDITIONS_UNMET: '再開の条件をまだ満たしていません。未充足の条件を確認してください',
  DOUBLE_COUNTING_BLOCKED: '同じ研究Claimに基づく有効な資産が既にあります。二重計上を防ぐため登録できません',
  EVIDENCE_ALREADY_IMPORTED: 'この証憑パッケージは取り込み済みです',
  EVIDENCE_VERIFICATION_FAILED: '証憑の検査で不合格の項目があったため、取り込みを中止しました',
  PREDECESSOR_PACKAGE_NOT_IMPORTED: 'このパッケージが置き換える元のパッケージを、まだ取り込んでいません。先に元のパッケージを取り込んでください',
  DUPLICATE_REGISTRY_SERIAL: '同じ合成シリアルが既にあります。別のシリアルを指定してください',
  RATE_LIMITED: '短い時間に操作が集中しました。数秒待ってからやり直してください',
  EVENT_ALREADY_RELAYED: 'このイベントは市場へ送信済みです',
  SETTLEMENT_NOT_RETRYABLE: 'この決済は再試行の対象ではありません',
  SETTLEMENT_NOT_ON_HOLD: 'この決済は保留中ではありません',
  ASSET_STILL_SUSPENDED: '資産が取引停止中のため、保留を解除できません。先に再確認で資産を再開してください',
  REVERIFICATION_ALREADY_CLOSED: 'この再確認の依頼は既に完了しています',
  ORDER_NOT_CANCELLABLE: 'この注文は約定済みか取消済みのため、取り消せません',
  JOURNAL_UNAVAILABLE: '操作記録（ジャーナル）への書き込みを止めているため、受け付けできません。運用者による再起動と検証が必要です',
  INVALID_PRICE_OR_QUANTITY: '価格と数量には0より大きい値を入力してください',
  INVALID_QUANTITY: '数量の形式が正しくありません。小数点以下の桁数を確認してください',
  EVIDENCE_NOT_FOUND: '証憑が見つからないか、閲覧の権限がありません'
};

/** Short names for tradability and hold reasons (codes from the API). */
export const REASON_JA = {
  MARKET_HALTED: '市場の緊急停止', MARKET_SUSPENDED: '取引停止中', MARKET_DELISTED: '上場廃止', REGISTRY_MOCK_CANCELLED: '模擬登録簿で取消',
  RIGHTS_RIGHTS_EXPIRED: '権利確認の期限切れ', RIGHTS_RIGHTS_DISPUTED: '権利に係争', RIGHTS_CONFIRMATION_EXPIRED: '権利確認の期限切れ', RETIRED: '償却済み',
  DOUBLE_COUNTING_RISK: '二重計上の疑い', EVIDENCE_PACKAGE_MISSING: '証憑なし', EVIDENCE_REVOKED: '証憑が失効', EVIDENCE_STALE: '証憑に変更あり',
  EVIDENCE_SUPERSEDED: '証憑に後継のパッケージあり', EVIDENCE_NOT_ELIGIBLE: '証憑が不適格', RISK_FLAGS: 'リスクフラグ', EVIDENCE_SOURCE_SILENT: '証憑の発信元と通信できない',
  ASSET_SUSPENDED: '資産の取引停止', SIMULATED_FAILURE_INJECTED: '模擬障害の注入', ASSET_NOT_SETTLEABLE: '資産の条件を満たさない', USER: '利用者による取消',
  SELF_TRADE_PREVENTED: '自己取引の防止'
};

/** What a stop means for the user and what happens next. Shown on the trade and asset pages. */
export const STOP_GUIDE_JA = {
  EVIDENCE_REVOKED: '根拠の証憑が失効したため、新しい注文を受け付けていません。出品者が後継の証憑を取り込み、リスク管理者が再確認するまでお待ちください。',
  EVIDENCE_STALE: '証憑が更新されたため、新しい注文を受け付けていません。再確認が完了するまでお待ちください。',
  EVIDENCE_SUPERSEDED: '証憑を置き換える後継のパッケージができたため、新しい注文を受け付けていません。再確認が完了するまでお待ちください。',
  EVIDENCE_NOT_ELIGIBLE: '証憑の評価が取引の条件を満たしていないため、取引できません。',
  EVIDENCE_PACKAGE_MISSING: '根拠の証憑が見つからないため、取引できません。',
  EVIDENCE_SOURCE_SILENT: '証憑の発信元（NaFT Core）と一定時間通信できていないため、安全のため取引を止めています。',
  MARKET_SUSPENDED: '根拠の証憑や権利の状態が変わったため、新しい注文を受け付けていません。再確認が完了するまでお待ちください。',
  MARKET_DELISTED: '上場廃止となったため、取引できません。決済済みの記録は残っています。',
  MARKET_HALTED: '市場全体が緊急停止中です。市場管理者が再開するまでお待ちください。',
  RIGHTS_CONFIRMATION_EXPIRED: '模擬の権利確認の期限が切れています。出品者が権利確認を更新するまで取引できません。',
  RIGHTS_RIGHTS_EXPIRED: '模擬の権利確認の期限が切れています。出品者が権利確認を更新し、リスク管理者が再確認するまで取引できません。',
  RIGHTS_RIGHTS_DISPUTED: '権利に係争があるため、取引できません。',
  REGISTRY_MOCK_CANCELLED: '模擬登録簿で取り消されたため、取引できません。',
  RETIRED: '全数量が償却済みのため、取引できません。',
  DOUBLE_COUNTING_RISK: '二重計上の疑いがあるため、取引できません。',
  RISK_FLAGS: 'リスクフラグが付いているため、取引できません。'
};

export const EVENT_JA = {
  METHODOLOGY_CHANGED: '方法論の変更', EVIDENCE_UPDATED: '証憑の更新', EVIDENCE_REVOKED: '証憑の失効', FIELD_IDENTITY_CHANGED: '圃場の同一性の変更',
  ACTIVITY_CHANGED: '活動データの変更', PARAMETER_CHANGED: '係数・パラメータの変更', HUMAN_ATTESTATION_STALE: '人の確認が古い', PACKAGE_SUPERSEDED: 'パッケージの置き換え',
  REGISTRY_STATUS_CHANGED: '登録簿の状態の変更', OWNERSHIP_VERIFICATION_EXPIRED: '権利確認の期限切れ'
};

/** Alert kind → [label, Japanese message or null to show the original message]. */
export const ALERT_JA = {
  IMPACT_EVENT: ['NaFT Core の変更イベント', null],
  SETTLED_TRADE_RISK_NOTICE: ['決済済みの約定へのリスク通知', '決済済みの約定の根拠になった証憑が変わりました。約定の記録は変更しません（調査と訂正の履歴だけを残します）。'],
  SETTLEMENT_HELD: ['決済の保留', '資産の条件（証憑、権利など）を満たさなくなったため、受け渡しを保留しました。条件が戻ったら保留を解除するか、取引を取り消して返却してください。'],
  MARKET_HALT: ['市場の緊急停止', null], MARKET_RESUMED: ['市場の再開', null]
};

export const LEVEL_JA = {HIGH: '高', MEDIUM: '中', LOW: '低', INFO: '情報'};
export const LIQUIDITY_JA = {SUFFICIENT_AT_QUOTE_TIME: '見積時点で十分', PARTIAL: '一部のみ', NONE: 'なし'};

/** State codes → labels. The codes themselves are unchanged in the API and the journal. */
export const STATUS_JA = {
  LISTABLE: '取引可能', SUSPENDED: '取引停止中', DELISTED: '上場廃止', CURRENT: '最新', STALE: '変更あり（再確認待ち）', REVOKED: '失効', SUPERSEDED: '後継のパッケージあり',
  OPEN: '未約定', PARTIALLY_FILLED: '一部約定', FILLED: '約定済み', CANCELLED: '取消済み', SETTLED: '決済済み（模擬）', PENDING: '決済待ち',
  FAILED_RETRYABLE: '決済に失敗（再試行できます）', ON_HOLD: '保留中（リスク管理者の判断待ち）', UNWOUND: '取引を取り消し、双方へ返却済み',
  MOCK_ISSUED: '模擬発行済み', MOCK_CANCELLED: '模擬取消', MOCK_RIGHTS_CONFIRMED: '模擬確認済み', RIGHTS_EXPIRED: '確認の期限切れ', NOT_CERTIFIED: '未認証',
  ACTIVE: '有効', PARTIALLY_RETIRED: '一部償却', RETIRED: '償却済み', LOW_SYNTHETIC_UNIQUE: '低（合成・一意）', FLAGGED: '要確認',
  SEMANTIC_CHANGE: '検証内容の変更', PROVENANCE_ONLY: '来歴だけの変更', AUTO_REEVALUATED: '自動評価で問題なし', EVIDENCE_REQUIRED: '証憑が不足',
  HUMAN_REVIEW_REQUIRED: '人の確認が必要', UNSUPPORTED: '未対応', RESOLVED_RESUME: '再開', AUTO_ELIGIBILITY_RECONFIRMED: '自動で適格性を再確認'
};

export const CAT_JA = {AGRI_CARBON: '農業由来カーボン', RICE_METHANE: '水田メタン削減', BIOCHAR: 'バイオ炭', SOIL_CARBON: '土壌炭素', FOREST_REMOVAL: '森林吸収', BLUE_CARBON: 'ブルーカーボン', OTHER_NATURE: 'その他の自然資本'};

/** Page names (navigation, headings and the browser tab title). */
export const PAGE_JA = {market: 'マーケット', trade: '取引', asset: '資産の詳細', seller: '出品管理', portfolio: '保有と残高', evidence: '証憑を確認', risk: 'リスク管理と監査'};
