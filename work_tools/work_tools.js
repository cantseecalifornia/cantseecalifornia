const sourceText = document.getElementById('source-text');
const convertedText = document.getElementById('converted-text');
const sourceCount = document.getElementById('source-count');
const convertedCount = document.getElementById('converted-count');
const copiedBadge = document.getElementById('copied-badge');
const keepLinesBtn = document.getElementById('keep-lines-btn');

const siteUrlInput = document.getElementById('site-url');
const faviconStatus = document.getElementById('favicon-status');
const slot48 = document.getElementById('slot-48');
const slotMax = document.getElementById('slot-max');
const canvas48 = document.getElementById('canvas-48');
const canvasMax = document.getElementById('canvas-max');
const meta48 = document.getElementById('meta-48');
const metaMax = document.getElementById('meta-max');

let keepLineBreaks = false;
let copyTimer = null;
let debounceTimer = null;
let currentSearchId = 0;
let activeController = null;
let activeDomain = '';

const cyrillicMap = {
  'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'ґ': 'g', 'д': 'd',
  'е': 'e', 'є': 'ye', 'ё': 'yo', 'ж': 'zh', 'з': 'z', 'и': 'i',
  'і': 'i', 'ї': 'yi', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm',
  'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't',
  'у': 'u', 'ф': 'f', 'х': 'kh', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh',
  'щ': 'shch', 'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu',
  'я': 'ya', 'ß': 'ss', 'æ': 'ae', 'œ': 'oe', 'ø': 'o', 'ł': 'l',
  'đ': 'd', 'ð': 'd', 'þ': 'th'
};

function slugifySegment(str) {
  let out = '';
  const lower = str.toLowerCase();
  for (const ch of lower) {
    out += Object.prototype.hasOwnProperty.call(cyrillicMap, ch) ? cyrillicMap[ch] : ch;
  }
  return out
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['‘’`´ʼʻʹ′"]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function updateConversion() {
  const raw = sourceText.value;
  let result = '';

  if (keepLineBreaks) {
    result = raw
      .split(/\r?\n/)
      .map(slugifySegment)
      .join('\n');
  } else {
    result = slugifySegment(raw);
  }

  convertedText.value = result;
  sourceCount.textContent = `${raw.length} chars`;
  convertedCount.textContent = `${result.length} chars`;
}

sourceText.addEventListener('input', updateConversion);

keepLinesBtn.addEventListener('click', () => {
  keepLineBreaks = !keepLineBreaks;
  keepLinesBtn.classList.toggle('active', keepLineBreaks);
  keepLinesBtn.setAttribute('aria-pressed', String(keepLineBreaks));
  updateConversion();
});

convertedText.addEventListener('click', async () => {
  if (!convertedText.value) return;
  convertedText.select();
  try {
    await navigator.clipboard.writeText(convertedText.value);
  } catch {
    document.execCommand('copy');
  }
  copiedBadge.classList.add('visible');
  clearTimeout(copyTimer);
  copyTimer = setTimeout(() => {
    copiedBadge.classList.remove('visible');
  }, 1300);
});

function clearFaviconSlots() {
  const ctx48 = canvas48.getContext('2d');
  const ctxMax = canvasMax.getContext('2d');
  ctx48.clearRect(0, 0, canvas48.width, canvas48.height);
  ctxMax.clearRect(0, 0, canvasMax.width, canvasMax.height);
  slot48.classList.remove('has-icon');
  slotMax.classList.remove('has-icon');
  meta48.textContent = 'WEBP';
  metaMax.textContent = 'WEBP';
  activeDomain = '';
}

function extractDomain(rawInput) {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;
  const withProto = /^[a-z]+:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProto);
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host)) return null;
    const tld = host.split('.').pop();
    if (!tld || tld.length < 2) return null;
    return host;
  } catch {
    return null;
  }
}

function loadCandidateImage(url, priority, signal) {
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve(null);
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    let settled = false;

    const finish = (val) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal.removeEventListener('abort', onAbort);
      resolve(val);
    };

    const onAbort = () => {
      img.src = '';
      finish(null);
    };

    const timer = setTimeout(() => {
      img.src = '';
      finish(null);
    }, 5500);

    signal.addEventListener('abort', onAbort, { once: true });

    img.onload = () => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      if (!w || !h) {
        finish(null);
        return;
      }
      try {
        const probe = document.createElement('canvas');
        const pw = Math.min(w, 32);
        const ph = Math.min(h, 32);
        probe.width = pw;
        probe.height = ph;
        const pctx = probe.getContext('2d');
        pctx.drawImage(img, 0, 0, pw, ph);
        const data = pctx.getImageData(0, 0, pw, ph).data;
        let visiblePixels = 0;
        for (let i = 3; i < data.length; i += 4) {
          if (data[i] > 10) visiblePixels++;
        }
        if (visiblePixels === 0) {
          finish(null);
          return;
        }
        finish({ img, width: w, height: h, priority });
      } catch {
        finish(null);
      }
    };

    img.onerror = () => finish(null);
    img.src = url;
  });
}

