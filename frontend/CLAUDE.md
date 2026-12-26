# フロントエンド (React) の規約

React + Vite + React Router (framework mode) + TanStack Query + shadcn/ui + Tailwind で作る。書き方は既存コードに倣う。ここには、崩さない決まりとコマンドを書く。

## コマンド

`frontend/` で流す。

| 目的                                | コマンド                                   |
| ----------------------------------- | ------------------------------------------ |
| 開発サーバー                        | `npm run dev`                              |
| 本番ビルド                          | `npm run build`                            |
| 単体・結合テスト                    | `npm test`                                 |
| E2E テスト                          | `npm run test:e2e`                         |
| 型の検査                            | `npm run typecheck`                        |
| lint・整形                          | `npm run lint`・`npm run format`           |
| TypeScript の型とクライアントの生成 | `npm run gen:api`。`openapi.yaml` から作る |

## API の契約と通信

- `openapi.yaml` を正本とし、型とクライアントは `npm run gen:api` で作る
- 生成物の `src/shared/api/generated/` は手で直さない
- URL を手で書かず、生成したクライアントを使う
- サーバーの状態は TanStack Query で扱う
- baseURL をコードに直書きしない。設定は `VITE_` で始まる環境変数から読む。開発時は Vite の proxy で `/api` の相対パスに寄せる

## 認証・ルーティング

- access トークンはメモリに持つ。refresh トークンは httpOnly の Cookie なので、フロントエンドから触らない
- ログインの識別子は email である。username ではない
- ルートのエラーは `ErrorBoundary` の export で捕まえる

## ディレクトリ構成

`src/features/<feature>/` に、`components`・`schema` などを機能ごとにまとめる。横断で使うものは `src/shared/` に置く。

## コードの書き方

- フォームは React Hook Form + Zod で作る。型は `z.infer` か生成した型を使う
- `any` を使わない
- `console.log` を使わない。使えるのは `console.warn` と `console.error` である
- `alert()` を使わない。用途ごとに次を使う
  - 通知はトースト (sonner)
  - 取り消せる確認は `ConfirmDialog`
  - OK だけの通知は `MessageAlertDialog`。取り消せないので、確認には使わない
- catch で握りつぶさない。ユーザーにはトーストを出し、開発用にログを残す
- コンポーネントのファイル名は PascalCase、hooks と utils は camelCase にする
- 画面の文言は日本語、コードの識別子は英語にする
- スクロールバーは `styles/index.css` で全体に非表示にしてある。新しいスクロール領域に設定を足さない

## テスト

- 単体・結合テストは Vitest + Testing Library + MSW で書く
- E2E テストは Playwright で `e2e/` に書く。API は `e2e/recipes.spec.ts` の `mockApi` のように差し替える。バックエンドの起動は要らない

## 依存

- lockfile は必ずコミットする。デプロイは `npm ci` で入れる
- 依存を足す前に、本当に要るかと、メンテナンスの状況を確かめる
