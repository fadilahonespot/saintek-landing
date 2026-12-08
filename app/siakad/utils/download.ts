/**
 * Utilitas unduh berkas (Strapi/Cloudinary).
 *
 * Catatan: anchor dengan `target="_blank"` untuk berkas lintas-origin dianggap
 * popup oleh browser sehingga sering diblokir dan berakhir di `about:blank#blocked`.
 * Karena itu berkas diambil sebagai blob lalu dipicu lewat object URL.
 */

function triggerDownload(href: string, filename: string) {
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function guessFilename(url: string): string {
  const last = url.split('?')[0].split('/').pop();
  return last && last.trim() !== '' ? decodeURIComponent(last) : 'download';
}

export async function downloadFile(url: string, filename?: string): Promise<void> {
  if (!url || typeof url !== 'string') return;

  // Cloudinary: fl_attachment memaksa header Content-Disposition: attachment
  const isCloudinary = url.includes('res.cloudinary.com') && url.includes('/upload/');
  const target = isCloudinary ? url.replace('/upload/', '/upload/fl_attachment/') : url;
  const name = filename || guessFilename(target);

  try {
    const res = await fetch(target, { credentials: 'omit' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const blob = await res.blob();
    const objectUrl = URL.createObjectURL(blob);
    triggerDownload(objectUrl, name);
    setTimeout(() => URL.revokeObjectURL(objectUrl), 15000);
  } catch {
    // Fallback: serahkan ke browser (mis. CORS ditolak). Untuk Cloudinary
    // respons tetap attachment sehingga halaman tidak berpindah.
    triggerDownload(target, name);
  }
}
