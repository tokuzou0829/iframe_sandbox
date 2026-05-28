# Iframe Sandbox
My-Todo-Appのために設計された埋め込み用サンドボックス環境です。

```txt
pnpm install
cp .dev.vars.example .dev.vars
pnpm dev
```

```txt
pnpm deploy
```

`.dev.vars` の `ALLOWED_ORIGINS` には、この iframe を埋め込んで HTML を送る親アプリの origin を設定してください。ローカル開発では `http://localhost:3000` を許可しています。本番では `wrangler.jsonc` に直書きせず、`pnpm exec wrangler secret put ALLOWED_ORIGINS` で Cloudflare に登録してください。

[For generating/synchronizing types based on your Worker configuration run](https://developers.cloudflare.com/workers/wrangler/commands/#types):

```txt
pnpm cf-typegen
```

Pass the `CloudflareBindings` as generics when instantiating `Hono`:

```ts
// src/index.ts
const app = new Hono<{ Bindings: CloudflareBindings }>()
```
