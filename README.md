# NaFT Market — Natural Fungible Token Market

**Evidence-backed Environmental Asset Market with Stablecoin Settlement（研究用サンドボックス）**

一次産業・自然資本の環境価値を、科学的根拠・証憑・方法論・権利状態・価格・取引・決済・償却の履歴とともに扱う市場インフラの研究試作です。

> **Make the market the product. Make dMRV the trust infrastructure. Make stablecoins the settlement rail.**
> 市場をプロダクトとし、dMRV を信頼の基盤とし、ステーブルコインを決済基盤とする。

> **開発状況：研究用サンドボックス。** 取引されるのは独立に生成した**合成資産**のみです。決済は内部台帳上の**模擬単位（SIM-USDC / SIM-JPYC）**のみです。本番決済のコード経路は存在しません。
>
> 次のものは一切扱いません：
> - 実際のカーボンクレジット
> - 法的権利
> - 本物のステーブルコイン
> - ブロックチェーン取引
> - 金融商品
> - 実際の市場取引

## 二層構造

| 層 | 役割 | 実装 |
| --- | --- | --- |
| **NaFT Market**（本リポジトリ） | 顧客が操作する市場・取引・決済プロダクト | `apps/`・`packages/`・`adapters/` |
| **NaFT dMRV Core**（[Takzin1/NaFT](https://github.com/Takzin1/NaFT)） | 環境価値の根拠・来歴・再検証の基盤 | 別リポジトリ。市場は **Evidence Gateway** を通して公開出力だけを検証して使う |

dMRV は主画面にしていません。市場の信頼性の源泉として、次の役割に配置しています。

- 証憑パッケージの検証
- 資産と証憑の結び付け
- 変更イベントによる取引停止と再検証
- 証憑エクスプローラー

## できること（実装・テスト済み）

1. **証憑の取り込みと検証**：NaFT Core の Compiler Package Envelope と BlueCarbon Bridge v1 レシートを取り込み、次の点を検査します。
   - スキーマと SHA-256（正規化JSON）
   - 独立経路で固定した期待ハッシュとソースコミット
   - 方法論の版
   - 証憑マニフェスト
   - 来歴グラフ
   - 人の判断の結び付き
   - 後継パッケージの系譜
2. **合成資産の登録**
   - 識別子と状態軸を分離して管理します。
   - 研究推計値は市場数量に使いません。
   - 1つの研究Claimに有効な資産は1つだけです（二重計上の防止）。
3. **永続的な市場エンジン**
   - 指値注文と資産ごとのオーダーブック（価格優先・時間優先）
   - 部分約定（分割可能なロットのみ）と取消
   - 自己取引防止、残高と資産の拘束、緊急市場停止
4. **模擬ステーブルコイン決済**
   - 複式記帳の内部台帳と、DvP（資産と代金の同時受け渡し）の清算勘定
   - 手数料、決済失敗と再試行、冪等性、保留と巻き戻し
   - テストネット用アダプターは安全ゲートのみです。許可リストが空のため利用不可になります。
5. **価格と評価**
   - BigInt による固定小数点演算（JPY・USD・SIM-USDC・SIM-JPYC）
   - 為替とペッグは期限・信頼度付きの仮定値です。
   - 期限切れ・異常値・ペッグ乖離を検知すると、新規決済を停止します。
6. **証憑連動のリスクエンジン**
   - NaFT の影響解析（Claimごとの「検証内容の変更／来歴のみの変更」）と来歴グラフで、影響資産を絞り込みます。
   - 影響資産だけを停止し、その未約定注文の取消と決済の保留を行います。
   - 決済済みの約定は変更せず、リスク通知を付けます。
   - 再検証依頼を作り、人の判断で再開します。
   - イベントの重複・欠落・順序逆転、影響範囲が不明な場合は安全側に倒します。
7. **HTTP API と OpenAPI**（[docs/openapi.json](docs/openapi.json)）
   - RBAC、テナント分離、Idempotency-Key、同一オリジン検査、レート制限、CSP
   - 内部イベントは HMAC 署名付き、ループバック限定です。
8. **Web UI**：日本語優先で、すべて実際の API に接続しています。
   - マーケット概要、取引、資産詳細、出品管理
   - ポートフォリオ、証憑エクスプローラー、リスク・監査コンソール
9. **監査**
   - 全コマンドをハッシュ連鎖の監査ログに記録します。
   - fsync 付きの追記型ジャーナルに記録し、起動時に決定論的に再生して照合します。

## クイックスタート

Node.js 20 以上。依存パッケージはなく、`npm install` も API キーも不要です。

```sh
npm test                 # 全テスト 86件（既存21件、競合・クラッシュ回復・権限境界を含む）
npm start                # http://127.0.0.1:8790/ （.nftm-data/ にジャーナルを保存）
npm run start:memory     # メモリのみで起動
npm run test:e2e         # 実ブラウザE2E（Playwright と Chromium が必要。未導入なら SKIPPED）
npm run bench            # ベンチマーク A〜D（B は隣に NaFT のチェックアウトが必要）
npm run bench:repeat     # A〜D を新しいプロセスで5回実行し、中央値・範囲・条件を記録
npm run demo             # 旧CLIデモ（互換）
npm run demo:connected   # 旧 NaFT BlueCarbon 連携デモ（互換）
```

画面操作は [デモガイド](docs/DEMO_GUIDE.md) を参照してください。

## ドキュメント

| 文書 | 内容 |
| --- | --- |
| [P81 リポジトリ監査](docs/P81_REPOSITORY_AUDIT.md) | 改造前のコード・契約・ベースライン |
| [P81 実装報告](docs/P81_IMPLEMENTATION_REPORT.md) | 変更概要、ファイル、API、画面、データモデル、未解決事項 |
| [アーキテクチャ](docs/ARCHITECTURE.md) | 層構造と境界 |
| [市場エンジン](docs/MARKET_ENGINE.md) / [決済](docs/STABLECOIN_SETTLEMENT.md) / [Evidence Gateway](docs/EVIDENCE_GATEWAY.md) / [リスクエンジン](docs/RISK_ENGINE.md) | 各エンジンの仕様 |
| [セキュリティモデル](docs/SECURITY_MODEL.md) / [脅威モデル](docs/THREAT_MODEL.md) | 対策と残存リスク |
| [法務・コンプライアンス境界](docs/LEGAL_AND_COMPLIANCE_BOUNDARIES.md) | 実取引に必要な条件（未対応事項） |
| [テスト報告](docs/TEST_REPORT.md) / [ベンチマーク報告](docs/BENCHMARK_REPORT.md) | 実行結果と実測値（複数回実行を含む） |
| [P81 コード監査](docs/CODE_AUDIT_P81.md) | 状態変更・台帳・DvP・冪等性・ジャーナルの監査、指摘と修正、不変条件 |
| [P82 開発計画](docs/P82_PLAN.md) | 生産者への収益分配と日本向け決済（計画のみ・未実装） |
| [ロードマップ](docs/ROADMAP.md) / [NaFT 読み取り専用接続](docs/NAFT_READONLY_CONNECTION.md) | 今後と接続手順 |

## NaFT との関係・対応表

| NaFT 側 | 市場側での扱い |
| --- | --- |
| Compiler Package Envelope（`compileEvidence` / `exportCompilerPackage` / `exportCompilerRun`） | `packages/evidence-gateway` が独立に実装した検査で検証して取り込む。NaFT のコードは複製しない |
| 影響解析（`analyzeImpact`、Evidence Intelligence エンジンの `eiApplyChange`） | NaFT の `scripts/export-market-evidence.mjs` が解析結果を書き出し、市場のリスクエンジンが Claim 単位の分類を使う |
| 来歴グラフ（`buildProvenanceGraph` / `traceDependents`） | パッケージに公開された来歴グラフを、証憑からパッケージへの到達判定にだけ使う |
| BlueCarbon Bridge v1（`naft-edition-bridge-receipt/1`） | 既存の `src/naft-receipt-adapter.mjs` をそのまま使う（互換） |
| 研究推計値、`calculation.result = null` | 市場の数量・価格には使わない。資産は独立に宣言した合成ロット |

関連する研究版：

- [NaFT_BlueCarbon_MRV_Edition](https://github.com/Takzin1/NaFT_BlueCarbon_MRV_Edition)
- [NaFT-IEEE_Climate_Hackathon_Edition](https://github.com/Takzin1/NaFT-IEEE_Climate_Hackathon_Edition)

## 互換性

既存の次のモジュールと CLI は、互換レイヤーとして変更していません。既存の21テストもそのまま通過します。

- `src/market.mjs`（`quoteSimulatedStableUnits`、`runMarketScenario`）
- `src/naft-receipt-adapter.mjs`（`inspectNaftReceipt`、`connectNaftToMockMarket`）
- `src/cli.mjs`
- `scripts/connect-naft.mjs`

## Licensing and contribution notice

**No LICENSE file is provided intentionally.** Public visibility on GitHub does **not** mean open-source licensing. No general permission to copy, redistribute, modify or sell NFTM source code is granted by this repository. GitHub's Terms of Service still govern platform features such as viewing and forking.

NaFT upstream is separately licensed (MIT). `fixtures/naft/` contains synthetic files generated by NaFT Core; the NaFT MIT notice is preserved in [NOTICE.md](NOTICE.md). No NaFT source code is vendored.

Third-party data and methodology rights require separate checks.

This repository is a research prototype, not legal, investment or environmental certification advice.
