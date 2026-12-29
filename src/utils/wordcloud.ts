import { ISSUE_KEYWORD_THEMES } from './scoring';

export interface WordCloudItem {
  text: string;
  count: number;
  pct: number; // % of notes containing this word
  color: string;
  themeId: string | null;
  themeLabel: string;
  fontSize: number; // px
  weight: number; // 0..1 normalized
}

export interface PlacedWord extends WordCloudItem {
  x: number;
  y: number;
  width: number;
  height: number;
  rotate: 0 | -90;
}

// Comprehensive Indonesian + casual Mystery Shopper stopwords to keep only meaningful retail feedback words
const STOPWORDS = new Set([
  'yang', 'yg', 'dan', 'di', 'ke', 'dari', 'untuk', 'utk', 'dengan', 'dgn', 'pada',
  'juga', 'ini', 'itu', 'tidak', 'tdk', 'ga', 'gak', 'ngga', 'nggak', 'tak', 'bisa',
  'ada', 'saya', 'aku', 'kita', 'kami', 'saat', 'sudah', 'sdh', 'udah', 'belum', 'blm',
  'lagi', 'tapi', 'tetapi', 'namun', 'karena', 'karna', 'sebagai', 'adalah', 'ialah',
  'akan', 'atau', 'dalam', 'dlm', 'oleh', 'bila', 'jika', 'kalau', 'kalo', 'kl',
  'sangat', 'agak', 'aga', 'sedikit', 'masih', 'cukup', 'kurang', 'seperti', 'sperti',
  'hanya', 'bukan', 'semua', 'beberapa', 'bbrapa', 'bbrp', 'banyak', 'satu', 'dua', 'tiga',
  'secara', 'keseluruhan', 'overall', 'terlihat', 'memang', 'cuma', 'cuman', 'pun',
  'aja', 'saja', 'banget', 'bgt', 'trus', 'terus', 'jadi', 'mungkin', 'kira', 'segitu',
  'dulu', 'saran', 'buat', 'biar', 'agar', 'sehingga', 'walaupun', 'meski', 'misal',
  'waktu', 'skema', 'before', 'after', 'store', 'toko', 'eiger', 'area', 'bagian',
  'orang', 'org', 'tempat', 'deh', 'nih', 'kok', 'lah', 'dong', 'yah', 'sih', 'pake',
  'pakai', 'buat', 'lebih', 'paling', 'terlalu', 'pas', 'tadi', 'bikin', 'brasa', 'rasa',
  'terasa', 'tampak', 'keliatan', 'kelihatannya', 'keliatannya', 'kurangnya', 'ada', 'jadi',
  'nya', 'diatas', 'dibawah', 'depan', 'belakang', 'samping', 'sebelah', 'pojok', 'pojokan',
  'ujung', 'lain', 'lainya', 'lainnya', 'selebihnya', 'laporan', 'foto', 'menit', 'menitan',
  'mencoba', 'masuk', 'keluar', 'cari', 'lihat', 'melihat', 'liat', 'datang', 'ditemukan',
  'menemukan', 'menurut', 'sampe', 'sampai', 'apabila', 'ketika', 'sedang', 'harus', 'perlu',
  'dapat', 'bisa', 'mau', 'ingin', 'punya', 'pernah', 'sering', 'jarang', 'selalu', 'tetap',
  'sama', 'saja', 'gini', 'gitu', 'begitu', 'disini', 'disana', 'situ', 'sini', 'sana',
  'apa', 'siapa', 'dimana', 'kapan', 'kenapa', 'bagaimana', 'baiknya', 'sebaiknya', 'baik',
  'bagus', 'oke', 'okay', 'ok', 'jauh', 'dekat', 'deket', 'bawa', 'diberi', 'dikasih', 'dikasi',
  'terdapat', 'termasuk', 'tentu', 'jelasnya', 'umum', 'biasa', 'bawah', 'atas', 'kanan', 'kiri',
  'luar', 'tengah', 'antara', 'tanpa', 'selain', 'hampir', 'malah', 'bahkan', 'walaupun', 'pun',
  'sebelum', 'sesudah', 'setelah', 'lalu', 'kemudian', 'karena', 'sebab', 'akibat', 'oleh',
  'sekali', 'banget', 'betul', 'benar', 'ya', 'iya', 'nya', 'kan', 'kah', 'tah', 'per', 'dan',
  'untuk', 'yang', 'dengan', 'juga', 'visit', 'kunjungan', 'pertama', 'pertamakali', 'kali',
  'sendiri', 'sendirian', 'seorang', 'macam', 'sekitar', 'kira', 'lebih', 'kurang', 'kurang',
  'halaman', 'seperti', 'membuat', 'memberikan', 'ditunjukkan', 'diikuti', 'mengganggu', 'ganggu',
  'nyaman', 'aman', 'mudah', 'susah', 'sulit', 'terlihat', 'terkesan', 'semisal', 'sempat',
  'kayak', 'kaya', 'karena', 'kalopun', 'padahal', 'sedangkan', 'sementara', 'baik', 'cukup',
  'menjelang', 'kunjung', 'mengunjungi', 'pengunjung', 'customer', 'pelanggan', 'konsumen',
  'bulak', 'balik', 'ambil', 'mengambil', 'beli', 'membeli', 'coba', 'nyoba', 'tanya', 'bertanya',
  'jawab', 'dijawab', 'bantu', 'dibantu', 'lepasin', 'mungkin', 'hanya', 'tetapi', 'walau',
  'merupakan', 'menjadi', 'dilakukan', 'adanya', 'selama', 'sejak', 'hingga', 'sampai',
  'pun', 'maupun', 'ataupun', 'entah', 'baik', 'buruk', 'jelek', 'kurng', 'tpi', 'tp',
  'trs', 'dpt', 'sm', 'sy', 'aku', 'kamu', 'dia', 'mereka', 'kita', 'kalian', 'itu', 'ini',
  'begitu', 'sangatlah', 'agaknya', 'nanti', 'tadi', 'baru', 'lama', 'cepat', 'pelan', 'besar',
  'kecil', 'tinggi', 'rendah', 'panjang', 'pendek', 'banyak', 'dikit', 'sedikit', 'penuh',
  'sepi', 'ramai', 'normal', 'lumayan', 'biasanya', 'umumnya', 'rata', 'kira', 'cenderung',
  'no', 'non', 'all', 'the', 'and', 'for', 'with', 'from', 'that', 'this', 'very', 'good',
  'nice', 'but', 'not', 'are', 'was', 'have', 'has', 'had', 'will', 'can', 'our', 'more',
  'dibanding', 'berada', 'satupun', 'menggunakan', 'alone', 'new', 'buy', 'you', 'articlenya',
  'article', 'sign', 'disc', 'bag',
]);