async function fetchMicrolinkIconUrl(domain, signal) {
  const timer = setTimeout(() => {}, 4000);
  try {
    const endpoint = `https://api.microlink.io/?url=${encodeURIComponent('https://' + domain)}`;
    const res = await fetch(endpoint, { signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const json = await res.json();
    const logoUrl = json && json.data && json.data.logo && json.data.logo.url;
    if (!logoUrl || typeof logoUrl !== 'string') return null;
    return `https://wsrv.nl/?url=${encodeURIComponent(logoUrl)}&output=png`;
  } catch {
    clearTimeout(timer);
    return null;
  }
}

function renderFaviconToCanvas(canvas, img, targetW, targetH) {
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, targetW, targetH);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const scale = Math.min(targetW / img.naturalWidth, targetH / img.naturalHeight);
  const drawW = Math.round(img.naturalWidth * scale);
  const drawH = Math.round(img.naturalHeight * scale);
  const offsetX = Math.floor((targetW - drawW) / 2);
  const offsetY = Math.floor((targetH - drawH) / 2);

  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
}

async function searchFavicons(domain, searchId, signal) {
  const wsrv = (target) => `https://wsrv.nl/?url=${encodeURIComponent(target)}&output=png`;

  const directPromises = [
    loadCandidateImage(wsrv(`https://${domain}/apple-touch-icon.png`), 4, signal),
    loadCandidateImage(wsrv(`https://${domain}/apple-touch-icon-precomposed.png`), 4, signal),
    loadCandidateImage(`https://unavatar.io/${domain}?fallback=false`, 3, signal),
    loadCandidateImage(wsrv(`https://www.google.com/s2/favicons?domain=${domain}&sz=256`), 3, signal),
    loadCandidateImage(wsrv(`https://icons.duckduckgo.com/ip3/${domain}.ico`), 2, signal),
    loadCandidateImage(`https://icon.horse/icon/${domain}`, 1, signal)
  ];

  const microlinkPromise = fetchMicrolinkIconUrl(domain, signal).then((proxiedUrl) => {
    if (!proxiedUrl || signal.aborted) return null;
    return loadCandidateImage(proxiedUrl, 5, signal);
  });

  const results = await Promise.all([...directPromises, microlinkPromise]);
  if (signal.aborted || searchId !== currentSearchId) return;

  const valid = results.filter(Boolean);
  if (valid.length === 0) {
    faviconStatus.textContent = 'No favicons found for this domain.';
    return;
  }

  const hasVerifiedSource = valid.some((item) => item.priority >= 2 && item.width >= 16);
  const pool = hasVerifiedSource ? valid.filter((item) => item.priority >= 2) : valid;

  pool.sort((a, b) => {
    const areaDiff = (b.width * b.height) - (a.width * a.height);
    if (areaDiff !== 0) return areaDiff;
    return b.priority - a.priority;
  });

  const best = pool[0];
  const bestFor48 = pool.find((item) => item.width >= 48 && item.height >= 48) || best;

  renderFaviconToCanvas(canvas48, bestFor48.img, 48, 48);
  renderFaviconToCanvas(canvasMax, best.img, best.width, best.height);

  activeDomain = domain;
  meta48.textContent = 'WEBP · 48×48';
  metaMax.textContent = `WEBP · ${best.width}×${best.height}`;
  slot48.classList.add('has-icon');
  slotMax.classList.add('has-icon');
  faviconStatus.textContent = '';
}

siteUrlInput.addEventListener('input', () => {
  currentSearchId += 1;
  const searchId = currentSearchId;

  if (activeController) {
    activeController.abort();
    activeController = null;
  }
  clearTimeout(debounceTimer);
  clearFaviconSlots();

  const raw = siteUrlInput.value.trim();
  if (!raw) {
    faviconStatus.textContent = '';
    return;
  }

  const domain = extractDomain(raw);
  if (!domain) {
    faviconStatus.textContent = '';
    return;
  }

  faviconStatus.textContent = 'Searching favicons…';

  debounceTimer = setTimeout(() => {
    activeController = new AbortController();
    searchFavicons(domain, searchId, activeController.signal);
  }, 320);
});

function downloadCanvasAsWebp(canvas, filename) {
  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, 'image/webp', 0.95);
}

slot48.addEventListener('click', () => {
  if (!slot48.classList.contains('has-icon') || !activeDomain) return;
  downloadCanvasAsWebp(canvas48, `${activeDomain}-favicon-48x48.webp`);
});

slotMax.addEventListener('click', () => {
  if (!slotMax.classList.contains('has-icon') || !activeDomain) return;
  downloadCanvasAsWebp(canvasMax, `${activeDomain}-favicon-${canvasMax.width}x${canvasMax.height}.webp`);
});
