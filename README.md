# NaFT Market — Natural Fungible Token Market

「農業に、もう一つの収穫を。」

[English](README.en.md) ・ [デモの手順](docs/DEMO_GUIDE.md) ・ [ドキュメント索引](#ドキュメント索引) ・ [NaFT Core（dMRV の研究基盤）](https://github.com/Takzin1/NaFT)

NaFT Market は、一次産業が生み出す環境価値を、取引と決済、そして生産者への収益の還元につなげるための市場基盤を研究開発するプロジェクトです。

現在は合成資産と模擬の決済単位（SIM-USDC、SIM-JPYC、SIM-JPY）を使い、環境価値の根拠となる証憑の確認、売買、決済、証憑の失効にあわせた取引の停止と再開を検証しています。P82 では、売れた代金を組合と合成の生産者に配る分配と、円建ての模擬の振込を加えました。証憑が失効すると、その資産の未払いの分配だけを止めます（[P82 実装報告](docs/P82_IMPLEMENTATION_REPORT.md)）。P83 と P84 では、NaFT Core のノード単位の変更から、資産ごとに止める、確認を開く、続けるを決める制御（方式 D）を加え、合成のデータで4つの方式を比べました（[P83 実装報告](docs/P83_IMPLEMENTATION_REPORT.md)、[P84 研究報告](docs/P84_RESEARCH_REPORT.md)）。

## 開発状況

この README は P83 の開発ブランチ（`feat/p83-continuum-evidence-aware-market`、未マージ）の内容を説明しています。このブランチは P82（[PR #5](https://github.com/Takzin1/Natural-Fungible-Token-Market/pull/5)）、P81.5（[PR #4](https://github.com/Takzin1/Natural-Fungible-Token-Market/pull/4)）、P81（[PR #3](https://github.com/Takzin1/Natural-Fungible-Token-Market/pull/3)）の上に積んでいて、どれも未マージです。`main` には P81 より前の CLI 版が残っています。

> 研究用サンドボックスです。取引できるのは独立に生成した合成資産だけで、決済は内部台帳の上の模擬単位だけで行います。実際のカーボンクレジット、法的な権利、本物のステーブルコイン、ブロックチェーン上の取引、金融商品は扱いません。本番用の決済の処理はコードに存在せず、環境変数でも有効にできません。

## 実際の画面

![マーケット概要。合成資産の一覧、証憑と取引の状態、研究用サンドボックスの表示](docs/screenshots/01-market-overview.png)

マーケット概要の画面です。上部の帯と状態の欄に、合成資産と模擬決済であることを常に表示します。資産ごとに、方法論、地域、売り気配、取引できるかどうかが並びます。

![デモの流れ。出品、見積、約定と模擬決済、証憑の失効、取引停止、再確認と再開（9コマ）](docs/media/demo-flow.gif)

出品から再開までの流れを、自動テストが操作した実際の画面で9コマにまとめました（各コマの下に手順と「合成資産・模擬決済」の表示があります）。

![P82 の流れ。分配ポリシー、分配の計算、生産者の明細、失効による凍結、関係のない資産の振込、再開と支払（6コマ）](docs/media/p82-distribution-flow.gif)

P82 の流れです。組合が合成の生産者と分配の割合を決め、別の人が承認します。円建ての模擬の決済が完了すると、同じ処理の中で手数料、MRV の費用、組合の手数料、保留分、生産者ごとの金額を計算します。証憑が失効すると、その資産の未払いの分配だけを止め、関係のない資産の振込は続きます（[P82 のデモの手順](docs/P82_DEMO_GUIDE.md)）。

![生産者の収益明細。自分の分配、状態ごとの合計、計算の根拠](docs/screenshots/p82-04-producer-statement.png)

## 解決したい課題

温室効果ガスの削減や吸収といった環境価値は、農地、牧草地、藻場などの現場で生まれます。その量を示す根拠は測定、報告、検証（MRV）の手順と、方法論や係数のバージョンに依存しています。方法論や係数は改訂され、観測データや人の確認の記録が後から差し替わることもあります。

根拠が変わったとき、すでに市場に出ている環境価値をどう扱うかが問題になります。どの資産がどの証憑とどの方法論のバージョンに依存しているかを記録していなければ、市場は次のどちらかを選ぶしかありません。

- 関係のない資産まで含めて、すべての取引を止める
- 変更に気づかないまま、根拠を失った資産の取引を続ける

NaFT Market は資産ごとに根拠の証憑と方法論のバージョンを結び付けておき、NaFT Core が出力した影響解析をもとに、影響を受けた資産だけの取引を止める仕組みを検証しています。止めた資産は後継の証憑の確認と人の判断を経て再開します。決済済みの記録は書き換えず、リスク通知を付けて残します。

もう一つの課題は生産者への還元です。環境価値の代金が生産者に届くには、根拠の確認、売買、決済、分配が途切れずにつながっている必要があります。P81 では売買と決済までを、P82 では組合と生産者への分配と模擬の振込を実装しました（どれも模擬です）。

## 利用者と利用場面

画面右上の「利用者」で、サンドボックスの利用者を切り替えます。パスワードも本人確認もありません。

| 利用者（合成） | できること | 画面 |
| --- | --- | --- |
| 出品者（生産者組合） | NaFT の証憑パッケージを検査して取り込み、合成資産を登録して出品する | 出品管理 |
| 購入者（食品会社、商社） | 見積を取り、注文し、模擬決済の結果と保有を確かめる | 取引、保有と残高 |
| リスク管理者 | 停止した資産の再確認、保留中の決済の解除や取り消しを、理由を記録して判断する | リスク管理と監査 |
| 市場管理者 | NaFT Core の変更イベントを市場へ送る、価格の前提の更新、市場の緊急停止 | リスク管理と監査 |
| 組合の分配担当と承認者（P82） | 合成の生産者の登録、分配ポリシーの作成と承認（作成者と承認者は別の人）、分配の結果、模擬の振込、調整 | 分配の管理 |
| 生産者 A〜C（P82） | 自分の分配、振込の予定、保留の理由、計算の根拠を見る | 収益明細 |

<table>
<tr>
<td width="50%"><img src="docs/screenshots/02-seller-dashboard.png" alt="出品管理。証憑パッケージの検査と取り込み、合成資産の登録"><br>出品管理：証憑の検査結果と合成資産の登録</td>
<td width="50%"><img src="docs/screenshots/03-trading-quote.png" alt="取引。手数料、最終支払見積額、期限、価格情報の状態を含む見積"><br>取引：手数料と期限を含む見積</td>
</tr>
<tr>
<td><img src="docs/screenshots/05-market-after-revocation.png" alt="証憑の失効後のマーケット。影響を受けた1件だけが取引停止"><br>証憑の失効後：影響を受けた資産だけが停止</td>
<td><img src="docs/screenshots/06-risk-console.png" alt="リスク管理と監査。再確認の依頼と再開の判断"><br>リスク管理：再確認の依頼と再開の判断</td>
</tr>
<tr>
<td><img src="docs/screenshots/09-risk-held-settlement.png" alt="保留中の決済。資産の停止中は解除できず、取り消しと返却を選べる"><br>保留中の決済：停止中は解除できない</td>
<td><img src="docs/screenshots/08-mobile-market.png" alt="スマートフォン幅（375px）のマーケット。表が1件ずつのカード表示になる" width="45%"> <img src="docs/screenshots/10-mobile-risk.png" alt="スマートフォン幅（375px）のリスク管理画面" width="45%"><br>スマートフォン幅（375px）</td>
</tr>
</table>

このほか、研究者は証憑の来歴と再確認の理由を「証憑を確認」の画面と [Evidence Gateway の文書](docs/EVIDENCE_GATEWAY.md) で、金融機関の担当者は決済と台帳の扱いを [決済の文書](docs/STABLECOIN_SETTLEMENT.md) と [法務・コンプライアンスの境界](docs/LEGAL_AND_COMPLIANCE_BOUNDARIES.md) で、エンジニアは設計と検証を [アーキテクチャ](docs/ARCHITECTURE.md) と [テスト報告](docs/TEST_REPORT.md) で確認できます。

## 現在動作する機能

次の機能は自動テストで動作を確かめています。

| 機能 | 内容 | 文書 |
| --- | --- | --- |
| 証憑の取り込み | NaFT Core の Compiler Package Envelope と BlueCarbon Bridge v1 のレシートを取り込む。正規化 JSON の SHA-256、独立に固定した期待ハッシュとソースコミット、方法論のバージョン、証憑の一覧、来歴グラフ、人の判断の結び付き、後継パッケージの系譜を検査する | [Evidence Gateway](docs/EVIDENCE_GATEWAY.md) |
| 合成資産の登録 | 識別子の種類と状態の軸（認証、登録簿、権利、償却、証憑、市場、二重計上）を分けて管理する。数量は登録者が宣言し、研究上の推計値は使わない。1つの研究Claimに有効な資産は1つだけ | [アーキテクチャ](docs/ARCHITECTURE.md) |
| 売買 | 資産ごとの注文板で、価格優先・時間優先の指値注文を照合する。部分約定は分割できるロットだけ。自己取引の防止、残高と資産の拘束、取消、市場の緊急停止 | [市場エンジン](docs/MARKET_ENGINE.md) |
| 模擬決済 | 複式記帳の内部台帳で、資産と代金を同時に受け渡す（DvP）。手数料、決済の失敗と再試行、冪等キー、保留と取り消し | [決済](docs/STABLECOIN_SETTLEMENT.md) |
| 価格の扱い | BigInt の固定小数点で計算する（浮動小数点を使わない）。為替とペッグは期限と信頼度の付いた仮定値で、期限切れや異常を検知すると新しい注文と決済を止める | [決済](docs/STABLECOIN_SETTLEMENT.md) |
| 証憑の変更への対応 | NaFT の影響解析と来歴グラフから影響を受けた資産を絞り込み、その資産だけを止める。未約定の注文は取り消し、未完了の決済は保留する。範囲が分からないときと、イベントの番号が欠けたときは、その発信元の資産をすべて止める | [リスクエンジン](docs/RISK_ENGINE.md) |
| 記録と回復 | すべての操作（拒否を含む）をハッシュ連鎖の監査記録と、fsync 付きの追記型ジャーナルに残す。起動時にジャーナルを再生して結果を照合する。強制終了の後も、応答済みの操作を失わずに再起動する | [コード監査](docs/CODE_AUDIT_P81.md) |
| 生産者への分配（P82） | 組合が宣言し別の人が承認した割合で、売れた代金を配る。BigInt と最大剰余法で、売却額と組合の受取額の保存の式を最小単位まで満たす。失効すると未払いの分配を凍結し、再開で戻す。訂正と上場廃止は新しい記録として残す | [分配エンジン](docs/PRODUCER_DISTRIBUTION_ENGINE.md) |
| 日本向けの模擬の振込（P82） | 模擬の円台帳、銀行振込の手順の模擬（締め時刻、営業日、T+0/T+1、着金の確認、組戻し、再試行）、模擬のトークン。営業日はバージョン付きの合成のカレンダー | [日本向けの決済](docs/JAPAN_NATIVE_SETTLEMENT.md) |
| ノード単位の制御（P83） | NaFT Core のノード単位の変更（`eiApplyChange` の結果）から、資産ごとに止める、確認を開く（取引は続ける）、続けるを決める。判断の記録に、証憑から資産までの経路、実際に起きた変化、エポックの前後を残す。イベントの番号の欠けや不完全な解析では、範囲を狭めずに止める | [制御エンジン](docs/EVIDENCE_AWARE_CONTROL_ENGINE.md)、[依存グラフ](docs/EVIDENCE_DEPENDENCY_GRAPH.md) |
| エポックによる照合（P83） | 見積もり、注文、決済、振込、人の判断に、どの時点の証憑の状態にもとづくかを番号（エポック）で残す。止める前の見積もりでの注文を拒否し、止める前に約定した決済を保留する | [エポックによる取引の照合](docs/TRANSACTION_FENCING.md) |
| 署名とスナップショット（P83） | NaFT のイベントへの Ed25519 の署名と、鍵の登録、交代、失効。ジャーナルに記録したチェックポイントとスナップショットからの回復 | [署名付きの証憑のイベント](docs/SIGNED_EVIDENCE_TRANSPORT.md) |
| 研究の実験（P84） | A〜D の比較、Claim 100,000 までの規模の実験、TLA+ のモデルの検査、外部の決済の確定の模擬（送金しない）、回復の時間の計測 | [P84 研究報告](docs/P84_RESEARCH_REPORT.md) |
| HTTP API と画面 | 76 の API 経路（状態を変えるものは34）と OpenAPI。11の日本語の画面（P82 で「分配の管理」と「収益明細」、P83 で「証憑の影響」と「研究コンソール」を追加） | [openapi.json](docs/openapi.json) |

## 技術的な特徴

- 証憑と取引の結び付き：資産は研究Claimの ID、証憑パッケージのハッシュ、方法論のバージョンを持ちます。NaFT Core が Claim ごとに「検証内容の変更」と「来歴だけの変更」を分類した結果を使い、来歴だけの変更なら後継の証憑を確認したうえで自動で再開し、検証内容の変更なら人の判断を待ちます。
- 台帳と記録の整合：残高、拘束、清算口座、手数料、償却、注文板、監査記録とジャーナルの件数が互いに一致することを、記録から計算し直して検査します。この検査はテストとベンチマークの中で実行し、ランダムな操作の試験では1操作ごとに実行します。
- 障害時は書き込みを止める：ジャーナルへの追記に失敗すると、ファイルを直前の確定位置まで戻し、書き込みを止めます。途中で切れた最終行は別のファイルに移して起動し、それ以外の損傷では起動しません。
- 値の計算に浮動小数点を使わない：金額と数量は BigInt の固定小数点で扱い、端数の丸め方（約定代金は切り捨て、手数料は切り上げ）を決めています。

ハッシュの一致は、取り込んだデータが独立に固定した値と同じであることを示すだけです。観測の真正性、科学的な妥当性、権利の保有は証明しません。

## NaFT Core との関係

NaFT Core（[Takzin1/NaFT](https://github.com/Takzin1/NaFT)）は、環境価値の根拠となる証憑を管理し、方法論の変更で再検証が必要になる案件と理由を特定する、独立した dMRV の研究基盤です。NaFT Market は NaFT Core のコードを実行時に読み込みません。NaFT Core が書き出したファイル（証憑のバンドルと信頼ピン）だけを受け取ります。P83 のノード単位の変更も、このリポジトリの `scripts/research/naft-node-delta-export.mjs` が NaFT Core の取得物から書き出したファイル（`fixtures/naft/node-delta-bundle.synthetic.json`）として受け取ります。研究の実験（`scripts/research/`）だけは、固定したコミット（`28c5edc`）の NaFT Core の取得物を読み込んで実行します。NaFT Core は変更していません。

| NaFT Core が担うこと | NaFT Market が担うこと |
| --- | --- |
| 証憑の検証と評価、方法論と係数のバージョンの管理 | 証憑の検査、資産との結び付け |
| 変更の影響解析（Claim ごとの分類、ノード単位の差分） | 影響を受けた資産の取引停止、注文の取消、決済の保留。ノード単位の変更からの判断（P83） |
| 人の確認の記録 | 再開の判断の記録（リスク管理者） |
| 研究用の出力（`scripts/export-market-evidence.mjs`、[NaFT PR #136](https://github.com/Takzin1/NaFT/pull/136)、未マージ） | 売買、模擬決済、監査記録 |

研究上の推計値（NaFT では `calculation.result = null` を維持）は、市場の数量や価格に使いません。

## アーキテクチャ

```mermaid
flowchart LR
  subgraph Web["ブラウザ（apps/market-web）"]
    UI["11の画面<br/>表示文言は messages-ja.js"]
  end
  subgraph Api["HTTP API（apps/market-api）"]
    SRV["server.mjs<br/>Host と Origin の確認、セッション、<br/>ロール、本文の検証、レート制限"]
  end
  subgraph Core["MarketService（packages/market-core）"]
    EXE["execute()<br/>権限 → 検証 → 処理 → 監査記録 → ジャーナル"]
  end
  subgraph Eng["エンジン（packages）"]
    E1["registry / evidence-gateway"]
    E2["matching / ledger / settlement"]
    E3["pricing / risk"]
  end
  J[("journal.jsonl<br/>ハッシュ連鎖、fsync")]
  N["NaFT Core（別のリポジトリ）"]
  UI -- "JSON、Bearer トークン" --> SRV --> EXE --> Eng
  EXE --> J
  N -. "証憑のバンドルと信頼ピン（ファイル）" .-> E1
```

証憑の連携、模擬決済、証憑の失効時の状態遷移の図は [アーキテクチャ](docs/ARCHITECTURE.md) にあります。

証憑が失効したときの資産の状態は、次のとおりに移ります。

```mermaid
stateDiagram-v2
  [*] --> LISTABLE: 登録
  LISTABLE --> SUSPENDED: 影響を受ける変更イベント<br/>未約定の注文を取消、未完了の決済を保留
  SUSPENDED --> LISTABLE: 来歴だけの変更で後継の証憑を確認（自動）<br/>または再開の条件を満たし人が再開
  SUSPENDED --> DELISTED: 人が上場廃止を判断
```

## デモの操作

```sh
npm start        # http://127.0.0.1:8790/ を開く
```

1. 出品者として、NaFT の証憑パッケージを「検証して取り込む」で取り込み、合成資産を登録して出品します。
2. 購入者として、AST-000001 の見積を取り、「この内容で注文する」を押します。約定と模擬決済の結果は「保有と残高」に出ます。
3. 市場管理者として、「リスク管理と監査」で `naft-export-0002`（証憑の失効）を「市場へ送る」で送ります。
4. マーケットで、AST-000001 だけが取引停止になったことを確かめます。決済済みの約定の記録は残ります。
5. 出品者が後継の証憑を取り込み、リスク管理者が理由を書いて「再開」を押すと、取引が戻ります。

詳しい手順は [デモガイド](docs/DEMO_GUIDE.md) にあります。同じ流れを `npm run test:e2e` が実際のブラウザで自動実行します。

## クイックスタート

依存パッケージはなく、`npm install` も API キーもいりません。

| Node.js | 扱い |
| --- | --- |
| 22、24 | 推奨（LTS）。ローカルと CI で検証 |
| 20 | 動作を確認（ローカルと CI）。2026年4月にサポートが終了しているため推奨しない |

```sh
npm test                 # 単体・結合・セキュリティ・競合・障害回復のテスト
npm start                # http://127.0.0.1:8790/（.nftm-data/ にジャーナルを保存）
npm run start:memory     # メモリだけで起動（毎回初期状態から）
npm run test:e2e         # 実際のブラウザでの E2E（Playwright と Chromium が必要。未導入なら SKIPPED で終わる）
npm run bench:quick      # ベンチマークの正しさの検査だけを短く実行
npm run bench:p82:quick  # P82 の分配のベンチマークの正しさの検査だけ（測定は npm run bench:p82）
npm run demo:reviewer    # 審査員向けのデモの5つの場面をブラウザで自動で実行（Playwright と Chromium が必要）
npm run research:quick   # 規模の実験を小さい規模で実行（正しさの検査だけ）
npm run formal           # TLA+ のモデルの速い検査（Java と TLC の jar が必要。研究の再現の手順を参照）
npm run demo             # P81 より前の CLI のデモ（互換のため残している）
npm run demo:connected   # P81 より前の NaFT BlueCarbon 連携のデモ（同上）
npm run lint:ja          # 日本語の文書と画面文言の見直し候補の一覧（報告だけ）
```

E2E を動かすときは、リポジトリの依存にせずに Playwright を入れます：`npm install --no-save playwright@1.63.0 && npx playwright install chromium`

## 品質・テスト・ベンチマーク

| 検査 | 結果 | 条件 |
| --- | --- | --- |
| `npm test` | 170件すべて成功（P81 より前からある21件、P81 の86件、P83 の53件を含む） | Node.js 20.20.2、22.23.4、24.22.3（ローカル） |
| 分配の Python オラクル | 1,503 件で JavaScript の結果と一致 | Python 3（標準ライブラリの `fractions`） |
| P84 の Python オラクル | 正解のラベルと、実験の混同行列を数え直して一致 | Python 3（標準ライブラリだけ） |
| `npm run test:e2e` | P81 の16ステップ、P82 の13ステップ、審査員向けのデモの7つの確認がすべて成功 | Chromium（Playwright 1.63.0）、デスクトップ幅と 375px 幅 |
| `npm run formal`、`formal:all` | 22件と23件がすべて期待どおり | TLC 1.8.0、OpenJDK 21 |
| GitHub Actions | テスト、E2E、研究の実験の小さい規模、TLA+ の速い検査を、PR ごとに実行。結果は PR の画面で確認 | Node 20、22、24 |
| `npm run bench:quick`、`bench:p82:quick`、`demo`、`demo:connected` | 成功 | — |

E2E では、完成条件の12ステップのほか、全テキストのコントラスト（WCAG AA）、375px 幅での表示、キーボードでのフォーカスの表示も検査しています。Firefox、Safari、実機のスマートフォン、スクリーンリーダーでは確認していません。

ベンチマークは合成データを使い、1台のクラウド VM（Intel Xeon 2.30 GHz、4コア、Node.js 22.23.4）で、新しいプロセスで5回実行した中央値です。本番の処理能力や、実務での効果を示すものではありません。

| 測定 | 中央値（5回の範囲） |
| --- | --- |
| 合成資産1万件の取り込みと登録 | 1,774 ms（1,637〜1,889） |
| 合成資産1万件の状態で、約定と模擬決済1件あたり（p50） | 0.089 ms（0.088〜0.096） |
| 証憑の失効イベントから次の注文が拒否されるまで（HTTP、p50） | 2.16 ms（1.47〜2.31） |
| 同時 5,000 リクエスト | 2,761 req/s（2,439〜4,115）。台帳の保存則、負の残高なし、監査連鎖の整合を確認 |

P82 の分配（同じ環境、5回の中央値）：

| 測定 | 生産者 100 人 | 1,000 人 | 10,000 人 |
| --- | ---: | ---: | ---: |
| 約定・決済・分配の記録（1コマンド） | 1.87 ms | 7.93 ms | 88.4 ms |
| 失効から凍結まで（配分 300 / 3,000 / 30,000 件） | 4.64 ms | 26.8 ms | 259 ms |
| 再起動のジャーナルの再生 | 71 ms | 465 ms | 5,294 ms |

P84 の A〜D の比較の結果は次のとおりです（NaFT Core の `28c5edc` の合成の Claim 1,000、31のシナリオ、判定 23,250）。

| 方式 | 止めた判定 | 見落とし | 止めすぎ |
| --- | ---: | ---: | ---: |
| A：全体の停止 | 23,250 | 0 | 18,899 |
| B：全件の再検証 | 4,351 | 0 | 0 |
| C：Claim 単位（P81、P82） | 6,684 | 0 | 2,333 |
| D：ノード単位（P83） | 4,351 | 0 | 0 |

D は C が止めた来歴だけの変更 2,333 件を、取引を止めない確認に変えました。変更が全体の 100% のときは、D の解析が B より長くかかりました。どれも合成のデータの結果で、実際の制度での効果ではありません（[A〜D の比較](docs/BASELINE_COMPARISON.md)、[規模を変えた測定](docs/SCALABILITY_REPORT.md)）。

測定の条件と限界は [ベンチマーク報告](docs/BENCHMARK_REPORT.md) と [P82 ベンチマーク報告](docs/P82_BENCHMARK_REPORT.md) に、テストの内容は [テスト報告](docs/TEST_REPORT.md) にあります。

## 未実装の機能と制約

| 項目 | 状況 |
| --- | --- |
| 生産者への分配の相殺、期間でまとめる分配、保留分の自動の払い出し、インボイスの欄 | 未実装（分配は約定ごと。回収の請求は記録だけ） |
| 実際の振込、公式の祝日のデータ | 実装しない（振込は模擬。カレンダーは合成で、公式の資料と照合していない） |
| 約定の受け渡しの受渡日待ち | 未実装（営業日と振込日は生産者への振込にだけ当てる） |
| 外部の決済の確定の模擬と、市場の決済との接続 | 未実装。模擬（`adapters/stablecoin/external-settlement-sim.mjs`）は単独で動き、市場の決済にはつないでいない |
| 人の判断のエポックの照合を必須にすること | 未実装。`expected_epoch` を省略すると照合しない |
| NaFT Core とのライブ連携 | 未実装。現在はオフラインのファイルだけ |
| 信頼ピンの独立した配布 | 未実装。デモ用のピンは、証憑のバンドルと同じ書き出しで作っている |
| テストネットでの決済 | 未実装。アダプターは確認の仕組みだけで、許可リストは空 |
| 本人確認、実際の認証、カストディ、正式な登録簿との接続 | 実装しない（研究用サンドボックスの範囲外） |
| 複数のプロセスでの書き込み | 未実装。1つのプロセスが1つのジャーナルに書く（スナップショットは P83 で追加） |

実際の環境価値の取引と、このサンドボックスの違いは次のとおりです。

| | 実際の取引 | NaFT Market（研究用サンドボックス） |
| --- | --- | --- |
| 取引する資産 | 認証済みのクレジット、登録簿上で発行された単位 | 独立に生成した合成資産。認証は常に「未認証」 |
| 決済 | 銀行振込、実際の電子決済手段 | 内部台帳の上の模擬単位（SIM-USDC、SIM-JPYC、SIM-JPY）。生産者への振込も模擬 |
| 権利 | 法的な権利の移転 | 合成の登録簿による模擬の確認 |
| 参加者の確認 | 本人確認、制裁リストとの照合 | サンドボックスの利用者を選ぶだけ |
| 規制 | 資金決済法などの対象になりうる | 実際の価値を動かさない研究用の試作 |

実際の取引に進むために必要な条件は、[法務・コンプライアンスの境界](docs/LEGAL_AND_COMPLIANCE_BOUNDARIES.md) にまとめています。

## ドキュメント索引

| 読み手と目的 | 文書 |
| --- | --- |
| 全体像を知りたい | [アーキテクチャ](docs/ARCHITECTURE.md)、[P81 実装報告](docs/P81_IMPLEMENTATION_REPORT.md)、[P82 実装報告](docs/P82_IMPLEMENTATION_REPORT.md)、[P83 実装報告](docs/P83_IMPLEMENTATION_REPORT.md)、[ロードマップ](docs/ROADMAP.md) |
| デモを動かしたい | [デモガイド](docs/DEMO_GUIDE.md)、[P82 のデモの手順](docs/P82_DEMO_GUIDE.md)、[審査員向けのデモ](docs/MITOU_REVIEWER_DEMO.md) |
| 各部分の仕様を知りたい | [市場エンジン](docs/MARKET_ENGINE.md)、[決済](docs/STABLECOIN_SETTLEMENT.md)、[Evidence Gateway](docs/EVIDENCE_GATEWAY.md)、[リスクエンジン](docs/RISK_ENGINE.md)、[分配エンジン](docs/PRODUCER_DISTRIBUTION_ENGINE.md)、[日本向けの決済](docs/JAPAN_NATIVE_SETTLEMENT.md)、[依存グラフ](docs/EVIDENCE_DEPENDENCY_GRAPH.md)、[制御エンジン](docs/EVIDENCE_AWARE_CONTROL_ENGINE.md)、[ノード単位の差分の解析](docs/INCREMENTAL_IMPACT_ANALYSIS.md)、[エポックによる取引の照合](docs/TRANSACTION_FENCING.md)、[署名付きの証憑のイベント](docs/SIGNED_EVIDENCE_TRANSPORT.md)、[OpenAPI](docs/openapi.json) |
| 安全性と法的な制約を確かめたい | [セキュリティモデル](docs/SECURITY_MODEL.md)、[脅威モデル](docs/THREAT_MODEL.md)、[P82 のセキュリティと不変条件](docs/P82_SECURITY_AND_INVARIANTS.md)、[法務・コンプライアンスの境界](docs/LEGAL_AND_COMPLIANCE_BOUNDARIES.md) |
| 品質の根拠を確かめたい | [テスト報告](docs/TEST_REPORT.md)、[ベンチマーク報告](docs/BENCHMARK_REPORT.md)、[P82 ベンチマーク報告](docs/P82_BENCHMARK_REPORT.md)、[P81 コード監査](docs/CODE_AUDIT_P81.md)、[主張と根拠の対応表](docs/CLAIMS_EVIDENCE_MATRIX.md)、[研究の再現の手順](docs/RESEARCH_REPRODUCIBILITY.md) |
| 研究の結果を確かめたい | [P84 研究報告](docs/P84_RESEARCH_REPORT.md)、[A〜D の比較](docs/BASELINE_COMPARISON.md)、[規模を変えた測定](docs/SCALABILITY_REPORT.md)、[形式的な検証の報告](docs/FORMAL_VERIFICATION_REPORT.md) |
| 研究の計画と位置づけを知りたい | [未踏アドバンスト 2027 の研究計画（案）](docs/MITOU_ADVANCED_2027_RESEARCH_PLAN.md)、[応募書類の下書き](docs/MITOU_ADVANCED_2027_PROPOSAL_DRAFT.md)、[関連研究と新規性の仮説](docs/RELATED_WORK_AND_NOVELTY.md)、[既存の資産と今後の開発の権利の整理](docs/BACKGROUND_AND_FOREGROUND_IP.md)、[顧客検証の計画](docs/CUSTOMER_VALIDATION_PLAN.md) |
| 経緯と今後を知りたい | [P81 改造前の監査](docs/P81_REPOSITORY_AUDIT.md)、[NaFT との読み取り専用の接続](docs/NAFT_READONLY_CONNECTION.md)、[P82 開発計画](docs/P82_PLAN.md) |
| 文書を書く・直す | [AGENTS.md](AGENTS.md)、[プロジェクトスキル（yomiyasu）](.claude/skills/README.md) |

## ライセンスと関連リポジトリ

このリポジトリには意図的に LICENSE ファイルを置いていません。扱いは次の英語の文面のとおりです。

**No LICENSE file is provided intentionally.** Public visibility on GitHub does **not** mean open-source licensing. No general permission to copy, redistribute, modify or sell NFTM source code is granted by this repository. GitHub's Terms of Service still govern platform features such as viewing and forking.

NaFT upstream is separately licensed (MIT). `fixtures/naft/` contains synthetic files generated by NaFT Core; the NaFT MIT notice is preserved in [NOTICE.md](NOTICE.md). No NaFT source code is vendored.

Third-party data and methodology rights require separate checks.

This repository is a research prototype, not legal, investment or environmental certification advice.

`.claude/skills/yomiyasu/` は [nanaism/yomiyasu](https://github.com/nanaism/yomiyasu)（MIT）の写しで、ライセンスの文書を同じフォルダに置いています。

関連するリポジトリは次のとおりです。

- [NaFT Core](https://github.com/Takzin1/NaFT)：dMRV の研究基盤
- [NaFT_BlueCarbon_MRV_Edition](https://github.com/Takzin1/NaFT_BlueCarbon_MRV_Edition)：ブルーカーボンの研究版
- [NaFT-IEEE_Climate_Hackathon_Edition](https://github.com/Takzin1/NaFT-IEEE_Climate_Hackathon_Edition)：IEEE Climate Hackathon の研究版

P81 より前の CLI（`src/market.mjs`、`src/naft-receipt-adapter.mjs`、`src/cli.mjs`、`scripts/connect-naft.mjs`）は、互換のために変更せずに残しています。
