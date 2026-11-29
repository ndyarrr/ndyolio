# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

## Deploy ke Cloudflare Workers + D1

Counter api semangat menggunakan D1 (SQLite) dan cookie first-party untuk membatasi satu dukungan per browser/device. Untuk mengaktifkannya:

1. Buat database D1: `npx wrangler d1 create ndyolio-flames`.
2. Salin `database_id` dari output ke `database_id` di `wrangler.jsonc`.
3. Buat tabel: `npm run db:migrate:remote`.
4. Deploy Worker beserta aset Vite: `npm run deploy`.

Jalankan login Cloudflare dengan `npx wrangler login` bila diminta. Cookie membatasi satu dukungan per browser; pengguna masih dapat memberi dukungan lagi jika menghapus cookie atau memakai browser lain.

### Menjalankan API secara lokal

Vite tidak menjalankan Worker/D1, jadi API semangat perlu Wrangler lokal. Siapkan database lokal sekali dengan `npm run db:migrate:local`, lalu jalankan `npm run dev:worker` di terminal pertama dan `npm run dev` di terminal kedua. Vite meneruskan request `/api/*` ke Worker lokal pada port 8787.
