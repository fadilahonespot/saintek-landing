import { NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs/promises';

const API_KEY =
  process.env.APIINDONESIA_KEY ||
  process.env.NEXT_PUBLIC_APIINDONESIA_KEY ||
  'aip_live_eO2aMtgyYKrwYOScAzlmaqks5rRKXy0E';

const CACHE_TTL_MS = 3 * 24 * 60 * 60 * 1000; // 3 hari dalam milidetik (259.200.000 ms)
const CACHE_DIR = path.join(process.cwd(), 'data');
const CACHE_FILE = path.join(CACHE_DIR, 'cache-libur.json');

export const revalidate = 259200; // Cache route Next.js 3 hari (259.200 detik)

interface CacheEntry {
  year: number;
  timestamp: number;
  data: any[];
}

async function loadFileCache(): Promise<Record<string, CacheEntry>> {
  try {
    const content = await fs.readFile(CACHE_FILE, 'utf-8');
    return JSON.parse(content);
  } catch {
    try {
      const tmpContent = await fs.readFile(path.join('/tmp', 'cache-libur.json'), 'utf-8');
      return JSON.parse(tmpContent);
    } catch {
      return {};
    }
  }
}

async function saveFileCache(data: Record<string, CacheEntry>) {
  try {
    await fs.mkdir(CACHE_DIR, { recursive: true });
    await fs.writeFile(CACHE_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch {
    try {
      await fs.writeFile(path.join('/tmp', 'cache-libur.json'), JSON.stringify(data), 'utf-8');
    } catch (err) {
      console.warn('Gagal menyimpan cache disk libur:', err);
    }
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const tahunStr = searchParams.get('tahun') || new Date().getFullYear().toString();
    const tahunNum = parseInt(tahunStr, 10);

    // 1. Baca cache persisten dari file lokal
    const fileCache = await loadFileCache();
    const cachedEntry = fileCache[tahunStr];

    const isCacheValid =
      cachedEntry &&
      typeof cachedEntry.timestamp === 'number' &&
      Date.now() - cachedEntry.timestamp < CACHE_TTL_MS &&
      Array.isArray(cachedEntry.data) &&
      cachedEntry.data.length > 0;

    // Jika data untuk tahun ini sudah ada dan usianya belum lewat 3 hari, gunakan cache disk lokal
    if (isCacheValid) {
      return NextResponse.json(
        { success: true, data: cachedEntry.data, source: 'disk-cache' },
        {
          headers: {
            'Cache-Control': 'public, s-maxage=259200, stale-while-revalidate=86400',
          },
        }
      );
    }

    // 2. Jika belum ada (misal tahun baru berubah dari 2026 ke 2027) atau sudah expired > 3 hari:
    // Lakukan fetch ke upstream use.apiindonesia.id
    try {
      const response = await fetch(`https://use.apiindonesia.id/api/v1/libur?tahun=${tahunStr}`, {
        headers: {
          'x-api-key': API_KEY,
        },
      });

      if (response.ok) {
        const json = await response.json();
        if (json && Array.isArray(json.data)) {
          // Simpan data per tahun secara persisten ke file disk
          fileCache[tahunStr] = {
            year: tahunNum,
            timestamp: Date.now(),
            data: json.data,
          };
          await saveFileCache(fileCache);

          return NextResponse.json(json, {
            headers: {
              'Cache-Control': 'public, s-maxage=259200, stale-while-revalidate=86400',
            },
          });
        }
      }
    } catch (fetchErr) {
      console.error('Fetch upstream use.apiindonesia.id gagal:', fetchErr);
    }

    // 3. Fallback: Jika fetch gagal (koneksi/upstream down) tapi ada data lama di file cache untuk tahun tersebut
    if (cachedEntry && Array.isArray(cachedEntry.data)) {
      return NextResponse.json(
        { success: true, data: cachedEntry.data, source: 'stale-disk-cache' },
        { status: 200 }
      );
    }

    return NextResponse.json(
      { success: false, data: [], message: 'Gagal mengambil data hari libur dari upstream.' },
      { status: 502 }
    );
  } catch (error: any) {
    console.error('API Libur route error:', error);
    return NextResponse.json(
      { success: false, data: [], message: error?.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