// Light Indonesian normalization so typos / duplicates merge cleanly
const NORMALIZE_MAP: Record<string, string> = {
  rapih: 'rapi',
  staff: 'staf',
  stafnya: 'staf',
  staffnya: 'staf',
  karyawannya: 'karyawan',
  pelayananya: 'pelayanan',
  wc: 'toilet',
  antri: 'antre',
  antrian: 'antrean',
  pencahayaanya: 'pencahayaan',
  pencahayaannya: 'pencahayaan',
  penerangannya: 'penerangan',
  kebersihannya: 'kebersihan',
  kerapihan: 'kerapian',
  kerapihannya: 'kerapian',
  displaynya: 'display',
  produks: 'produk',
  produknya: 'produk',
  barangnya: 'barang',
  harganya: 'harga',
  lampunya: 'lampu',
  acnya: 'ac',
  parkirnya: 'parkir',
  parkiran: 'parkir',
  parkirluar: 'parkir',
  musik: 'musik',
  musiknya: 'musik',
  'kaca²': 'kaca',
  'kaca-kaca': 'kaca',
  'segi': '',
  'oun': '',
  'sperti': '',
  'tudak': '',
};

export function normalizeWordToken(raw: string): string {
  const lower = raw
    .toLowerCase()
    .replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '')
    .trim();
  if (!lower) return '';
  if (lower in NORMALIZE_MAP) return NORMALIZE_MAP[lower];
  return lower;
}

function classifyWordTheme(word: string): { themeId: string | null; themeLabel: string; color: string } {
  for (const theme of ISSUE_KEYWORD_THEMES) {
    const matched = theme.keywords.some((kw) => {
      if (kw.length <= 3) return word === kw;
      return word.includes(kw) || kw === word;
    });
    if (matched) {
      return { themeId: theme.id, themeLabel: theme.label, color: theme.color };
    }
  }
  return { themeId: null, themeLabel: 'Umum / Lainnya', color: '#334155' };
}

export interface ExtractWordCloudOptions {
  maxWords?: number;
  onlyThemeWords?: boolean;
}

/**
 * Extract top recurring terms from Mystery Shopper verbatim Insight Kunci entries.
 * Counts document frequency (how many notes mention each term at least once) so a single
 * verbose note cannot dominate the entire Wordcloud.
 */
