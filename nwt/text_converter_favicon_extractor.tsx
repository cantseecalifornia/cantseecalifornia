import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Type,
  Globe,
  Upload,
  Copy,
  Check,
  Download,
  RotateCcw,
  Trash2,
  Search,
  Sparkles,
  Image as ImageIcon,
  Code2,
  Keyboard,
  AlignLeft,
  Binary,
  ExternalLink,
  Layers,
  Maximize2,
  RefreshCw,
  Columns,
  FileText
} from 'lucide-react';

// ============================================================================
// УТИЛИТЫ КОНВЕРТАЦИИ ТЕКСТА
// ============================================================================

const EN_TO_RU_MAP = {
  q: 'й', w: 'ц', e: 'у', r: 'к', t: 'е', y: 'н', u: 'г', i: 'ш', o: 'щ', p: 'з', '[': 'х', ']': 'ъ',
  a: 'ф', s: 'ы', d: 'в', f: 'а', g: 'п', h: 'р', j: 'о', k: 'л', l: 'д', ';': 'ж', "'": 'э',
  z: 'я', x: 'ч', c: 'с', v: 'м', b: 'и', n: 'т', m: 'ь', ',': 'б', '.': 'ю', '/': '.', '`': 'ё',
  Q: 'Й', W: 'Ц', E: 'У', R: 'К', T: 'Е', Y: 'Н', U: 'Г', I: 'Ш', O: 'Щ', P: 'З', '{': 'Х', '}': 'Ъ',
  A: 'Ф', S: 'Ы', D: 'В', F: 'А', G: 'П', H: 'Р', J: 'О', K: 'Л', L: 'Д', ':': 'Ж', '"': 'Э',
  Z: 'Я', X: 'Ч', C: 'С', V: 'М', B: 'И', N: 'Т', M: 'Ь', '<': 'Б', '>': 'Ю', '?': ',', '~': 'Ё',
  '@': '"', '#': '№', '$': ';', '^': ':', '&': '?'
};

const RU_TO_EN_MAP = Object.entries(EN_TO_RU_MAP).reduce((acc, [en, ru]) => {
  if (!acc[ru]) acc[ru] = en;
  return acc;
}, {});

const RU_TO_LAT_MAP = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh', з: 'z', и: 'i', й: 'y',
  к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f',
  х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
  А: 'A', Б: 'B', В: 'V', Г: 'G', Д: 'D', Е: 'E', Ё: 'Yo', Ж: 'Zh', З: 'Z', И: 'I', Й: 'Y',
  К: 'K', Л: 'L', М: 'M', Н: 'N', О: 'O', П: 'P', Р: 'R', С: 'S', Т: 'T', У: 'U', Ф: 'F',
  Х: 'Kh', Ц: 'Ts', Ч: 'Ch', Ш: 'Sh', Щ: 'Shch', Ъ: '', Ы: 'Y', Ь: '', Э: 'E', Ю: 'Yu', Я: 'Ya'
};

function transliterateRuToLat(str) {
  return str.split('').map(ch => (RU_TO_LAT_MAP[ch] !== undefined ? RU_TO_LAT_MAP[ch] : ch)).join('');
}

function transliterateLatToRu(str) {
  const multi = [
    ['shch', 'щ'], ['Shch', 'Щ'], ['SHCH', 'Щ'],
    ['yo', 'ё'], ['Yo', 'Ё'], ['YO', 'Ё'],
    ['zh', 'ж'], ['Zh', 'Ж'], ['ZH', 'Ж'],
    ['kh', 'х'], ['Kh', 'Х'], ['KH', 'Х'],
    ['ts', 'ц'], ['Ts', 'Ц'], ['TS', 'Ц'],
    ['ch', 'ч'], ['Ch', 'Ч'], ['CH', 'Ч'],
    ['sh', 'ш'], ['Sh', 'Ш'], ['SH', 'Ш'],
    ['yu', 'ю'], ['Yu', 'Ю'], ['YU', 'Ю'],
    ['ya', 'я'], ['Ya', 'Я'], ['YA', 'Я']
  ];
  let res = str;
  for (const [lat, ru] of multi) {
    res = res.split(lat).join(ru);
  }
  const single = {
    a: 'а', b: 'б', v: 'в', g: 'г', d: 'д', e: 'е', z: 'з', i: 'и', y: 'й',
    k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', r: 'р', s: 'с', t: 'т',
    u: 'у', f: 'ф', h: 'х', c: 'ц', w: 'в',
    A: 'А', B: 'Б', V: 'В', G: 'Г', D: 'Д', E: 'Е', Z: 'З', I: 'И', Y: 'Й',
    K: 'К', L: 'Л', M: 'М', N: 'Н', O: 'О', P: 'П', R: 'Р', S: 'С', T: 'Т',
    U: 'У', F: 'Ф', H: 'Х', C: 'Ц', W: 'В'
  };
  return res.split('').map(ch => single[ch] || ch).join('');
}

function extractWordsForNaming(str) {
  const latinized = transliterateRuToLat(str);
  return latinized
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function swapKeyboardLayout(str) {
  let ruCount = 0;
  let enCount = 0;
  for (const ch of str) {
    if (/[а-яА-ЯёЁ]/.test(ch)) ruCount++;
    else if (/[a-zA-Z]/.test(ch)) enCount++;
  }
  const direction = enCount >= ruCount ? 'en2ru' : 'ru2en';
  return str.split('').map(ch => {
    if (direction === 'en2ru') return EN_TO_RU_MAP[ch] || ch;
    return RU_TO_EN_MAP[ch] || ch;
  }).join('');
}

function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  bytes.forEach(b => { binary += String.fromCharCode(b); });
  return btoa(binary);
}

function base64ToUtf8(b64) {
  const clean = b64.trim();
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

// Генерация валидного бинарного .ICO файла с PNG-потоком внутри
async function createIcoFromCanvas(sourceCanvas) {
  let targetCanvas = sourceCanvas;
  // Формат ICO поддерживает размеры от 1 до 256 (0 байт в заголовке означает 256px)
  if (sourceCanvas.width > 256 || sourceCanvas.height > 256) {
    targetCanvas = document.createElement('canvas');
    targetCanvas.width = 256;
    targetCanvas.height = 256;
    const ctx = targetCanvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(sourceCanvas, 0, 0, 256, 256);
  }

  const pngBlob = await new Promise(resolve => targetCanvas.toBlob(resolve, 'image/png'));
  const pngBuffer = await pngBlob.arrayBuffer();
  const pngBytes = new Uint8Array(pngBuffer);

  const headerSize = 6;
  const dirEntrySize = 16;
  const totalSize = headerSize + dirEntrySize + pngBytes.length;
  const icoBuffer = new ArrayBuffer(totalSize);
  const view = new DataView(icoBuffer);

  // ICONDIR Header
  view.setUint16(0, 0, true); // Reserved (0)
  view.setUint16(2, 1, true); // Image type: 1 = ICO
  view.setUint16(4, 1, true); // Number of images: 1

  // ICONDIRENTRY
  const w = targetCanvas.width >= 256 ? 0 : targetCanvas.width;
  const h = targetCanvas.height >= 256 ? 0 : targetCanvas.height;
  view.setUint8(6, w);                      // Width
  view.setUint8(7, h);                      // Height
  view.setUint8(8, 0);                      // Color palette
  view.setUint8(9, 0);                      // Reserved
  view.setUint16(10, 1, true);              // Color planes
  view.setUint16(12, 32, true);             // Bits per pixel (32-bit RGBA)
  view.setUint32(14, pngBytes.length, true);// Image data size
  view.setUint32(18, headerSize + dirEntrySize, true); // Offset to PNG data

  const fullBytes = new Uint8Array(icoBuffer);
  fullBytes.set(pngBytes, headerSize + dirEntrySize);

  return new Blob([icoBuffer], { type: 'image/x-icon' });
}

// Нормализация URL и извлечение чистого домена
function parseDomainInput(rawInput) {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;
  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const urlObj = new URL(withProto);
    if (!urlObj.hostname || !urlObj.hostname.includes('.')) return null;
    return {
      domain: urlObj.hostname.replace(/^www\./i, ''),
      origin: urlObj.origin,
      fullUrl: urlObj.href
    };
  } catch {
    return null;
  }
}

