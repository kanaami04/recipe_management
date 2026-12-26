# Codex の作業規約

共通の決まりは [CLAUDE.md](CLAUDE.md) にある。作業の始めに全文を読み、この文書の差分と合わせて使う。Codex は `CLAUDE.md` を自動では読まないため。

`api/` を触るときは [api/CLAUDE.md](api/CLAUDE.md)、`frontend/` を触るときは [frontend/CLAUDE.md](frontend/CLAUDE.md) も読む。

## フックの代わり

`.claude/hooks/` のフックと `.claude/settings.json` の制限は、Codex では働かない。次を自分で守る。

- 編集した Go のファイルに `gofmt -w` をかける
- 編集したフロントエンドのファイルに、`frontend/` で `npx prettier --write` と `npx eslint` をかける
- 生成コードを手で直さない。`api/openapi.yaml` を変え、`mise run gen-api` と、`frontend/` の `npm run gen:api` で作り直す
  - 対象は `api/internal/apigen/apigen.gen.go` と `frontend/src/shared/api/generated/` である
- `.env` と `.env.*` を読まない、書き換えない

## 締めのレビュー

Claude Code の `/simplify` と `/code-review` は、Codex では使えない。Codex がメインのときは次で代える。

- `codex review --base origin/main` を流す
- `/simplify` と `/code-review` は、Claude Code のワーカーに頼む (Orca の `orchestration`)

## モデル

Codex のモデルは、使う時点で利用できる最新の世代を選ぶ。子セッションとメインセッションの両方に当てはまる。

- 普段の実装・テスト・レビューは、最新の Sol 系の `high`
- 難しい設計は、最新の Astra 系の `high`
- モデル ID と選べる effort は、Orca では `orca agent models --agent codex --json` で確かめる
- 指定できない環境では、黙って置き換えずに報告する

## Claude 固有の機能

- `Agent`・`SendMessage` は、Codex のサブエージェントで代える
- Orca の作業ツリーや端末の操作は `orca-cli`、ワーカーへの依頼は `orchestration` を使う
