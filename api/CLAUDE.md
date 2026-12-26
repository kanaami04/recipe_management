# バックエンド (Go) の規約

Go + Echo + GORM + PostgreSQL で作る。書き方は既存コードに倣う。ここには、崩さない決まりとコマンドを書く。

## コマンド

| 目的 | コマンド |
| --- | --- |
| 単体テスト | `mise run test-api`。結合テストは飛ばされる |
| 結合テスト | `mise run test-integration`。Docker が要る |
| Go の型の生成 | `mise run gen-api`。`openapi.yaml` から作る |
| ローカルの DB のマイグレーション | `api/` で `go run . -migrate` |
| 本番の DB のマイグレーション | `mise run migrate`。`api/.env.migrate` の接続先に流す |

`go run . -migrate` は `api/.env` を読み、無ければ localhost につなぐ。本番には届かないのに成功と表示されるため、本番には使わない。

## レイヤードアーキテクチャ

依存は内側の domain へ向ける。`handler → service → domain ← repository` の形である。

| 層 | 担当 |
| --- | --- |
| handler | bind と validate、userID の取り出し、サービスの呼び出し、エラーから HTTP コードへの変換、DTO への変換。業務のルールは持たない |
| service | ユースケースと業務のルール。`domain` のリポジトリの interface にだけ依存する |
| repository | `domain` のリポジトリの interface の、GORM による実装 |
| domain | エンティティとリポジトリの interface |

- 配線は `internal/app` で行う
- 全層のメソッドは、第一引数に `context.Context` を取る
- 例外として、domain は `gorm` と `internal/pkg/id` に依存する。`BeforeCreate` フックで主キーを採番するため

## エラー設計

service は `internal/service/errors.go` のセンチネルエラーを返す。handler は `errors.Is` で HTTP コードに変える。共通の変換は `internal/handler/recipe_handler.go` にある。`auth_handler.go` はこれを通らず、自前で 401 と 409 に変える。

| HTTP コード | エラーの例 |
| --- | --- |
| 400 | `ErrInvalidURL`・`ErrInviteCodeInvalid` |
| 401 | `ErrInvalidCredentials` |
| 403 | `ErrForbidden`・`ErrNotGroupOwner` |
| 404 | `ErrNotFound`・`ErrNotInGroup` |
| 409 | `ErrDuplicate`・`ErrAlreadyInGroup` |

## API の契約

- `openapi.yaml` を正本とし、Go の型は `mise run gen-api` で作る
- 生成物の `internal/apigen/apigen.gen.go` は手で直さない
- DTO は、`internal/dto` で生成した型を再エクスポートして使う

## 認証

- access トークンは JSON の body で返す
- refresh トークンは httpOnly + SameSite=Lax の Cookie (Path=`/api/token/refresh/`) で返し、body に含めない
  - Secure は `COOKIE_SECURE` で切り替える。本番だけ true にする
- POST・PUT・PATCH・DELETE では、CSRF 対策のヘッダ `X-Requested-With` を必須にする
- ログインの識別子は email である。username ではない

## 主キー

- 全エンティティの主キーと外部キーは UUIDv7 にする。Go の型は `string`、Postgres の型は `uuid` である
- 採番は `internal/pkg/id` の `id.New()` で行う。`internal/domain/hooks.go` の `BeforeCreate` フックが、ID が空のときだけ採番する
- `share_group_members`・`recipe_orders`・`recipe_archives` は代理キーを持たない。参照する UUID の列を複合主キーにする

## DB のスキーマ

スキーマの変更は AutoMigrate で行う。ローカルでは起動時に流れる。本番は `AUTO_MIGRATE=false` なので、デプロイの前に `mise run migrate` で流す。`mise run deploy` には含まれている。

### レシピとラベル

- 材料と調味料は子テーブルに非正規化する。マスタと中間テーブルは作らない
- ラベルだけは、ユーザーが管理する対象なので `labels` にマスタを持つ
  - レシピの側は `recipe_labels` に name を写して持つ
  - 改名と削除は、所有者のレシピの `recipe_labels` へ name で伝える

### 共有

- 共有は、`share_groups` と `share_group_members` によるシェアグループで表す。レシピ単位の共有は廃止した
- 同じグループのメンバーは、互いのレシピを見られる
- 買い物リストは、グループの所有者のリスト 1 つに統合する
  - 使うのは、メンバーごとの `ShareShoppingList` が true のときだけである。false のメンバーは自分のリストを使う
  - true にすると、そのメンバーの個人のリストは物理削除される
- 中間テーブルは、グループの所属と、ユーザーごとの並び順・アーカイブに限る
- 子テーブルと中間テーブルには、ON DELETE CASCADE の外部キーを張る
- グループを抜けて見えなくなったレシピの並び順とアーカイブは、CASCADE では消えない。`PruneRecipeState` で消す

## テスト

- `// Arrange`・`// Act`・`// Assert` のコメントで分ける。準備と実行が一体なら `// Arrange & Act` と書く
- アサーションは testify を使う。前提の確認は `require`、本来の検証は `assert` にする
- 1 つのテストで検証することは 1 つにする。結果に届くための `require` は数えない
- 構造体とスライスは `assert.Equal` で丸ごと比べる。採番した UUID や時刻を含むときは、該当する項目だけを比べる
- テスト関数の直前に「〜の時、〜こと。」の形で意図を 1 文書く
- 準備は `t.Helper()` のヘルパーに、テストデータは `internal/testutil/factory` に集める
- ハンドラは、`serveXxx` のヘルパー・モックのサービス・`httptest` で組む
  - 異常系の HTTP コードを網羅する
  - サービスを呼んではいけない経路は、モックに `t.Fatal` を仕込んで確かめる
- 結合テストは testcontainers で Postgres を起動する。各テストの冒頭で `truncateAll` を呼ぶ