// ============================================================================
// СТИЛИ ПО ЭТАЛОНУ STYLE.CSS
// ============================================================================

const GLOBAL_STYLES = `
  * {
    box-sizing: border-box;
  }

  :root {
    color-scheme: dark;
  }

  body {
    margin: 0;
    min-height: 100vh;
    font-family: Inter, Segoe UI, Arial, sans-serif;
    background: #0b0d10;
    color: #e8eaed;
  }

  .tc-root {
    min-height: 100vh;
    background: #0b0d10;
    color: #e8eaed;
    font-family: Inter, Segoe UI, Arial, sans-serif;
    display: flex;
    justify-content: center;
  }

  .app {
    width: min(1180px, 100%);
    padding: 32px 20px 50px;
  }

  .app-header {
    margin-bottom: 24px;
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 18px;
    flex-wrap: wrap;
  }

  .app-header h1 {
    margin: 0;
    font-size: 28px;
    font-weight: 700;
    letter-spacing: -0.5px;
    color: #e8eaed;
  }

  .subtitle {
    margin: 7px 0 0;
    color: #8f98a3;
    font-size: 14px;
  }

  .mode-tabs {
    display: inline-flex;
    background: #111419;
    border: 1px solid #252a31;
    border-radius: 12px;
    padding: 4px;
    gap: 4px;
    box-shadow: 0 12px 40px #0004;
  }

  .mode-tab {
    border: 0;
    border-radius: 9px;
    padding: 9px 15px;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    background: transparent;
    color: #8f98a3;
    transition: all 0.15s ease;
    width: auto;
    margin: 0;
  }

  .mode-tab:hover {
    color: #e8eaed;
    background: #171b22;
  }

  .mode-tab.active {
    background: #e8eaed;
    color: #101215;
    font-weight: 700;
  }

  .grid {
    display: grid;
    grid-template-columns: 360px 1fr;
    gap: 18px;
    align-items: start;
  }

  .card {
    background: #111419;
    border: 1px solid #252a31;
    border-radius: 14px;
    box-shadow: 0 12px 40px #0004;
  }

  .controls {
    padding: 18px;
  }

  .preview {
    padding: 18px;
    min-width: 0;
  }

  .drop {
    border: 1px dashed #414852;
    border-radius: 12px;
    min-height: 112px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 16px;
    cursor: pointer;
    transition: 0.15s;
    background: #0d1014;
  }

  .drop:hover,
  .drop.drag {
    border-color: #77818d;
    background: #12161b;
  }

  .drop strong {
    display: block;
    font-size: 14px;
    margin-bottom: 5px;
    color: #e8eaed;
  }

  .drop span {
    display: block;
    color: #7f8995;
    font-size: 12px;
  }

  .row {
    margin-top: 16px;
  }

  .row:first-child {
    margin-top: 0;
  }

  .field-label {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 12px;
    color: #8f98a3;
    margin-bottom: 7px;
  }

  .tc-input,
  .tc-select,
  .tc-textarea {
    width: 100%;
    background: #0c0f13;
    border: 1px solid #30363e;
    color: #e8eaed;
    border-radius: 9px;
    padding: 11px 12px;
    font-size: 13px;
    font-family: inherit;
    outline: none;
    transition: border-color 0.15s ease;
  }

  .tc-input:focus,
  .tc-select:focus,
  .tc-textarea:focus {
    border-color: #77818d;
  }

  .tc-textarea {
    min-height: 410px;
    resize: vertical;
    line-height: 1.6;
    font-size: 14px;
  }

  .info {
    margin-top: 14px;
    padding: 12px;
    border-radius: 9px;
    background: #0c0f13;
    border: 1px solid #1d2229;
    color: #8f98a3;
    font-size: 12px;
    line-height: 1.55;
  }

  .btn-primary {
    border: 0;
    border-radius: 9px;
    padding: 11px 14px;
    font-size: 13px;
    font-weight: 700;
    font-family: inherit;
    cursor: pointer;
    background: #e8eaed;
    color: #101215;
    width: 100%;
    margin-top: 16px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    transition: opacity 0.15s ease, transform 0.1s ease;
  }

  .btn-primary:hover:not(:disabled) {
    opacity: 0.92;
  }

  .btn-primary:active:not(:disabled) {
    transform: translateY(1px);
  }

  .btn-primary:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }

  .btn-secondary {
    border: 1px solid #30363e;
    border-radius: 9px;
    padding: 9px 12px;
    font-size: 12px;
    font-weight: 600;
    font-family: inherit;
    cursor: pointer;
    background: #161a20;
    color: #e8eaed;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    transition: all 0.15s ease;
  }

  .btn-secondary:hover:not(:disabled) {
    background: #1e242c;
    border-color: #49525e;
  }

  .btn-secondary:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }

  .btn-secondary.active-chip {
    background: #e8eaed;
    color: #101215;
    border-color: #e8eaed;
  }

  .action-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 7px;
  }

  .action-btn {
    border: 1px solid #292f38;
    border-radius: 8px;
    padding: 8px 10px;
    font-size: 12px;
    font-weight: 500;
    font-family: inherit;
    cursor: pointer;
    background: #0d1014;
    color: #d7dce2;
    text-align: left;
    transition: all 0.14s ease;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }

  .action-btn:hover {
    background: #171c23;
    border-color: #4a5360;
    color: #ffffff;
  }

  .cat-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 10px;
  }

  .cat-pill {
    border: 1px solid #2b313a;
    background: #0c0f13;
    color: #8f98a3;
    border-radius: 8px;
    padding: 6px 9px;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    transition: 0.15s;
  }

  .cat-pill:hover {
    color: #e8eaed;
    border-color: #454e5b;
  }

  .cat-pill.active {
    background: #e8eaed;
    color: #101215;
    border-color: #e8eaed;
  }

  .progress {
    height: 5px;
    background: #252a31;
    border-radius: 99px;
    overflow: hidden;
    margin-top: 14px;
  }

  .progress i {
    display: block;
    height: 100%;
    background: #e8eaed;
    transition: width 0.2s ease;
  }

  .status {
    margin-top: 10px;
    font-size: 12px;
    color: #9da6b0;
    min-height: 18px;
  }

  .preview-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 12px;
  }

  .preview-head b {
    font-size: 13px;
    color: #e8eaed;
  }

  .preview-head span {
    font-size: 12px;
    color: #7f8995;
  }

  .canvas-wrap {
    background:
      repeating-conic-gradient(#171b20 0 25%, #121519 0 50%) 50% / 20px 20px;
    border: 1px solid #252a31;
    border-radius: 10px;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 320px;
    padding: 24px;
    position: relative;
  }

  .hint {
    margin-top: 12px;
    color: #747e89;
    font-size: 11px;
    line-height: 1.5;
  }

  .asset-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    gap: 10px;
    margin-bottom: 16px;
  }

  .asset-card {
    background: #0c0f13;
    border: 1px solid #252a31;
    border-radius: 10px;
    padding: 10px;
    cursor: pointer;
    transition: all 0.15s ease;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .asset-card:hover {
    border-color: #535d6b;
    background: #12171e;
  }

  .asset-card.selected {
    border-color: #e8eaed;
    background: #161b23;
    box-shadow: 0 0 0 1px #e8eaed inset;
  }

  .asset-thumb {
    height: 64px;
    border-radius: 7px;
    background:
      repeating-conic-gradient(#171b20 0 25%, #121519 0 50%) 50% / 14px 14px;
    border: 1px solid #20252c;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 8px;
    overflow: hidden;
  }

  .asset-thumb img {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
  }

  .stats-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }

  .stat-item {
    background: #11151b;
    border: 1px solid #1e242c;
    border-radius: 7px;
    padding: 7px 9px;
  }

  .stat-item strong {
    display: block;
    color: #e8eaed;
    font-size: 14px;
    font-weight: 700;
  }

  .stat-item span {
    font-size: 11px;
    color: #7f8995;
  }

  .code-snippet {
    background: #0c0f13;
    border: 1px solid #252a31;
    border-radius: 9px;
    padding: 11px 12px;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
    color: #cfd6de;
    overflow-x: auto;
    white-space: pre-wrap;
    word-break: break-all;
  }

  @media (max-width: 850px) {
    .grid {
      grid-template-columns: 1fr;
    }
    .app-header {
      align-items: flex-start;
    }
  }
`;

