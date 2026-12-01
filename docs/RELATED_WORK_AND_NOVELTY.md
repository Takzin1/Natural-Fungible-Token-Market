# 関連研究と新規性の仮説

| 項目 | 内容 |
| --- | --- |
| 読み手 | 研究計画を判断する人、共同研究者、審査員 |
| 目的 | 近い分野の研究と事例、それらで公開されていると確認できた機能、この研究の新規性の仮説を示す |
| 参照するコード | なし（文献の整理） |
| 検証の範囲 | 書誌と内容は、2026-12-01 にウェブ検索の結果（検索エンジンが示した要約と URL）で確認しました。原文の全文は読んでいません。この環境のネットワークの設定で開けなかった資料もあります（各行に記載） |

## 1. 確認の方法と限界

- 「確認できた」は、検索の結果に出た出版元の URL と要約で、書誌（題名、著者、年）と主な内容が一致したことを指します。全文を読んだうえでの確認ではありません。
- 発行体の公式サイト（jpyc.co.jp）と金融庁のサイト（fsa.go.jp）は、この環境のネットワークの設定で開けませんでした。報道と検索結果の要約でしか確認できていない事実は、その旨を書いています。
- ここに挙げた研究や事例の現在の状況（サービスが続いているか、方針が変わったか）は、確かめていない場合があります。

## 2. 文献と事例

アクセス日はすべて 2026-12-01 です。

### 2.1 差分の計算（incremental computation）

| 題名 | 著者 | 年と掲載先 | URL | 確認できたこと |
| --- | --- | --- | --- | --- |
| Self-Adjusting Computation（博士論文、CMU-CS-05-129） | Umut A. Acar | 2005、Carnegie Mellon University | https://www.csd.cmu.edu/sites/default/files/phd-thesis/CMU-CS-05-129.pdf | 計算の依存関係を記録し、入力の変更を変更の伝播で反映する仕組み（動的な依存グラフ、メモ化、変更の伝播） |
| Adapton: Composable, Demand-Driven Incremental Computation | Matthew A. Hammer, Khoo Yit Phang, Michael Hicks, Jeffrey S. Foster | 2014、PLDI '14、pp. 156–166、DOI 10.1145/2594291.2594324 | https://cs.umd.edu/~hammer/adapton | 結果を要求されたときだけ再計算する、要求駆動の差分の計算 |
| Build Systems à la Carte | Andrey Mokhov, Neil Mitchell, Simon Peyton Jones | 2018、ICFP（PACMPL Vol. 2）、DOI 10.1145/3236774 | https://www.microsoft.com/en-us/research/publication/build-systems-la-carte | ビルドシステムを、実行の順序の決め方と再ビルドの判断の2つの軸で整理 |

この研究との違い（仮説）：これらは計算の結果を正しく保つための再計算を扱います。この研究は再計算の結果に合わせて、取引、決済、生産者への支払という外の世界への作用を止める・再開する範囲を決め、その間の台帳の整合性を保つことを扱います。

### 2.2 データの来歴（provenance）

| 題名 | 著者 | 年と掲載先 | URL | 確認できたこと |
| --- | --- | --- | --- | --- |
| Provenance Semirings | Todd J. Green, Grigoris Karvounarakis, Val Tannen | 2007、PODS、pp. 31–40、DOI 10.1145/1265530.1265535 | https://www.cs.ucdavis.edu/~green/papers/pods07.pdf | 半環で注釈を付けた関係の計算として、来歴の各種の形を統一的に扱う |

違い（仮説）：来歴の研究は、結果がどの入力から来たかを表します。この研究は来歴の情報を、市場の取引と支払の制御の範囲を決める入力として使います。

### 2.3 依存グラフと動的なグラフのアルゴリズム

| 題名 | 著者 | 年と掲載先 | URL | 確認できたこと |
| --- | --- | --- | --- | --- |
| Dynamic Graph Algorithms（ハンドブックの章） | David Eppstein, Zvi Galil, Giuseppe F. Italiano | 1999、Algorithms and Theory of Computation Handbook（CRC Press）。第2版は 2010 | https://ics.uci.edu/~eppstein/pubs/graph-dyn.html | 辺の追加と削除のあとに、到達可能性などを全体の再計算なしに保つアルゴリズムの概説。章の番号は情報源によって異なり、確かめていない |

### 2.4 イベント駆動のトランザクションの処理、分離のレベル、形式的な検証

