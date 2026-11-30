# Evidence-aware Market Risk Engine

実装：`packages/risk-engine/risk.mjs`（純粋関数：イベント検証、連番判定、影響範囲の解決）、`MarketService.ingestImpactEvent` / `decideReverification` / `progressAllReverifications`。

## イベント

次の型を扱います。

- `METHODOLOGY_CHANGED`
- `EVIDENCE_UPDATED`
- `EVIDENCE_REVOKED`
- `FIELD_IDENTITY_CHANGED`
- `ACTIVITY_CHANGED`
- `PARAMETER_CHANGED`
- `HUMAN_ATTESTATION_STALE`
- `PACKAGE_SUPERSEDED`
- `REGISTRY_STATUS_CHANGED`
- `OWNERSHIP_VERIFICATION_EXPIRED`

イベント本体は次のフィールドを持ちます。

| フィールド | 内容 |
| --- | --- |
| `event_id` | イベントの識別子 |
| `source` | 送信元 |
| `sequence` | 送信元ごとの連番 |
| `type` | 上記の型 |
| `reason` | 理由 |
| `subject` | 対象（`claim_ids` / `package_hashes` / `evidence_ids` / `methodology_key` / `asset_ids` / `registry_serials` / `new_registry_status`） |
| `analysis` | NaFT の解析結果。Claim ごとの `classification`、前の版、後継、変更後の状態、対象方法論 |

## 処理の流れ

1. **検証**：HMAC 署名を検証します（±5分）。HTTP ではループバック限定で、利用者トークンは拒否します。続いてスキーマを検証します。
2. **重複と連番の判定**：
   - 同じ `event_id`：一度だけ適用します（`DUPLICATE_EVENT_IGNORED`）。
   - 処理済みの連番を別の event_id で送ってきた場合：`EVENT_SEQUENCE_CONFLICT` で拒否します。
   - 連番の飛び：欠落とみなし、安全側で停止します。
   - 遅れて届いた欠落分：処理したうえで欠落を解消します。
3. **関連Claim・パッケージ・資産の特定**：
   - `analysis` がある場合：Claim ごとの分類（`SEMANTIC_CHANGE` / `PROVENANCE_ONLY` / `UNAFFECTED`）と、前の版のハッシュで資産を特定します。系譜をたどって照合します。
   - `analysis` がない場合：
     - `claim_ids` で指定 → 検証内容の変更として扱います。
     - `evidence_ids` で指定 → 各パッケージの来歴グラフで到達判定します。グラフがなければ影響ありとして扱います。
     - `methodology_key` で指定 → 該当する全パッケージを検証内容の変更として扱います。
   - 資産単位のイベント（登録簿・権利）は、`asset_ids` か `registry_serials` が必要です。
4. **安全側の停止**：
   - 対象：連番の欠落（`EVENT_SEQUENCE_GAP`）、または範囲が不明（`UNKNOWN_IMPACT_SCOPE`）のとき。
   - 処理：その送信元に依存するすべての資産を停止します。他の送信元（例：BlueCarbon レシートに基づく資産）は停止しません。
5. **資産ごとの処理**：
   - 資産を `SUSPENDED` にし、理由を記録します。
   - 未約定の注文を取り消し、拘束を解放します。
   - 決済待ち・失敗中の決済を `ON_HOLD` にします。
   - 決済済みの約定は変更せず、`SETTLED_TRADE_RISK_NOTICE` を付けます。
   - パッケージを `STALE` / `REVOKED` にします。
   - 再検証依頼（`RVR-`）を作ります。
6. **再開の前提条件**：再検証依頼ごとに次の条件を記録し、判断のたびに評価します。

| 前提条件 | 内容 |
| --- | --- |
| `SUCCESSOR_PACKAGE_LINKABLE` | 系譜上の最新の後継が `CURRENT`。期待される後継のハッシュがあれば一致し、対象の方法論とも一致する |
| `ASSET_EVIDENCE_ELIGIBLE` | 付け替える後継（または現在のパッケージ）が適格 |
| `RIGHTS_RECONFIRMED` | 模擬の権利確認が有効期限内 |
| `REGISTRY_ISSUED` | 合成レジストリでの状態が `MOCK_ISSUED` |
| `SOURCE_SEQUENCE_CONTIGUOUS` | 送信元のイベント欠落が解消している |

7. **人の判断**：リスク管理者が `RESUME` / `REQUEST_MORE_EVIDENCE` / `DELIST` を選び、20文字以上の理由を付けます。
   - `RESUME`：前提条件がすべて満たされている場合だけ可能です。
   - 来歴のみの変更（`PROVENANCE_ONLY`、自動再開が可能な型）：前提条件が満たされた時点で自動的に再確認し（`AUTO_ELIGIBILITY_RECONFIRMED`）、後継に付け替えます。
   - 検証内容の変更：必ず人の判断を経ます。
8. **取引再開**：その資産の再検証依頼がすべて閉じたら `LISTABLE` に戻り、最終再検証日時を更新します。

## 「再計算不要でも来歴が変われば適格性を再確認」

NaFT の `analyzeImpact` は、方法論の版が変わると、意味が変わらない Claim にも `previous_package_stale: true` を付けます。リスクエンジンはこれを `PROVENANCE_ONLY` として扱い、次のように処理します。

1. いったん停止する。
2. 検証済みの後継パッケージが取り込まれ、かつ適格であることを確認する。
3. 自動で取引を再開する。

一律に人へ回すのではありません。検証内容の変更だけを人の判断に回します（[ベンチマーク B](BENCHMARK_REPORT.md)）。

## テストで確認した挙動

- **重複**：同じイベントは一度だけ適用されます。同じ event_id で本文が異なる場合は 409 を返します。
- **リプレイ**：処理済みの連番を別のIDで送ると拒否します。
- **欠落と順序逆転**：3番が2番より先に届くと安全側で停止し、2番の到着で欠落が解消されます。
- **範囲不明**：安全側で停止します。
- **取引との競合**：停止より後に約定が成立しないことを、HTTP の同時実行で確認しました。
- **決済待ちとの競合**：保留にしたあと、巻き戻しまたは再開後の決済を行います。
- **方法論変更**：意味的な変更と来歴のみの変更を区別して扱います。
- **後継が不適格な場合**：`EVIDENCE_REQUIRED` の後継では、人が判断しても再開できません。
- **権利と登録簿**：権利の期限切れは再確認後に再開でき、登録簿の取消では再開できません。

## 制約

- **通信途絶の検知**：送信元ごとの無通信を `source_max_silence_ms` で検知できますが、既定では無効です。ハートビートの送信元は、内部コマンド `SOURCE_HEARTBEAT` だけです。
- **連番の割り当て**：NaFT バンドルのイベントを市場へ送るとき、配送の連番は市場側の中継器が割り当てます。NaFT のサービスがリアルタイムに連番を振る構成は未実装です。
