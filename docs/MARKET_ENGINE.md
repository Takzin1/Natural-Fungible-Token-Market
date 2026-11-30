# Market Engine

実装：`packages/market-core/market-service.mjs`（コマンド実行とトランザクション）、`packages/matching-engine/order-book.mjs`（注文板と約定計画）、`packages/registry-engine/registry.mjs`、`packages/market-domain/asset-model.mjs`。

## 識別子（混同しない）

`packages/shared/ids.mjs` に定義しています。

| 識別子 | 形式 | 意味 |
| --- | --- | --- |
| Research Claim ID | NaFT が付ける文字列 | 研究上の評価単位。取引単位ではない |
| Evidence Package Hash | 64桁16進 | 証憑パッケージのある版の SHA-256 |
| Methodology ID / Version | `id@version` | 完全一致の版 |
| Project ID | `PRJ-…` | 合成プロジェクト |
| Permanent Field ID | `FLDREF-` + 16桁 | 圃場IDの鍵付き擬似化参照。生のIDと座標は保持しない |
| Registry ID / Serial | `NFTM-SYNTHETIC-REGISTRY` / `SYN-…` | 合成レジストリだけ |
| Asset / Listing / Order / Trade / Settlement / Retirement ID | `AST-` / `LST-` / `ORD-` / `TRD-` / `STL-` / `RET-` + 6桁以上 | 市場内の識別子 |
| Quote / Re-verification / Alert ID | `QTE-` / `RVR-` / `ALR-` | 見積・再検証依頼・アラート |

## 資産の状態軸（独立）

- **研究推計**：`NOT_COPIED`。市場数量に使わない。
- **認証**：`NOT_CERTIFIED` のみ。
- **登録簿上の発行**：`MOCK_ISSUED` / `MOCK_CANCELLED`。
- **権利**：`MOCK_RIGHTS_CONFIRMED`（期限付き）/ `RIGHTS_EXPIRED` / `RIGHTS_DISPUTED`。
- **償却**：`ACTIVE` / `PARTIALLY_RETIRED` / `RETIRED`。
- **市場**：`LISTABLE` / `SUSPENDED` / `DELISTED`。
- **二重計上リスク**：`LOW_SYNTHETIC_UNIQUE` / `FLAGGED`。
- **証憑**：パッケージの状態（`CURRENT` / `STALE` / `REVOKED` / `SUPERSEDED`）と適格性。

取引可能性は、上の各軸・市場停止・証憑ソースの無通信から `tradability()` で導出します。取引可能性をフラグとして保存することはありません。

## 注文と約定

- **注文**：指値のみです。売り注文を出すと出品ID（`LST-`）が付きます。
- **注文板**：資産×決済通貨ごとに1つ持ちます。方法論・地域・ビンテージ・権利条件が異なるロットを、同じ銘柄にまとめることはありません。
- **優先順位**：価格優先・時間優先です。約定価格は板で待機している側の価格です。
- **部分約定**：`divisible: true` で登録したロットだけが部分約定できます。分割不可のロットは、全数量どうしの注文だけが約定します（数量が合わない注文は優先順位を保ったまま飛ばします）。
- **自己取引防止**：同じテナントどうしでは約定させず、後から来た注文の残数量を取り消します（cancel newest）。
- **拘束**：
  - 売り注文：資産数量を `RESERVED` へ移します。これにより二重売却を防ぎます。
  - 買い注文：指値での代金と手数料の上限を拘束します。
  - 約定または取消のとき、未使用分を戻します。
- **取消**：自テナントの注文だけを取り消せます。他テナントの注文には `ORDER_NOT_FOUND` を返し、存在も明かしません（IDOR 対策）。
- **市場停止**：`HALT_MARKET` で新規注文と決済を止めます。
- **資産停止**：リスクエンジンが資産を停止すると、その資産の未約定注文を取り消し、拘束を解放します。

## トランザクション境界

`MarketService.execute(actor, {type, payload, idempotency_key})` は次を順に行います。

1. 主体（actor）を検証する。
2. 冪等キーを検査する。同じキーで同じ要求なら保存済みの結果を返し、異なる要求なら 409 を返す。
3. ペイロードを複製する。呼び出し側が後から書き換えても影響しない。
4. 権限を検査する。
5. スキーマで検証する。
6. ハンドラを実行する（台帳・注文・注文板・決済・リスクの更新）。
7. 監査ログに追記する。
8. 冪等キーの記録を保存する。
9. ジャーナルに追記する（fsync）。

いずれかで失敗すると、取り消しログで状態をすべて元に戻します。拒否されたコマンドは「拒否」として監査ログとジャーナルに残します。

## 対策した競合・不正

- **二重売却**：資産を拘束し、ハンドラは同期的に1つずつ実行されるため起きません。
- **二重決済**：決済の状態遷移を検査し、`SETTLED` からの再試行は拒否します。
- **重複リクエストとリプレイ**：冪等キーで防ぎます。内部イベントは event_id と連番で防ぎます。
- **残高不足**：台帳の負残高禁止で防ぎます。
- **自己取引**：STP で防ぎます。
- **プロセス間の競合**：単一書き手ロックで防ぎます。

## 制約

- 成行注文、IOC/FOK、オークション、マーケットメイク、銘柄の集約はありません。
- 単一プロセス・単一書き手です。水平スケールはしません。
- 注文板は配列です。深さ n の取消は O(n) です（[ベンチマーク A](BENCHMARK_REPORT.md) を参照）。
