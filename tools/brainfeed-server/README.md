# brainfeed-server

Tiny Express API that serves vault markdown to the [`brainfeed-web`](../brainfeed-web) dashboard.

## Install + run

```bash
npm install
node server.js
```

By default it serves on `http://localhost:3001` and reads from the vault path set by `VAULT_PATH` env var (or the current working directory).
