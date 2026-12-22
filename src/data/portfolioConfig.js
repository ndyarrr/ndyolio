import WebsitePortfolio from '../assets/project/web/web_porto.webp';
import WebsiteEKantin from '../assets/project/web/e_kantin.webp';
import WebsiteEJurnal from '../assets/project/web/e_jurnal.webp';

import Sddm1 from '../assets/project/sddm/material-you.webp';
import Sddm2 from '../assets/project/sddm/classic.webp';

import Sic8s1 from '../assets/certificates/sic8s1.webp';
import Sic8s2 from '../assets/certificates/sic8s2.webp';
import Meta4Sec from '../assets/certificates/meta4sec.webp';
import HackTheWeb from '../assets/certificates/hacktheweb.webp';

/**
 * Konfigurasi tombol Download CV.
 * - url: taruh file CV di folder `public/` lalu isi path-nya (contoh: '/cv.pdf'),
 *        atau isi link eksternal (Google Drive, dll).
 *        Kosongkan ('') sementara jika CV belum tersedia.
 * - fileName: nama file saat diunduh (untuk link eksternal biasanya mengikuti nama file di sana).
 */
export const cvConfig = {
  url: '',
  fileName: 'CV-Fandy-Ahmad-Riyanto.pdf',
};

export const projects = [
  {
    type: 'image',
    category: 'websites',
    src: WebsitePortfolio,
    name: 'Website Portfolio',
    date: '2025-12-15',
    purpose: 'Showcasing web portfolio work',
  },
  {
    type: 'image',
    category: 'websites',
    src: WebsiteEKantin,
    name: 'E-Kantin Management',
    date: '2026-04-21',
    purpose: 'Providing a digital canteen management system',
  },
  {
    type: 'image',
    category: 'websites',
    src: WebsiteEJurnal,
    name: 'E-Jurnal Management',
    date: '2026-11-17',
    purpose: 'Providing digital journal management for schools',
  },
  {
    type: 'image',
    category: 'shell',
    images: [Sddm1, Sddm2],
    name: 'Ndynamically-Sddm',
    date: '2026-12-19',
    purpose: 'I created an SDDM with 3 wallpaper modes.',
    description: `
    Ndynamically SDDM is a modern Qt 6 SDDM login screen theme focused on wallpaper automation, dynamic color extraction, and live customization directly from the login screen.

    Key Features:
    - Dynamic Wallpapers & Multi-Mode Support: Supports both images and videos (mp4, gif, png, jpg, jpeg, webp) with 4 modes (hybrid, image, video, stay) and transition effects (none, fade, wipe, circle).
    - Dynamic Accent Color & Smart Contrast: Automatically extracts dominant colors from your wallpaper or video to theme buttons, inputs, and accents while adapting text contrast for clear readability.
    - Dual Theme Styles (Classic & Material You):
      • Classic: Dark Catppuccin-inspired styling with a Teko digital clock and day/date pill badge.
      • Material You: Dynamic pastel tonal palette derived from the wallpaper, rounded squircle/pill cards and controls, and a scalloped analog clock with curved date text.
    - Lockscreen & Sliding Settings Drawer: Smooth lockscreen-to-login transition and a side drawer to configure Mode, Transition, Alignment, Glow Effect, Theme, Position (3x3 grid), Wallpaper navigation (Prev/Next), and UI/Lock/Main Blur sliders.
    - Full Keyboard Navigation & Bottom Tray: Complete Tab / Shift+Tab / arrow-key navigation, user & desktop session switching, and a power menu (Suspend, Reboot, Shut Down).`,
      },
];

export const certificates = [
  // Impor gambar sertifikat dari src/assets/certificates, lalu tambahkan data:
  // import SamsungCertificate from '../assets/certificates/samsung.png';
  // {
  //   issuer: 'Samsung',
  //   title: 'Innovation Campus',
  //   type: 'Participant',
  //   year: '2026',
  //   image: SamsungCertificate,
  // },
  // Untuk PDF, gunakan import file .pdf dan tambahkan format: 'pdf'.
  // PDF tampil di viewer browser pada desktop dan menyediakan tombol buka PDF di mobile.
  // import SamsungCertificatePdf from '../assets/certificates/samsung.pdf';
  // {
  //   issuer: 'Samsung',
  //   title: 'Innovation Campus',
  //   type: 'Participant',
  //   year: '2026',
  //   image: SamsungCertificatePdf,
  //   format: 'pdf',
  // },
  // Untuk beberapa foto (slider di modal preview), gunakan `images: [Foto1, Foto2]`.
  // import SamsungCertificate2 from '../assets/certificates/samsung-2.png';
  // {
  //   issuer: 'Samsung',
  //   title: 'Innovation Campus',
  //   type: 'Participant',
  //   year: '2026',
  //   images: [SamsungCertificate, SamsungCertificate2],
  // },
  {
    issuer: 'SIC BATCH 8',
    title: 'certificate of expertise',
    type: 'Participant',
    year: '2026',
    images: [Sic8s1, Sic8s2],
  },
  {
    issuer: 'Meta 4 Sec Capture The Flag',
    title: 'certificate of expertise',
    type: 'Participant',
    year: '2026',
    image: Meta4Sec,
  },
  {
    issuer: 'Hack The Web 2',
    title: 'certificate of expertise',
    type: 'Participant',
    year: '2026',
    image: HackTheWeb,
  }
];