export function extractWordCloudTerms(
  notes: string[],
  options: ExtractWordCloudOptions = {},
): WordCloudItem[] {
  const maxWords = options.maxWords ?? 50;
  const onlyThemeWords = options.onlyThemeWords ?? false;

  const validNotes = notes.filter((n) => n && n.trim().length > 0);
  if (validNotes.length === 0) return [];

  const docCounts = new Map<string, number>();

  for (const note of validNotes) {
    const uniqueInNote = new Set<string>();
    const rawTokens = note.split(/[\s,.;:!?()[\]{}"'`/\\|–—\-+&*=@#<>]+/);
    for (const raw of rawTokens) {
      const token = normalizeWordToken(raw);
      if (!token) continue;
      if (token.length < 2) continue;
      // Ignore pure numbers
      if (/^\d+$/.test(token)) continue;
      // Keep short meaningful tokens like "ac", "vm", "sb" only if length >= 2 and not stopword
      if (token.length === 2 && token !== 'ac' && token !== 'vm') continue;
      if (STOPWORDS.has(token)) continue;
      uniqueInNote.add(token);
    }

    for (const tok of uniqueInNote) {
      docCounts.set(tok, (docCounts.get(tok) ?? 0) + 1);
    }
  }

  let entries = Array.from(docCounts.entries()).map(([text, count]) => {
    const theme = classifyWordTheme(text);
    return {
      text,
      count,
      pct: Math.round((count / validNotes.length) * 100),
      ...theme,
    };
  });

  if (onlyThemeWords) {
    entries = entries.filter((e) => e.themeId !== null);
  }

  // Prefer words appearing at least twice when dataset has enough notes
  if (validNotes.length >= 10) {
    const freq2 = entries.filter((e) => e.count >= 2);
    if (freq2.length >= 12) entries = freq2;
  }

  entries.sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return a.text.localeCompare(b.text, 'id');
  });

  const top = entries.slice(0, maxWords);
  if (top.length === 0) return [];

  const minCount = top[top.length - 1].count;
  const maxCount = top[0].count;
  const range = Math.max(1, maxCount - minCount);

  return top.map((item) => {
    const rawRatio = maxCount === minCount ? 0.65 : (item.count - minCount) / range;
    // Sqrt scaling keeps mid-frequency words readable while highlighting top themes
    const weight = Math.pow(rawRatio, 0.7);
    const fontSize = Math.round(13 + weight * 30); // 13px to 43px
    return {
      ...item,
      weight,
      fontSize,
    };
  });
}

function rectsOverlap(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
  pad = 4,
): boolean {
  return !(
    a.x + a.width + pad < b.x ||
    b.x + b.width + pad < a.x ||
    a.y + a.height + pad < b.y ||
    b.y + b.height + pad < a.y
  );
}

/**
 * Deterministic collision-free Archimedean spiral placement inside an SVG canvas.
 */
export function layoutWordCloud(
  items: WordCloudItem[],
  width = 860,
  height = 330,
): PlacedWord[] {
  const placed: PlacedWord[] = [];
  const cx = width / 2;
  const cy = height / 2;
  const aspect = width / height;

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    // Deterministic slight preference for horizontal; allow occasional vertical for lower-tier visual density
    const rotate: 0 | -90 = i > 5 && i % 7 === 0 && item.text.length <= 8 ? -90 : 0;

    // Conservative text bounding-box estimation for Plus Jakarta Sans bold/medium
    const charWidth = item.fontSize * 0.61;
    const textW = Math.ceil(item.text.length * charWidth + 8);
    const textH = Math.ceil(item.fontSize * 1.18 + 4);

    const boxW = rotate === 0 ? textW : textH;
    const boxH = rotate === 0 ? textH : textW;

    let placedRect: { x: number; y: number; width: number; height: number } | null = null;
    // Archimedean spiral search from center outward
    const maxSteps = 550;
    const angleOffset = (i * 2.39996) % (Math.PI * 2); // golden angle spread

    for (let step = 0; step < maxSteps; step++) {
      const t = step * 0.24;
      const r = t * 5.2;
      const angle = angleOffset + t;
      const px = cx + Math.cos(angle) * r * aspect - boxW / 2;
      const py = cy + Math.sin(angle) * r - boxH / 2;

      if (px < 8 || py < 8 || px + boxW > width - 8 || py + boxH > height - 8) {
        continue;
      }

      const candidate = { x: px, y: py, width: boxW, height: boxH };
      if (!placed.some((p) => rectsOverlap(candidate, p, 3))) {
        placedRect = candidate;
        break;
      }
    }

    if (placedRect) {
      placed.push({
        ...item,
        x: placedRect.x,
        y: placedRect.y,
        width: placedRect.width,
        height: placedRect.height,
        rotate,
      });
    }
  }

  return placed;
}
