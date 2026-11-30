# Stablecoin Settlement Engine

| 項目 | 内容 |
| --- | --- |
| 読み手 | 決済と台帳の扱いを確認するエンジニア、金融機関の担当者 |
| 目的 | 模擬決済の単位、台帳の口座、約定から決済までの流れ、テストネットと本番を扱わない仕組みを説明する |
| 参照するコード | `packages/settlement-engine/settlement.mjs`、`packages/ledger-engine/ledger.mjs`、`adapters/stablecoin/simulated.mjs`、`adapters/stablecoin/testnet.mjs`、`adapters/stablecoin/testnet-allowlist.json`、`packages/pricing-engine/pricing.mjs`、`packages/shared/money.mjs` |
| 検証の範囲 | `tests/unit/foundations.test.mjs`、`tests/unit/engines.test.mjs`、`tests/integration/market-service.test.mjs`、`tests/integration/revocation-races.test.mjs`、ベンチマーク A と D |

このプロジェクトはステーブルコインを発行しません。既存のステーブルコインを実際に動かすこともありません。

## A. Simulated Settlement（既定で、唯一有効な方式）

| 単位 | 小数の桁数 | 種類 | 丸め | 画面での表示 |
| --- | ---: | --- | --- | --- |
| SIM-USDC | 6 | 模擬。USD と連動すると仮定 | 切り捨て | 「USDC ではない模擬単位」 |
| SIM-JPYC | 18 | 模擬。JPY と連動すると仮定 | 切り捨て | 「JPYC ではない模擬単位」 |
| JPY | 0 | 表示だけ | 偶数丸め | — |
| USD | 2 | 表示だけ | 偶数丸め | — |

SIM-USDC と SIM-JPYC の小数の桁数は、このシミュレーションで決めた値です。実在するトークンの仕様ではありません。

### 台帳（複式記帳）

| 口座 | 用途 |
| --- | --- |
| `TENANT:<t>:AVAILABLE` | テナントが使える模擬単位と資産 |
| `TENANT:<t>:RESERVED` | 注文のために拘束した分 |
| `CLEARING:<STL-id>` | 決済ごとの清算口座。約定から決済までの代金と資産を置く |
| `MARKET:FEES` | 手数料 |
| `RETIRED:SIMULATED` | 模擬の償却 |
| `SIM-ISSUER:<単位>` | 模擬の資金の発行元 |
| `REGISTRY-ISSUER:NFTM-SYNTHETIC-REGISTRY` | 合成資産の発行元 |

すべての仕訳は、銘柄ごとに合計がゼロになります。負の残高を持てるのは2つの発行元の口座だけなので、全口座の合計は常にゼロで、参加者の残高は負になりません。`invariants()` はこのほかに、拘束が未約定の注文と一致すること、清算口座が未完了の決済と一致すること、手数料と償却の残高が記録と一致することも確かめます。

### 約定から決済まで（DvP）

1. 約定のときに、買い手の拘束から「代金＋手数料」を、売り手の拘束から資産を、決済ごとの清算口座へ移します。
2. 続けて模擬のアダプターで決済を試みます。
   - 成功すると、清算口座から売り手へ「代金−手数料」を、手数料の口座へ手数料を、買い手へ資産を渡します（`SETTLED`）。
   - 模擬の障害、市場の停止、価格情報の停止のときは `FAILED_RETRYABLE` になり、代金と資産は清算口座に残ります。障害は `SET_SETTLEMENT_FAILURE` で注入でき、再試行は `POST /api/v1/settlements/simulate` で行います。
   - 受け渡しの直前には資産の条件（証憑、権利の確認、登録簿、リスク）を確かめ直します。満たさなければ `ON_HOLD` にし、`SETTLEMENT_HELD` のアラートを出します。
3. 資産が停止されると、その資産の未完了の決済は `ON_HOLD` になります。リスク管理者が理由を記録して、次のどちらかを選びます。
   - `RELEASE`：保留を解除して決済を進める。資産が取引可能に戻っていなければ選べず、解除しても資産の条件を満たさなければ再び保留になる。
   - `UNWIND`：代金を買い手へ、資産を売り手へ返す（`UNWOUND`）。約定の記録はそのまま残る。
4. `SETTLED` の決済は再試行できないので、二重決済は起きません。同じ Idempotency-Key で再送された要求には同じ結果を返し、決済をもう一度は行いません。

### 手数料と丸め

- 約定代金は価格（決済単位の最小単位）×数量÷10^数量の桁数を切り捨てます。
- 手数料は bps で指定し、累積の約定代金に対して切り上げで計算します。
- 部分約定では約定のたびに「累積の手数料−既に徴収した額」を徴収します。手数料の合計は、全量の手数料を1回だけ切り上げた額と一致し、買い手の拘束（指値での上限額）が足りなくなることはありません（テストで確認）。

## B. Testnet Settlement（設計と確認の仕組みだけ。無効）

`adapters/stablecoin/testnet.mjs` は、将来テストネットにつなぐときに必ず通る確認だけを実装し、テストしています。

1. 承認：承認のオブジェクトはコードで渡します（`scope: 'TESTNET_ONLY'`、承認者、チェーン ID、日時）。環境変数は読みません。
2. 許可リスト：トークンごとに、チェーン ID、コントラクトのアドレス、小数の桁数、発行主体、公式資料の URL と確認日が必要です。
3. チェーン ID の一致：ウォレット、許可リスト、承認のチェーン ID がすべて同じでなければなりません。
4. 送金の指示（Transfer Intent）：人が確認するための説明を作るだけで、署名も送信もしません。
5. 未実装：トランザクションの事前検証、追跡、確定の確認、照合、チェーンの再編成への対応は `NOT_IMPLEMENTED` を返します。このリポジトリには RPC のクライアントも署名のコードもありません。

同梱の許可リストは空です。この作業では、USDC や JPYC などの発行主体の最新の公式資料で、ネットワークとコントラクトを確かめていません。そのため、すべてのトークンが `UNAVAILABLE`（`ALLOWLIST_EMPTY_NO_VERIFIED_OFFICIAL_SOURCE`）になります。市場がテストネットのアダプターで決済しようとすると、`ONLY_SIMULATED_SETTLEMENT_IS_ENABLED` で拒否します。実際のテストネットへの送信は、別に明示の承認を得た場合に限ります。

## C. Production Settlement（実装しない）

本番の決済は実装していません。`createSettlementAdapter('PRODUCTION')` は `PRODUCTION_SETTLEMENT_NOT_IMPLEMENTED` を返し、これを切り替える環境変数もありません。次のことは行いません。

- Mainnet への送信
- カストディ
- 本物のステーブルコインの移転や交換
- 金融商品の提供
- クレジットの取引

`NFTM_SETTLEMENT_MODE=PRODUCTION` や `NODE_ENV=production` を設定しても模擬決済のままであることを、テストで確かめています。

## 価格情報による停止

次のどれかを検知すると、その単位での新しい注文と決済を止めます（`PRICING_HALTED`）。

- ペッグか為替の仮定値がない、または期限が切れている
- ペッグの乖離が 50 bps を超える
- 為替が前回の値から20%を超えて動き、管理者がまだ確認していない

為替とペッグの値の出所は `USER_ASSUMPTION_NOT_MARKET_DATA` だけで、外部の価格情報やオラクルにはつないでいません。実在しない流動性、取引高、価格の上昇、収益率は表示しません。価格の推移の図にはこのサンドボックスで実際に成立した約定だけを描きます。
