# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

## Mengelola konten portfolio

Data kartu project dan sertifikat disimpan terpusat di **`src/data/portfolioConfig.js`**. Untuk menambah, mengubah, atau menghapus konten, edit file tersebut—tidak perlu mengubah komponen tampilan.

### Project

Simpan gambar/video di dalam `src/assets/`, lalu impor aset di bagian atas `portfolioConfig.js`. Tambahkan satu objek ke array `projects`:

```js
import ProjectPreview from '../assets/project/web/project-preview.png';

// Di dalam array projects:
{
  type: 'image', // 'image' atau 'video'
  category: 'app-web-game', // 'app-web-game' atau 'video-editing'
  src: ProjectPreview,
  name: 'Nama Project',
  date: '2026-01-30', // format YYYY-MM-DD
  purpose: 'Penjelasan singkat tentang project',
},
```

Untuk project dengan beberapa foto (yang bisa di-slide di lightbox), gunakan properti `images` berisi array gambar. Opsional, tambahkan `description` untuk menampilkan slide pesan/deskripsi di akhir slider lightbox:

```js
import Preview1 from '../assets/project/web/preview-1.png';
import Preview2 from '../assets/project/web/preview-2.png';

{
  type: 'image',
  category: 'app-web-game',
  images: [Preview1, Preview2],
  name: 'Nama Project',
  date: '2026-01-30',
  purpose: 'Penjelasan singkat tentang project',
  description: 'Pesan atau penjelasan lengkap yang muncul di slide terakhir lightbox.',
},
```

Untuk project video, gunakan `type: 'video'` dan impor file videonya sebagai `src`. Opsional, tambahkan `thumbnail: ProjectThumbnail` dan impor gambar thumbnail. Project akan muncul pada kategori yang sesuai di navigasi kartu project.

Hapus satu objek dari `projects` untuk menghapus kartunya; ubah `name`, `date`, atau `purpose` untuk memperbarui penjelasan.

### Sertifikat dan aktivitas

Letakkan gambar di `src/assets/certificates/`, impor, lalu tambahkan objek ke array `certificates`:

```js
import WebCertificate from '../assets/certificates/web-certificate.png';

// Di dalam array certificates:
{
  issuer: 'Nama penyelenggara',
  title: 'Nama sertifikat atau aktivitas',
  type: 'Participant', // misalnya: Participant, Winner, Workshop
  year: '2026',
  image: WebCertificate,
},
```

PNG, JPG/JPEG, dan WebP ditampilkan langsung di modal, termasuk di mobile. PDF juga didukung: tambahkan properti `format: 'pdf'`; PDF memakai viewer browser di desktop, sedangkan di mobile tersedia tombol untuk membukanya di tab baru jika browser tidak mendukung pratinjau inline.

```js
import WebCertificatePdf from '../assets/certificates/web-certificate.pdf';

{
  issuer: 'Nama penyelenggara',
  title: 'Nama sertifikat',
  type: 'Participant',
  year: '2026',
  image: WebCertificatePdf,
  format: 'pdf',
},
```

Klik kartu untuk membuka media di modal. Properti `image` dapat dihilangkan jika file belum tersedia; modal akan menampilkan petunjuk bahwa file perlu ditambahkan. Untuk menghapus atau mengubah kartu, hapus atau edit objek terkait di array `certificates`.

Untuk sertifikat dengan beberapa foto (bisa di-slide di modal seperti project), gunakan properti `images` berisi array gambar:

```js
import WebCertificate1 from '../assets/certificates/web-certificate-1.png';
import WebCertificate2 from '../assets/certificates/web-certificate-2.png';

{
  issuer: 'Nama penyelenggara',
  title: 'Nama sertifikat',
  type: 'Participant',
  year: '2026',
  images: [WebCertificate1, WebCertificate2],
},
```

Slider di modal mendukung tombol panah, titik navigasi, tombol keyboard ←/→, dan geser (swipe) di layar sentuh. Properti `format: 'pdf'` juga tetap berlaku untuk setiap slide PDF.

## Deploy ke Cloudflare Workers + D1

Counter api semangat memakai D1 (SQLite) dan cookie first-party untuk membatasi satu dukungan per browser/device, sedangkan total pengunjung menghitung setiap halaman dibuka/refresh. Untuk mengaktifkannya:

1. Buat database D1: `npx wrangler d1 create ndyolio-flames`.
2. Salin `database_id` dari output ke `database_id` di `wrangler.jsonc`.
3. Buat tabel: `npm run db:migrate:remote`.
4. Deploy Worker beserta aset Vite: `npm run deploy`.

Jalankan login Cloudflare dengan `npx wrangler login` bila diminta. Cookie membatasi satu dukungan per browser; pengguna masih dapat memberi dukungan lagi jika menghapus cookie atau memakai browser lain.

### Menjalankan API secara lokal

Vite tidak menjalankan Worker/D1, jadi API semangat perlu Wrangler lokal. Siapkan database lokal sekali dengan `npm run db:migrate:local`, lalu jalankan `npm run dev:worker` di terminal pertama dan `npm run dev` di terminal kedua. Vite meneruskan request `/api/*` ke Worker lokal pada port 8787.

### Form kontak (Resend)

Form kontak mengirim pesan lewat `POST /api/contact` di Worker menggunakan API Resend.

1. Buat API key di [Resend](https://resend.com/api-keys).
2. Simpan sebagai secret Cloudflare: `npx wrangler secret put RESEND_API_KEY`.
3. Default email tujuan adalah `itzfanzzzzz@gmail.com` dan pengirim `Portfolio Contact <onboarding@resend.dev>`. Untuk memakai domain sendiri yang sudah diverifikasi di Resend, atur `CONTACT_FROM_EMAIL`; untuk mengganti tujuan, atur `CONTACT_TO_EMAIL`.
4. Deploy ulang dengan `npm run deploy`.

Untuk lokal, buat file `.dev.vars` berisi `RESEND_API_KEY=...`, lalu jalankan `npm run db:migrate:local`, `npm run dev:worker`, dan `npm run dev`. Jangan commit file `.dev.vars`.
