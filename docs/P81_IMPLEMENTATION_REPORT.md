# P81 Implementation Report

ブランチ：`feat/p81-stablecoin-market-transformation`（基点は `main` @ `a51566f`）。
NaFT 側の変更は、NaFT リポジトリのブランチ `claude/confident-knuth-4zv6wi` @ `28c5edc` にあります（`scripts/export-market-evidence.mjs` のみ）。

> **品質確認（PR #3）の結果**は [コード監査](CODE_AUDIT_P81.md)、[テスト報告](TEST_REPORT.md)、[ベンチマーク報告](BENCHMARK_REPORT.md) にあります。次のフェーズの計画は [P82 開発計画](P82_PLAN.md) です。

> NaFT Market は**研究用サンドボックス**です。
> - 資産：独立して生成した合成資産だけ
> - 決済：SIM-USDC / SIM-JPYC の模擬単位だけ
> - しないこと：実際のステーブルコインの移転、テストネット送信、Mainnet 送信、カストディ、金融商品の提供、クレジット取引
> - 本番モード：コードに存在せず、環境変数でも有効にできません

## 1. アーキテクチャの変更

単一ファイルの見積・レシート検査（`src/market.mjs`）から、市場を中心とする構成に変えました。

- **packages/**：純粋なエンジン群
- **adapters/**：外部境界
- **apps/**：HTTP API と Web UI

コマンドの処理は1本の経路にまとめています。

```
HTTP ──> server.mjs（Host / Origin / セッション / RBAC / 本文検証 / レート制限）
          └─> MarketService.execute(actor, {type, payload, idempotency_key})
               ├─ 権限とスキーマの検証 → ハンドラ（Tx の取り消しログ付き）
               ├─ 監査ログ（ハッシュ連鎖）
               ├─ 冪等キーの記録
               └─ ジャーナル（ハッシュ連鎖・fsync・単一書き手ロック）
                     → commit。失敗時は rollback し、拒否も監査とジャーナルに記録
```

- **状態の復元**：状態は、ジャーナルを決定的に再生して作り直します。各結果のハッシュが記録と一致しない場合、`JOURNAL_REPLAY_DIVERGED` で停止します。
- **NaFT との関係**：NaFT は独立した dMRV Core のままです。市場は NaFT のコードを実行時に読み込みません。オフラインのバンドル（`naft-market-evidence-bundle/1`）と、別経路の信頼ピン（`nftm-trusted-evidence-pins/1`）だけを受け取ります。

詳しくは [ARCHITECTURE](ARCHITECTURE.md) を参照してください。

## 2. 再利用した範囲

| 再利用元 | 方法 |
| --- | --- |
| 既存の `src/market.mjs` の `quoteSimulatedStableUnits` | 無変更で残し、`packages/pricing-engine` から再エクスポート。既存テスト 10 件は無変更で通過 |
| 既存の `src/naft-receipt-adapter.mjs` の `inspectNaftReceipt` | 無変更。BlueCarbon v1 レシートの検査として `evidence-gateway` から呼び出す。既存テスト 11 件は無変更で通過 |
| `src/cli.mjs`、`scripts/connect-naft.mjs`、`examples/*` | 無変更。`npm run demo` / `demo:connected` は互換 |
| NaFT の正規化 JSON の規則 | 同じ規則を `packages/shared/canonical.mjs` に実装（コードのコピーではない）。NaFT が生成した Envelope でハッシュの一致をテスト |
| NaFT Core の `compileEvidence` / `exportCompilerPackage` / `analyzeImpact` / `eiApplyChange` | NaFT 側の書き出しスクリプトの中でだけ使用。生成したフィクスチャは `fixtures/naft/` にあり、出所は [NOTICE](../NOTICE.md)（MIT ライセンスの全文と著作権表示を保持） |

市場リポジトリの現行のライセンス方針（LICENSE ファイルを置かない）は変えていません。

## 3. 新規・変更ファイル

### 変更（6ファイル）

- `README.md`：市場を中心とする説明に書き直し。既存のライセンス注意書きは残した
- `docs/ARCHITECTURE.md`、`docs/ROADMAP.md`、`docs/NAFT_READONLY_CONNECTION.md`
- `package.json`：0.81.0、scripts を追加。依存パッケージは0のまま
- `.gitignore`：`.nftm-data/` など

### 新規

| 場所 | 内容 |
| --- | --- |
| `packages/shared/` | canonical、errors、money（BigInt 固定小数点）、ids、schema |
| `packages/market-core/` | `market-service.mjs`（コマンド・状態・ビュー・不変条件）、`transaction.mjs`、`journal.mjs` |
| `packages/{audit,ledger,pricing,registry,matching,settlement,risk}-engine/` | 各エンジン |
| `packages/evidence-gateway/`、`packages/market-domain/` | Gateway、資産モデル |
| `adapters/naft-core/`、`adapters/bluecarbon/` | 証憑の入口 |
| `adapters/stablecoin/` | `simulated.mjs`、`testnet.mjs`（ゲートのみ）、`testnet-allowlist.json`（空） |
| `adapters/registry/`、`adapters/fx/` | 合成の登録簿、仮定値の為替 |
| `apps/market-api/` | `server.mjs`、`routes.mjs`、`sandbox-config.mjs`、`main.mjs` |
| `apps/market-web/` | `index.html`、`styles.css`、`app.js`、`favicon.svg` |
| `fixtures/naft/` | 合成バンドルと信頼ピン |
| `tests/` | unit 2、integration 3、security 1、e2e 1、helpers 2 |
| `scripts/` | `run-tests.mjs`、`write-openapi.mjs`、`bench/` 3ファイル |
| `docs/` | P81 の文書一式、`openapi.json`、`screenshots/` 8枚 |
| `reports/benchmarks/` | 生データ2件 |
| その他 | `contracts/README.md`（意図的に空）、`NOTICE.md`、`.github/workflows/ci.yml` |

新規のコードは約4,300行です（`.mjs`、`.cjs`、`.js`、`.html`、`.css`）。

## 4. API

全42経路です（品質確認で `GET /api/v1/risk/held-settlements` を追加）。

- 一覧：`GET /api/v1/openapi.json`、またはリポジトリ内の [openapi.json](openapi.json)
- 実装の経路表との一致：テストで確認
- 変更系の共通要件：`Idempotency-Key`、セッション、Origin の確認、本文スキーマの検証（未知のフィールドは拒否）、監査記録

| 区分 | 経路 |
| --- | --- |
| 公開（読み取り） | `GET /market/status`、`/market/assets`、`/market/assets/:id`、`/market/orderbook/:id`、`/market/trades`、`/openapi.json`、`/health`、`/sandbox/personas` |
| セッション | `POST /session/demo-login`（サンドボックスの利用者を選ぶだけで、本人確認ではない）、`POST /session/logout`、`GET /session/me` |
| 取引 | `POST /quotes`、`POST /orders`、`POST /orders/:id/cancel`、`GET /portfolio`、`GET /wallet/balance` |
| 決済・償却 | `POST /settlements/simulate`、`GET /settlements/:id`、`POST /settlements/:id/resolve`（RISK_OFFICER）、`POST /retirements/simulate` |
| 出品者 | `POST /assets`、`POST /assets/:id/reconfirm-rights`、`POST /evidence/import`、`GET /evidence/catalog`（SELLER） |
| 証憑 | `GET /evidence`、`GET /evidence/:id`（どちらも秘匿済みのビュー） |
| リスク | `GET /risk/alerts`、`POST /risk/alerts/:id/ack`、`GET /risk/reverifications`、`POST /risk/reverifications/:id/decision`（RISK_OFFICER）、`GET /audit/events` |
| 管理者（MARKET_ADMIN） | `/admin/feeds/fx`、`/admin/feeds/peg`、`/admin/feeds/fx/confirm-anomaly`、`/admin/funds/mint`、`/admin/market/halt`、`/admin/market/resume`、`/admin/settlement/failure-injection`、`/admin/naft/relay-event`、`GET /admin/invariants` |
| 内部（利用者のトークンは拒否） | `POST /internal/impact-events`（HMAC-SHA256 署名、5分の時刻窓、event_id の再送防止） |

すべての経路は `/api/v1` の下にあります。

## 5. 画面（日本語が主、英語の補助表示あり）

| # | 画面 | 主な内容 |
| --- | --- | --- |
| 1 | マーケット | 資産一覧、状態の各軸、停止理由、模擬の注意書き |
| 2 | 資産詳細 | 証憑の要約（秘匿済み）、証憑の履歴、権利の期限、約定履歴 |
| 3 | 取引 | 板、見積（手数料・JPY 推計・期限・信頼度・価格健全性）、注文、取消 |
| 4 | ポートフォリオ | 模擬残高と拘束、保有、注文、決済（再試行）、償却 |
| 5 | 出品管理 | NaFT パッケージを検証して取り込む、合成資産の登録、権利の再確認 |
| 6 | 証憑エクスプローラー | 秘匿済みのパッケージビュー、検査の結果 |
| 7 | リスク・監査 | 警告、再検証の依頼（再開・追加証憑・上場廃止）、NaFT イベントの中継、監査ログ、不変条件、緊急停止 |

375px 幅で横スクロールが出ないことを確認しました。画面写真は [DEMO_GUIDE](DEMO_GUIDE.md) にあります。

## 6. データモデル

### 識別子

種類ごとに分けています。混ぜて使うと検証で拒否します（[ids.mjs](../packages/shared/ids.mjs)）。

- research_claim_id、evidence_package_hash、methodology_key、project_id
- permanent_field_ref（`FLDREF-`。圃場IDを鍵付きハッシュにしたもので、生の値は公開しない）
- registry_id、registry_serial（`SYN-`）
- 市場の ID：`AST-`、`LST-`、`ORD-`、`TRD-`、`STL-`、`RET-`、`QTE-`、`RVR-`、`ALR-`

### 資産の状態の軸

軸は互いに独立しています。

| 軸 | 取りうる値 |
| --- | --- |
| certification | `NOT_CERTIFIED` のみ |
| registry_issuance | `MOCK_ISSUED` / `MOCK_CANCELLED` |
| legal_rights | 確認済み / 期限切れ / 係争中（期限付き） |
| retirement | ACTIVE / PARTIALLY_RETIRED / RETIRED |
| evidence | VERIFIED_CURRENT / WITH_ISSUES / STALE / REVOKED |
| market | LISTABLE / SUSPENDED / DELISTED |
| double_counting_risk | LOW_SYNTHETIC_UNIQUE / FLAGGED |

- **取引可否**：この全軸と、市場の停止・証憑の状態から毎回導出します。保存はしません。
- **研究推計の扱い**：資産の数量は出品者の宣言値です。研究推計は `NOT_COPIED` として資産に写しません。

### 台帳と状態

- **台帳**：複式簿記です。口座は available / reserved / clearing / fees / retired / 発行元（模擬資金・合成登録簿）。負残高になれるのは発行元の口座だけです。約定は決済ごとの CLEARING 口座を通す DvP で処理します。
- **市場の状態**：assets、orders、books（資産×通貨）、trades、settlements、retirements、quotes、evidence、pins、alerts、reverifications、sources（連番の状態）、events、idempotency、registry index、pricing。

## 7. セキュリティ対策

- **認証・認可**：
  - セッションは 32 バイトの乱数トークンです。メモリにだけ保持し、期限とログアウトに対応します。
  - RBAC のロールは5つです。
  - テナントは分離し、他人のリソースには 404 を返します（IDOR 対策）。
  - 内部イベントは、別の秘密鍵による署名がなければ拒否します。秘密鍵は 0600 のファイルに置き、利用者には公開しません。
- **入力**：
  - Content-Type を確認し、本文の上限は既定で 4 MiB です（`maxBodyBytes`）。
  - スキーマに無いフィールドは拒否します。`__proto__` などのプロトタイプ汚染も拒否します。
  - NaN・Infinity・浮動小数点の金額は拒否し、10進数の文字列だけを受け付けます。
  - 冪等キーは利用者ごとの範囲で、同じキーに別の内容を送ると拒否します。
- **ネットワークと画面**：
  - ループバックにだけ待ち受け、Host を確認します。
  - 変更系では Origin を確認します。
  - レート制限はトークンバケットです。単位は、ログイン中ならセッションごと、未ログインなら接続元 IP ごとです。
  - CSP は `default-src 'self'; script-src 'self'; frame-ancestors 'none'` などで、インラインスクリプトを置きません。
  - 画面では `innerHTML` を使いません。静的ファイルは許可リストで配信し、各種のセキュリティヘッダを付けます。
- **整合性**：
  - 監査ログとジャーナルはハッシュ連鎖です。
  - 単一書き手ロックをかけます。
  - 起動時に再生して結果を照合します。
  - 決済済みの約定と監査の履歴を、削除・書き換えする手段はありません。
- **秘匿**：公開ビューに出さないもの：
  - 農業従事者の生の情報
  - 圃場の座標
  - 研究推計の数値

詳しくは [SECURITY_MODEL](SECURITY_MODEL.md) と [THREAT_MODEL](THREAT_MODEL.md) を参照してください。

## 8. テスト

| | 結果 |
| --- | --- |
| `npm test`（node:test） | **86 passed / 0 failed**。既存21件 ＋ 新規65件（うち品質確認で追加した15件：権限境界、失効との競合、クラッシュ回復） |
| `npm run test:e2e`（headless Chromium、Playwright） | **16 steps passed / 0 failed** |
| GitHub Actions（PR #3、`bd95240`） | `test (20)`・`test (22)`・`test (24)`・`e2e`：すべて成功 |
| `npm run demo`、`demo:connected` | 成功 |
| NaFT 側（`bash tests/run.sh`） | 合計 4,478 assertions が通過。書き出しスクリプトのテスト 54 件を含む |

内訳と、テストで見つけて直した6件の不具合は [TEST_REPORT](TEST_REPORT.md) にあります。

## 9. ベンチマーク（実測、1回、合成データ、単一マシン）

| 測定 | 結果 |
| --- | --- |
| A. 資産・注文 1万件 | 登録 1.88 s（索引化前は 15.3 s）、約定＋模擬決済 p50 0.104 ms、取消 p50 0.063 ms |
| B. 方法論変更 1,000件 | 人の確認：選択的 500 件 / 全件 1,000 件。来歴のみの 500 件は後継の取り込みで自動再開 |
| C. 失効 → 新規約定の停止（HTTP） | p50 1.78 ms、p95 3.52 ms |
| D. 同時 5,000 リクエスト | 保存則・供給量・監査連鎖はすべて成立、負残高 0、3,505 req/s |

条件と限界は [BENCHMARK_REPORT](BENCHMARK_REPORT.md) を参照してください。B の「半分」は合成データの構成から来る値です。NaFT 側の `analyzeImpact` は、全件の再コンパイルより速くはありません。

## 10. 未解決の課題

- **CI**：PR #3 で実行し、Node 20/22/24 のテストと E2E が成功しました（`bd95240`）。初回の E2E の失敗は、待ち処理の時間依存が原因で、修正済みです（[コード監査](CODE_AUDIT_P81.md) #10）。
- **異常終了からの回復**：古いロックの引き継ぎ、途切れた最終行の隔離、追記失敗時の書き込み停止を実装しました。残るリスク（同時に引き継ぐ場合の競合、別ホストのロック、fsync 失敗後の OS の挙動）は、[コード監査](CODE_AUDIT_P81.md) の「残るリスク」にあります。
- **NaFT との連携**：オフラインのバンドルだけで、ライブ連携はありません。デモ用のピンはバンドルと同じ書き出しで作っているため、本番の「独立経路」を再現していません。
- **差分エンジン**：NaFT のノード単位の差分エンジン（Evidence Intelligence）は、市場のイベントにまだつながっていません。
- **テストネット**：許可リストは空です。発行主体の公式資料でネットワーク、コントラクト、decimals を確認していないためです。
- **単一プロセス**：単一プロセス・単一書き手で、水平スケールはしていません。ジャーナルにはスナップショットも圧縮もありません。
- **ログイン**：サンドボックスの利用者選択で、本人確認ではありません。
- **未検証の環境**：Firefox、Safari、実機のモバイル、スクリーンリーダー。コントラストとタップ領域は、Chromium での自動の測定だけです。

## 11. 本番化を妨げる事項（実装していないこと）

次のどれも、コードの変更や設定だけでは満たせません。

- 法務判断：資金決済法、金融商品取引法、犯罪収益移転防止法、環境価値の表示規制など。[LEGAL_AND_COMPLIANCE_BOUNDARIES](LEGAL_AND_COMPLIANCE_BOUNDARIES.md) を参照。
- 免許・登録、またはライセンスを持つ事業者との提携
- 正式な認証制度・登録簿との接続（現状は合成の登録簿だけ）
- 実際の本人確認（KYC）と制裁リストの照合
- カストディ、鍵の管理、実際の決済の照合
- 外部のセキュリティ審査
- 運用監視と障害時の手順
- NaFT のライセンスで定められた法的確認：交換可能なトークン、支払い、認証済みクレジットの取引を扱う前に必要

本番モードは `PRODUCTION_SETTLEMENT_NOT_IMPLEMENTED` で拒否します。これを有効にする経路はありません。

## 12. 次のフェーズへの提案

1. **P82**：生産者への収益分配と日本向け決済（模擬）。計画は [P82_PLAN](P82_PLAN.md) です。
2. **NaFT の差分エンジン**：NaFT の Evidence Intelligence の `eiApplyChange` の結果を、`METHODOLOGY_CHANGED` / `COEFFICIENT_CHANGED` の分類の入力にする。あわせて B を測り直す。
3. **信頼ピン**：信頼ピンを、NaFT の公開鍵署名、または別リポジトリでの配布に移す。
4. **ジャーナル**：スナップショットと圧縮、整合性を保ったままのバックアップ。
5. **テストネット**：別途の明示的な承認を得て、発行主体の公式資料で確認した値だけを許可リストに入れる。そのうえで、送信なしの `simulate` を実装する。
6. **品質**：アクセシビリティ審査と、複数ブラウザでの E2E。
