# Stablecoin Settlement Engine

実装：`packages/settlement-engine/settlement.mjs`、`packages/ledger-engine/ledger.mjs`、`adapters/stablecoin/{simulated.mjs, testnet.mjs, testnet-allowlist.json}`、`packages/pricing-engine/pricing.mjs`、`packages/shared/money.mjs`。

このプロジェクトはステーブルコインを発行しません。また、既存のステーブルコインを実際に動かすことも一切ありません。

## A. Simulated Settlement（既定・唯一の有効モード）

| 通貨 | 小数桁 | 種別 | 丸め | 表示 |
| --- | ---: | --- | --- | --- |
| SIM-USDC | 6 | 模擬・USD 連動の仮定 | 切り捨て | 「USDC ではない模擬単位」 |
| SIM-JPYC | 18 | 模擬・JPY 連動の仮定 | 切り捨て | 「JPYC ではない模擬単位」 |
| JPY | 0 | 表示専用 | 偶数丸め | — |
| USD | 2 | 表示専用 | 偶数丸め | — |

SIM-* の小数桁は、このシミュレーションで決めた値です。実在トークンの仕様を述べたものではありません。

### 台帳（複式記帳）

- **勘定**：`TENANT:<t>:AVAILABLE`、`TENANT:<t>:RESERVED`、`CLEARING:<STL-id>`、`MARKET:FEES`、`RETIRED:SIMULATED`、`SIM-ISSUER:<通貨>`、`REGISTRY-ISSUER:NFTM-SYNTHETIC-REGISTRY`。
- **仕訳**：すべての仕訳は、銘柄ごとに合計がゼロになります。
- **マイナス残高**：負の残高を持てるのは発行元の勘定（模擬資金の供給元と合成資産の発行元）だけです。したがって全勘定の合計は常にゼロで、参加者の残高は負になりません（`invariants()` で検査し、テストとベンチマークで確認）。

### 約定から決済までの流れ（DvP）

1. **約定**：買い手の拘束から「代金＋手数料」を、売り手の拘束から資産を、決済ごとの清算勘定へ移します。
2. **決済の試行（模擬アダプター）**：
   - 成功：清算勘定から、売り手へ「代金−手数料」、手数料勘定へ手数料、買い手へ資産を渡します。
   - 失敗：`FAILED_RETRYABLE` になり、資金と資産は清算勘定に残ります。
     - 失敗は `SET_SETTLEMENT_FAILURE` で注入できます。
     - 再試行は `POST /api/v1/settlements/simulate` で行います。
     - `SETTLED` になった決済は再試行できないため、二重決済は起きません。
3. **資産停止中**：その資産の決済は `ON_HOLD` になります。リスク管理者が次のどちらかを選びます。
   - `RELEASE`：再開後に決済を進める。
   - `UNWIND`：両方の受け渡しを戻す。
4. **冪等性**：同じ Idempotency-Key の再送には同じ結果を返し、決済をもう一度行うことはありません。

### 手数料と丸め

- **約定代金**：価格（決済通貨の最小単位）×数量÷10^数量桁を切り捨てます。
- **手数料**：bps で、累積の約定代金に対して切り上げで計算します。
- **部分約定での手数料**：約定のたびに「累積の手数料−既に徴収した額」を徴収します。
  - 手数料の合計は、全量の手数料を1回だけ切り上げた額と一致します。
  - 買い手の拘束（指値での上限額）が不足することはありません（テストで確認）。

## B. Testnet Settlement（設計とゲートのみ・無効）

`adapters/stablecoin/testnet.mjs` は、将来テストネットに接続するときに必ず通るゲートだけを実装し、テストしています。

1. **承認**：承認オブジェクトはコードで渡します（`scope: 'TESTNET_ONLY'`、承認者、チェーンID、日時）。環境変数は読みません。
2. **許可リスト**：トークンの許可リストに、チェーンID・コントラクトアドレス・小数桁・発行主体・**公式資料のURLと確認日**が必要です。
3. **チェーンIDの一致**：ウォレット、許可リスト、承認のチェーンIDがすべて一致する必要があります。
4. **送金指示（Transfer Intent）**：人が確認するための説明として作るだけで、署名も送信もしません。
5. **未実装**：Transaction Simulation、Tracking、Confirmation、Reconciliation、チェーン再編成への対応は `NOT_IMPLEMENTED` を返します。このリポジトリには RPC クライアントも署名コードもありません。

**同梱の許可リストは空です。** この作業では、USDC・JPYC などの発行主体の最新公式資料から、ネットワークとコントラクトを確認していません。そのため、すべてのトークンが `UNAVAILABLE`（`ALLOWLIST_EMPTY_NO_VERIFIED_OFFICIAL_SOURCE`）になります。また、市場がテストネットのアダプターで決済しようとすると `ONLY_SIMULATED_SETTLEMENT_IS_ENABLED` で拒否されます。実際のテストネット送信は、別途明示の承認を得た場合に限ります。

## C. Production Settlement（実装しない）

本番決済は実装していません。`createSettlementAdapter('PRODUCTION')` は `PRODUCTION_SETTLEMENT_NOT_IMPLEMENTED` を返し、これを切り替える環境変数も存在しません。次のことは行いません。

- Mainnet への送信
- カストディ
- 本物のステーブルコインの移転・交換
- 金融商品の提供
- クレジットの取引

テストでは `NFTM_SETTLEMENT_MODE=PRODUCTION`、`NODE_ENV=production` などを設定しても模擬決済のままであることを確認しています。

## 価格情報の健全性と決済停止

次のどれかを検知すると、その通貨の新規注文と決済を止めます（`PRICING_HALTED`）。

- ペッグまたは為替の仮定値がない、または期限切れ
- ペッグ乖離が 50 bps を超える
- 為替が前回値から 20% 超変動し、管理者がまだ確認していない（異常値）

為替とペッグの値の出所は `USER_ASSUMPTION_NOT_MARKET_DATA` だけです。外部の価格フィードやオラクルは接続していません。架空の流動性・取引高・価格上昇・収益率は表示しません。チャートは、このサンドボックスで実際に成立した約定だけを描画します。
