import WebsitePortfolio from '../assets/project/web/web_porto.png';
import WebsiteEKantin from '../assets/project/web/e_kantin.png';
import WebsiteEJurnal from '../assets/project/web/e_jurnal.png';

import Sic8s1 from '../assets/certificates/sic8s1.pdf';
import Meta4Sec from '../assets/certificates/meta4sec.pdf';

/**
 * Pusat konfigurasi konten portfolio.
 * Panduan menambah/menghapus konten: README.md → Mengelola konten portfolio.
 */
export const projects = [
  {
    type: 'image',
    category: 'app-web-game',
    src: WebsitePortfolio,
    name: 'Website Portfolio',
    date: '2025-12-15',
    purpose: 'Menampilkan karya desain web',
  },
  {
    type: 'image',
    category: 'app-web-game',
    src: WebsiteEKantin,
    name: 'E-Kantin Management',
    date: '2026-04-21',
    purpose: 'Menyajikan sistem manajemen kantin digital',
  },
  {
    type: 'image',
    category: 'app-web-game',
    src: WebsiteEJurnal,
    name: 'E-Jurnal Management',
    date: '2026-11-17',
    purpose: 'Menyajikan manajemen jurnal digital untuk sekolah',
  },
];

export const certificates = [
  // Impor gambar sertifikat dari src/assets/certificates, lalu tambahkan data:
  // import SamsungCertificate from '../assets/certificates/samsung.png';
  // Untuk PDF, impor file .pdf dan set format: 'pdf'.
  // import SamsungCertificatePdf from '../assets/certificates/samsung.pdf';
  // {
  //   issuer: 'Samsung',
  //   title: 'Innovation Campus',
  //   type: 'Participant',
  //   year: '2026',
  //   image: SamsungCertificatePdf,
  //   format: 'pdf',
  // },
  {
    issuer: 'SIC BATCH 8 STAGE 1',
    title: 'Sertifikat Keahlian',
    type: 'Participant',
    year: '2026',
    image: Sic8s1,
    format: 'pdf',
  },
  {
    issuer: 'Meta 4 Sec Capture The Flag',
    title: 'Sertifikat Keahlian',
    type: 'Participant',
    year: '2026',
    image: Meta4Sec,
    format: 'pdf',
  }
];
