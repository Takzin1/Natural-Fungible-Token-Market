# Evidence Gateway

実装：`packages/evidence-gateway/gateway.mjs`、`adapters/naft-core/evidence-bundle.mjs`、`adapters/bluecarbon/receipt-adapter.mjs`。

市場と NaFT dMRV Core の境界はこの Gateway だけです。NaFT の compiler・影響解析・依存解析は**再実装していません**。それらの結果はデータとして受け取り、内部整合性と独立に固定したハッシュで検査します。

## 取り込める形式

| 形式 | 由来 | 検査 |
| --- | --- | --- |
| Compiler Package Envelope `{package_hash, document}` | NaFT `compileEvidence` → `exportCompilerPackage` / `exportCompilerRun` | 下表 |
| `naft-edition-bridge-receipt/1`（BlueCarbon Bridge v1） | NaFT `scripts/bridge-bluecarbon.mjs` | 既存の `inspectNaftReceipt` を変更せずに使う |
| `naft-market-evidence-bundle/1` | NaFT `scripts/export-market-evidence.mjs`（P81 で追加） | ソースコミットと、作業ツリーが未変更であること。境界の値（認証なし・結果 null・発行 0） |

## Compiler Envelope の検査項目

| 検査 | 内容 |
| --- | --- |
| `SHA256_CANONICAL_DOCUMENT` | `package_hash` が、document の正規化JSON（キー整列・NaN/Infinity を拒否）の SHA-256 と一致する |
| `PINNED_THROUGH_INDEPENDENT_PATH` | ハッシュが、取り込むファイルとは別の経路（管理者のピン登録）で固定されている |
| `SOURCE_REPOSITORY_PINNED` / `SOURCE_COMMIT_PINNED` | `Takzin1/NaFT` と40桁のコミットがピンと一致する |
| `SCHEMA` / `RESEARCH_BOUNDARY` | `naft-evidence-compiler-package-1`、`formal_certification: false`、`calculation.result: null`、状態が `DRAFT` か `ATTESTED_RESEARCH_PACKAGE` |
| `METHODOLOGY_VERSION_BINDING` | `methodology_id@version` がピンと一致し、`pack_hash` の形式が正しい |
| `CLAIM_BINDING` / `INPUT_FINGERPRINT` | `claim_id` がピンと一致し、活動IDとも一致する |
| `PROVENANCE_GRAPH` | `provenance_graph_reference` がグラフの SHA-256 と一致する。スキーマと辺の向きが正しく、ぶら下がる辺がなく、`package:<claim>` ノードがある |
| `EVIDENCE_MANIFEST_HASHES` | 各マニフェストのハッシュが一致し、ID が一意で、グラフに証憑ノードがある |
| `HUMAN_DECISION_BINDINGS` | 判断ハッシュの結び付き（Claim・入力の指紋・Pack ハッシュ）が一致し、判断値が4種のいずれか。**判断した人物の身元は検証できない**ため `reviewer_identity_verified: false` と記録する |
| `EVALUATION_SHAPE` | 評価状態、不足証憑、未解決事項の形式 |

導出する値：

- **適格性**（`eligible`）：評価が `AUTO_REEVALUATED` で、かつ未解決事項がないこと。
- **後継**（`supersedes`）：グラフの `supersedes` 辺から求める。
- **圃場参照**：圃場IDは鍵付きの擬似化参照（`FLDREF-…`）にだけ変換し、生のIDは保存しない。

## 系譜（旧版と後継）

- 後継パッケージは、前の版が取り込み済みで、同じ Claim を指し、まだ他の後継を持たない場合だけ受け付けます。
- 受け付けると、前の版は `SUPERSEDED` になります。失効した版は `REVOKED` のままです。
- 系譜の起点（`lineage_root`）で二重計上を判定するため、版を変えても同じ Claim から2つ目の資産は作れません。

## 依存関係の追跡

`graphReaches(record, 'evidence:<id>')` は、パッケージに**公開された**来歴グラフを辿り、証憑からパッケージノードへ到達できるかを判定します。グラフを持たない形式（レシート）では `null` を返し、リスクエンジンは影響ありとして扱います（安全側）。

## 公開ビュー（`redactedView`）

公開ビューには、農業者のID、プログラムID、圃場の生ID、面積、正規化された観測データを含めません。グラフの `field:` ノードは擬似化して表示します。テストでは `FARMER-DEMO`・`FIELD-NFTM`・`area_ha`・`normalized_data` が出力に現れないことを確認しています。

## 境界

ハッシュの一致は「ピンと同じバイト列である」ことだけを示します。次のことは証明しません。

- 観測の真正性
- 科学的妥当性
- 権利の保有
- 認証や発行

本リポジトリのデモでは、ピンファイルも同じ書き出し処理で作っています。これは仕組みの実証であり、独立した信頼経路の代わりにはなりません（[脅威モデル](THREAT_MODEL.md)）。

## 接続方式

- 現在：オフラインのファイル受け渡し（バンドルとピン）。
- 市場内の内部イベント経路：HMAC 署名付き・ループバック限定の HTTP（`POST /api/v1/internal/impact-events`）。
- 未実装：別ホスト間の相互認証（mTLS など）と、NaFT のライブサービスとの同期（[ロードマップ](ROADMAP.md)）。