| 題名 | 著者 | 年と掲載先 | URL | 確認できたこと |
| --- | --- | --- | --- | --- |
| Event Sourcing | Martin Fowler | 2005（記事） | https://martinfowler.com/eaaDev/EventSourcing.html | アプリケーションの状態のすべての変更を、イベントの列として記録する設計 |
| A Critique of ANSI SQL Isolation Levels | Hal Berenson, Phil Bernstein, Jim Gray, Jim Melton, Elizabeth O'Neil, Patrick O'Neil | 1995、SIGMOD、pp. 1–10、DOI 10.1145/223784.223785 | https://arxiv.org/abs/cs/0701157 | ANSI SQL の分離のレベルの定義の曖昧さを示し、Snapshot Isolation を定義 |
| How Amazon Web Services Uses Formal Methods | Chris Newcombe, Tim Rath, Fan Zhang, Bogdan Munteanu, Marc Brooker, Michael Deardeuff | 2015、Communications of the ACM 58(4)、pp. 66–73 | https://cacm.acm.org/magazines/2015/4/184701-how-amazon-web-services-uses-formal-methods/fulltext | TLA+ で設計の微妙な誤りを本番の前に見つけた事例。設計の検証は実装の正しさを示さないという限界も述べている |

この市場はコマンドの記録（ジャーナル）を再生して状態を作り直す点でイベントソーシングに近く、コマンドを1つずつ実行する点で直列化可能な実行に当たります。形式的な検証はまだ行っていません。

### 2.5 DvP（受け渡しと支払の同時決済）

| 題名 | 著者 | 年と掲載先 | URL | 確認できたこと |
| --- | --- | --- | --- | --- |
| Delivery versus payment in securities settlement systems | Committee on Payment and Settlement Systems（BIS、現 CPMI） | 1992年9月 | https://www.bis.org/cpmi/publ/d06.htm | G10 の証券決済の DvP の方式と、元本のリスクの整理 |
| Project Agorá | BIS Innovation Hub と参加した中央銀行・民間金融機関 | 2024年4月に開始。2026年5月27日に結果を公表 | https://www.bis.org/about/bisih/topics/fmis/agora.htm | トークン化した中央銀行準備と商業銀行預金による、国境を越える卸売の支払の原子的な決済の試作 |

### 2.6 カーボンクレジットの登録簿と原則

| 題名 | 著者・発行者 | 年 | URL | 確認できたこと |
| --- | --- | --- | --- | --- |
| Core Carbon Principles | Integrity Council for the Voluntary Carbon Market（ICVCM） | 2023年3月公表、2024年1月に第2版 | https://icvcm.org/wp-content/uploads/2024/02/CCP-Section-3-V2-FINAL-6Feb24.pdf | 二重計上（二重の発行、二重の主張、二重の使用）の禁止を含む10の原則 |
| J-クレジット制度の登録簿 | 国（検索結果では経済産業省と環境省が運営し、事務を委託） | 発表の日付は未確認 | https://www.env.go.jp/press/press_02977.html | 登録簿での移転と無効化の定義、登録簿の運営の委託。2026年3月18日以降の認証番号の体系の変更（日本取引所グループの資料の検索結果による） |
| Climate Action Data Trust | IETA、世界銀行、シンガポール政府による共同の取り組み | 2022年12月に開始を発表 | https://ieta.org/?p=4147 | 主要な登録簿のデータをつなぐメタデータの層。二重計上のリスクの把握を目的とする |

### 2.7 環境価値のトークン化と RWA

| 題名 | 著者・発行者 | 年 | URL | 確認できたこと |
| --- | --- | --- | --- | --- |
| Statement on crypto（Verra） | Verra | 2022年5月25日の方針の発表、2022年8〜10月に意見募集 | https://verra.org/statement-on-crypto/ | 償却済みのクレジットをもとにしたトークンの作成を認めない方針。登録簿の中でクレジットを動かせなくする（immobilize）案の検討 |
| Toucan Protocol（Base Carbon Tonne） | Toucan Protocol | 2021年10月に開始（報道による） | https://medium.com/toucan-nest/base-carbon-tonne-bct-a-new-web3-building-block-cae76bca25fd | Verra のクレジットを償却してトークンを発行する方式（retire-and-bridge）と、BCT のプール |
| KlimaDAO | KlimaDAO | 2021年〜 | https://klima-dao.gitbook.io/references/faq | 1 KLIMA の発行に 1 BCT 以上の準備を求めるトレジャリーの仕組み |
| CarbonPlan による Toucan の分析 | CarbonPlan | 2022 | https://carbonplan.org/research/toucan-crypto-offsets | トークン化されたクレジットの品質の分析 |