// ============================================================================
// КОМПОНЕНТ 1: ДОРАБОТАННЫЙ КОНВЕРТЕР ТЕКСТА
// ============================================================================

const INITIAL_SAMPLE_TEXT = `Привет! Это обновлённый инструмент Text Converter в тёмном минималистичном стиле.
Вы можете загрузить .txt, .md, .json или .csv файл, изменить регистр, сгенерировать camelCase или URL-slug, исправить раскладку (например: ghbdtn vbh) и очистить лишние строки.`;

function TextConverterTool() {
  const [text, setText] = useState(INITIAL_SAMPLE_TEXT);
  const [previousText, setPreviousText] = useState('');
  const [history, setHistory] = useState([]);
  const [activeCategory, setActiveCategory] = useState('case');
  const [lastAction, setLastAction] = useState('Исходный текст');
  const [statusMsg, setStatusMsg] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [copied, setCopied] = useState(false);
  const [compareMode, setCompareMode] = useState(false);

  // Поиск и замена
  const [findQuery, setFindQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [useRegex, setUseRegex] = useState(false);
  const [caseSensitive, setCaseSensitive] = useState(false);

  const fileInputRef = useRef(null);

  const applyTransform = useCallback((label, transformFn) => {
    try {
      const next = transformFn(text);
      if (next === text) {
        setStatusMsg(`«${label}»: изменений не требуется`);
        return;
      }
      setHistory(prev => [...prev.slice(-24), text]);
      setPreviousText(text);
      setText(next);
      setLastAction(label);
      setStatusMsg(`Применено: ${label}`);
    } catch (err) {
      setStatusMsg(`Ошибка преобразования: ${err.message || 'некорректные данные'}`);
    }
  }, [text]);

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory(h => h.slice(0, -1));
    setText(prev);
    setLastAction('Отмена действия');
    setStatusMsg('Возвращено предыдущее состояние');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setStatusMsg('Результат скопирован в буфер обмена');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setStatusMsg('Не удалось скопировать текст');
    }
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `converted-text-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Файл .txt успешно сохранен');
  };

  const handleFileRead = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = String(e.target?.result || '');
      setHistory(prev => [...prev.slice(-24), text]);
      setPreviousText(text);
      setText(content);
      setLastAction(`Загружен файл: ${file.name}`);
      setStatusMsg(`Файл «${file.name}» загружен (${(file.size / 1024).toFixed(1)} КБ)`);
    };
    reader.onerror = () => setStatusMsg('Ошибка чтения файла');
    reader.readAsText(file, 'utf-8');
  };

  const handleFindReplace = () => {
    if (!findQuery) {
      setStatusMsg('Введите строку или регулярное выражение для поиска');
      return;
    }
    applyTransform('Поиск и замена', (current) => {
      const flags = caseSensitive ? 'g' : 'gi';
      if (useRegex) {
        const regex = new RegExp(findQuery, flags);
        return current.replace(regex, replaceQuery);
      } else {
        const escaped = findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(escaped, flags);
        return current.replace(regex, replaceQuery);
      }
    });
  };

  // Статистика текста
  const stats = useMemo(() => {
    const chars = text.length;
    const charsNoSpaces = text.replace(/\s/g, '').length;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const lines = text.length === 0 ? 0 : text.split(/\r\n|\r|\n/).length;
    const bytes = new TextEncoder().encode(text).length;
    const readSeconds = Math.max(1, Math.ceil((words / 200) * 60));
    const readTime = words === 0 ? '0 сек' : readSeconds < 60 ? `~${readSeconds} сек` : `~${Math.ceil(readSeconds / 60)} мин`;
    return { chars, charsNoSpaces, words, lines, bytes, readTime };
  }, [text]);

  const categories = [
    { id: 'case', label: 'Регистр', icon: Type },
    { id: 'code', label: 'Код / Slug', icon: Code2 },
    { id: 'lang', label: 'Раскладка', icon: Keyboard },
    { id: 'clean', label: 'Строки', icon: AlignLeft },
    { id: 'encode', label: 'Кодировка', icon: Binary }
  ];

  const transformsByCategory = {
    case: [
      { label: 'ВЕРХНИЙ РЕГИСТР', fn: s => s.toUpperCase() },
      { label: 'нижний регистр', fn: s => s.toLowerCase() },
      {
        label: 'Заглавные Слова',
        fn: s => s.toLowerCase().replace(/(^|\s|-|_)(\S)/g, (_, p1, p2) => p1 + p2.toUpperCase())
      },
      {
        label: 'Как в предложениях',
        fn: s => s.toLowerCase().replace(/(^\s*|[.!?]\s+)([^\s])/g, (_, p1, p2) => p1 + p2.toUpperCase())
      },
      {
        label: 'иНВЕРСИЯ рЕГИСТРА',
        fn: s => s.split('').map(c => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join('')
      },
      {
        label: 'ЗаБоРчИкОм',
        fn: s => {
          let i = 0;
          return s.split('').map(c => {
            if (/\s/.test(c)) return c;
            return (i++ % 2 === 0) ? c.toUpperCase() : c.toLowerCase();
          }).join('');
        }
      }
    ],
    code: [
      {
        label: 'camelCase',
        fn: s => {
          const words = extractWordsForNaming(s);
          return words.map((w, idx) => idx === 0 ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1).toLowerCase()).join('');
        }
      },
      {
        label: 'PascalCase',
        fn: s => extractWordsForNaming(s).map(w => w[0].toUpperCase() + w.slice(1).toLowerCase()).join('')
      },
      {
        label: 'snake_case',
        fn: s => extractWordsForNaming(s).map(w => w.toLowerCase()).join('_')
      },
      {
        label: 'CONSTANT_CASE',
        fn: s => extractWordsForNaming(s).map(w => w.toUpperCase()).join('_')
      },
      {
        label: 'kebab-case',
        fn: s => extractWordsForNaming(s).map(w => w.toLowerCase()).join('-')
      },
      {
        label: 'URL Slug (RU→EN)',
        fn: s => transliterateRuToLat(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
      }
    ],
    lang: [
      { label: 'Раскладка EN ↔ RU', fn: s => swapKeyboardLayout(s) },
      { label: 'Транслит RU → LAT', fn: s => transliterateRuToLat(s) },
      { label: 'Транслит LAT → RU', fn: s => transliterateLatToRu(s) },
      { label: 'Кавычки «ёлочки»', fn: s => s.replace(/"([^"]*)"/g, '«$1»') },
      { label: 'Прямые кавычки "..."', fn: s => s.replace(/[«»„“”]/g, '"') },
      { label: 'Тире и спецпробелы', fn: s => s.replace(/\u00A0/g, ' ').replace(/\s--\s/g, ' — ') }
    ],
    clean: [
      {
        label: 'Лишние пробелы',
        fn: s => s.split('\n').map(line => line.replace(/[ \t]+/g, ' ').trim()).join('\n')
      },
      {
        label: 'Удалить пустые строки',
        fn: s => s.split(/\r?\n/).filter(line => line.trim().length > 0).join('\n')
      },
      {
        label: 'Удалить дубликаты',
        fn: s => Array.from(new Set(s.split(/\r?\n/))).join('\n')
      },
      {
        label: 'Сортировка А → Я',
        fn: s => s.split(/\r?\n/).sort((a, b) => a.localeCompare(b, 'ru')).join('\n')
      },
      {
        label: 'Сортировка Я → А',
        fn: s => s.split(/\r?\n/).sort((a, b) => b.localeCompare(a, 'ru')).join('\n')
      },
      {
        label: 'Пронумеровать строки',
        fn: s => s.split(/\r?\n/).map((line, i) => `${i + 1}. ${line}`).join('\n')
      },
      {
        label: 'Обратный порядок строк',
        fn: s => s.split(/\r?\n/).reverse().join('\n')
      },
      {
        label: 'Развернуть символы',
        fn: s => Array.from(s).reverse().join('')
      }
    ],
    encode: [
      { label: 'Base64 Encode', fn: s => utf8ToBase64(s) },
      { label: 'Base64 Decode', fn: s => base64ToUtf8(s) },
      { label: 'URL Encode', fn: s => encodeURIComponent(s) },
      { label: 'URL Decode', fn: s => decodeURIComponent(s) },
      {
        label: 'HTML Escape',
        fn: s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
      },
      {
        label: 'JSON Форматирование',
        fn: s => JSON.stringify(JSON.parse(s), null, 2)
      }
    ]
  };

  return (
    <div className="grid">
      {/* Левая колонка управления */}
      <div className="card controls">
        <div
          className={`drop ${isDragging ? 'drag' : ''}`}
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const file = e.dataTransfer.files?.[0];
            handleFileRead(file);
          }}
        >
          <Upload size={20} color="#8f98a3" style={{ marginBottom: 8 }} />
          <strong>Перетащите текстовый файл</strong>
          <span>или нажмите для выбора (.txt, .md, .json, .csv)</span>
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.md,.json,.csv,.log,.html,.xml,.js,.ts,.css"
            style={{ display: 'none' }}
            onChange={(e) => handleFileRead(e.target.files?.[0])}
          />
        </div>

        {/* Категории преобразований */}
        <div className="row">
          <div className="field-label">
            <span>Инструменты преобразования</span>
            <span style={{ color: '#747e89' }}>{transformsByCategory[activeCategory].length} опций</span>
          </div>
          <div className="cat-pills">
            {categories.map(cat => {
              const Icon = cat.icon;
              return (
                <button
                  key={cat.id}
                  type="button"
                  className={`cat-pill ${activeCategory === cat.id ? 'active' : ''}`}
                  onClick={() => setActiveCategory(cat.id)}
                >
                  <Icon size={12} />
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="action-grid">
            {transformsByCategory[activeCategory].map((item, idx) => (
              <button
                key={idx}
                type="button"
                className="action-btn"
                onClick={() => applyTransform(item.label, item.fn)}
              >
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Поиск и замена */}
        <div className="row" style={{ borderTop: '1px solid #20252c', paddingTop: 14 }}>
          <div className="field-label">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Search size={12} /> Поиск и замена
            </span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                onClick={() => setCaseSensitive(v => !v)}
                style={{
                  border: '1px solid #30363e',
                  background: caseSensitive ? '#e8eaed' : '#0c0f13',
                  color: caseSensitive ? '#101215' : '#8f98a3',
                  borderRadius: 6,
                  padding: '2px 6px',
                  fontSize: 10,
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
                title="Учитывать регистр"
              >
                Aa
              </button>
              <button
                type="button"
                onClick={() => setUseRegex(v => !v)}
                style={{
                  border: '1px solid #30363e',
                  background: useRegex ? '#e8eaed' : '#0c0f13',
                  color: useRegex ? '#101215' : '#8f98a3',
                  borderRadius: 6,
                  padding: '2px 6px',
                  fontSize: 10,
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
                title="Регулярные выражения (RegExp)"
              >
                .*
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <input
              type="text"
              className="tc-input"
              placeholder={useRegex ? 'RegExp шаблон...' : 'Найти...'}
              value={findQuery}
              onChange={e => setFindQuery(e.target.value)}
            />
            <input
              type="text"
              className="tc-input"
              placeholder="Заменить на..."
              value={replaceQuery}
              onChange={e => setReplaceQuery(e.target.value)}
            />
          </div>

          <button
            type="button"
            className="btn-secondary"
            style={{ width: '100%', marginTop: 8 }}
            onClick={handleFindReplace}
          >
            Заменить все совпадения
          </button>
        </div>

        {/* Блок статистики */}
        <div className="info">
          <div style={{ marginBottom: 8, fontWeight: 600, color: '#cfd6de', display: 'flex', justifyContent: 'space-between' }}>
            <span>Статистика текста</span>
            <span style={{ color: '#7f8995', fontWeight: 400 }}>Чтение: {stats.readTime}</span>
          </div>
          <div className="stats-grid">
            <div className="stat-item">
              <strong>{stats.chars.toLocaleString('ru-RU')}</strong>
              <span>Символов всего</span>
            </div>
            <div className="stat-item">
              <strong>{stats.charsNoSpaces.toLocaleString('ru-RU')}</strong>
              <span>Без пробелов</span>
            </div>
            <div className="stat-item">
              <strong>{stats.words.toLocaleString('ru-RU')}</strong>
              <span>Слов</span>
            </div>
            <div className="stat-item">
              <strong>{stats.lines.toLocaleString('ru-RU')} / {(stats.bytes / 1024).toFixed(1)} КБ</strong>
              <span>Строк / UTF-8</span>
            </div>
          </div>
        </div>

        {statusMsg && <div className="status">{statusMsg}</div>}
      </div>

      {/* Правая рабочая зона */}
      <div className="card preview">
        <div className="preview-head">
          <div>
            <b>Рабочая область текста</b>
            <span style={{ marginLeft: 10 }}>{lastAction}</span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
            <button
              type="button"
              className={`btn-secondary ${compareMode ? 'active-chip' : ''}`}
              onClick={() => setCompareMode(v => !v)}
              disabled={!previousText}
              title="Показать сравнение До и После"
            >
              <Columns size={14} />
              До / После
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={handleUndo}
              disabled={history.length === 0}
            >
              <RotateCcw size={14} />
              Отменить ({history.length})
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                if (!text) return;
                setHistory(prev => [...prev.slice(-24), text]);
                setPreviousText(text);
                setText('');
                setLastAction('Очищено');
                setStatusMsg('Поле текста очищено');
              }}
              disabled={!text}
            >
              <Trash2 size={14} />
              Очистить
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={handleDownloadTxt}
              disabled={!text}
            >
              <Download size={14} />
              .txt
            </button>
            <button
              type="button"
              className="btn-secondary"
              style={{
                background: copied ? '#1d3626' : '#e8eaed',
                color: copied ? '#8ce99a' : '#101215',
                borderColor: copied ? '#2b593a' : '#e8eaed',
                fontWeight: 700
              }}
              onClick={handleCopy}
              disabled={!text}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'Скопировано' : 'Копировать'}
            </button>
          </div>
        </div>

        {compareMode && previousText ? (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <div className="field-label"><span>До последнего действия</span></div>
              <textarea
                className="tc-textarea"
                value={previousText}
                readOnly
                style={{ opacity: 0.78 }}
              />
            </div>
            <div>
              <div className="field-label"><span>Текущий результат (редактируемый)</span></div>
              <textarea
                className="tc-textarea"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Введите или вставьте текст..."
              />
            </div>
          </div>
        ) : (
          <textarea
            className="tc-textarea"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Введите, вставьте текст или перетащите текстовый файл в левую панель..."
          />
        )}

        <div className="hint">
          Подсказка: функция «Раскладка EN ↔ RU» автоматически определяет язык ошибочно набранного текста (например, <code>ghbdtn</code> → <code>привет</code>), а генератор URL Slug транслитерирует кириллицу по стандарту для чистых веб-адресов.
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// КОМПОНЕНТ 2: ИЗВЛЕЧЕНИЕ FAVICON И ЛОГОТИПА САЙТА С ВЫБОРОМ РАЗРЕШЕНИЯ
// ============================================================================

const PRESET_RESOLUTIONS = [
  { value: '16', label: '16 × 16 px — Классический Favicon вкладки' },
  { value: '32', label: '32 × 32 px — Стандарт Retina Favicon' },
  { value: '48', label: '48 × 48 px — Ярлык рабочего стола Windows' },
  { value: '64', label: '64 × 64 px — Увеличенная иконка интерфейса' },
  { value: '128', label: '128 × 128 px — Chrome Web Store / Каталоги' },
  { value: '180', label: '180 × 180 px — Apple Touch Icon (iOS / Safari)' },
  { value: '192', label: '192 × 192 px — Android / PWA Manifest' },
  { value: '256', label: '256 × 256 px — Максимальный размер .ICO' },
  { value: '512', label: '512 × 512 px — Высокое разрешение / Логотип' },
  { value: 'custom', label: 'Своё разрешение (произвольный размер)...' }
];

const QUICK_SITES = [
  'github.com',
  'figma.com',
  'wikipedia.org',
  'vercel.com',
  'developer.mozilla.org'
];

function FaviconLogoTool() {
  const [urlInput, setUrlInput] = useState('https://github.com');
  const [resolutionPreset, setResolutionPreset] = useState('256');
  const [customWidth, setCustomWidth] = useState(300);
  const [customHeight, setCustomHeight] = useState(300);

  const [assetFilter, setAssetFilter] = useState('all'); // all | favicon | logo
  const [exportFormat, setExportFormat] = useState('png'); // png | webp | ico
  const [bgMode, setBgMode] = useState('transparent'); // transparent | dark | white | custom
  const [customBgColor, setCustomBgColor] = useState('#181c24');
  const [paddingPercent, setPaddingPercent] = useState(0);

  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMsg, setStatusMsg] = useState('Готов к извлечению ассетов');
  const [siteMeta, setSiteMeta] = useState(null);
  const [assets, setAssets] = useState([]);
  const [selectedAssetId, setSelectedAssetId] = useState(null);
  const [naturalSize, setNaturalSize] = useState(null);
  const [viewMode, setViewMode] = useState('fit'); // fit | actual | multi
  const [copiedCode, setCopiedCode] = useState(false);
  const [canvasReady, setCanvasReady] = useState(false);

  const mainCanvasRef = useRef(null);
  const loadedImageRef = useRef(null);

  const targetDimensions = useMemo(() => {
    if (resolutionPreset === 'custom') {
      return {
        width: Math.max(8, Math.min(2048, Number(customWidth) || 256)),
        height: Math.max(8, Math.min(2048, Number(customHeight) || 256))
      };
    }
    const size = Number(resolutionPreset) || 256;
    return { width: size, height: size };
  }, [resolutionPreset, customWidth, customHeight]);

  // Построение прокси-ссылки с CORS заголовками для чистого экспорта с Canvas
  const buildCorsSafeUrl = useCallback((rawUrl, targetSize = 512) => {
    if (!rawUrl) return '';
    if (rawUrl.startsWith('data:')) return rawUrl;
    return `https://wsrv.nl/?url=${encodeURIComponent(rawUrl)}&w=${targetSize}&h=${targetSize}&fit=contain&output=png`;
  }, []);

  // Извлечение иконки и логотипа с сайта
  const extractSiteAssets = useCallback(async (targetSiteInput) => {
    const parsed = parseDomainInput(targetSiteInput);
    if (!parsed) {
      setStatusMsg('Укажите корректный адрес сайта или домен (например, github.com)');
      return;
    }

    setLoading(true);
    setProgress(18);
    setStatusMsg(`Анализ домена ${parsed.domain} и поиск иконок...`);

    const { domain, fullUrl, origin } = parsed;

    // Формируем базовые проверенные источники Favicon и логотипа бренда
    const candidateList = [
      {
        id: 'iconhorse-hd',
        title: 'Логотип / HD Иконка',
        provider: 'Icon Horse HD',
        category: 'logo',
        badge: 'HD Brand Icon',
        directUrl: `https://icon.horse/icon/${domain}`
      },
      {
        id: 'google-s2-256',
        title: 'Favicon (Высокое разрешение)',
        provider: 'Google S2 (256px)',
        category: 'favicon',
        badge: 'Favicon 256px',
        directUrl: `https://www.google.com/s2/favicons?domain=${domain}&sz=256`
      },
      {
        id: 'unavatar-logo',
        title: 'Аватар / Логотип бренда',
        provider: 'Unavatar Brand',
        category: 'logo',
        badge: 'Brand Logo',
        directUrl: `https://unavatar.io/${domain}?fallback=false`
      },
      {
        id: 'duckduckgo-ico',
        title: 'Оригинальный Favicon',
        provider: 'DuckDuckGo Icons',
        category: 'favicon',
        badge: 'Standard ICO',
        directUrl: `https://icons.duckduckgo.com/ip3/${domain}.ico`
      },
      {
        id: 'apple-touch',
        title: 'Apple Touch Icon',
        provider: 'Прямой /apple-touch-icon.png',
        category: 'logo',
        badge: 'Apple Touch',
        directUrl: `${origin}/apple-touch-icon.png`
      }
    ];

    setProgress(48);

    // Запрашиваем реальные метаданные сайта через Microlink API (логотип из разметки, OpenGraph, название)
    let metaInfo = {
      domain,
      title: domain,
      description: '',
      publisher: ''
    };

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5500);
      const res = await fetch(`https://api.microlink.io/?url=${encodeURIComponent(fullUrl)}`, {
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const json = await res.json();
        if (json?.status === 'success' && json?.data) {
          const d = json.data;
          metaInfo = {
            domain,
            title: d.title || domain,
            description: d.description || '',
            publisher: d.publisher || ''
          };

          if (d.logo?.url) {
            candidateList.unshift({
              id: 'microlink-official-logo',
              title: 'Официальный логотип сайта',
              provider: `Метаданные сайта (${ (d.logo.type || 'IMG').toUpperCase() })`,
              category: 'logo',
              badge: d.logo.width ? `${d.logo.width}×${d.logo.height}` : 'Official Logo',
              directUrl: d.logo.url
            });
          }

          if (d.image?.url && d.image.url !== d.logo?.url) {
            candidateList.push({
              id: 'opengraph-cover',
              title: 'OpenGraph / Соцсети баннер',
              provider: 'og:image мета-тег',
              category: 'logo',
              badge: 'OpenGraph',
              directUrl: d.image.url
            });
          }
        }
      }
    } catch {
      // В случае недоступности API спокойно работаем на прямых провайдерах иконок
    }

    setProgress(82);

    // Удаляем возможные дубликаты по URL
    const seenUrls = new Set();
    const uniqueCandidates = candidateList.filter(item => {
      if (!item.directUrl || seenUrls.has(item.directUrl)) return false;
      seenUrls.add(item.directUrl);
      return true;
    });

    setSiteMeta(metaInfo);
    setAssets(uniqueCandidates);
    setSelectedAssetId(uniqueCandidates[0]?.id || null);
    setProgress(100);
    setStatusMsg(`Найдено источников для ${domain}: ${uniqueCandidates.length}`);

    setTimeout(() => {
      setLoading(false);
    }, 250);
  }, []);

  // Первичный запуск для демонстрации сразу при открытии вкладки
  useEffect(() => {
    extractSiteAssets('https://github.com');
  }, [extractSiteAssets]);

  const filteredAssets = useMemo(() => {
    if (assetFilter === 'all') return assets;
    return assets.filter(a => a.category === assetFilter);
  }, [assets, assetFilter]);

  const selectedAsset = useMemo(() => {
    return assets.find(a => a.id === selectedAssetId) || filteredAssets[0] || assets[0] || null;
  }, [assets, filteredAssets, selectedAssetId]);

  // Отрисовка текущего выбранного изображения на Canvas с учетом разрешения, фона и отступов
  const drawOnCanvas = useCallback((imgElement) => {
    const canvas = mainCanvasRef.current;
    if (!canvas || !imgElement) return;

    const { width, height } = targetDimensions;
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, width, height);

    // Заливка фона при необходимости
    if (bgMode !== 'transparent') {
      ctx.fillStyle =
        bgMode === 'white' ? '#ffffff' :
        bgMode === 'dark' ? '#0b0d10' :
        customBgColor;
      ctx.fillRect(0, 0, width, height);
    }

    // Расчёт вписывания с сохранением пропорций и отступом (padding)
    const padX = Math.round((width * paddingPercent) / 100);
    const padY = Math.round((height * paddingPercent) / 100);
    const availW = Math.max(1, width - padX * 2);
    const availH = Math.max(1, height - padY * 2);

    const srcW = imgElement.naturalWidth || width;
    const srcH = imgElement.naturalHeight || height;
    const scale = Math.min(availW / srcW, availH / srcH);

    const drawW = srcW * scale;
    const drawH = srcH * scale;
    const offsetX = (width - drawW) / 2;
    const offsetY = (height - drawH) / 2;

    // Для пиксельных иконок 16x16 / 32x32 сохраняем четкость краев
    ctx.imageSmoothingEnabled = width > 32;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(imgElement, offsetX, offsetY, drawW, drawH);
    setCanvasReady(true);
  }, [targetDimensions, bgMode, customBgColor, paddingPercent]);

  // Загрузка выбранного ассета в память с обходом CORS
  useEffect(() => {
    if (!selectedAsset) return;
    let cancelled = false;
    setCanvasReady(false);

    const loadWithFallback = async () => {
      const tryLoad = (src) => new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
      });

      try {
        // Сначала пробуем через надежный графический CORS-прокси в высоком качестве
        const proxiedUrl = buildCorsSafeUrl(selectedAsset.directUrl, 512);
        const img = await tryLoad(proxiedUrl);
        if (cancelled) return;
        loadedImageRef.current = img;
        setNaturalSize({ w: img.naturalWidth, h: img.naturalHeight });
        drawOnCanvas(img);
      } catch {
        try {
          // Фолбэк на прямой URL с crossOrigin, либо резервный Google S2 через прокси
          const fallbackDomain = siteMeta?.domain || 'github.com';
          const backupSrc = buildCorsSafeUrl(`https://www.google.com/s2/favicons?domain=${fallbackDomain}&sz=256`, 256);
          const img = await tryLoad(backupSrc);
          if (cancelled) return;
          loadedImageRef.current = img;
          setNaturalSize({ w: img.naturalWidth, h: img.naturalHeight });
          drawOnCanvas(img);
        } catch {
          if (!cancelled) {
            setStatusMsg('Не удалось отрисовать выбранный источник — выберите соседний вариант');
          }
        }
      }
    };

    loadWithFallback();
    return () => { cancelled = true; };
  }, [selectedAsset, buildCorsSafeUrl, siteMeta, drawOnCanvas]);

  // Перерисовка при смене разрешения, фона или отступов без повторного сетевого запроса
  useEffect(() => {
    if (loadedImageRef.current) {
      drawOnCanvas(loadedImageRef.current);
    }
  }, [targetDimensions, bgMode, customBgColor, paddingPercent, drawOnCanvas]);

  // Скачивание в выбранном разрешении и формате (PNG / WEBP / ICO)
  const handleDownloadImage = async () => {
    const canvas = mainCanvasRef.current;
    if (!canvas || !canvasReady) return;

    try {
      const safeDomain = (siteMeta?.domain || 'site').replace(/[^a-z0-9.-]/gi, '_');
      const { width, height } = targetDimensions;
      let blob;
      let ext = exportFormat;

      if (exportFormat === 'ico') {
        blob = await createIcoFromCanvas(canvas);
        ext = 'ico';
      } else {
        const mime = exportFormat === 'webp' ? 'image/webp' : 'image/png';
        blob = await new Promise((resolve, reject) => {
          canvas.toBlob(b => (b ? resolve(b) : reject(new Error('Canvas export error'))), mime, 0.95);
        });
      }

      const downloadUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      const dimLabel = exportFormat === 'ico' && (width > 256 || height > 256) ? '256x256' : `${width}x${height}`;
      a.download = `${safeDomain}-${selectedAsset?.category || 'icon'}-${dimLabel}.${ext}`;
      a.click();
      URL.revokeObjectURL(downloadUrl);

      setStatusMsg(`Скачан файл ${a.download}`);
    } catch {
      setStatusMsg('Ошибка при экспорте изображения. Попробуйте другой источник из списка.');
    }
  };

  const htmlSnippet = useMemo(() => {
    const { width, height } = targetDimensions;
    const domain = siteMeta?.domain || 'example.com';
    if (exportFormat === 'ico') {
      return `<link rel="icon" type="image/x-icon" href="/favicon.ico" sizes="${Math.min(width, 256)}x${Math.min(height, 256)}" />`;
    }
    const rel = width === 180 ? 'apple-touch-icon' : 'icon';
    const mime = exportFormat === 'webp' ? 'image/webp' : 'image/png';
    return `<link rel="${rel}" type="${mime}" sizes="${width}x${height}" href="/${domain}-${width}x${height}.${exportFormat}" />`;
  }, [targetDimensions, exportFormat, siteMeta]);

  const handleCopyHtml = async () => {
    try {
      await navigator.clipboard.writeText(htmlSnippet);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="grid">
      {/* Левая панель настроек */}
      <div className="card controls">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            extractSiteAssets(urlInput);
          }}
        >
          <div className="row">
            <div className="field-label">
              <span>Ссылка на сайт или домен</span>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="text"
                className="tc-input"
                placeholder="https://github.com или figma.com"
                value={urlInput}
                onChange={e => setUrlInput(e.target.value)}
              />
            </div>

            {/* Быстрые примеры доменов */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 8 }}>
              {QUICK_SITES.map(site => (
                <button
                  key={site}
                  type="button"
                  onClick={() => {
                    setUrlInput(`https://${site}`);
                    extractSiteAssets(`https://${site}`);
                  }}
                  style={{
                    background: '#0c0f13',
                    border: '1px solid #282e37',
                    color: '#8f98a3',
                    borderRadius: 6,
                    padding: '3px 7px',
                    fontSize: 11,
                    cursor: 'pointer'
                  }}
                >
                  {site}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="btn-primary"
            disabled={loading}
            style={{ marginTop: 12 }}
          >
            <RefreshCw size={15} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
            {loading ? 'Поиск и загрузка...' : 'Найти Favicon и логотип'}
          </button>
        </form>

        {/* Выбор разрешения */}
        <div className="row">
          <div className="field-label">
            <span>Целевое разрешение экспорта</span>
            <strong style={{ color: '#e8eaed' }}>{targetDimensions.width}×{targetDimensions.height} px</strong>
          </div>
          <select
            className="tc-select"
            value={resolutionPreset}
            onChange={e => setResolutionPreset(e.target.value)}
          >
            {PRESET_RESOLUTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>

          {resolutionPreset === 'custom' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 8 }}>
              <div>
                <div className="field-label"><span>Ширина (px)</span></div>
                <input
                  type="number"
                  min={8}
                  max={2048}
                  className="tc-input"
                  value={customWidth}
                  onChange={e => setCustomWidth(e.target.value)}
                />
              </div>
              <div>
                <div className="field-label"><span>Высота (px)</span></div>
                <input
                  type="number"
                  min={8}
                  max={2048}
                  className="tc-input"
                  value={customHeight}
                  onChange={e => setCustomHeight(e.target.value)}
                />
              </div>
            </div>
          )}
        </div>

        {/* Формат и фильтр типа */}
        <div className="row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div>
            <div className="field-label"><span>Формат файла</span></div>
            <select
              className="tc-select"
              value={exportFormat}
              onChange={e => setExportFormat(e.target.value)}
            >
              <option value="png">PNG (прозрачность)</option>
              <option value="webp">WEBP (сжатый)</option>
              <option value="ico">ICO (иконка сайта)</option>
            </select>
          </div>

          <div>
            <div className="field-label"><span>Подложка / Фон</span></div>
            <select
              className="tc-select"
              value={bgMode}
              onChange={e => setBgMode(e.target.value)}
            >
              <option value="transparent">Прозрачный</option>
              <option value="dark">Тёмный (#0b0d10)</option>
              <option value="white">Белый (#ffffff)</option>
              <option value="custom">Свой цвет...</option>
            </select>
          </div>
        </div>

        {/* Свой цвет и внутренний отступ */}
        <div className="row">
          <div className="field-label">
            <span>Внутренний отступ (Padding)</span>
            <span>{paddingPercent}%</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <input
              type="range"
              min="0"
              max="35"
              value={paddingPercent}
              onChange={e => setPaddingPercent(Number(e.target.value))}
              style={{ width: '100%', accentColor: '#e8eaed', cursor: 'pointer' }}
            />
            {bgMode === 'custom' && (
              <input
                type="color"
                value={customBgColor}
                onChange={e => setCustomBgColor(e.target.value)}
                style={{
                  width: 38,
                  height: 32,
                  padding: 2,
                  background: '#0c0f13',
                  border: '1px solid #30363e',
                  borderRadius: 7,
                  cursor: 'pointer'
                }}
              />
            )}
          </div>
        </div>

        <button
          type="button"
          className="btn-primary"
          onClick={handleDownloadImage}
          disabled={!canvasReady}
        >
          <Download size={16} />
          Скачать {exportFormat.toUpperCase()} ({targetDimensions.width}×{targetDimensions.height})
        </button>

        {loading && (
          <div className="progress" style={{ display: 'block' }}>
            <i style={{ width: `${progress}%` }} />
          </div>
        )}

        <div className="status">{statusMsg}</div>

        {/* Метаданные сайта */}
        {siteMeta && (
          <div className="info">
            <div style={{ color: '#e8eaed', fontWeight: 600, marginBottom: 4 }}>
              {siteMeta.title}
            </div>
            {siteMeta.description && (
              <div style={{ marginBottom: 8, color: '#8f98a3' }}>
                {siteMeta.description.length > 120
                  ? `${siteMeta.description.slice(0, 120)}...`
                  : siteMeta.description}
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #1d2229', paddingTop: 7 }}>
              <span>Домен: <strong style={{ color: '#cfd6de' }}>{siteMeta.domain}</strong></span>
              {naturalSize && (
                <span>Исходник: <strong style={{ color: '#cfd6de' }}>{naturalSize.w}×{naturalSize.h}px</strong></span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Правая область предпросмотра */}
      <div className="card preview">
        {/* Переключатель фильтра найденных ассетов */}
        <div className="preview-head">
          <div>
            <b>Найденные иконки и логотипы</b>
            <span style={{ marginLeft: 8 }}>Выберите вариант для рендера в нужном разрешении</span>
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            {[
              { id: 'all', label: 'Все источники' },
              { id: 'favicon', label: 'Favicon' },
              { id: 'logo', label: 'Логотип HD' }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                className={`cat-pill ${assetFilter === tab.id ? 'active' : ''}`}
                onClick={() => setAssetFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Карточки найденных источников */}
        <div className="asset-grid">
          {filteredAssets.map(asset => {
            const isSelected = selectedAsset?.id === asset.id;
            return (
              <div
                key={asset.id}
                className={`asset-card ${isSelected ? 'selected' : ''}`}
                onClick={() => setSelectedAssetId(asset.id)}
              >
                <div className="asset-thumb">
                  <img
                    src={buildCorsSafeUrl(asset.directUrl, 256)}
                    alt={asset.title}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.style.opacity = '0.25';
                    }}
                  />
                </div>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#e8eaed', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {asset.title}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 3 }}>
                    <span style={{ fontSize: 11, color: '#7f8995' }}>{asset.provider}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Заголовок главного Canvas-предпросмотра */}
        <div className="preview-head" style={{ marginTop: 6 }}>
          <div>
            <b>Предпросмотр Canvas ({targetDimensions.width} × {targetDimensions.height} px)</b>
            {exportFormat === 'ico' && (targetDimensions.width > 256 || targetDimensions.height > 256) && (
              <span style={{ marginLeft: 8, color: '#eab308' }}>
                (При экспорте в .ICO будет упаковано в максимум 256×256 px)
              </span>
            )}
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className={`cat-pill ${viewMode === 'fit' ? 'active' : ''}`}
              onClick={() => setViewMode('fit')}
            >
              <Maximize2 size={12} /> Вписать
            </button>
            <button
              type="button"
              className={`cat-pill ${viewMode === 'actual' ? 'active' : ''}`}
              onClick={() => setViewMode('actual')}
            >
              <ImageIcon size={12} /> Масштаб 1:1
            </button>
            <button
              type="button"
              className={`cat-pill ${viewMode === 'multi' ? 'active' : ''}`}
              onClick={() => setViewMode('multi')}
            >
              <Layers size={12} /> Сетка размеров
            </button>
          </div>
        </div>

        {/* Шахматный Canvas-блок строго по style.css */}
        <div className="canvas-wrap">
          <canvas
            ref={mainCanvasRef}
            style={{
              display: viewMode === 'multi' ? 'none' : 'block',
              width: viewMode === 'actual' ? `${targetDimensions.width}px` : 'auto',
              height: viewMode === 'actual' ? `${targetDimensions.height}px` : 'auto',
              maxWidth: viewMode === 'fit' ? 'min(100%, 340px)' : '100%',
              maxHeight: viewMode === 'fit' ? '300px' : '68vh',
              objectFit: 'contain',
              imageRendering: targetDimensions.width <= 32 ? 'pixelated' : 'auto',
              borderRadius: 4,
              boxShadow: '0 8px 28px rgba(0,0,0,0.35)'
            }}
          />

          {viewMode === 'multi' && selectedAsset && (
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', flexWrap: 'wrap', gap: 24 }}>
              {[16, 32, 48, 64, 128].map(sz => (
                <div key={sz} style={{ textAlign: 'center' }}>
                  <div
                    style={{
                      width: sz + 16,
                      height: sz + 16,
                      border: '1px solid #2b313a',
                      borderRadius: 8,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: bgMode === 'white' ? '#fff' : bgMode === 'dark' ? '#0b0d10' : 'rgba(12,15,19,0.55)',
                      margin: '0 auto 6px'
                    }}
                  >
                    <img
                      src={buildCorsSafeUrl(selectedAsset.directUrl, sz * 2)}
                      alt={`${sz}px`}
                      style={{ width: sz, height: sz, objectFit: 'contain' }}
                    />
                  </div>
                  <span style={{ fontSize: 11, color: '#8f98a3' }}>{sz}×{sz}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* HTML-код для вставки и прямая ссылка на источник */}
        {selectedAsset && (
          <div style={{ marginTop: 14 }}>
            <div className="field-label">
              <span>HTML-тег подключения и прямая ссылка на оригинал</span>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <a
                  href={selectedAsset.directUrl}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    color: '#9da6b0',
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    fontSize: 11
                  }}
                >
                  Открыть оригинал <ExternalLink size={11} />
                </a>
                <button
                  type="button"
                  onClick={handleCopyHtml}
                  style={{
                    border: '1px solid #30363e',
                    background: '#161a20',
                    color: '#e8eaed',
                    borderRadius: 6,
                    padding: '3px 8px',
                    fontSize: 11,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4
                  }}
                >
                  {copiedCode ? <Check size={11} /> : <Copy size={11} />}
                  {copiedCode ? 'Скопировано' : 'Копировать HTML'}
                </button>
              </div>
            </div>
            <div className="code-snippet">{htmlSnippet}</div>
          </div>
        )}

        <div className="hint">
          Все изображения отрисовываются на клиентском <code>&lt;canvas&gt;</code> точно в выбранном вами разрешении. При выборе формата <code>.ICO</code> генерируется полноценный бинарный контейнер Windows Icon с сохранением альфа-канала прозрачности.
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// ГЛАВНЫЙ КОМПОНЕНТ ПРИЛОЖЕНИЯ
// ============================================================================

export default function App() {
  const [activeTab, setActiveTab] = useState('text'); // 'text' | 'favicon'

  return (
    <div className="tc-root">
      <style>{GLOBAL_STYLES}</style>
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>

      <div className="app">
        <header className="app-header">
          <div>
            <h1>
              {activeTab === 'text' ? 'Text Converter Studio' : 'Favicon & Logo Extractor'}
            </h1>
            <p className="subtitle">
              {activeTab === 'text'
                ? 'Многофункциональная обработка текста, нейминг кода, исправление раскладки и очистка строк'
                : 'Извлечение официального логотипа и favicon любого сайта по ссылке с ресайзом под нужное разрешение'}
            </p>
          </div>

          <div className="mode-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'text'}
              className={`mode-tab ${activeTab === 'text' ? 'active' : ''}`}
              onClick={() => setActiveTab('text')}
            >
              <FileText size={15} />
              Конвертер текста
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'favicon'}
              className={`mode-tab ${activeTab === 'favicon' ? 'active' : ''}`}
              onClick={() => setActiveTab('favicon')}
            >
              <Globe size={15} />
              Favicon и логотип
            </button>
          </div>
        </header>

        {activeTab === 'text' ? <TextConverterTool /> : <FaviconLogoTool />}
      </div>
    </div>
  );
}