これらの方式はクレジットそのもの（または償却の記録）をトークンにします。この研究の市場は実際のクレジットを扱わず、合成資産だけを使い、根拠の証憑の変更に合わせて取引と支払を止める範囲を決めることを扱います。

### 2.8 日本のステーブルコインと制度

| 事実 | 出典（検索結果） | 確認の状態 |
| --- | --- | --- |
| JPYC 株式会社が 2025年8月18日付で資金移動業者の登録を発表 | Impress Watch https://www.watch.impress.co.jp/docs/news/2039701.html 、Business Insider Japan https://www.businessinsider.jp/article/2508-jpyc-yen-denominated-stablecoin/ | 報道で確認。金融庁の登録一覧の原文は未確認（fsa.go.jp を開けなかった） |
| 円建ての電子決済手段「JPYC」の発行を 2025年10月27日に開始 | Business Insider Japan https://www.businessinsider.jp/article/2510jpyc-company-begins-issuance-of-jpyc-stablecoin/ 、Impress Watch https://www.watch.impress.co.jp/docs/news/2058390.html | 報道で確認。発行体の公式の資料は未確認（jpyc.co.jp を開けなかった） |
| 金融庁の広報誌で、JPYC 社を資金移動業者と説明 | アクセスFSA（検索結果に出た URL：https://www.fsa.go.jp/access/r7/272/272_06.pdf） | 検索結果の要約だけで確認。原文は未確認 |
| 改正資金決済法の成立（2025年6月6日）と、仲介業（媒介のみ、登録制）の新設 | 金融庁の法案説明資料 https://www.fsa.go.jp/common/diet/217/02/setsumei.pdf 、BUSINESS LAWYERS https://www.businesslawyers.jp/articles/1476 | 検索結果の要約で確認。施行日（解説記事は2026年6月1日とする）と政府令・内閣府令の原文は未確認 |

### 2.9 比較の基準：市場全体の停止

| 題名 | 発行者 | URL | 確認できたこと |
| --- | --- | --- | --- |
| Stock market circuit breakers（用語の解説） | U.S. SEC（investor.gov） | https://www.investor.gov/introduction-investing/investing-basics/glossary/stock-market-circuit-breakers | S&P 500 の下落率（7%、13%、20%）で市場全体の売買を止める仕組み |

市場全体の停止は比較する方式 A の現実の例です。ただし、この仕組みは価格の急変への対応で、根拠の証憑の変更への対応ではありません。

## 3. 公開されていると確認できた機能と、確認できなかったこと

| 項目 | 確認できた | 確認できなかった |
| --- | --- | --- |
| 差分の計算と依存の追跡 | 計算の依存関係による再計算の範囲の限定（Acar、Adapton、Build Systems à la Carte） | これらを市場の取引と支払の制御に使った事例 |
| 来歴 | 結果と入力の対応の表現（Provenance Semirings） | 来歴を取引の停止の範囲の決定に使った事例 |
| 登録簿のデータの連携 | 登録簿のデータをつなぐメタデータの層（CAD Trust） | 証憑の変更を取引と支払の停止に自動でつなぐ機能 |
| トークン化 | クレジットのトークン化と、それへの登録簿の方針（Toucan、KlimaDAO、Verra） | 根拠の証憑の失効に合わせて生産者への分配を止める機能 |
| 市場の停止 | 価格の急変による市場全体の停止（サーキットブレーカー） | 証憑の依存関係による資産ごとの停止 |

「確認できなかった」は、今回の検索の範囲で見つからなかったという意味です。存在しないことを確かめたわけではありません。

## 4. 新規性の仮説

次は仮説です。「世界初」「唯一」「既存の技術では不可能」とは主張しません。

1. 環境価値の根拠の証憑の依存関係（Claim、パッケージ、来歴のノード）から、市場の取引、決済、生産者への分配、振込のそれぞれについて止める範囲を決める、という組み合わせは、今回調べた範囲の文献と事例には見当たらない。
2. 止める・再開するを繰り返しても、複式台帳、冪等性、ジャーナルの再生で、資金・数量・分配の保存と確定した記録の不変を保てることを、記録からの照合とジャーナルのすべての中断点からの再生で確かめられる。
3. 依存関係の粒度を細かくする（方式 D）と、止めすぎを減らせる可能性がある。ただし、解析の時間が全件の再計算より短くなるかは、現在の材料では示せていない（NaFT の `analyzeImpact` は全件の再コンパイルより速くなかった）。

仮説1はより広い文献の調査（特に金融の決済、サプライチェーンのリコール、医薬品の回収の管理の分野）で否定される可能性があります。未踏の期間の最初に調べ直します。
