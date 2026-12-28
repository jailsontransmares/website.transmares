import './saudeVidro.css';
import './simuladorSaudeCotacao.css';
import './simuladorSaudeCotacaoVidro.css';
import { chamarApi } from './api.js';
import { SIMULADOR_SAUDE_COTACAO_ROUTE, SIMULADOR_SAUDE_ROUTE } from './simuladorSaudeRoutes.js';
import { obterBaseHub } from './routeConfig.js';
import { renderHubRecordHeader } from './recordWorkflow.js';
import { normalizeCarenciaTable } from './simuladorSaudeCarencias.js';
import { consultarCnpj } from './services/cnpjService.js';
import { obterContextoAcessoHub } from './services/hubAccessContext.js';
import { encerrarFundoSimuladorSaude, mountSimuladorSaudeHomePage } from './simuladorSaudeInicio.js';
import { agruparFaixas, celulasCoparticipacao, montarLinhaDoTempo, nomeCurtoCliente, renderPropostaHtml, tituloNome } from './simuladorSaudeProposta.js';

const BANDS = ['0-18', '19-23', '24-28', '29-33', '34-38', '39-43', '44-48', '49-53', '54-58', '59+'];
const ACCOMMODATIONS = ['Apartamento', 'Enfermaria', 'Ambulatorial'];
const quote = { addPlan: null, id: '', code: '', version: 0, company: '', cnpj: '', city: '', citySource: 'unset', cnpjLookupLoading: false, cnpjLookupError: '', type: 'Empresarial (PJ)', effectiveDate: '', lives: [], plans: [], expandedGroups: new Set(), operatorFilter: '', accommodationFilter: '', copayFilter: '', catalogError: '', catalog: { operators: [], plans: [], tables: [], bands: [] }, notice: '', saving: false, loading: false, savedSignature: '', initialized: false, referenceTableId: '', editingCompany: true, collapsedGroups: new Set(), valuesView: 'grupo' };
let context = {};
let quoteToastKey = '';
let cnpjLookupTimer = null;
let cnpjLookupRequestId = 0;
let manualOcrWorkerPromise = null;
let manualOcrRun = 0;

function esc(value = '') { return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;'); }
function normalizeCnpj(value) {
  const chars = String(value ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 14);
  return `${chars.slice(0, 12)}${chars.slice(12).replace(/\D/g, '').slice(0, 2)}`;
}
function maskCnpj(value) {
  const cnpj = normalizeCnpj(value);
  if (cnpj.length <= 2) return cnpj;
  if (cnpj.length <= 5) return `${cnpj.slice(0, 2)}.${cnpj.slice(2)}`;
  if (cnpj.length <= 8) return `${cnpj.slice(0, 2)}.${cnpj.slice(2, 5)}.${cnpj.slice(5)}`;
  if (cnpj.length <= 12) return `${cnpj.slice(0, 2)}.${cnpj.slice(2, 5)}.${cnpj.slice(5, 8)}/${cnpj.slice(8)}`;
  return `${cnpj.slice(0, 2)}.${cnpj.slice(2, 5)}.${cnpj.slice(5, 8)}/${cnpj.slice(8, 12)}-${cnpj.slice(12)}`;
}
function cnpjCaretPosition(masked, charCount) {
  if (!charCount) return 0;
  let count = 0;
  for (let index = 0; index < masked.length; index += 1) {
    if (/[A-Z0-9]/.test(masked[index])) count += 1;
    if (count >= charCount) return index + 1;
  }
  return masked.length;
}
function today() { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`; }
function dateLabel(value) { return value ? new Date(`${value}T12:00:00`).toLocaleDateString('pt-BR') : '—'; }
function money(value) { return Number.isFinite(value) ? value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '—'; }
function parseManualPrice(value) {
  let normalized = String(value ?? '').trim().replace(/^R\$\s*/i, '').replace(/\s/g, '');
  if (normalized.includes(',')) normalized = normalized.replace(/\./g, '').replace(',', '.');
  const price = Number(normalized);
  return Number.isFinite(price) ? price : NaN;
}
function manualOcrBandPattern(band) {
  if (band === '59+') return /\b[5S]9(?!\d)(?:\s*(?:\+|anos?\s*(?:ou|e)\s*mais|[o0]u\s+mais|e\s+mais))?/i;
  const [start, end] = band.split('-');
  const fuzzy = digits => digits.split('').map(digit => ({ 0: '[0Oo]', 1: '[1Il|]', 5: '[5S]' })[digit] || digit).join('');
  const startPattern = `0?${fuzzy(start)}`;
  const endPattern = `0?${fuzzy(end)}`;
  const separated = `${startPattern}\\s*(?:anos?\\s*)?(?:-|/|\\\\|\\.|:|~|a(?:te)?|\\s+)\\s*${endPattern}`;
  const compact = `${startPattern}(?:2)?${endPattern}`;
  return new RegExp(`\\b(?:${separated}|${compact})(?!\\d)`, 'i');
}
function normalizeManualOcrNumericText(text) {
  return String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[–—−‐‑‒]/g, '-')
    .replace(/[Oo](?=[\d\s\-.,/+])/g, '0')
    .replace(/[Il|](?=[\d\s\-.,/+])/g, '1')
    .replace(/[Ss](?=\s*\$?\s*\d)/g, '5');
}
function parseManualOcrPrice(value) {
  let normalized = String(value || '').replace(/R\s*[$S5]\s*/i, '').replace(/\s/g, '');
  const comma = normalized.lastIndexOf(',');
  const period = normalized.lastIndexOf('.');
  if (comma >= 0 && period >= 0) {
    normalized = comma > period
      ? normalized.replace(/\./g, '').replace(',', '.')
      : normalized.replace(/,/g, '');
  } else if (comma >= 0) {
    normalized = /,\d{3}$/.test(normalized) ? normalized.replace(/,/g, '') : normalized.replace(',', '.');
  } else if (period >= 0 && /\.\d{3}$/.test(normalized)) {
    normalized = normalized.replace(/\./g, '');
  }
  const price = Number(normalized);
  return Number.isFinite(price) ? price : NaN;
}
function manualOcrRows(data) {
  const lines = (data?.blocks || []).flatMap(block => (block.paragraphs || []).flatMap(paragraph => (paragraph.lines || []).map(line => ({
    text: line.text || (line.words || []).map(word => word.text).join(' '),
    x0: line.bbox?.x0 ?? Math.min(...(line.words || []).map(word => word.bbox?.x0 ?? 0)),
    y0: line.bbox?.y0 ?? Math.min(...(line.words || []).map(word => word.bbox?.y0 ?? 0)),
    y1: line.bbox?.y1 ?? Math.max(...(line.words || []).map(word => word.bbox?.y1 ?? 0))
  })))).filter(line => line.text.trim());
  if (!lines.length) return String(data?.text || '').split(/\r?\n/).filter(line => line.trim());
  lines.sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0);
  const rows = [];
  lines.forEach(line => {
    const height = Math.max(1, line.y1 - line.y0);
    const center = (line.y0 + line.y1) / 2;
    const row = rows.find(candidate => {
      const overlap = Math.min(candidate.y1, line.y1) - Math.max(candidate.y0, line.y0);
      const centerDistance = Math.abs(candidate.center - center);
      return overlap / Math.min(candidate.height, height) >= 0.4
        || centerDistance <= Math.max(7, Math.min(candidate.height, height) * 1.35);
    });
    if (row) {
      row.parts.push(line);
      row.y0 = Math.min(row.y0, line.y0);
      row.y1 = Math.max(row.y1, line.y1);
      row.center = (row.center * (row.parts.length - 1) + center) / row.parts.length;
      row.height = Math.max(row.height, height);
    } else rows.push({ y0: line.y0, y1: line.y1, center, height, parts: [line] });
  });
  return rows.map(row => [...new Map(row.parts.sort((a, b) => a.x0 - b.x0).map(part => [part.text.trim(), part.text.trim()])).values()].join(' '));
}
function manualOcrPositionedRows(data) {
  const words = (data?.blocks || []).flatMap(block => (block.paragraphs || []).flatMap(paragraph => (paragraph.lines || []).flatMap(line => {
    const lineWords = (line.words || []).filter(word => word.text?.trim() && word.bbox);
    if (lineWords.length) return lineWords.map(word => ({ text: word.text.trim(), ...word.bbox }));
    return line.text?.trim() && line.bbox ? [{ text: line.text.trim(), ...line.bbox }] : [];
  }))).filter(word => Number.isFinite(word.x0) && Number.isFinite(word.x1) && Number.isFinite(word.y0) && Number.isFinite(word.y1));
  if (!words.length) return [];
  words.sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0);
  const rows = [];
  words.forEach(word => {
    const height = Math.max(1, word.y1 - word.y0);
    const center = (word.y0 + word.y1) / 2;
    const row = rows.find(candidate => {
      const overlap = Math.min(candidate.y1, word.y1) - Math.max(candidate.y0, word.y0);
      return overlap / Math.min(candidate.height, height) >= 0.35
        || Math.abs(candidate.center - center) <= Math.max(5, Math.min(candidate.height, height) * 0.9);
    });
    if (row) {
      row.words.push(word);
      row.y0 = Math.min(row.y0, word.y0);
      row.y1 = Math.max(row.y1, word.y1);
      row.center = (row.center * (row.words.length - 1) + center) / row.words.length;
      row.height = Math.max(row.height, height);
    } else rows.push({ y0: word.y0, y1: word.y1, center, height, words: [word] });
  });
  return rows.map(row => {
    let offset = 0;
    const tokens = row.words.sort((a, b) => a.x0 - b.x0).map(word => {
      const token = { ...word, start: offset, end: offset + word.text.length };
      offset = token.end + 1;
      return token;
    });
    return { ...row, tokens, text: tokens.map(token => token.text).join(' ') };
  });
}
function manualOcrPositionForSpan(row, start, end) {
  const tokens = row.tokens.filter(token => token.end > start && token.start < end);
  if (!tokens.length) return null;
  return tokens.reduce((sum, token) => sum + (token.x0 + token.x1) / 2, 0) / tokens.length;
}
function parseManualOcrColumnPrices(data) {
  const rows = manualOcrPositionedRows(data).map(row => ({ ...row, normalized: normalizeManualOcrNumericText(row.text) }));
  const header = rows.map(row => ({
    row,
    bands: BANDS.flatMap(band => {
      const match = manualOcrBandPattern(band).exec(row.normalized);
      if (!match) return [];
      const x = manualOcrPositionForSpan(row, match.index, match.index + match[0].length);
      return x === null ? [] : [{ band, x }];
    })
  })).filter(item => item.bands.length >= 2).sort((a, b) => b.bands.length - a.bands.length)[0];
  if (!header) return {};

  const amountsByBand = Object.fromEntries(BANDS.map(band => [band, []]));
  const currencyPattern = /R\s*[$S5]\s*((?:\d{1,3}(?:[.\s]\d{3})+|\d+)(?:[,.]\d{1,2})?)/gi;
  const decimalPattern = /(?:\d{1,3}(?:[.\s]\d{3})+|\d+)[,.]\d{1,2}/g;
  const headerBands = [...header.bands].sort((a, b) => a.x - b.x);
  for (const row of rows) {
    if (row.y0 <= header.row.y1) continue;
    const currencyMatches = [...row.normalized.matchAll(currencyPattern)];
    const matches = currencyMatches.length ? currencyMatches : [...row.normalized.matchAll(decimalPattern)];
    // Quando a linha traz "valor / vida", esse é o preço por vida: o total da mesma faixa não deve substituí-lo.
    const isPerLife = match => /^\s*(?:\/|por)\s*v[i1l|]d[a4]/i.test(row.normalized.slice(match.index + match[0].length));
    const perLifeMatches = matches.filter(isPerLife);
    for (const match of perLifeMatches.length ? perLifeMatches : matches) {
      const start = match.index + (currencyMatches.length ? match[0].lastIndexOf(match[1]) : 0);
      const x = manualOcrPositionForSpan(row, start, start + (currencyMatches.length ? match[1].length : match[0].length));
      if (x === null) continue;
      const closestIndex = headerBands.reduce((best, item, index) => Math.abs(item.x - x) < Math.abs(headerBands[best].x - x) ? index : best, 0);
      const band = headerBands[closestIndex].band;
      const amount = parseManualOcrPrice(currencyMatches.length ? match[1] : match[0]);
      if (Number.isFinite(amount) && amount >= 0) amountsByBand[band].push({ amount, distance: Math.abs(row.center - header.row.y1) });
    }
  }
  return Object.fromEntries(BANDS.flatMap(band => {
    const candidates = amountsByBand[band].sort((a, b) => a.distance - b.distance);
    return candidates.length ? [[band, candidates[0].amount]] : [];
  }));
}
function manualOcrDetectedBands(data) {
  return new Set(manualOcrRows(data).flatMap(row => {
    const line = normalizeManualOcrNumericText(row);
    return BANDS.filter(band => manualOcrBandPattern(band).test(line));
  }));
}
function parseManualOcrPrices(data) {
  const candidates = Object.fromEntries(BANDS.map(band => [band, []]));
  const ocrAmount = '((?:\\d{1,3}(?:[.\\s]\\d{3})+|\\d+)(?:[,.]\\d{1,2})?)';
  const perLifePattern = new RegExp(`(?:R\\s*[$S5]\\s*)?${ocrAmount}\\s*(?:/|por)\\s*v[i1l|]d[a4]`, 'i');
  const currencyPattern = /R\s*[$S5]\s*((?:\d{1,3}(?:[.\s]\d{3})+|\d+)(?:[,.]\d{1,2})?)/gi;
  const decimalPattern = /(?:\d{1,3}(?:[.\s]\d{3})+|\d+)[,.]\d{1,2}/g;
  for (const originalLine of manualOcrRows(data)) {
    const line = normalizeManualOcrNumericText(originalLine);
    const rowBands = BANDS.flatMap(band => {
      const pattern = manualOcrBandPattern(band);
      const match = pattern.exec(line);
      return match ? [{ band, match }] : [];
    });
    if (rowBands.length !== 1) continue;
    const [{ band, match: bandMatch }] = rowBands;
    const remaining = `${line.slice(0, bandMatch.index)} ${line.slice(bandMatch.index + bandMatch[0].length)}`;
    const perLifeMatch = perLifePattern.exec(remaining);
    const currencyMatches = [...remaining.matchAll(currencyPattern)];
    const decimalMatches = [...remaining.matchAll(decimalPattern)];
    currencyPattern.lastIndex = 0;
    decimalPattern.lastIndex = 0;
    let rawAmount = perLifeMatch?.[1] || (currencyMatches.length ? currencyMatches.at(-1)?.[1] : decimalMatches.at(-1)?.[0]) || '';
    if (!rawAmount) {
      const integers = [...remaining.matchAll(/\b\d{2,6}\b/g)];
      if (integers.length === 1) rawAmount = integers[0][0];
    }
    let amount = parseManualOcrPrice(rawAmount);
    if (rawAmount && Number.isFinite(amount) && amount >= 0) candidates[band].push(amount);
  }
  const rowPrices = Object.fromEntries(BANDS.flatMap(band => {
    const values = [...new Set(candidates[band])];
    return values.length === 1 ? [[band, values[0]]] : [];
  }));
  return { ...rowPrices, ...parseManualOcrColumnPrices(data) };
}
function setManualOcrStatus(message, isError = false) {
  if (!quote.addPlan) return;
  Object.assign(quote.addPlan.ocr, { message, isError });
  const status = document.querySelector('[data-manual-ocr-status]');
  if (!status) return;
  status.textContent = message;
  status.classList.toggle('is-error', isError);
}
function iofPrice(price) { return Math.round((price * 1.0238 + Number.EPSILON) * 100) / 100; }
function formatPriceInput(value) { return value === '' || value == null || !Number.isFinite(Number(value)) ? '' : Number(value).toFixed(2).replace('.', ','); }
function iofPreviewLabel(raw) {
  const price = String(raw || '').trim() ? parseManualPrice(raw) : NaN;
  return Number.isFinite(price) && price >= 0 ? money(iofPrice(price)) : '';
}
function requiredBandSet() { return new Set(quote.lives.map(lifeBand).filter(Boolean)); }
function missingBandsMessage() {
  const required = requiredBandSet();
  const prices = quote.addPlan.manual.prices;
  const missing = BANDS.filter(band => required.has(band) && !String(prices[band] || '').trim());
  return missing.length ? `Faltam faixas com vidas: ${missing.join(', ')}` : '';
}
function syncManualPriceRow(band) {
  const draft = quote.addPlan.manual;
  const input = [...document.querySelectorAll('[data-ap-price]')].find(item => item.dataset.apPrice === band);
  if (!input) return;
  if (input.value !== (draft.prices[band] || '')) input.value = draft.prices[band] || '';
  const row = input.closest('tr');
  row.classList.toggle('is-ocr', draft.ocrBands.includes(band));
  const iofCell = row.querySelector('[data-ap-iof-value]');
  if (iofCell) iofCell.textContent = iofPreviewLabel(draft.prices[band]);
}
function syncMissingBands() {
  const warning = document.querySelector('[data-ap-missing]');
  if (!warning) return;
  warning.textContent = missingBandsMessage();
  warning.hidden = !warning.textContent;
}
// Valores digitados pelo usuário nunca são sobrescritos pela leitura da imagem.
function fillManualOcrPrices(prices) {
  const draft = quote.addPlan.manual;
  BANDS.forEach(band => {
    if (!Object.hasOwn(prices || {}, band) || draft.typedBands.includes(band)) return;
    draft.prices[band] = formatPriceInput(prices[band]);
    if (!draft.ocrBands.includes(band)) draft.ocrBands.push(band);
    syncManualPriceRow(band);
  });
  syncMissingBands();
  return draft.ocrBands.length;
}
function clearManualOcrPrices() {
  const draft = quote.addPlan.manual;
  draft.ocrBands.splice(0).forEach(band => { draft.prices[band] = ''; syncManualPriceRow(band); });
}
function cancelManualOcr(message = '') {
  manualOcrRun += 1;
  if (!quote.addPlan?.ocr.busy) return;
  quote.addPlan.ocr.busy = false;
  setManualOcrStatus(message);
}
function emptyOcrState() { return { busy: false, message: '', isError: false, preview: '', file: null, text: '', zoom: false }; }
function releaseManualOcrImage() {
  cancelManualOcr();
  if (!quote.addPlan) return;
  if (quote.addPlan.ocr.preview) URL.revokeObjectURL(quote.addPlan.ocr.preview);
  quote.addPlan.ocr = emptyOcrState();
}
async function manualOcrOpenAiImage(canvas) {
  let source = canvas;
  let blob = await new Promise(resolve => source.toBlob(resolve, 'image/jpeg', 0.86));
  for (let attempt = 0; blob && blob.size > 3_800_000 && attempt < 2; attempt += 1) {
    const scale = 0.75;
    const resized = document.createElement('canvas');
    resized.width = Math.max(1, Math.round(source.width * scale));
    resized.height = Math.max(1, Math.round(source.height * scale));
    const context = resized.getContext('2d');
    context.imageSmoothingQuality = 'high';
    context.drawImage(source, 0, 0, resized.width, resized.height);
    source = resized;
    blob = await new Promise(resolve => source.toBlob(resolve, 'image/jpeg', 0.78));
  }
  if (!blob) throw new Error('Não foi possível preparar a imagem para análise.');
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return { imageBase64: btoa(binary), mimeType: 'image/jpeg' };
}
async function getManualOcrWorker() {
  if (!manualOcrWorkerPromise) {
    manualOcrWorkerPromise = import('tesseract.js')
      .then(({ createWorker }) => createWorker('por', 1, {
        logger: progress => {
          if (!quote.addPlan?.ocr.busy) return;
          const percent = Number.isFinite(progress.progress) ? ` ${Math.round(progress.progress * 100)}%` : '';
          const label = progress.status === 'recognizing text' ? 'Lendo texto da imagem' : 'Preparando reconhecimento';
          setManualOcrStatus(`${label}${percent}…`);
        }
      }))
      .catch(error => {
        manualOcrWorkerPromise = null;
        throw error;
      });
  }
  return manualOcrWorkerPromise;
}
async function createManualOcrVariants(file) {
  const bitmap = await createImageBitmap(file);
  const sourceWidth = bitmap.width;
  const sourceHeight = bitmap.height;
  const scale = Math.min(2.2, 2800 / Math.max(sourceWidth, sourceHeight), Math.sqrt(7_500_000 / (sourceWidth * sourceHeight)));
  const width = Math.max(1, Math.round(sourceWidth * scale));
  const height = Math.max(1, Math.round(sourceHeight * scale));
  const enhanced = document.createElement('canvas');
  enhanced.width = width;
  enhanced.height = height;
  const context = enhanced.getContext('2d', { willReadFrequently: true });
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();
  const pixels = context.getImageData(0, 0, width, height);
  const histogram = new Uint32Array(256);
  const grayValues = new Uint8Array(width * height);
  for (let index = 0, pixel = 0; index < pixels.data.length; index += 4, pixel += 1) {
    const gray = Math.max(0, Math.min(255, Math.round((pixels.data[index] * 0.299 + pixels.data[index + 1] * 0.587 + pixels.data[index + 2] * 0.114 - 128) * 1.35 + 128)));
    grayValues[pixel] = gray;
    histogram[gray] += 1;
    pixels.data[index] = pixels.data[index + 1] = pixels.data[index + 2] = gray;
  }
  context.putImageData(pixels, 0, 0);
  let sum = 0;
  for (let value = 0; value < 256; value += 1) sum += value * histogram[value];
  let backgroundWeight = 0;
  let backgroundSum = 0;
  let bestVariance = 0;
  let threshold = 170;
  const total = grayValues.length;
  for (let value = 0; value < 256; value += 1) {
    backgroundWeight += histogram[value];
    if (!backgroundWeight) continue;
    const foregroundWeight = total - backgroundWeight;
    if (!foregroundWeight) break;
    backgroundSum += value * histogram[value];
    const meanBackground = backgroundSum / backgroundWeight;
    const meanForeground = (sum - backgroundSum) / foregroundWeight;
    const variance = backgroundWeight * foregroundWeight * (meanBackground - meanForeground) ** 2;
    if (variance > bestVariance) { bestVariance = variance; threshold = value; }
  }
  const thresholded = document.createElement('canvas');
  thresholded.width = width;
  thresholded.height = height;
  const thresholdContext = thresholded.getContext('2d');
  const binary = thresholdContext.createImageData(width, height);
  for (let pixel = 0; pixel < grayValues.length; pixel += 1) {
    const value = grayValues[pixel] > threshold ? 255 : 0;
    const index = pixel * 4;
    binary.data[index] = binary.data[index + 1] = binary.data[index + 2] = value;
    binary.data[index + 3] = 255;
  }
  thresholdContext.putImageData(binary, 0, 0);
  return [enhanced, thresholded];
}
async function recognizeManualPriceImage(file) {
  const panel = quote.addPlan;
  if (!panel || panel.tab !== 'manual') return;
  if (!(file instanceof Blob) || !file.type.startsWith('image/')) {
    setManualOcrStatus('Selecione uma imagem PNG, JPEG ou WebP.', true);
    return;
  }
  if (file.size > 12 * 1024 * 1024) {
    setManualOcrStatus('A imagem deve ter no máximo 12 MB.', true);
    return;
  }
  releaseManualOcrImage();
  clearManualOcrPrices();
  const run = manualOcrRun;
  const stale = () => quote.addPlan !== panel || run !== manualOcrRun;
  Object.assign(panel.ocr, { busy: true, file, preview: URL.createObjectURL(file), message: 'Ajustando contraste e resolução da imagem…' });
  refreshAddPlan();
  try {
    const variants = await createManualOcrVariants(file);
    if (stale()) return;
    const readings = [];
    let aiPrices = {};
    let aiUnavailable = false;
    try {
      setManualOcrStatus('Analisando a tabela com ChatGPT…');
      const image = await manualOcrOpenAiImage(variants[0]);
      const response = await chamarApi('recognizeManualPlanPrices', image);
      if (!response.ok) throw new Error(response.message || 'ChatGPT indisponível.');
      aiPrices = Object.fromEntries(Object.entries(response.data?.prices || {}).filter(([band, price]) => BANDS.includes(band) && Number.isFinite(Number(price)) && Number(price) >= 0));
    } catch {
      aiUnavailable = true;
    }
    if (stale()) return;
    // Mostra a leitura da IA de imediato; a leitura local confere em seguida.
    fillManualOcrPrices(aiPrices);

    try {
      const worker = await getManualOcrWorker();
      for (let imageIndex = 0; imageIndex < variants.length; imageIndex += 1) {
        for (const pageMode of ['6', '11']) {
          if (stale()) return;
          setManualOcrStatus(`Tentativa ${imageIndex * 2 + (pageMode === '6' ? 1 : 2)} de 4: ${Object.keys(aiPrices).length ? 'conferindo a leitura' : 'lendo tabela'}…`);
          await worker.setParameters({ tessedit_pageseg_mode: pageMode, preserve_interword_spaces: '1' });
          try {
            const result = await worker.recognize(variants[imageIndex], { rotateAuto: true }, { text: true, blocks: true });
            readings.push(result.data);
          } catch {
            // Uma tentativa com outra segmentação/processamento ainda pode reconhecer a tabela.
          }
        }
      }
    } catch (error) {
      if (!Object.keys(aiPrices).length) throw error;
    }
    if (stale()) return;
    if (!readings.length && !Object.keys(aiPrices).length) throw new Error('Nenhuma leitura OCR foi concluída.');
    const possibleValues = Object.fromEntries(BANDS.map(band => [band, new Set()]));
    const detectedBands = new Set();
    readings.forEach(data => {
      const prices = parseManualOcrPrices(data);
      Object.entries(prices).forEach(([band, price]) => possibleValues[band].add(price));
      manualOcrDetectedBands(data).forEach(band => detectedBands.add(band));
    });
    Object.keys(aiPrices).forEach(band => detectedBands.add(band));
    const localPrices = Object.fromEntries(BANDS.flatMap(band => possibleValues[band].size === 1 ? [[band, [...possibleValues[band]][0]]] : []));
    // Quando o OCR local associa um valor de forma consistente à faixa, esse é
    // o valor impresso na tabela. Não deixe a interpretação do modelo (que pode
    // confundir "2 vidas" com uma instrução para dividir) sobrescrevê-lo.
    const recognizedPrices = { ...aiPrices, ...localPrices };
    const bestReading = readings.sort((a, b) => Object.keys(parseManualOcrPrices(b)).length - Object.keys(parseManualOcrPrices(a)).length)[0];
    panel.ocr.text = bestReading?.text || '';
    panel.ocr.busy = false;
    const appliedCount = fillManualOcrPrices(recognizedPrices);
    const unmatchedBands = [...detectedBands].filter(band => !Object.hasOwn(recognizedPrices, band)).length;
    const fallbackNote = aiUnavailable ? ' ChatGPT indisponível; usei o reconhecimento local.' : '';
    setManualOcrStatus(appliedCount
      ? `${appliedCount} valor(es) preenchidos pela imagem.${unmatchedBands ? ` Não associei preço a ${unmatchedBands} faixa(s).` : ''} Confira antes de adicionar.${fallbackNote}`
      : detectedBands.size
        ? `Reconheci as faixas, mas não consegui associar os preços. Preencha manualmente.${fallbackNote}`
        : `Não consegui relacionar valores às faixas. Tente uma imagem mais nítida ou preencha manualmente.${fallbackNote}`, !appliedCount);
    refreshAddPlan();
  } catch {
    if (stale()) return;
    panel.ocr.busy = false;
    setManualOcrStatus('Não foi possível reconhecer a imagem. Confira sua conexão e tente novamente.', true);
    refreshAddPlan();
  }
}
window.saudeQuoteOpenManualImagePicker = () => document.querySelector('.saude-ap-file')?.click();
window.saudeQuoteManualImageSelected = event => {
  const input = event.currentTarget;
  const file = input?.files?.[0];
  if (file) recognizeManualPriceImage(file);
  if (input) input.value = '';
};
window.saudeQuoteReadImageAgain = () => { if (quote.addPlan?.ocr.file) recognizeManualPriceImage(quote.addPlan.ocr.file); };
window.saudeQuoteToggleImageZoom = () => { quote.addPlan.ocr.zoom = !quote.addPlan.ocr.zoom; refreshAddPlan(); };
// Ctrl+V vale no painel inteiro, qualquer que seja o campo focado.
document.addEventListener('paste', event => {
  if (quote.addPlan?.tab !== 'manual' || quote.addPlan.manual.kind === 'atual' || !document.querySelector('.saude-ap')) return;
  // Copiar do Excel leva texto e imagem juntos: dentro de um campo, vale o texto.
  if (event.target.closest?.('input, textarea') && event.clipboardData?.getData('text')) return;
  const image = [...(event.clipboardData?.items || [])]
    .find(item => item.kind === 'file' && item.type.startsWith('image/'))
    ?.getAsFile();
  if (!image) return;
  event.preventDefault();
  recognizeManualPriceImage(image);
});
window.saudeQuoteDropManualImage = event => {
  event.preventDefault();
  if (quote.addPlan?.tab !== 'manual' || quote.addPlan.manual.kind === 'atual') return;
  const image = [...(event.dataTransfer?.files || [])].find(file => file.type.startsWith('image/'));
  if (!image) {
    setManualOcrStatus('Solte um arquivo de imagem para reconhecer os valores.', true);
    return;
  }
  recognizeManualPriceImage(image);
};
function carenciasForProposal(item) {
  const catalogPlanId = item.plan?.catalog_plan_id || item.table?.plano_id || item.plan?.id;
  const catalogPlan = quote.catalog.plans.find(plan => plan.id === catalogPlanId);
  const candidates = [catalogPlan?.detalhes?.carencias, item.plan?.detalhes?.carencias, item.table?.condicoes?.carencias];
  const hasRows = value => normalizeCarenciaTable(value).linhas.some(row => row.celulas.regra.trim() || row.celulas.prazo.trim());
  return candidates.find(value => value != null && hasRows(value)) ?? candidates.find(value => value != null) ?? null;
}
function ageOf(birth, reference = quote.effectiveDate || today()) {
  if (!birth) return null;
  const born = new Date(`${birth}T12:00:00`); const at = new Date(`${reference}T12:00:00`);
  if (Number.isNaN(born.getTime()) || born > at) return null;
  let age = at.getFullYear() - born.getFullYear();
  if (at.getMonth() < born.getMonth() || (at.getMonth() === born.getMonth() && at.getDate() < born.getDate())) age -= 1;
  return age;
}
function normalizeManualBirthDate(value) {
  const match = String(value || '').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return '';
  const [, dayText, monthText, yearText] = match;
  const day = Number(dayText); const month = Number(monthText); const year = Number(yearText);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) return '';
  return `${yearText}-${monthText}-${dayText}`;
}
function formatBirthDateInput(value) {
  const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : '';
}
function formatBirthDateTyping(value) {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}
function parseManualAge(value) {
  const text = String(value ?? '').trim();
  if (!/^\d+$/.test(text)) return null;
  const age = Number(text);
  return Number.isSafeInteger(age) ? age : null;
}
function lifeDisplayName(life) { return String(life?.nome || '').trim() || (life?.tipo === 'titular' ? 'Titular' : 'Dependente'); }
function ageBand(age) {
  if (!Number.isInteger(age) || age < 0) return '';
  if (age <= 18) return BANDS[0]; if (age <= 23) return BANDS[1]; if (age <= 28) return BANDS[2]; if (age <= 33) return BANDS[3]; if (age <= 38) return BANDS[4]; if (age <= 43) return BANDS[5]; if (age <= 48) return BANDS[6]; if (age <= 53) return BANDS[7]; if (age <= 58) return BANDS[8]; return BANDS[9];
}
function nextId() { return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`; }
function quotePlanEntry(tableId) { return quote.plans.find(item => item.tableId === tableId) || {}; }
function accommodationVariants() {
  return quote.catalog.tables.flatMap(table => {
    const accommodations = [...new Set((Array.isArray(table.acomodacoes) ? table.acomodacoes : []).filter(Boolean))];
    return accommodations.map(acomodacao => ({ ...table, id: `${table.id}::${acomodacao}`, tabela_preco_id: table.id, acomodacao }));
  });
}
function planFor(tableId) { return quotePlanEntry(tableId).table_snapshot || accommodationVariants().find(table => table.id === tableId) || quote.catalog.tables.find(table => table.id === tableId) || {}; }
function planInfo(table) { return quotePlanEntry(table.id).plan_snapshot || quote.catalog.plans.find(plan => plan.id === table.plano_id) || {}; }
function operatorInfo(plan) {
  const entry = quote.plans.find(item => item.plan_snapshot?.id === plan.id);
  const catalogOperator = quote.catalog.operators.find(operator => operator.id === plan.operadora_id) || {};
  const snapshot = entry?.operator_snapshot || {};
  return { ...catalogOperator, ...snapshot, logo_url: snapshot.logo_url || catalogOperator.logo_url, cor_marca: snapshot.cor_marca || catalogOperator.cor_marca };
}
function operatorForEntry(item, plan = planInfo(planFor(item.tableId))) {
  const catalogOperator = quote.catalog.operators.find(operator => operator.id === plan.operadora_id) || {};
  const snapshot = item.operator_snapshot || {};
  return { ...catalogOperator, ...snapshot, logo_url: snapshot.logo_url || catalogOperator.logo_url, cor_marca: snapshot.cor_marca || catalogOperator.cor_marca };
}
function normalizeQuotePlanEntry(entry) {
  const table = { ...(entry.table_snapshot || {}) };
  const plan = { ...(entry.plan_snapshot || {}) };
  if (table.acomodacao == null && plan.acomodacao != null) table.acomodacao = plan.acomodacao;
  if (table.coparticipacao == null && plan.coparticipacao != null) table.coparticipacao = plan.coparticipacao;
  if (!table.codigo_interno && plan.codigo_interno != null) table.codigo_interno = plan.codigo_interno;
  delete plan.acomodacao;
  delete plan.coparticipacao;
  delete plan.codigo_interno;
  return { ...entry, table_snapshot: table, plan_snapshot: plan };
}
function pricesFor(tableId) {
  const saved = quotePlanEntry(tableId).prices_snapshot;
  if (saved) return saved;
  const table = planFor(tableId);
  const parentTableId = table.tabela_preco_id || table.id;
  const rows = quote.catalog.bands.filter(item => item.tabela_preco_id === parentTableId && item.acomodacao === table.acomodacao);
  if (table.tipo_contratacao === 'Individual') {
    return Object.fromEntries(['uma_vida', 'duas_ou_mais'].map(rule => [rule, Object.fromEntries(rows.filter(item => item.regra_vidas === rule).map(item => [item.faixa_etaria, Number(item.valor)]))]));
  }
  return { geral: Object.fromEntries(rows.map(item => [item.faixa_etaria, Number(item.valor)])) };
}
function displayCatalogStatus(table) { return table.status === 'vigente' && (!table.vigencia_fim || table.vigencia_fim >= (quote.effectiveDate || today())) && table.vigencia_inicio <= (quote.effectiveDate || today()); }
function validCatalogTables() { return accommodationVariants().filter(table => table.status === 'vigente' && displayCatalogStatus(table) && quote.catalog.plans.some(plan => plan.id === table.plano_id && plan.status === 'ativo') && (table.tipo_contratacao || 'Empresarial (PJ)') === quote.type); }
function planPickerTables(ignore = '') {
  const panel = quote.addPlan;
  const term = normalizeImportToken(panel.search);
  return validCatalogTables().filter(table => {
    if (quote.plans.some(item => item.tableId === table.id)) return false;
    if (ignore !== 'accommodation' && panel.accommodations.length && !panel.accommodations.includes(table.acomodacao)) return false;
    if (ignore !== 'copay' && panel.coparticipacoes.length && !panel.coparticipacoes.includes(String(Boolean(table.coparticipacao)))) return false;
    const plan = planInfo(table);
    if (panel.operatorId && operatorInfo(plan).id !== panel.operatorId) return false;
    return !term || normalizeImportToken(plan.nome).includes(term);
  });
}
function selectedCatalogIds() {
  const valid = new Set(validCatalogTables().filter(table => !quote.plans.some(item => item.tableId === table.id)).map(table => table.id));
  return quote.addPlan.selected.filter(id => valid.has(id));
}
function lifeAge(life) { return life.nascimento ? ageOf(life.nascimento) : parseManualAge(life.idade); }
function lifeBand(life) { return ageBand(lifeAge(life)); }
function groupNumber(groupId) { const index = quote.lives.filter(life => life.tipo === 'titular').findIndex(life => life.id === groupId); return String(index + 1).padStart(2, '0'); }
function livesInGroup(groupId) { return quote.lives.filter(life => life.grupo_id === groupId).sort((a, b) => a.tipo === b.tipo ? String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR') : a.tipo === 'titular' ? -1 : 1); }
function groupHead(groupId) { return quote.lives.find(life => life.id === groupId && life.tipo === 'titular'); }
function groupIds() { return quote.lives.filter(life => life.tipo === 'titular').map(life => life.id); }
function planPrice(tableId, life) {
  const band = lifeBand(life); const prices = pricesFor(tableId);
  if (!band) return null;
  if (prices[band] !== '' && Number.isFinite(Number(prices[band]))) return Number(prices[band]); // cotações históricas e tabelas avulsas
  const hasMultiLifeRate = Object.values(prices.duas_ou_mais || {}).some(value => value !== '' && value != null && Number.isFinite(Number(value)));
  const rules = quote.type === 'Individual'
    ? (quote.lives.length >= 2 && hasMultiLifeRate ? prices.duas_ou_mais : prices.uma_vida)
    : prices.geral;
  return rules?.[band] !== '' && Number.isFinite(Number(rules?.[band])) ? Number(rules[band]) : null;
}
function totalsFor(tableId, groupId) { const members = livesInGroup(groupId); const values = members.map(life => planPrice(tableId, life)); return { total: values.every(Number.isFinite) ? values.reduce((sum, value) => sum + value, 0) : null, incomplete: members.filter((life, index) => !Number.isFinite(values[index])).map(life => `${lifeDisplayName(life)} (${lifeBand(life) || 'idade inválida'})`) }; }
// Plano atual do cliente: só o valor da fatura, sem preço por vida.
function isCurrentPlan(table) { return table?.origem === 'atual'; }
function planTotal(tableId) { const table = planFor(tableId); if (isCurrentPlan(table)) return Number.isFinite(table.valor_fatura) ? table.valor_fatura : null; if (!quote.lives.length) return null; const totals = groupIds().map(id => totalsFor(tableId, id)); return totals.every(item => Number.isFinite(item.total)) ? totals.reduce((sum, item) => sum + item.total, 0) : null; }
function selectedPlans() {
  return quote.plans.map(item => ({ ...item, table: planFor(item.tableId), plan: planInfo(planFor(item.tableId)), operator: operatorForEntry(item) }))
    .filter(item => item.table.id)
    .filter(item => isCurrentPlan(item.table) || ((!quote.operatorFilter || item.operator.id === quote.operatorFilter)
      && (!quote.accommodationFilter || item.table.acomodacao === quote.accommodationFilter)
      && (!quote.copayFilter || String(item.table.coparticipacao) === quote.copayFilter)));
}
function quoteOperators() {
  const operators = [...quote.catalog.operators, ...quote.plans.map(item => operatorForEntry(item))];
  const seen = new Set();
  return operators.filter(operator => operator?.id && !seen.has(operator.id) && seen.add(operator.id));
}
function clearQuoteToast() {
  window.hubToast?.dismiss('simulador-saude-quote');
}
function showQuoteToast(message, { isError = false, retry = false } = {}) {
  window.hubToast?.show(message, {
    type: isError ? 'error' : 'success',
    dedupeKey: 'simulador-saude-quote',
    action: retry ? { label: 'Tentar novamente', onClick: () => { quoteToastKey = ''; window.saudeQuoteReloadCatalog(); } } : undefined
  });
  window.setTimeout(() => {
    if (!isError && quote.notice === message) { quote.notice = ''; quoteToastKey = ''; }
  }, 5000);
}
function syncQuoteToast() {
  const isError = Boolean(quote.cnpjLookupError || quote.catalogError);
  const message = quote.cnpjLookupError || (quote.catalogError ? `Catálogo indisponível. ${quote.catalogError}` : quote.notice);
  if (!message) { quoteToastKey = ''; clearQuoteToast(); return; }
  const key = `${isError ? 'error' : 'notice'}:${message}`;
  if (key === quoteToastKey) return;
  quoteToastKey = key;
  showQuoteToast(message, { isError, retry: Boolean(quote.catalogError) && !quote.cnpjLookupError, isCorner: Boolean(quote.cnpjLookupError) });
}
function setCnpjLookupStatus(message = '') {
  const status = document.querySelector('[data-saude-cnpj-lookup-status]');
  if (!status) return;
  status.textContent = message;
  status.hidden = !message;
  const button = document.querySelector('[data-saude-cnpj-lookup-button]');
  if (button) button.disabled = Boolean(message);
}
function cancelCnpjLookup() {
  cnpjLookupRequestId += 1;
  if (cnpjLookupTimer) window.clearTimeout(cnpjLookupTimer);
  cnpjLookupTimer = null;
  quote.cnpjLookupLoading = false;
  setCnpjLookupStatus();
  return cnpjLookupRequestId;
}
function queueCnpjLookup(cnpj, delay = 450) {
  const requestId = cancelCnpjLookup();
  quote.cnpjLookupError = '';
  syncQuoteToast();
  if (!/^[A-Z0-9]{12}\d{2}$/.test(cnpj)) return;
  cnpjLookupTimer = window.setTimeout(() => {
    cnpjLookupTimer = null;
    lookupCnpj(cnpj, requestId);
  }, delay);
}
async function lookupCnpj(cnpj, requestId) {
  if (requestId !== cnpjLookupRequestId || quote.cnpj !== cnpj) return;
  quote.cnpjLookupLoading = true;
  setCnpjLookupStatus('Consultando CNPJ…');
  try {
    const result = await consultarCnpj(cnpj);
    if (!result.found || !result.data) throw new Error('CNPJ não localizado na consulta.');
    if (requestId !== cnpjLookupRequestId || quote.cnpj !== cnpj) return;
    const legalName = String(result.data.razaoSocial || '').trim();
    if (legalName && (!quote.company.trim() || quote.companySource === 'cnpj')) {
      window.saudeQuoteField('company', legalName);
      quote.companySource = 'cnpj';
      const companyInput = document.querySelector('[data-saude-company]');
      if (companyInput) companyInput.value = legalName;
    }
    const municipality = String(result.data.municipio || '').trim();
    const state = String(result.data.uf || '').trim().toUpperCase();
    if (!municipality || !state) throw new Error('Cidade não retornada');
    if (!quote.city.trim() || quote.citySource === 'unset' || quote.citySource === 'cnpj') {
      quote.city = `${municipality} / ${state}`;
      quote.citySource = 'cnpj';
      const cityInput = document.querySelector('[data-saude-quote-city]');
      if (cityInput) cityInput.value = quote.city;
    }
  } catch (error) {
    if (requestId !== cnpjLookupRequestId || quote.cnpj !== cnpj) return;
    const detail = error instanceof Error ? error.message.trim() : '';
    quote.cnpjLookupError = `${detail || 'Não foi possível consultar o CNPJ.'} Preencha Cidade / UF manualmente.`;
    syncQuoteToast();
  } finally {
    if (requestId === cnpjLookupRequestId) {
      quote.cnpjLookupLoading = false;
      setCnpjLookupStatus();
    }
  }
}

function normalizeImportToken(value) { return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
function normalizeImportDate(value) {
  const text = String(value || '').trim();
  let iso = text;
  if (/^\d+(?:\.\d+)?$/.test(text) && Number(text) > 10000) {
    const serial = Math.floor(Number(text)); const date = new Date(Date.UTC(1899, 11, 30 + serial));
    iso = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
  } else if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    const match = text.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/); if (!match) return '';
    iso = `${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`;
  }
  const [year, month, day] = iso.split('-').map(Number); const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day ? iso : '';
}
// ── Painel lateral de vidas ─────────────────────────────────────────────
// Rascunho por família: [[titular, ...dependentes]]. Só vai para a cotação em "Concluir".
function livesDraftRow(life = {}) {
  const valor = life.nascimento ? formatBirthDateInput(life.nascimento) : String(parseManualAge(life.idade) ?? '');
  return { id: life.id || nextId(), nome: life.nome || '', valor };
}
function livesDraftFamilies() {
  const titulares = groupIds();
  const families = titulares.map(id => livesInGroup(id).map(livesDraftRow));
  quote.lives.filter(life => !titulares.includes(life.grupo_id)).forEach(life => families.push([livesDraftRow(life)]));
  return families;
}
function parseLifeValue(value) {
  const text = String(value ?? '').trim();
  if (/^\d{1,3}$/.test(text)) return Number(text) <= 130 ? { nascimento: '', idade: Number(text) } : null;
  const nascimento = normalizeManualBirthDate(text);
  const idade = nascimento ? ageOf(nascimento) : null;
  return idade === null ? null : { nascimento, idade };
}
function isBlankLife(row) { return !row.nome.trim() && !row.valor.trim(); }
function livesFromFamilies(families) {
  const originals = new Map(quote.lives.map(life => [life.id, life]));
  return families
    .map(family => family.filter((row, index) => !isBlankLife(row) || (index === 0 && family.slice(1).some(item => !isBlankLife(item)))))
    .filter(family => family.length)
    .flatMap(family => family.map((row, index) => ({
      cpf: '', ...originals.get(row.id), id: row.id, grupo_id: family[0].id,
      tipo: index === 0 ? 'titular' : 'dependente', nome: row.nome.trim(),
      ...(parseLifeValue(row.valor) || { nascimento: '', idade: null })
    })));
}
function withLives(lives, compute) {
  const current = quote.lives;
  quote.lives = lives;
  try { return compute(); } finally { quote.lives = current; }
}
function lowestPlanTotal(lives) {
  if (!lives.length) return null;
  const totals = withLives(lives, () => selectedPlans().filter(item => !isCurrentPlan(item.table)).map(item => planTotal(item.tableId)).filter(Number.isFinite));
  return totals.length ? Math.min(...totals) : null;
}
function livesDrawerDirty() { return Boolean(quote.drawer) && JSON.stringify(quote.drawer.families) !== quote.drawer.initial; }
function findDraftLife(id) {
  for (const [familyIndex, family] of (quote.drawer?.families || []).entries()) {
    const index = family.findIndex(row => row.id === id);
    if (index >= 0) return { family, familyIndex, index, row: family[index] };
  }
  return null;
}
function draftLifeError(row, isTitular) {
  if (!isTitular && isBlankLife(row)) return '';
  if (isTitular && !row.nome.trim()) return 'Informe o nome do titular.';
  if (!parseLifeValue(row.valor)) return row.valor.trim() ? 'Use DD/MM/AAAA ou a idade.' : 'Informe o nascimento ou a idade.';
  return '';
}
function draftLifeInfo(row) {
  const parsed = parseLifeValue(row.valor);
  if (!parsed) return '—';
  return parsed.nascimento ? `${parsed.idade} anos · ${ageBand(parsed.idade)}` : `faixa ${ageBand(parsed.idade)}`;
}
function renderDraftLife(row, index, family) {
  const titular = index === 0;
  const who = titular ? 'titular' : 'dependente';
  const error = quote.drawer.showErrors ? draftLifeError(row, titular && family.some(item => !isBlankLife(item))) : '';
  return `<div class="saude-lv-row${titular ? ' is-titular' : ''}${error ? ' has-error' : ''}" data-lv-row="${esc(row.id)}"><span class="saude-lv-role" title="${titular ? 'Titular' : 'Dependente'}">${titular ? 'Titular' : 'Dep.'}</span><input data-lv-field="nome" aria-label="Nome do ${who}" placeholder="${titular ? 'Nome do titular' : 'Nome (opcional)'}" autocomplete="off" value="${esc(row.nome)}" oninput="saudeLivesInput(this)"><input data-lv-field="valor" aria-label="Nascimento ou idade do ${who}" placeholder="Nascimento ou idade" inputmode="numeric" autocomplete="off" maxlength="10" value="${esc(row.valor)}" oninput="saudeLivesInput(this)"><span class="saude-lv-info" data-lv-info>${draftLifeInfo(row)}</span><button class="saude-lv-remove" type="button" title="Remover" aria-label="Remover ${esc(row.nome || who)}" onclick="saudeLivesRemove('${esc(row.id)}')"><i data-lucide="trash-2" aria-hidden="true"></i></button><p class="saude-lv-error" data-lv-error ${error ? '' : 'hidden'}>${error}</p></div>`;
}
function renderDraftFamily(family, familyIndex) {
  const id = esc(family[0].id);
  const asking = quote.drawer.askRemove === family[0].id;
  const ask = asking ? `<div class="saude-lv-ask" role="alert"><p>Este titular tem dependentes. O que deseja fazer?</p><div>${family.slice(1).map((row, index) => `<button class="secondary-btn" type="button" onclick="saudeLivesPromote('${esc(row.id)}')">Promover ${esc(row.nome.trim() || `dependente ${index + 1}`)}</button>`).join('')}<button class="secondary-btn danger" type="button" onclick="saudeLivesRemoveFamily('${id}')">Remover família</button><button class="saude-qv-link" type="button" onclick="saudeLivesKeepFamily()">Cancelar</button></div></div>` : '';
  return `<section class="saude-lv-family" aria-label="Família ${familyIndex + 1}"><h4>Família ${String(familyIndex + 1).padStart(2, '0')}</h4>${family.map(renderDraftLife).join('')}${ask}<button class="saude-qv-link saude-lv-add" type="button" onclick="saudeLivesAddDependent('${id}')"><i data-lucide="plus" aria-hidden="true"></i> Dependente</button></section>`;
}
function livesDrawerSummary() {
  const lives = livesFromFamilies(quote.drawer.families);
  const priced = lives.filter(life => ageBand(life.idade));
  const families = new Set(lives.map(life => life.grupo_id)).size;
  const counts = BANDS.map(band => [band, priced.filter(life => lifeBand(life) === band).length]).filter(([, count]) => count);
  const total = lowestPlanTotal(priced);
  const before = lowestPlanTotal(quote.lives);
  const delta = total !== null && before !== null ? total - before : 0;
  const price = total === null ? '' : `<p class="saude-lv-total">Menor total mensal: <strong>${money(total)}</strong>${delta ? ` <span class="${delta > 0 ? 'is-up' : 'is-down'}">${delta > 0 ? '+' : '−'}${money(Math.abs(delta))}</span>` : ''}</p>`;
  return {
    count: `${lives.length} vida(s) · ${families} família(s)`,
    html: `${counts.length ? `<p class="saude-lv-bands">${counts.map(([band, count]) => `<span>${band} <strong>${count}</strong></span>`).join('')}</p>` : ''}${price}`
  };
}
function renderLivesDrawerContent() {
  const drawer = quote.drawer;
  const summary = livesDrawerSummary();
  const paste = drawer.pasting ? `<div class="saude-lv-paste"><label class="saude-quote-field"><span>Cole as linhas copiadas do Excel: Família, Tipo, Nome, Nascimento ou idade (ou só Nome e Nascimento)</span><textarea rows="5" data-lv-paste></textarea></label><button class="secondary-btn" type="button" onclick="saudeLivesApplyPaste()">Adicionar à lista</button></div>` : '';
  const undo = drawer.undo ? `<div class="saude-lv-undo" role="status"><span>${esc(drawer.undo.message)}</span><button type="button" onclick="saudeLivesUndo()">Desfazer</button></div>` : '';
  return `<header><div><h3 id="saude-lv-title">Vidas</h3><p data-lv-count>${summary.count}</p></div><button class="secondary-btn" type="button" aria-expanded="${Boolean(drawer.pasting)}" onclick="saudeLivesTogglePaste()"><i data-lucide="upload-cloud" aria-hidden="true"></i> Colar do Excel</button><button class="saude-lv-remove" type="button" aria-label="Fechar" title="Fechar" onclick="saudeLivesClose()"><i data-lucide="x" aria-hidden="true"></i></button></header><div class="saude-lv-body" data-lv-body>${paste}${drawer.families.map(renderDraftFamily).join('') || '<p class="saude-qv-empty">Nenhuma vida. Adicione uma família ou cole do Excel.</p>'}<button class="secondary-btn saude-lv-new-family" type="button" onclick="saudeLivesAddFamily()"><i data-lucide="plus" aria-hidden="true"></i> Nova família</button></div>${undo}<footer><div data-lv-summary>${summary.html}</div><div class="saude-lv-actions"><button class="secondary-btn" type="button" onclick="saudeLivesClose()">Cancelar</button><button class="save-btn" type="button" onclick="saudeLivesDone()">Concluir</button></div></footer>`;
}
function renderLivesDrawer() {
  if (!quote.drawer) return '';
  return `<div class="saude-lv-backdrop" onclick="saudeLivesClose()"></div><aside class="saude-lv" role="dialog" aria-modal="true" aria-labelledby="saude-lv-title" onkeydown="saudeLivesKey(event)" onpaste="saudeLivesPaste(event)">${renderLivesDrawerContent()}</aside>`;
}
// Redesenha só o painel, preservando a rolagem.
function refreshLivesDrawer(focusId = '', field = 'nome') {
  const panel = document.querySelector('.saude-lv');
  if (!panel) return rerender();
  const scroll = panel.querySelector('[data-lv-body]')?.scrollTop || 0;
  panel.innerHTML = renderLivesDrawerContent();
  panel.querySelector('[data-lv-body]').scrollTop = scroll;
  if (focusId) focusDraftLife(focusId, field);
}
function focusDraftLife(id, field = 'nome') {
  [...document.querySelectorAll('[data-lv-row]')].find(row => row.dataset.lvRow === id)?.querySelector(`[data-lv-field="${field}"]`)?.focus();
}
function parsePastedLives(text) {
  const lines = String(text || '').split(/\r?\n/).filter(line => line.trim());
  if (!lines.length) return [];
  const delimiter = lines[0].includes('\t') ? '\t' : (lines[0].includes(';') ? ';' : ',');
  const cells = line => line.split(delimiter).map(value => value.trim().replace(/^"|"$/g, '').replace(/""/g, '"'));
  const first = cells(lines[0]).map(normalizeImportToken).map(value => value === 'familia' ? 'grupo' : value);
  const headered = first.some(value => ['grupo', 'tipo', 'nome', 'nascimento', 'idade'].includes(value));
  return lines.slice(headered ? 1 : 0).map(line => {
    const values = cells(line);
    const headers = headered ? first : values.length >= 4 ? ['grupo', 'tipo', 'nome', 'nascimento'] : ['nome', 'nascimento'];
    const get = key => (headers.includes(key) ? values[headers.indexOf(key)] || '' : '');
    const raw = get('nascimento') || get('idade');
    const isAge = /^\d{1,3}$/.test(raw);
    const date = isAge ? '' : normalizeImportDate(raw);
    return { group: get('grupo').replace(/^0+(?=\d)/, ''), titular: normalizeImportToken(get('tipo')) === 'titular', nome: get('nome'), valor: date ? formatBirthDateInput(date) : raw.slice(0, 10) };
  });
}
function addPastedLives(text) {
  const rows = parsePastedLives(text);
  if (!rows.length) { showQuoteToast('Cole ao menos uma linha da planilha.', { isError: true }); return; }
  const drawer = quote.drawer;
  drawer.undo = { families: structuredClone(drawer.families), message: `${rows.length} vida(s) colada(s).` };
  const families = drawer.families.filter(family => family.some(row => !isBlankLife(row)));
  const byGroup = new Map();
  let lastFamily = families[families.length - 1];
  rows.forEach(({ group, titular, nome, valor }) => {
    const row = { id: nextId(), nome, valor };
    let entry = group ? byGroup.get(group) : null;
    // Um segundo titular no mesmo grupo abre outra família.
    if (!entry || (titular && entry.hasTitular)) {
      if (!group && !titular && lastFamily) { lastFamily.push(row); return; }
      entry = { family: [row], hasTitular: titular };
      families.push(entry.family);
      if (group) byGroup.set(group, entry);
    } else if (titular) { entry.family.unshift(row); entry.hasTitular = true; }
    else entry.family.push(row);
    lastFamily = entry.family;
  });
  drawer.families = families;
  drawer.pasting = false;
  drawer.showErrors = true;
  refreshLivesDrawer();
}
function closeLivesDrawer() {
  quote.drawer = null;
  rerender();
  document.querySelector('[data-lv-open]')?.focus();
}
window.saudeQuoteOpenLives = () => {
  const families = livesDraftFamilies();
  if (!families.length) families.push([livesDraftRow()]);
  quote.drawer = { families, initial: JSON.stringify(families), undo: null, askRemove: '', pasting: false, showErrors: false };
  rerender();
  focusDraftLife(families[0][0].id);
};
window.saudeLivesClose = () => {
  if (quote.wizard) return;
  if (livesDrawerDirty() && !window.confirm('Descartar as alterações nas vidas?')) return;
  closeLivesDrawer();
};
window.saudeLivesInput = input => {
  const element = input.closest('[data-lv-row]');
  const found = findDraftLife(element?.dataset.lvRow);
  if (!found) return;
  const field = input.dataset.lvField;
  // Até 3 dígitos é idade; a partir daí formata como data.
  if (field === 'valor' && input.value.replace(/\D/g, '').length > 3) input.value = formatBirthDateTyping(input.value);
  found.row[field] = input.value;
  const error = quote.drawer.showErrors ? draftLifeError(found.row, found.index === 0) : '';
  element.classList.toggle('has-error', Boolean(error));
  const message = element.querySelector('[data-lv-error]');
  message.textContent = error; message.hidden = !error;
  element.querySelector('[data-lv-info]').textContent = draftLifeInfo(found.row);
  const summary = livesDrawerSummary();
  document.querySelector('[data-lv-count]').textContent = summary.count;
  document.querySelector('[data-lv-summary]').innerHTML = summary.html;
};
window.saudeLivesAddFamily = () => {
  const row = livesDraftRow();
  quote.drawer.families.push([row]);
  refreshLivesDrawer(row.id);
};
window.saudeLivesAddDependent = (familyId, afterId = '') => {
  const family = quote.drawer.families.find(item => item[0].id === familyId);
  if (!family) return;
  const row = livesDraftRow();
  const position = family.findIndex(item => item.id === afterId);
  family.splice(position >= 0 ? position + 1 : family.length, 0, row);
  refreshLivesDrawer(row.id);
};
function changeDraft(message, change) {
  const drawer = quote.drawer;
  drawer.undo = { families: structuredClone(drawer.families), message };
  change(drawer);
  drawer.families = drawer.families.filter(family => family.length);
  drawer.askRemove = '';
  refreshLivesDrawer();
}
window.saudeLivesRemove = id => {
  const found = findDraftLife(id);
  if (!found) return;
  if (found.index === 0 && found.family.length > 1) {
    if (found.family.slice(1).some(row => !isBlankLife(row))) { quote.drawer.askRemove = id; refreshLivesDrawer(); return; }
    found.family.splice(1);
  }
  changeDraft(`${found.row.nome.trim() || 'Vida'} removida.`, () => found.family.splice(found.index, 1));
};
window.saudeLivesPromote = id => {
  const found = findDraftLife(id);
  if (!found) return;
  changeDraft('Titular removido e dependente promovido.', () => { found.family.splice(found.index, 1); found.family.splice(0, 1, found.row); });
};
window.saudeLivesRemoveFamily = id => changeDraft('Família removida.', drawer => { drawer.families = drawer.families.filter(family => family[0].id !== id); });
window.saudeLivesKeepFamily = () => { quote.drawer.askRemove = ''; refreshLivesDrawer(); };
window.saudeLivesUndo = () => {
  const drawer = quote.drawer;
  if (!drawer?.undo) return;
  drawer.families = drawer.undo.families;
  drawer.undo = null;
  refreshLivesDrawer();
};
window.saudeLivesTogglePaste = () => {
  quote.drawer.pasting = !quote.drawer.pasting;
  refreshLivesDrawer();
  document.querySelector('[data-lv-paste]')?.focus();
};
window.saudeLivesApplyPaste = () => addPastedLives(document.querySelector('[data-lv-paste]')?.value);
window.saudeLivesPaste = event => {
  const text = event.clipboardData?.getData('text') || '';
  // Só intercepta quando é um bloco de planilha; um valor solto segue para o campo.
  if (event.target.matches('[data-lv-paste]') || !/[\t\n]/.test(text.trim())) return;
  event.preventDefault();
  addPastedLives(text);
};
window.saudeLivesKey = event => {
  if (quote.wizard && (event.key === 'Tab' || event.key === 'Escape')) return;
  if (event.key === 'Escape') { event.preventDefault(); window.saudeLivesClose(); return; }
  if (event.key === 'Tab') {
    const items = [...event.currentTarget.querySelectorAll('button, input, textarea')];
    const edge = event.shiftKey ? items[0] : items[items.length - 1];
    if (event.target === edge) { event.preventDefault(); items[event.shiftKey ? items.length - 1 : 0].focus(); }
    return;
  }
  if (event.key !== 'Enter' || !event.target.matches('[data-lv-field]')) return;
  event.preventDefault();
  const found = findDraftLife(event.target.closest('[data-lv-row]').dataset.lvRow);
  if (!found || isBlankLife(found.row)) return;
  window.saudeLivesAddDependent(found.family[0].id, found.row.id);
};
// Valida o rascunho e grava as vidas na cotação; devolve false quando há erro.
function commitLivesDraft() {
  const drawer = quote.drawer;
  for (const family of drawer.families) {
    if (family.every(isBlankLife)) continue;
    const invalid = family.find((row, index) => draftLifeError(row, index === 0));
    if (!invalid) continue;
    drawer.showErrors = true;
    refreshLivesDrawer(invalid.id, family[0] === invalid && !invalid.nome.trim() ? 'nome' : 'valor');
    return false;
  }
  if (livesDrawerDirty()) {
    quote.lives = livesFromFamilies(drawer.families);
    drawer.initial = JSON.stringify(drawer.families);
    quote.notice = quote.wizard ? '' : 'Vidas atualizadas. Salve a cotação para gravar.';
  }
  return true;
}
window.saudeLivesDone = () => {
  if (quote.drawer && commitLivesDraft()) closeLivesDrawer();
};

function manualPlansFor(operatorId) { return quote.catalog.plans.filter(plan => plan.operadora_id === operatorId); }
function manualDraft(entry = null) {
  const draft = { kind: 'tabela', invoice: '', operatorName: '', planName: '', operatorId: '', planId: '', accommodation: '', copay: false, coverage: '', prices: {}, typedBands: [], ocrBands: [], iof: false };
  if (!entry) {
    draft.operatorId = quote.catalog.operators[0]?.id || '';
    const plan = manualPlansFor(draft.operatorId)[0];
    draft.planId = plan?.id || '';
    draft.coverage = plan?.abrangencia || '';
    return draft;
  }
  const savedPlan = entry.plan_snapshot || {};
  const savedTable = entry.table_snapshot || {};
  if (isCurrentPlan(savedTable)) return Object.assign(draft, { kind: 'atual', invoice: formatPriceInput(savedTable.valor_fatura), operatorName: entry.operator_snapshot?.nome || '', planName: savedPlan.nome || '', copay: Boolean(savedTable.coparticipacao) });
  draft.operatorId = entry.operator_snapshot?.id || savedPlan.operadora_id || '';
  draft.planId = savedPlan.catalog_plan_id || manualPlansFor(draft.operatorId).find(plan => normalizeImportToken(plan.nome) === normalizeImportToken(savedPlan.nome))?.id || '';
  draft.accommodation = savedTable.acomodacao || '';
  draft.copay = Boolean(savedTable.coparticipacao);
  draft.coverage = savedPlan.abrangencia || '';
  draft.iof = Boolean(entry.iof_applied);
  const prices = entry.prices_base_snapshot || entry.prices_snapshot || {};
  BANDS.forEach(band => { draft.prices[band] = formatPriceInput(prices[band]); });
  return draft;
}
function openAddPlan(tab, entry = null) {
  releaseManualOcrImage();
  const manual = manualDraft(entry);
  quote.addPlan = { tab, editingId: entry?.tableId || '', operatorId: '', search: '', coparticipacoes: [], accommodations: [], selected: [], manual, initial: JSON.stringify(manual), ocr: emptyOcrState() };
  quote.notice = '';
  rerender();
  document.querySelector('.saude-ap')?.focus();
}
function closeAddPlan() {
  releaseManualOcrImage();
  quote.addPlan = quote.wizard ? newAddPlan(quote.addPlan?.tab) : null;
  rerender();
  document.querySelector('[data-ap-open]')?.focus();
}
function manualDraftDirty() {
  const panel = quote.addPlan;
  if (panel.editingId) return JSON.stringify(panel.manual) !== panel.initial;
  return Boolean(panel.ocr.preview) || ['invoice', 'operatorName', 'planName'].some(field => panel.manual[field].trim()) || BANDS.some(band => String(panel.manual.prices[band] || '').trim());
}
function catalogOptionsHtml() {
  const panel = quote.addPlan;
  const groups = new Map();
  planPickerTables().forEach(table => {
    const plan = planInfo(table); const operator = operatorInfo(plan);
    if (!groups.has(operator.id)) groups.set(operator.id, { name: operator.nome || 'Operadora não informada', rows: [] });
    groups.get(operator.id).rows.push(`<label class="saude-plan-option"><input type="checkbox" data-ap-focus="table-${esc(table.id)}" value="${esc(table.id)}" ${panel.selected.includes(table.id) ? 'checked' : ''} onchange="saudeQuotePlanPickerTable(this.value, this.checked)"><span><strong>${esc(plan.nome || 'Plano sem nome')}</strong><small>${esc(table.acomodacao || 'Acomodação não informada')} · ${table.coparticipacao ? 'Com coparticipação' : 'Sem coparticipação'} · Vigência ${dateLabel(table.vigencia_inicio)}</small></span></label>`);
  });
  if (groups.size) return [...groups.values()].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')).map(group => `<section class="saude-ap-group"><h4>${esc(group.name)}</h4>${group.rows.join('')}</section>`).join('');
  const message = `Nenhuma tabela vigente para ${esc(quote.type)} com esses filtros.`;
  return `<div class="saude-qv-empty"><p>${message}</p><button class="secondary-btn" type="button" onclick="saudeQuoteAddPlanTab('manual')">Lançar valores manualmente</button></div>`;
}
function catalogFooterHtml() {
  const selected = selectedCatalogIds();
  const list = document.querySelector('.saude-ap [data-ap-list]');
  const visible = new Set([...(list?.querySelectorAll('input') || [])].map(input => input.value));
  const hidden = list ? selected.filter(id => !visible.has(id)).length : 0;
  return `<span class="saude-ap-note">${hidden ? `${hidden} selecionado(s) fora do filtro` : ''}</span><div class="saude-lv-actions"><button class="secondary-btn" type="button" onclick="saudeQuoteCloseAddPlan()">Cancelar</button><button class="save-btn" type="button" onclick="saudeQuoteAddPlan()" ${selected.length ? '' : 'disabled'}>${selected.length ? `Adicionar ${selected.length} ${selected.length === 1 ? 'plano' : 'planos'}` : 'Adicionar planos'}</button></div>`;
}
function catalogFiltersHtml() {
  const panel = quote.addPlan;
  const segment = (label, group, selected, handler, options, valueOf) => {
    const tables = planPickerTables(group);
    const buttons = options.map(([value, text]) => {
      const count = tables.filter(table => valueOf(table) === value).length;
      const pressed = selected.includes(value);
      return `<button type="button" data-ap-focus="${handler}-${value}" aria-pressed="${pressed}" onclick="${handler}('${value}', ${!pressed})" ${count || pressed ? '' : 'disabled'}>${text} (${count})</button>`;
    }).join('');
    return `<div class="saude-ap-segment${group === 'accommodation' ? ' is-multi' : ''}"><span>${label}</span><div class="saude-qv-seg" role="group" aria-label="${label}">${buttons}</div></div>`;
  };
  const active = panel.accommodations.length || panel.coparticipacoes.length || panel.operatorId || panel.search;
  return `<div class="saude-ap-fields is-three is-segments">${segment('Acomodação', 'accommodation', panel.accommodations, 'saudeQuotePlanPickerAccommodation', ACCOMMODATIONS.map(value => [value, value]), table => table.acomodacao)}${segment('Coparticipação', 'copay', panel.coparticipacoes, 'saudeQuotePlanPickerCopay', [['false', 'Não'], ['true', 'Sim']], table => String(Boolean(table.coparticipacao)))}</div>${active ? '<button class="saude-qv-link saude-ap-clear" type="button" data-ap-focus="clear-filters" onclick="saudeQuotePlanPickerClear()">Limpar filtros</button>' : ''}`;
}
function renderCatalogTab() {
  const panel = quote.addPlan;
  const operators = [...new Map(validCatalogTables().map(table => { const operator = operatorInfo(planInfo(table)); return [operator.id, operator]; }).filter(([id]) => id)).values()];
  return `<div class="saude-ap-fields"><label class="saude-quote-field"><span>Operadora</span><select data-clearable="false" data-ap-focus="operator-filter" onchange="saudeQuotePlanPickerOperator(this.value)"><option value="">Todas</option>${operators.map(operator => `<option value="${esc(operator.id)}" ${panel.operatorId === operator.id ? 'selected' : ''}>${esc(operator.nome)}</option>`).join('')}</select></label><label class="saude-quote-field"><span>Buscar plano</span><input type="search" data-ap-focus="search" value="${esc(panel.search)}" placeholder="Nome do plano" oninput="saudeQuotePlanPickerSearch(this.value)"></label></div><div data-ap-filters>${catalogFiltersHtml()}</div><div data-ap-list>${catalogOptionsHtml()}</div>`;
}
function renderManualTab() {
  const panel = quote.addPlan;
  const draft = panel.manual;
  const ocr = panel.ocr;
  const operators = quote.catalog.operators;
  const plans = manualPlansFor(draft.operatorId);
  const required = requiredBandSet();
  const segment = (label, field, options) => `<div class="saude-ap-segment"><span>${label}</span><div class="saude-qv-seg" role="group" aria-label="${label}">${options.map(([value, text]) => `<button type="button" data-ap-focus="${field}-${value}" aria-pressed="${String(draft[field]) === value}" onclick="saudeQuoteManualField('${field}', '${value}')">${text}</button>`).join('')}</div></div>`;
  const select = (label, field, options, placeholder, handler) => `<label class="saude-quote-field"><span>${label} *</span><select data-clearable="false" data-ap-focus="${field}" onchange="${handler}(this.value)" ${options.length ? '' : 'disabled'}><option value="">${placeholder}</option>${options.map(item => `<option value="${esc(item.id)}" ${item.id === draft[field] ? 'selected' : ''}>${esc(item.nome)}</option>`).join('')}</select></label>`;
  const planPlaceholder = !draft.operatorId ? 'Escolha a operadora' : plans.length ? 'Selecione um plano' : 'Nenhum plano cadastrado';
  const image = ocr.preview ? `<button class="saude-ap-preview${ocr.zoom ? ' is-zoomed' : ''}" type="button" data-ap-focus="zoom" title="${ocr.zoom ? 'Reduzir imagem' : 'Ampliar imagem'}" onclick="saudeQuoteToggleImageZoom()"><img src="${ocr.preview}" alt="Imagem da tabela de preços"></button>` : '';
  const feedback = `${image}<p class="saude-ap-status${ocr.isError ? ' is-error' : ''}" data-manual-ocr-status role="status" aria-live="polite">${esc(ocr.message)}</p>${ocr.text ? `<details class="saude-ap-text"><summary>Conferir texto reconhecido</summary><pre>${esc(ocr.text)}</pre></details>` : ''}`;
  const rows = BANDS.map(band => `<tr class="${[required.has(band) ? 'is-required' : '', draft.ocrBands.includes(band) ? 'is-ocr' : ''].filter(Boolean).join(' ')}"><th scope="row">${band}${required.has(band) ? '<small>com vidas</small>' : ''}</th><td><span class="saude-ap-ocr-mark">da imagem</span><input type="text" inputmode="decimal" placeholder="0,00" data-ap-price="${band}" data-ap-focus="price-${band}" aria-label="Valor da faixa ${band}" value="${esc(draft.prices[band] || '')}" oninput="saudeQuoteManualPriceChanged(this)"></td>${draft.iof ? `<td data-ap-iof-value>${iofPreviewLabel(draft.prices[band])}</td>` : ''}</tr>`).join('');
  const missing = missingBandsMessage();
  // Só um plano atual por cotação; depois de lançado, edita-se pelo lápis.
  const kind = panel.editingId || quote.plans.some(item => isCurrentPlan(item.table_snapshot)) ? '' : `<div class="saude-ap-fields">${segment('Lançamento', 'kind', [['tabela', 'Tabela por faixa'], ['atual', 'Plano atual do cliente']])}</div>`;
  const text = (label, field, placeholder, extra = '') => `<label class="saude-quote-field"><span>${label}</span><input data-ap-focus="${field}" maxlength="120" ${extra} placeholder="${placeholder}" value="${esc(draft[field])}" oninput="saudeQuoteManualText('${field}', this.value)"></label>`;
  if (draft.kind === 'atual') return `${kind}<div class="saude-ap-fields is-three">${text('Valor da fatura mensal *', 'invoice', '0,00', 'inputmode="decimal"')}${text('Operadora (opcional)', 'operatorName', 'Ex.: Unimed')}${text('Plano (opcional)', 'planName', 'Nome do plano')}</div><div class="saude-ap-fields is-three is-segments">${segment('Coparticipação', 'copay', [['false', 'Não'], ['true', 'Sim']])}</div>`;
  return `${kind}<div class="saude-ap-fields is-three">${select('Operadora', 'operatorId', operators, operators.length ? 'Selecione' : 'Nenhuma cadastrada', 'saudeQuoteManualOperatorChanged')}${select('Plano', 'planId', plans, planPlaceholder, 'saudeQuoteManualPlanChanged')}<label class="saude-quote-field"><span>Abrangência (opcional)</span><input data-ap-focus="coverage" maxlength="120" placeholder="Ex.: Nacional" value="${esc(draft.coverage)}" oninput="saudeQuoteManualCoverageChanged(this.value)"></label></div><div class="saude-ap-fields is-three is-segments">${segment('Acomodação', 'accommodation', ACCOMMODATIONS.map(value => [value, value]))}${segment('Coparticipação', 'copay', [['false', 'Não'], ['true', 'Sim']])}</div><div class="saude-ap-price-head"><h4>Preço por faixa etária</h4><label><input type="checkbox" data-ap-focus="iof" ${draft.iof ? 'checked' : ''} onchange="saudeQuoteToggleManualIOF(this.checked)"><span>Aplicar IOF (2,38%)</span></label></div><table class="saude-ap-prices"><thead><tr><th>Faixa</th><th>Valor original</th>${draft.iof ? '<th>Valor com IOF</th>' : ''}</tr></thead><tbody>${rows}</tbody></table><p class="saude-ap-missing" data-ap-missing ${missing ? '' : 'hidden'}>${missing}</p>${feedback}`;
}
function renderAddPlanContent() {
  const panel = quote.addPlan;
  const editing = Boolean(panel.editingId);
  const tabs = editing ? '' : `<nav class="saude-ap-tabs" role="tablist">${[['catalog', 'Do catálogo'], ['manual', 'Valores manuais']].map(([tab, label]) => `<button type="button" role="tab" data-ap-focus="tab-${tab}" aria-selected="${panel.tab === tab}" onclick="saudeQuoteAddPlanTab('${tab}')">${label}</button>`).join('')}</nav>`;
  const current = panel.manual.kind === 'atual';
  const disabled = current || panel.manual.planId ? '' : 'disabled';
  const ocr = panel.ocr;
  const picker = current ? '' : `<input class="saude-ap-file" type="file" accept="image/*" hidden onchange="saudeQuoteManualImageSelected(event)"><button class="saude-ap-picker" type="button" data-ap-focus="pick" aria-label="Selecionar, colar ou arrastar imagem" title="Selecionar imagem" onclick="saudeQuoteOpenManualImagePicker()"><i data-lucide="upload-cloud" aria-hidden="true"></i></button>`;
  const hint = current ? '' : `<p class="saude-ap-hint">Cole, arraste ou selecione a imagem · lida pela OpenAI${ocr.preview && !ocr.busy ? ' <button class="saude-qv-link" type="button" onclick="saudeQuoteReadImageAgain()">Ler novamente</button>' : ''}</p>`;
  const footer = panel.tab === 'catalog'
    ? catalogFooterHtml()
    : `${picker}<div class="saude-lv-actions"><button class="secondary-btn" type="button" onclick="saudeQuoteCloseAddPlan()">Cancelar</button>${editing || current ? '' : `<button class="secondary-btn" type="button" onclick="saudeQuoteAddManualPlan(true)" ${disabled}>Adicionar e lançar outra</button>`}<button class="save-btn saude-ap-save" type="button" aria-label="Salvar" title="Salvar" onclick="saudeQuoteAddManualPlan()" ${disabled}><i data-lucide="save" aria-hidden="true"></i></button></div>${hint}`;
  return `<header><div><h3 id="saude-ap-title">${editing ? (current ? 'Editar plano atual' : 'Editar valores manuais') : 'Adicionar planos'}</h3></div><button class="saude-lv-remove" type="button" aria-label="Fechar" title="Fechar" onclick="saudeQuoteCloseAddPlan()"><i data-lucide="x" aria-hidden="true"></i></button></header>${tabs}<div class="saude-lv-body" data-ap-body>${panel.tab === 'catalog' ? renderCatalogTab() : renderManualTab()}</div><footer data-ap-footer>${footer}</footer>`;
}
function renderAddPlanDrawer() {
  if (!quote.addPlan) return '';
  return `<div class="saude-lv-backdrop" onclick="saudeQuoteCloseAddPlan()"></div><aside class="saude-lv saude-ap" role="dialog" aria-modal="true" aria-labelledby="saude-ap-title" tabindex="-1" onkeydown="saudeQuoteAddPlanKey(event)" ondragover="event.preventDefault()" ondrop="saudeQuoteDropManualImage(event)">${renderAddPlanContent()}</aside>`;
}
function focusAddPlanControl(key) {
  const target = [...document.querySelectorAll('.saude-ap [data-ap-focus]')].find(item => item.dataset.apFocus === key);
  if (!target) return false;
  // Selects ganham um gatilho próprio logo depois de entrarem no DOM.
  if (target.tagName === 'SELECT') window.requestAnimationFrame(() => target.parentElement?.querySelector('.hub-native-select-trigger')?.focus({ preventScroll: true }));
  else target.focus({ preventScroll: true });
  return true;
}
// Redesenha só o painel, preservando rolagem e foco.
function refreshAddPlan() {
  const panel = document.querySelector('.saude-ap');
  if (!panel) return rerender();
  const hadFocus = panel.contains(document.activeElement);
  const focusKey = hadFocus ? document.activeElement.dataset.apFocus || '' : '';
  const scroll = panel.querySelector('[data-ap-body]')?.scrollTop || 0;
  panel.innerHTML = renderAddPlanContent();
  panel.querySelector('[data-ap-body]').scrollTop = scroll;
  if (quote.addPlan.tab === 'catalog') refreshCatalogFooter();
  if (!focusAddPlanControl(focusKey) && hadFocus) panel.focus({ preventScroll: true });
  window.lucide?.createIcons?.();
}
function refreshCatalogFooter() {
  const footer = document.querySelector('.saude-ap [data-ap-footer]');
  if (footer) footer.innerHTML = catalogFooterHtml();
}

function operatorVisualClass(name = '') {
  const token = normalizeImportToken(name);
  if (token.includes('sulamerica')) return 'sulamerica';
  if (token.includes('bradesco')) return 'bradesco';
  if (token.includes('hapvida')) return 'hapvida';
  if (token.includes('unimed')) return 'unimed';
  return 'default';
}
function operatorMonogram(name = '') {
  const brand = operatorVisualClass(name);
  return ({ sulamerica: 'S', bradesco: 'B', hapvida: 'H', unimed: 'U', default: String(name).trim().slice(0, 1).toUpperCase() || 'O' })[brand];
}

function isQuoteDirty() { return quote.initialized && draftSignature() !== quote.savedSignature; }
function syncQuoteDirtyState() {
  const dirty = isQuoteDirty();
  const bar = document.querySelector('[data-saude-dirty-bar]');
  if (bar) bar.hidden = !dirty;
  const chip = document.querySelector('[data-saude-dirty-chip]');
  if (chip) { chip.textContent = dirty ? 'Alterações não salvas' : 'Salva'; chip.classList.toggle('is-dirty', dirty); }
}
function safeBrandColor(value) { return /^#[0-9a-f]{3,8}$/i.test(String(value || '').trim()) ? String(value).trim() : ''; }
function isCopay(table) { return table.coparticipacao === true || table.coparticipacao === 'true'; }
function percentLabel(value) { return `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value).toLocaleString('pt-BR', { maximumFractionDigits: 0 })}%`; }
function comparisonPlans() {
  return selectedPlans().map(item => ({ ...item, total: planTotal(item.tableId), brand: operatorVisualClass(item.operator.nome), color: safeBrandColor(item.operator.cor_marca) }));
}
function referencePlan(plans) {
  return plans.find(item => item.tableId === quote.referenceTableId && Number.isFinite(item.total)) || null;
}
function planLabel(item) { if (isCurrentPlan(item.table)) return ['Plano atual', item.operator.nome, item.plan.nome].filter(Boolean).join(' · '); return `${item.operator.nome || 'Operadora'} · ${item.plan.nome || 'Plano sem nome'}`; }
function brandStyle(item) { return item.color ? ` style="--qv-brand:${esc(item.color)}"` : ''; }

function renderQuoteHeader() {
  const canSave = quote.id
    ? Boolean(context.pode?.('simulador_saude', 'view'))
    : Boolean(context.pode?.('simulador_saude', 'create'));
  const dirty = isQuoteDirty();
  const meta = [quote.cnpj ? `CNPJ ${maskCnpj(quote.cnpj)}` : '', quote.city, quote.type === 'Individual' ? 'Individual' : 'Empresarial (PJ)', quote.effectiveDate ? `Vigência ${dateLabel(quote.effectiveDate)}` : ''].filter(Boolean).map(esc).join(' · ');
  const menu = `<details class="saude-qv-menu"><summary class="icon-btn" aria-label="Mais ações" title="Mais ações"><i data-lucide="more-horizontal" aria-hidden="true"></i></summary><div class="saude-qv-menu-list" role="menu">${quote.id ? '<button type="button" role="menuitem" onclick="saudeQuoteDuplicate()"><i data-lucide="copy" aria-hidden="true"></i> Duplicar cotação</button>' : ''}<button type="button" role="menuitem" class="is-danger" onclick="saudeQuoteClear()"><i data-lucide="eraser" aria-hidden="true"></i> Limpar cotação</button></div></details>`;
  const actions = `${menu}<button class="save-btn" type="button" onclick="saudeQuoteProposal()" ${quote.saving || !canSave ? 'disabled' : ''}><i data-lucide="file-text" aria-hidden="true"></i> Gerar proposta</button>`;
  const code = quote.code ? `Cotação #${esc(quote.code)} · Versão ${esc(quote.version)}` : 'Nova cotação';
  const content = `<div class="saude-qv-title"><div class="saude-qv-title-row"><span class="saude-qv-code">${code}</span>${quote.id ? `<span class="saude-qv-chip${dirty ? ' is-dirty' : ''}" data-saude-dirty-chip>${dirty ? 'Alterações não salvas' : 'Salva'}</span>` : ''}</div><h2 data-saude-quote-name>${esc(quote.company || 'Cliente não informado')}</h2>${meta ? `<p class="saude-qv-meta">${meta}</p>` : ''}</div>`;
  return renderHubRecordHeader({
    onBack: 'saudeQuoteBackToList()',
    backAriaLabel: 'Voltar às cotações',
    className: 'saude-quote-header saude-qv-header hub-record-header',
    backClassName: 'icon-btn hub-record-back-button',
    contentClassName: 'hub-record-header-content saude-quote-title',
    actionsClassName: 'hub-record-header-actions saude-quote-header-actions',
    content,
    actions,
    disabled: quote.loading
  });
}

function renderCompanyFields() {
  return `<div class="saude-quote-company-grid saude-qv-company-fields" onkeydown="saudeQuoteCompanyKey(event)"><label class="saude-quote-field saude-quote-cnpj-field"><span>CNPJ (se empresarial)</span><span class="saude-quote-cnpj-control"><input value="${esc(maskCnpj(quote.cnpj))}" inputmode="text" maxlength="18" autocomplete="off" placeholder="00.000.000/0000-00" aria-describedby="saude-quote-cnpj-status" oninput="saudeQuoteCnpjInput(this)"><button class="icon-btn saude-quote-cnpj-lookup" type="button" data-saude-cnpj-lookup-button aria-label="Consultar CNPJ" title="Consultar CNPJ" onclick="saudeQuoteLookupCnpj()"><i data-lucide="search" aria-hidden="true"></i></button></span><small id="saude-quote-cnpj-status" class="saude-quote-cnpj-status" data-saude-cnpj-lookup-status aria-live="polite" hidden></small></label><label class="saude-quote-field"><span>Cliente / Razão Social</span><input data-saude-company value="${esc(quote.company)}" oninput="saudeQuoteField('company', this.value)"></label><label class="saude-quote-field"><span>Cidade</span><input data-saude-quote-city value="${esc(quote.city)}" oninput="saudeQuoteField('city', this.value)"></label><label class="saude-quote-field"><span>Tipo de contratação</span><select data-clearable="false" onchange="saudeQuoteField('type', this.value)"><option value="Individual" ${quote.type === 'Individual' ? 'selected' : ''}>Individual</option><option value="Empresarial (PJ)" ${quote.type === 'Empresarial (PJ)' ? 'selected' : ''}>Empresarial</option></select></label><label class="saude-quote-field"><span>Vigência desejada</span><input data-saude-effective-date type="text" inputmode="numeric" autocomplete="off" maxlength="10" placeholder="DD/MM/AAAA" value="${esc(formatBirthDateInput(quote.effectiveDate))}" oninput="saudeQuoteEffectiveDateInput(this)"></label></div>`;
}

function renderClientCard() {
  const editing = quote.editingCompany;
  const rows = [['Razão social', quote.company], ['CNPJ', quote.cnpj ? maskCnpj(quote.cnpj) : ''], ['Cidade', quote.city], ['Contratação', quote.type === 'Individual' ? 'Individual' : 'Empresarial (PJ)'], ['Vigência', quote.effectiveDate ? dateLabel(quote.effectiveDate) : '']];
  const body = editing ? renderCompanyFields() : `<dl class="saude-qv-dl">${rows.map(([label, value]) => `<dt>${label}</dt><dd>${value ? esc(value) : '<span class="saude-qv-muted">Não informado</span>'}</dd>`).join('')}</dl>`;
  return `<section class="saude-qv-card"><header class="saude-qv-card-head"><h3>Cliente</h3><button class="saude-qv-link" type="button" onclick="saudeQuoteToggleEditCompany()">${editing ? 'Concluir' : 'Editar'}</button></header>${body}</section>`;
}

function renderLivesSummaryCard() {
  const counts = BANDS.map(band => [band, quote.lives.filter(life => lifeBand(life) === band).length]).filter(([, count]) => count);
  const invalid = quote.lives.filter(life => !lifeBand(life)).length;
  const max = Math.max(1, ...counts.map(([, count]) => count));
  const label = quote.lives.length ? 'Editar vidas' : 'Adicionar vidas';
  const bars = counts.length ? `<div class="saude-qv-bands">${counts.map(([band, count]) => `<div class="saude-qv-band"><span>${band}</span><span class="saude-qv-band-track"><span style="width:${Math.round((count / max) * 100)}%"></span></span><strong>${count}</strong></div>`).join('')}</div>` : '<p class="saude-qv-muted">Nenhuma vida adicionada.</p>';
  const groups = groupIds().length;
  return `<section class="saude-qv-card"><header class="saude-qv-card-head"><h3>Vidas por faixa etária</h3><button class="saude-qv-link" type="button" data-lv-open onclick="saudeQuoteOpenLives()">${label}</button></header>${bars}${invalid ? `<p class="saude-qv-warning">${invalid} vida(s) sem idade válida.</p>` : ''}${groups ? `<p class="saude-qv-muted saude-qv-note">${groups} família(s) · detalhe na tabela de valores</p>` : ''}</section>`;
}

function renderPlanFilters() {
  const options = items => items.map(item => `<option value="${esc(item.value)}" ${item.value === item.current ? 'selected' : ''}>${esc(item.label)}</option>`).join('');
  const keys = ['operatorFilter', 'accommodationFilter', 'copayFilter'];
  const active = keys.filter(key => quote[key]).length;
  const field = (key, label, items) => `<label class="saude-qv-filter-field"><span>${label}</span><select class="${quote[key] ? 'is-active' : ''}" aria-label="Filtrar por ${label.toLowerCase()}" data-clearable="false" onchange="saudeQuoteFilter('${key}', this.value)">${options(items)}</select></label>`;
  const fields = [
    field('operatorFilter', 'Operadora', [{ value: '', label: 'Todas', current: quote.operatorFilter }, ...quoteOperators().map(item => ({ value: item.id, label: item.nome, current: quote.operatorFilter }))]),
    field('accommodationFilter', 'Acomodação', [{ value: '', label: 'Todas', current: quote.accommodationFilter }, ...ACCOMMODATIONS.map(value => ({ value, label: value, current: quote.accommodationFilter }))]),
    field('copayFilter', 'Coparticipação', [{ value: '', label: 'Com e sem', current: quote.copayFilter }, { value: 'true', label: 'Com coparticipação', current: quote.copayFilter }, { value: 'false', label: 'Sem coparticipação', current: quote.copayFilter }])
  ].join('');
  const clear = active ? '<button class="saude-qv-link" type="button" onclick="saudeQuoteClearFilters()">Limpar filtros</button>' : '';
  return `<details class="saude-qv-filter-menu" ${quote.filtersOpen ? 'open' : ''} ontoggle="saudeQuoteFiltersToggle(this.open)"><summary class="${active ? 'is-active' : ''}" title="Filtros" aria-label="Filtros${active ? ` (${active} ativo${active > 1 ? 's' : ''})` : ''}"><i data-lucide="sliders-horizontal" aria-hidden="true"></i>${active ? `<span class="saude-qv-filter-count">${active}</span>` : ''}</summary><div class="saude-qv-filter-panel" role="group" aria-label="Filtros do comparativo">${fields}${clear}</div></details>`;
}

function renderPlanCard(item, reference) {
  const isRef = reference?.tableId === item.tableId;
  const current = isCurrentPlan(item.table);
  const name = esc(item.plan.nome || item.operator.nome || (current ? 'atual' : 'plano'));
  const meta = current ? `Fatura mensal · ${isCopay(item.table) ? 'Com copart.' : 'Sem copart.'}` : [item.table.acomodacao || 'Acomodação não informada', isCopay(item.table) ? 'Com copart.' : 'Sem copart.', item.plan.abrangencia, item.table.origem === 'manual' ? 'Valores manuais' : ''].filter(Boolean).map(esc).join(' · ');
  let diff = '';
  if (!Number.isFinite(item.total)) {
    const missing = groupIds().flatMap(id => totalsFor(item.tableId, id).incomplete);
    diff = `<span class="saude-qv-diff is-incomplete" title="${esc(missing.join(', '))}">Sem preço para ${missing.length} vida(s)</span>`;
  } else if (!isRef && reference) {
    const delta = item.total - reference.total;
    const pct = reference.total > 0 ? ` (${percentLabel((delta / reference.total) * 100)})` : '';
    diff = `<span class="saude-qv-diff ${delta > 0 ? 'is-up' : delta < 0 ? 'is-down' : ''}">${delta === 0 ? 'Mesmo valor' : `${delta > 0 ? '+' : '−'}${money(Math.abs(delta))}${pct}`}</span>`;
  }
  // A referência ocupa o mesmo lugar no rodapé: a mira vira o selo, e o selo desfaz.
  const refControl = isRef ? `<button class="saude-qv-chip is-info" type="button" data-ref-toggle title="Remover referência" aria-label="Remover referência" onclick="saudeQuoteSetReference('')">Referência <i data-lucide="x" aria-hidden="true"></i></button>` : Number.isFinite(item.total) ? `<button class="icon-btn" type="button" data-ref-toggle title="Usar como referência" aria-label="Usar ${name} como referência" onclick="saudeQuoteSetReference('${esc(item.tableId)}')"><i data-lucide="crosshair" aria-hidden="true"></i></button>` : '';
  const editButton = item.table.origem === 'manual' || current ? `<button class="icon-btn" type="button" title="Editar valores" aria-label="Editar valores de ${name}" onclick="saudeQuoteEditManualPlan('${esc(item.tableId)}')"><i data-lucide="pencil" aria-hidden="true"></i></button>` : '';
  const title = [item.operator.nome, item.plan.nome].filter(Boolean).join(' | ') || (current ? 'Plano atual do cliente' : 'Plano sem nome');
  return `<article class="saude-qv-plan is-${item.brand}${isRef ? ' is-ref' : ''}"${brandStyle(item)} draggable="true" data-plan-id="${esc(item.tableId)}" ondragstart="saudeQuotePlanDragStart(event)" ondragover="saudeQuotePlanDragOver(event)" ondragleave="saudeQuotePlanDragLeave(event)" ondrop="saudeQuotePlanDrop(event)" ondragend="saudeQuotePlanDragEnd()"><button class="saude-qv-plan-remove" type="button" title="Remover plano" aria-label="Remover plano ${name}" onclick="saudeQuoteRemovePlan('${esc(item.tableId)}')"><i data-lucide="trash-2" aria-hidden="true"></i></button><div class="saude-qv-plan-top"><button class="saude-qv-grip" type="button" title="Arraste para reordenar (ou use as setas)" aria-label="Reordenar ${name}: use as setas esquerda e direita" onkeydown="saudeQuotePlanKey(event)"><i data-lucide="grip-vertical" aria-hidden="true"></i></button><h4 title="${esc(title)}">${esc(title)}</h4>${current ? '<span class="saude-qv-chip">Atual</span>' : ''}</div><p class="saude-qv-plan-meta">${meta}</p><div class="saude-qv-plan-price"><strong>${Number.isFinite(item.total) ? money(item.total) : 'Incompleta'}</strong>${diff}</div><footer><label title="Incluir este plano na proposta"><input type="checkbox" ${item.selected ? 'checked' : ''} onchange="saudeQuoteTogglePlan('${esc(item.tableId)}', this.checked)"> Na proposta</label><span class="saude-qv-plan-actions">${editButton}${refControl}</span></footer></article>`;
}

function renderComparison(plans, reference) {
  const included = quote.plans.filter(item => item.selected).length;
  const summary = quote.plans.length ? `<p class="saude-qv-muted">${quote.plans.length} plano(s) · ${included} na proposta</p>` : '';
  const head = `<header class="saude-qv-section-head"><div><h3>Comparativo de planos</h3>${summary}</div><div class="saude-qv-toolbar saude-qv-head-actions"><button class="save-btn" type="button" data-ap-open onclick="saudeQuoteOpenAddPlan()"><i data-lucide="plus" aria-hidden="true"></i> Plano</button>${quote.plans.length ? `${renderPlanFilters()}` : ''}</div></header>`;
  let body;
  if (!quote.plans.length) body = '<p class="saude-qv-empty">Adicione planos do catálogo vigente para comparar valores.</p>';
  else if (!plans.length) body = '<p class="saude-qv-empty">Nenhum plano corresponde aos filtros.</p>';
  else body = `<div class="saude-qv-plans">${plans.map(item => renderPlanCard(item, reference)).join('')}</div>`;
  return `<section class="saude-qv-card saude-qv-compare">${head}${body}</section>`;
}

function priceCell(item, value, reference, tag = 'td') {
  const cls = [reference?.tableId === item.tableId ? 'is-ref' : '', value === null && !isCurrentPlan(item.table) ? 'is-incomplete' : ''].filter(Boolean).join(' ');
  return `<${tag}${cls ? ` class="${cls}"` : ''}>${value === null ? '—' : money(value)}</${tag}>`;
}

function shortName(name, max = 24) {
  const words = String(name || '').trim().split(/\s+/);
  if (words.join(' ').length <= max || words.length < 3) return words.join(' ');
  const middle = words.slice(1, -1).filter(word => !/^(d[aeo]s?|e)$/i.test(word)).map(word => `${word[0].toUpperCase()}.`);
  return [words[0], ...middle, words[words.length - 1]].join(' ');
}
// Diferença do total em relação à referência marcada ou, sem ela, ao plano atual.
function totalCell(item, reference, baseline) {
  const value = Number.isFinite(item.total) ? item.total : null;
  let note = '';
  if (value !== null && baseline) {
    if (item.tableId === baseline.tableId) note = '<small>Base de comparação</small>';
    else {
      const delta = value - baseline.total;
      const pct = baseline.total > 0 ? ` (${percentLabel(Math.abs(delta / baseline.total) * 100).slice(1)})` : '';
      note = `<small class="${delta > 0 ? 'is-up' : delta < 0 ? 'is-down' : ''}">${delta === 0 ? 'Mesmo valor' : `${delta > 0 ? '+' : '−'} ${money(Math.abs(delta))}${pct}`}</small>`;
    }
  }
  return priceCell(item, value, reference).replace('</td>', `${note}</td>`);
}

function renderValuesTable(allPlans, reference) {
  if (!allPlans.length || !quote.lives.length) return '';
  // O plano atual é a base de comparação: não sai pelo filtro.
  const plans = allPlans.filter(item => !quote.valuesCopay || isCurrentPlan(item.table) || String(isCopay(item.table)) === quote.valuesCopay);
  const byGroup = quote.valuesView !== 'faixa';
  const groups = groupIds();
  const baseline = reference || allPlans.find(item => isCurrentPlan(item.table) && Number.isFinite(item.total)) || null;
  const planMeta = item => [isCurrentPlan(item.table) ? '' : item.table.acomodacao, isCopay(item.table) ? 'Com copart.' : 'Sem copart.'].filter(Boolean).map(esc).join(' · ');
  const planHeads = plans.map(item => `<th scope="col" class="${reference?.tableId === item.tableId ? 'is-ref' : ''}"><span class="saude-qv-th-op is-${item.brand}"${brandStyle(item)}>${esc(item.operator.nome || (isCurrentPlan(item.table) ? 'Plano atual' : 'Operadora'))}</span><small>${esc(item.plan.nome || (isCurrentPlan(item.table) ? 'Fatura mensal' : ''))}</small><small>${planMeta(item)}</small></th>`).join('');
  const foot = `<tfoot><tr><th scope="row">Total mensal · ${quote.lives.length} vida(s)</th>${plans.map(item => totalCell(item, reference, baseline)).join('')}</tr></tfoot>`;
  let body;
  if (byGroup) {
    body = groups.map(groupId => {
      const members = livesInGroup(groupId);
      const open = !quote.collapsedGroups.has(groupId);
      const title = groupHead(groupId)?.nome || 'Titular';
      const head = `<tr class="saude-qv-grp" onclick="saudeQuoteToggleValueGroup('${esc(groupId)}')"><th scope="rowgroup"><button type="button" data-group-id="${esc(groupId)}" aria-expanded="${open}" title="${open ? 'Recolher família' : 'Expandir família'}"><span class="saude-qv-grp-toggle"><i data-lucide="chevron-right" aria-hidden="true"></i></span><span class="saude-qv-grp-number">Família ${groupNumber(groupId)}</span><span class="saude-qv-grp-name" title="${esc(title)}">${esc(shortName(title))}</span><span class="saude-qv-grp-count">${members.length} vida(s)</span></button></th>${plans.map(item => priceCell(item, totalsFor(item.tableId, groupId).total, reference)).join('')}</tr>`;
      const rows = open ? members.map(life => `<tr class="saude-qv-mbr"><th scope="row"><span class="saude-qv-mbr-name" title="${esc(lifeDisplayName(life))}">${esc(shortName(lifeDisplayName(life)))}</span><span class="saude-qv-mbr-role">${life.tipo === 'titular' ? 'Titular' : 'Dependente'}${lifeAge(life) !== null && lifeAge(life) !== undefined ? ` · ${lifeAge(life)} anos` : ''}</span></th>${plans.map(item => priceCell(item, planPrice(item.tableId, life), reference)).join('')}</tr>`).join('') : '';
      return `<tbody>${head}${rows}</tbody>`;
    }).join('');
  } else {
    const bands = BANDS.map(band => [band, quote.lives.filter(life => lifeBand(life) === band)]).filter(([, lives]) => lives.length);
    body = `<tbody>${bands.map(([band, lives]) => `<tr class="saude-qv-mbr"><th scope="row"><span class="saude-qv-mbr-name">${band}</span><span class="saude-qv-mbr-role">${lives.length} vida(s)</span></th>${plans.map(item => priceCell(item, planPrice(item.tableId, lives[0]), reference)).join('')}</tr>`).join('')}</tbody>`;
  }
  const quoted = allPlans.filter(item => !isCurrentPlan(item.table));
  const copayButtons = [['', 'Todos', quoted.length], ['true', 'Com copart.', quoted.filter(item => isCopay(item.table)).length], ['false', 'Sem copart.', quoted.filter(item => !isCopay(item.table)).length]]
    .map(([value, label, count]) => { const pressed = (quote.valuesCopay || '') === value; return `<button type="button" data-values-copay="${value}" aria-pressed="${pressed}" onclick="saudeQuoteValuesCopay('${value}')" ${count || pressed || !value ? '' : 'disabled'}>${label} (${count})</button>`; }).join('');
  const tools = `<div class="saude-qv-toolbar"><div class="saude-qv-seg" role="group" aria-label="Filtrar por coparticipação">${copayButtons}</div><div class="saude-qv-seg" role="group" aria-label="Organizar valores por"><button type="button" aria-pressed="${byGroup}" onclick="saudeQuoteValuesView('grupo')">Por família</button><button type="button" aria-pressed="${!byGroup}" onclick="saudeQuoteValuesView('faixa')">Por faixa etária</button></div></div>`;
  return `<section class="saude-qv-card"><header class="saude-qv-section-head"><div><h3>Valor por vida</h3><p class="saude-qv-muted">Valores mensais por beneficiário${reference ? ` · referência destacada: ${esc(planLabel(reference))}` : ''}</p></div>${tools}</header>${plans.length ? '' : '<p class="saude-qv-empty">Nenhum plano com esse filtro de coparticipação.</p>'}<div ${plans.length ? '' : 'hidden '}class="saude-qv-table-wrap" tabindex="0" role="region" aria-label="Valores por vida"><table class="saude-qv-table"><thead><tr><th scope="col">${byGroup ? 'Família / beneficiário' : 'Faixa etária'}</th>${planHeads}</tr></thead>${body}${foot}</table></div></section>`;
}

function renderDirtyBar() {
  const dirty = isQuoteDirty();
  const canSave = Boolean(context.pode?.('simulador_saude', quote.id ? 'view' : 'create'));
  return `<div class="saude-qv-dirty-bar" data-saude-dirty-bar role="status" ${dirty ? '' : 'hidden'}><span>Alterações não salvas</span><button class="secondary-btn" type="button" onclick="saudeQuoteDiscard()">Descartar</button><button class="save-btn" type="button" onclick="saudeQuoteSave()" ${quote.saving || !canSave ? 'disabled' : ''}>${quote.saving ? 'Salvando…' : 'Salvar'}</button></div>`;
}

// ── Cadastro em tela própria: uma etapa por vez ─────────────────────────
const STEPS = ['Cliente e vidas', 'Planos'];
function newAddPlan(tab = 'catalog') {
  const manual = manualDraft();
  return { tab, editingId: '', operatorId: '', search: '', coparticipacoes: [], accommodations: [], selected: [], manual, initial: JSON.stringify(manual), ocr: emptyOcrState() };
}
// Vidas e planos reaproveitam o conteúdo dos painéis laterais, montado dentro da própria tela.
function setupStep(step) {
  releaseManualOcrImage();
  quote.wizard = { step };
  quote.drawer = null;
  quote.addPlan = step === 1 ? newAddPlan() : null;
  if (step !== 0) return;
  const families = livesDraftFamilies();
  if (!families.length) families.push([livesDraftRow()]);
  quote.drawer = { families, initial: JSON.stringify(families), undo: null, askRemove: '', pasting: false, showErrors: false };
}
function goToStep(step) {
  setupStep(step);
  quote.notice = '';
  rerender();
  modalHost?.querySelector('.saude-qv-modal-body')?.scrollTo({ top: 0 });
  if (step === 0) focusCompanyField();
}
function renderWizardPlans() {
  if (!quote.plans.length) return '<p class="saude-qv-muted">Nenhum plano adicionado ainda.</p>';
  return `<ul class="saude-qv-added">${quote.plans.map(item => { const table = planFor(item.tableId); const plan = planInfo(table); const operator = operatorForEntry(item, plan); const label = planLabel({ table, plan, operator }); return `<li><span>${esc(label)}${isCurrentPlan(table) ? '' : ` · ${esc(table.acomodacao || 'Acomodação não informada')} · ${isCopay(table) ? 'Com copart.' : 'Sem copart.'}`}</span><button class="saude-lv-remove" type="button" title="Remover plano" aria-label="Remover ${esc(label)}" onclick="saudeQuoteRemovePlan('${esc(item.tableId)}')"><i data-lucide="trash-2" aria-hidden="true"></i></button></li>`; }).join('')}</ul>`;
}
// O cadastro abre como modal sobre a lista; clicar fora não fecha, para não perder o que foi digitado.
let modalHost = null;
let left = false;
function closeModal() {
  modalHost?.remove();
  modalHost = null;
}
function leaveQuotePage() {
  left = true;
  closeModal();
}
function createModalHost() {
  mountSimuladorSaudeHomePage(context, { backdrop: true });
  modalHost = document.createElement('div');
  document.body.appendChild(modalHost);
}
window.addEventListener('popstate', () => { if (modalHost) leaveQuotePage(); });
function renderModal() {
  modalHost.innerHTML = `<div class="saude-qv-modal-backdrop"><div class="saude-qv-modal simulador-saude-page saude-vidro saude-quote-page" role="dialog" aria-modal="true" aria-labelledby="saude-qv-modal-title" tabindex="-1" onkeydown="saudeQuoteModalKey(event)"><section class="saude-qv">${renderWizard()}</section></div></div>`;
}
window.saudeQuoteModalKey = event => {
  if (event.defaultPrevented) return;
  if (event.key === 'Escape') { event.preventDefault(); window.saudeQuoteBackToList(); return; }
  if (event.key !== 'Tab') return;
  const items = [...event.currentTarget.querySelectorAll('button:not([disabled]), input:not([disabled]):not([hidden]), select:not([disabled]), textarea, summary')].filter(item => item.offsetParent);
  const edge = event.shiftKey ? items[0] : items[items.length - 1];
  if (event.target === edge) { event.preventDefault(); items[event.shiftKey ? items.length - 1 : 0]?.focus(); }
};
function renderWizard() {
  const { step } = quote.wizard;
  const code = quote.code ? `Cotação #${esc(quote.code)} · Rascunho` : 'Nova cotação';
  const header = `<header class="saude-qv-modal-head"><div class="saude-qv-title"><span class="saude-qv-code" id="saude-qv-modal-title">${code}</span><h2 data-saude-quote-name>${esc(quote.company || 'Cliente não informado')}</h2></div><button class="saude-lv-remove" type="button" aria-label="Fechar" title="Fechar" onclick="saudeQuoteBackToList()"><i data-lucide="x" aria-hidden="true"></i></button></header>`;
  const done = [quote.lives.length > 0, quote.plans.length > 0];
  const nav = `<nav class="saude-qv-steps" aria-label="Etapas da cotação">${STEPS.map((label, index) => `<button type="button" class="${done[index] && index !== step ? 'is-done' : ''}" ${index === step ? 'aria-current="step"' : ''} onclick="saudeQuoteStep(${index})"><span>${done[index] && index !== step ? '✓' : index + 1}</span>${label}</button>`).join('')}</nav>`;
  const body = step === 0
    ? `<div class="saude-qv-columns"><section class="saude-qv-card saude-qv-client-col"><header class="saude-qv-card-head"><h3>Cliente</h3></header>${renderCompanyFields()}</section><div class="saude-lv saude-lv-inline" onkeydown="saudeLivesKey(event)" onpaste="saudeLivesPaste(event)">${renderLivesDrawerContent()}</div></div>`
    : `<div class="saude-lv saude-ap saude-lv-inline" tabindex="-1" onkeydown="saudeQuoteAddPlanKey(event)" ondragover="event.preventDefault()" ondrop="saudeQuoteDropManualImage(event)">${renderAddPlanContent()}</div><section class="saude-qv-card"><header class="saude-qv-card-head"><h3>Planos da cotação</h3>${quote.plans.length ? `<span class="saude-qv-chip is-info">${quote.plans.length}</span>` : ''}</header>${renderWizardPlans()}</section>`;
  const next = step === 1 ? 'Concluir' : 'Continuar para planos';
  const footer = `<footer class="saude-qv-wizard-footer"><div>${step ? `<button class="secondary-btn" type="button" onclick="saudeQuoteStep(${step - 1})">Voltar</button>` : ''}</div><div><button class="secondary-btn" type="button" onclick="saudeQuoteSaveLater()" ${quote.saving ? 'disabled' : ''}>Salvar e continuar depois</button><button class="save-btn" type="button" onclick="saudeQuoteNext()" ${quote.saving ? 'disabled' : ''}>${quote.saving ? 'Salvando…' : next}</button></div></footer>`;
  return `<div class="saude-qv-modal-top">${header}${nav}</div><div class="saude-qv-modal-body">${body}</div>${footer}`;
}

function renderQuoteBody() {
  const plans = comparisonPlans();
  const reference = referencePlan(plans);
  const values = renderValuesTable(plans, reference);
  const lives = renderLivesSummaryCard();
  // Vidas acompanha a tabela de valores; sem tabela, fica abaixo do cliente.
  const valuesRow = values ? `<div class="saude-qv-layout">${lives}<div class="saude-qv-main">${values}</div></div>` : '';
  return `${renderQuoteHeader()}<div class="saude-qv-layout"><aside class="saude-qv-aside">${renderClientCard()}${values ? '' : lives}</aside><div class="saude-qv-main">${renderComparison(plans, reference)}</div></div>${valuesRow}`;
}

function renderPage() {
  if (!context.pode?.('simulador_saude', 'view')) return context.renderShell({ tituloPagina: 'Cotação de Plano de Saúde', descricaoPagina: 'Acesso controlado pelas permissões do Hub.', classeConteudo: 'simulador-saude-page saude-vidro', conteudo: '<section class="admin-panel hub-ds-panel"><h2>Acesso não autorizado</h2><p>É necessária a permissão Visualizar Simulador - Saúde.</p></section>' });
  if (quote.loading) return context.renderShell({ tituloPagina: 'Cotação de Plano de Saúde', descricaoPagina: 'Abrindo cotação salva.', classeConteudo: 'simulador-saude-page saude-vidro saude-quote-page', conteudo: '<section class="admin-panel hub-ds-panel"><section class="saude-quote-card"><div class="saude-quote-empty" role="status">Carregando cotação salva…</div></section></section>' });
  if (quote.wizard) return '';
  const content = renderQuoteBody();
  const overlays = `${renderDirtyBar()}${renderAddPlanDrawer()}${renderLivesDrawer()}`;
  return context.renderShell({ tituloPagina: 'Cotação de Plano de Saúde', descricaoPagina: 'Monte e compare cotações de planos de saúde.', classeConteudo: 'simulador-saude-page saude-vidro saude-quote-page', conteudo: `<section class="admin-panel hub-ds-panel saude-qv">${content}</section>${overlays}` });
}
function rerender() {
  const root = document.getElementById('app');
  const scroll = document.querySelector('[data-ap-body]')?.scrollTop || 0;
  if (left) return;
  if (quote.wizard && context.pode?.('simulador_saude', 'view')) {
    if (!modalHost) createModalHost();
    const top = modalHost.querySelector('.saude-qv-modal-body')?.scrollTop || 0;
    renderModal();
    modalHost.querySelector('.saude-qv-modal-body').scrollTop = top;
  } else {
    closeModal();
    if (root) root.innerHTML = renderPage();
  }
  const body = document.querySelector('[data-ap-body]');
  if (body) body.scrollTop = scroll;
  if (quote.addPlan?.tab === 'catalog') refreshCatalogFooter();
  syncQuoteToast();
}
function resetQuoteViewState(isNew) { quote.referenceTableId = ''; quote.editingCompany = isNew; quote.collapsedGroups = new Set(); quote.valuesView = 'grupo'; quote.valuesCopay = ''; }
// O catálogo completa os dados da operadora: refaz a base para isso não contar como alteração.
async function loadCatalog() { try { const response = await chamarApi('getSimuladorSaudeCatalog'); if (!response.ok) throw new Error(response.message); const clean = !isQuoteDirty(); quote.catalog = response.data; quote.catalogError = ''; if (clean) quote.savedSignature = draftSignature(); } catch (error) { quote.catalogError = error.message || 'Não foi possível carregar o catálogo de planos.'; } rerender(); }

function serializeSnapshot() {
  return {
    version: 1,
    cliente: { nome: quote.company, cnpj: quote.cnpj, cidade: quote.city, tipo_contratacao: quote.type, vigencia: quote.effectiveDate },
    vidas: quote.lives.map(life => ({ ...life })),
    ...(quote.consultor?.nome ? { consultor: { ...quote.consultor } } : {}),
    planos: quote.plans.map(item => {
      const table = planFor(item.tableId); const plan = planInfo(table); const operator = operatorForEntry(item, plan);
      return { tableId: item.tableId, selected: Boolean(item.selected), table_snapshot: { ...table }, plan_snapshot: { ...plan }, operator_snapshot: { ...operator }, prices_snapshot: { ...pricesFor(item.tableId) }, ...(item.iof_applied ? { prices_base_snapshot: { ...(item.prices_base_snapshot || {}) }, iof_applied: true, iof_percent: item.iof_percent || 2.38 } : {}) };
    })
  };
}

function draftSignature() { return JSON.stringify(serializeSnapshot()); }

function resetQuoteDraft() {
  cancelCnpjLookup();
  releaseManualOcrImage();
  quote.addPlan = null;
  quote.id = ''; quote.code = ''; quote.version = 0; quote.company = ''; quote.cnpj = ''; quote.companySource = 'unset'; quote.city = ''; quote.citySource = 'unset'; quote.cnpjLookupError = ''; quote.type = 'Empresarial (PJ)'; quote.effectiveDate = ''; quote.lives = []; quote.consultor = null; quote.plans = []; quote.expandedGroups = new Set(); quote.operatorFilter = ''; quote.accommodationFilter = ''; quote.copayFilter = ''; quote.drawer = null; quote.notice = ''; quoteToastKey = ''; clearQuoteToast(); quote.saving = false; quote.loading = false; quote.initialized = true; resetQuoteViewState(true); setupStep(0);
  quote.savedSignature = draftSignature();
}

function applySavedQuote(record) {
  if (!record) return;
  const snapshot = record.snapshot || {}; const client = snapshot.cliente || {};
  quote.id = record.id; quote.code = record.codigo || ''; quote.version = record.snapshot_version || 1; quote.company = client.nome ?? record.cliente_nome ?? ''; quote.cnpj = normalizeCnpj(client.cnpj ?? record.cliente_cnpj ?? ''); quote.city = client.cidade ?? record.cliente_cidade ?? ''; quote.citySource = quote.city ? 'saved' : 'unset'; quote.companySource = 'saved'; quote.cnpjLookupError = ''; quote.type = (client.tipo_contratacao ?? record.tipo_contratacao) === 'Familiar' ? 'Individual' : (client.tipo_contratacao ?? record.tipo_contratacao ?? 'Empresarial (PJ)'); quote.effectiveDate = client.vigencia ?? record.vigencia ?? '';
  quote.lives = Array.isArray(snapshot.vidas) ? snapshot.vidas.map(life => ({ ...life })) : [];
  quote.consultor = snapshot.consultor?.nome ? { nome: String(snapshot.consultor.nome), telefone: String(snapshot.consultor.telefone || '') } : null;
  quote.plans = Array.isArray(snapshot.planos) ? snapshot.planos.map(normalizeQuotePlanEntry) : [];
  quote.expandedGroups = new Set(); quote.drawer = null; releaseManualOcrImage(); quote.addPlan = null; quote.initialized = true; resetQuoteViewState(!quote.lives.length); quote.wizard = null; quote.savedSignature = draftSignature();
}

async function loadQuoteById(id) {
  const response = await chamarApi('getSimuladorSaudeQuoteById', { id });
  if (!response.ok) throw new Error(response.message || 'Não foi possível carregar a cotação.');
  if (!response.data) throw new Error('Cotação não encontrada ou sem acesso.');
  applySavedQuote(response.data);
  if (response.data.status === 'rascunho' && !quote.plans.length) setupStep(quote.lives.length ? 1 : 0);
  return response.data;
}

export async function mountSimuladorSaudeQuotePage(nextContext = {}) {
  context = { ...nextContext };
  left = false;
  closeModal();
  resetQuoteDraft();
  const params = new URLSearchParams(window.location.search);
  const quoteId = params.get('quoteId');
  const duplicateQuoteId = params.get('duplicateQuoteId');
  const sourceQuoteId = quoteId || duplicateQuoteId;
  quote.loading = Boolean(sourceQuoteId);
  rerender();
  if (!sourceQuoteId) focusCompanyField();
  if (sourceQuoteId) {
    try {
      await loadQuoteById(sourceQuoteId);
      if (duplicateQuoteId && !quoteId) {
        const originalCode = quote.code;
        quote.id = ''; quote.code = ''; quote.version = 0;
        quote.notice = `Cópia da cotação #${originalCode || 'original'} pronta. Salve para criar uma nova cotação.`;
        quote.savedSignature = '';
      }
    }
    catch (error) { quote.notice = error.message || 'Não foi possível carregar a cotação.'; }
    finally { quote.loading = false; rerender(); }
  }
  await loadCatalog();
  // O redesenho do catálogo recria os campos: devolve o foco ao início do cadastro.
  if (!sourceQuoteId && document.activeElement === document.body && !quote.drawer && !quote.addPlan) focusCompanyField();
}

window.saudeQuoteBackToList = () => {
  if ((draftSignature() !== quote.savedSignature || livesDrawerDirty()) && !window.confirm('Há alterações não salvas nesta cotação. Sair e descartá-las?')) return;
  leaveQuotePage();
  context.navegarParaRota?.(`${obterBaseHub(window.location.pathname)}/${SIMULADOR_SAUDE_ROUTE}`);
};

window.saudeQuoteCnpjInput = input => {
  const raw = input.value;
  const cursor = input.selectionStart ?? raw.length;
  const charCount = normalizeCnpj(raw.slice(0, cursor)).length;
  const cnpj = normalizeCnpj(raw);
  input.value = maskCnpj(cnpj);
  const nextCursor = cnpjCaretPosition(input.value, Math.min(charCount, cnpj.length));
  input.setSelectionRange(nextCursor, nextCursor);
  if (cnpj === quote.cnpj) return;
  quote.cnpj = cnpj;
  if (quote.companySource === 'cnpj') {
    window.saudeQuoteField('company', '');
    quote.companySource = 'unset';
    const companyInput = document.querySelector('[data-saude-company]');
    if (companyInput) companyInput.value = '';
  }
  if (quote.citySource === 'cnpj' || quote.citySource === 'saved') {
    quote.city = '';
    quote.citySource = 'unset';
    const cityInput = document.querySelector('[data-saude-quote-city]');
    if (cityInput) cityInput.value = '';
  }
  queueCnpjLookup(cnpj);
};

window.saudeQuoteLookupCnpj = () => {
  const cnpj = normalizeCnpj(quote.cnpj);
  if (!/^[A-Z0-9]{12}\d{2}$/.test(cnpj)) {
    quote.cnpjLookupError = 'Digite os 14 caracteres do CNPJ antes de consultar.';
    syncQuoteToast();
    return;
  }
  quote.cnpj = cnpj;
  queueCnpjLookup(cnpj, 0);
};

window.saudeQuoteEffectiveDateInput = input => {
  const dateText = formatBirthDateTyping(input.value);
  input.value = dateText;
  const effectiveDate = normalizeManualBirthDate(dateText);
  quote.effectiveDate = effectiveDate;
  if (!effectiveDate) return;
  const cursor = input.selectionStart ?? dateText.length;
  window.saudeQuoteField('effectiveDate', effectiveDate);
  const updatedInput = document.querySelector('[data-saude-effective-date]');
  if (updatedInput) {
    updatedInput.focus();
    updatedInput.setSelectionRange(Math.min(cursor, dateText.length), Math.min(cursor, dateText.length));
  }
};

window.saudeQuoteField = (key, value) => {
  if (key === 'type' && value !== quote.type) { quote.plans = quote.plans.filter(item => ['manual', 'atual'].includes(item.table_snapshot?.origem) || (planFor(item.tableId).tipo_contratacao || 'Empresarial (PJ)') === value); quote.operatorFilter = ''; quote.accommodationFilter = ''; quote.copayFilter = ''; }
  if (key === 'city') quote.citySource = 'manual';
  if (key === 'company') quote.companySource = 'manual';
  quote[key] = value;
  if (key === 'company') { const name = document.querySelector('[data-saude-quote-name]'); if (name) name.textContent = value || 'Cliente não informado'; }
  if (key === 'effectiveDate' || key === 'type') rerender(); else syncQuoteDirtyState();
};
window.saudeQuoteOpenAddPlan = () => openAddPlan('catalog');
window.saudeQuoteCloseAddPlan = () => {
  if (!quote.addPlan || quote.wizard) return;
  if ((manualDraftDirty() || selectedCatalogIds().length) && !window.confirm('Descartar o que ainda não foi adicionado à cotação?')) return;
  closeAddPlan();
};
window.saudeQuoteAddPlanTab = tab => {
  cancelManualOcr('Leitura interrompida. Use "Ler novamente" para retomar.');
  quote.addPlan.tab = tab;
  refreshAddPlan();
  focusAddPlanControl(`tab-${tab}`);
};
window.saudeQuoteAddPlanKey = event => {
  if (quote.wizard && (event.key === 'Tab' || event.key === 'Escape')) return;
  if (event.defaultPrevented) return;
  if (event.key === 'Escape') { event.preventDefault(); window.saudeQuoteCloseAddPlan(); return; }
  if (event.key === 'Tab') {
    const items = [...event.currentTarget.querySelectorAll('button:not([disabled]):not([tabindex="-1"]), input:not([disabled]):not([hidden]), summary')];
    const edge = event.shiftKey ? items[0] : items[items.length - 1];
    if (event.target === edge) { event.preventDefault(); items[event.shiftKey ? items.length - 1 : 0].focus(); }
    return;
  }
  if (event.key !== 'Enter' || !event.target.matches('[data-ap-price]')) return;
  event.preventDefault();
  const inputs = [...event.currentTarget.querySelectorAll('[data-ap-price]')];
  inputs[inputs.indexOf(event.target) + 1]?.focus();
};
function toggleListValue(list, value, checked, order) {
  const values = new Set(list);
  checked ? values.add(value) : values.delete(value);
  return order.filter(item => values.has(item));
}
window.saudeQuotePlanPickerCopay = (value, checked) => { quote.addPlan.coparticipacoes = checked ? [value] : []; refreshAddPlan(); };
window.saudeQuotePlanPickerClear = () => { Object.assign(quote.addPlan, { operatorId: '', search: '', accommodations: [], coparticipacoes: [] }); refreshAddPlan(); focusAddPlanControl('operator-filter'); };
window.saudeQuotePlanPickerAccommodation = (value, checked) => { quote.addPlan.accommodations = toggleListValue(quote.addPlan.accommodations, value, checked, ACCOMMODATIONS); refreshAddPlan(); };
window.saudeQuotePlanPickerOperator = value => {
  quote.addPlan.operatorId = value;
  refreshAddPlan();
  focusAddPlanControl('operator-filter');
};
window.saudeQuotePlanPickerSearch = value => {
  quote.addPlan.search = value;
  const list = document.querySelector('.saude-ap [data-ap-list]');
  if (list) list.innerHTML = catalogOptionsHtml();
  const filters = document.querySelector('.saude-ap [data-ap-filters]');
  if (filters) filters.innerHTML = catalogFiltersHtml();
  refreshCatalogFooter();
};
window.saudeQuotePlanPickerTable = (tableId, checked) => {
  const selected = new Set(quote.addPlan.selected);
  checked ? selected.add(tableId) : selected.delete(tableId);
  quote.addPlan.selected = [...selected];
  refreshCatalogFooter();
};
window.saudeQuoteAddPlan = () => {
  const tableIds = selectedCatalogIds();
  if (!tableIds.length) return;
  if (manualDraftDirty() && !window.confirm('Os valores manuais ainda não adicionados serão descartados. Continuar?')) return;
  quote.plans.push(...tableIds.map(tableId => ({ tableId, selected: true })));
  closeAddPlan();
};
window.saudeQuoteManualPriceChanged = input => {
  const draft = quote.addPlan.manual;
  const band = input.dataset.apPrice;
  draft.prices[band] = input.value;
  if (!draft.typedBands.includes(band)) draft.typedBands.push(band);
  draft.ocrBands = draft.ocrBands.filter(item => item !== band);
  syncManualPriceRow(band);
  syncMissingBands();
};
window.saudeQuoteToggleManualIOF = checked => { quote.addPlan.manual.iof = checked; refreshAddPlan(); };
window.saudeQuoteManualField = (field, value) => { if (field === 'kind') cancelManualOcr('Leitura interrompida. Use "Ler novamente" para retomar.'); quote.addPlan.manual[field] = field === 'copay' ? value === 'true' : value; refreshAddPlan(); };
window.saudeQuoteManualText = (field, value) => { quote.addPlan.manual[field] = value; };
window.saudeQuoteManualCoverageChanged = value => { quote.addPlan.manual.coverage = value; };
function selectManualPlan(plan) {
  cancelManualOcr('Plano alterado durante a leitura. Use "Ler novamente".');
  quote.addPlan.manual.planId = plan?.id || '';
  quote.addPlan.manual.coverage = plan?.abrangencia || '';
  refreshAddPlan();
}
window.saudeQuoteManualOperatorChanged = operatorId => {
  quote.addPlan.manual.operatorId = String(operatorId || '');
  selectManualPlan(manualPlansFor(quote.addPlan.manual.operatorId)[0]);
  focusAddPlanControl('operatorId');
};
window.saudeQuoteManualPlanChanged = planId => {
  selectManualPlan(quote.catalog.plans.find(item => item.id === planId));
  focusAddPlanControl('planId');
};
// Monta a entrada da cotação a partir do rascunho; devolve a mensagem quando faltar algo.
function buildManualEntry(draft, manualId) {
  if (draft.kind === 'atual') {
    const invoice = parseManualPrice(draft.invoice);
    if (!Number.isFinite(invoice) || invoice <= 0) return { error: 'Informe o valor da fatura mensal.', focus: 'invoice' };
    const table = { id: manualId, nome: 'Plano atual', origem: 'atual', valor_fatura: invoice, coparticipacao: draft.copay, status: 'vigente' };
    const plan = { id: `${manualId}-plan`, nome: draft.planName.trim(), origem: 'atual' };
    return { entry: { table_snapshot: table, plan_snapshot: plan, operator_snapshot: { nome: draft.operatorName.trim() }, prices_snapshot: {}, prices_base_snapshot: {}, iof_applied: false, iof_percent: 0 } };
  }
  const catalogOperator = quote.catalog.operators.find(operator => operator.id === draft.operatorId);
  if (!catalogOperator) return { error: 'Selecione uma operadora cadastrada no catálogo.' };
  const catalogPlan = quote.catalog.plans.find(plan => plan.id === draft.planId && plan.operadora_id === catalogOperator.id);
  if (!catalogPlan) return { error: 'Selecione um plano cadastrado para esta operadora.' };
  if (!ACCOMMODATIONS.includes(draft.accommodation)) return { error: 'Selecione a acomodação.', focus: `accommodation-${ACCOMMODATIONS[0]}` };
  const basePrices = {};
  for (const band of BANDS) {
    const raw = String(draft.prices[band] || '').trim();
    if (!raw) continue;
    const price = parseManualPrice(raw);
    if (!Number.isFinite(price) || price < 0) return { error: `Confira o valor da faixa ${band}. Use um número igual ou maior que zero.`, band };
    basePrices[band] = price;
  }
  if (!Object.keys(basePrices).length) return { error: 'Informe o valor de ao menos uma faixa etária.', band: BANDS[0] };
  const prices = draft.iof ? Object.fromEntries(Object.entries(basePrices).map(([band, price]) => [band, iofPrice(price)])) : { ...basePrices };
  const table = { id: manualId, nome: 'Valores informados manualmente', acomodacao: draft.accommodation, coparticipacao: draft.copay, status: 'vigente', vigencia_inicio: quote.effectiveDate || today(), vigencia_fim: null, origem: 'manual' };
  const plan = { ...catalogPlan, id: `${manualId}-plan`, catalog_plan_id: catalogPlan.id, operadora_id: catalogOperator.id, nome: catalogPlan.nome, modalidade: quote.type, abrangencia: draft.coverage.trim() || catalogPlan.abrangencia || '', origem: 'manual' };
  return { operatorName: catalogOperator.nome, entry: { table_snapshot: table, plan_snapshot: plan, operator_snapshot: { id: catalogOperator.id, nome: catalogOperator.nome }, prices_snapshot: prices, prices_base_snapshot: basePrices, iof_applied: draft.iof, iof_percent: draft.iof ? 2.38 : 0 } };
}
window.saudeQuoteAddManualPlan = (keepOpen = false) => {
  const panel = quote.addPlan;
  const editingPlan = panel.editingId ? quotePlanEntry(panel.editingId) : null;
  const manualId = editingPlan?.tableId || `manual-${nextId()}`;
  const { error, band, focus, entry, operatorName } = buildManualEntry(panel.manual, manualId);
  if (error) {
    showQuoteToast(error, { isError: true });
    if (band || focus) focusAddPlanControl(focus || `price-${band}`);
    return;
  }
  if (!keepOpen && selectedCatalogIds().length && !window.confirm('Os planos marcados no catálogo ainda não foram adicionados e serão descartados. Continuar?')) return;
  if (editingPlan) Object.assign(editingPlan, entry);
  else if (isCurrentPlan(entry.table_snapshot)) quote.plans.unshift({ tableId: manualId, selected: true, ...entry });
  else quote.plans.push({ tableId: manualId, selected: true, ...entry });
  quote.operatorFilter = ''; quote.accommodationFilter = ''; quote.copayFilter = '';
  const notice = isCurrentPlan(entry.table_snapshot) ? `Plano atual do cliente ${editingPlan ? 'atualizado' : 'adicionado'}.` : editingPlan ? `Valores manuais do plano da ${operatorName} atualizados.` : `Plano manual da ${operatorName} adicionado a esta cotação.`;
  if (!keepOpen) {
    quote.notice = notice;
    closeAddPlan();
    return;
  }
  releaseManualOcrImage();
  Object.assign(panel.manual, { prices: {}, typedBands: [], ocrBands: [] });
  quote.notice = notice;
  rerender();
  focusAddPlanControl(`accommodation-${panel.manual.accommodation}`);
};
window.saudeQuoteEditManualPlan = tableId => {
  const entry = quotePlanEntry(tableId);
  if (!['manual', 'atual'].includes(entry?.table_snapshot?.origem)) return;
  openAddPlan('manual', entry);
};
window.saudeQuoteGoCatalog = () => context.navegarParaRota?.(`${obterBaseHub(window.location.pathname)}/operacoes/corretora/simulador-saude/catalogo`);
window.saudeQuoteRemovePlan = id => { quote.plans = quote.plans.filter(item => item.tableId !== id); if (quote.referenceTableId === id) quote.referenceTableId = ''; rerender(); };
// Ordem dos planos: quote.plans é a fonte única (cartões, tabela de valores, snapshot salvo e PDF).
let draggedPlanId = '';
function movePlan(id, targetId) {
  const from = quote.plans.findIndex(item => item.tableId === id);
  const to = quote.plans.findIndex(item => item.tableId === targetId);
  if (from < 0 || to < 0 || from === to) return;
  const [moved] = quote.plans.splice(from, 1);
  quote.plans.splice(to, 0, moved);
  rerender();
}
window.saudeQuotePlanDragStart = event => {
  draggedPlanId = event.currentTarget.dataset.planId;
  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setData('text/plain', draggedPlanId);
  event.currentTarget.classList.add('is-dragging');
};
window.saudeQuotePlanDragOver = event => {
  if (!draggedPlanId || event.currentTarget.dataset.planId === draggedPlanId) return;
  event.preventDefault();
  event.currentTarget.classList.add('is-drop-target');
};
window.saudeQuotePlanDragLeave = event => {
  if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.classList.remove('is-drop-target');
};
window.saudeQuotePlanDrop = event => {
  event.preventDefault();
  const id = draggedPlanId;
  window.saudeQuotePlanDragEnd();
  movePlan(id, event.currentTarget.dataset.planId);
};
window.saudeQuotePlanDragEnd = () => {
  draggedPlanId = '';
  document.querySelectorAll('.saude-qv-plan').forEach(card => card.classList.remove('is-dragging', 'is-drop-target'));
};
window.saudeQuotePlanKey = event => {
  const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key];
  if (!step) return;
  event.preventDefault();
  const card = event.currentTarget.closest('.saude-qv-plan');
  const target = step < 0 ? card.previousElementSibling : card.nextElementSibling;
  if (!target) return;
  const id = card.dataset.planId;
  movePlan(id, target.dataset.planId);
  Array.from(document.querySelectorAll('.saude-qv-plan')).find(item => item.dataset.planId === id)?.querySelector('.saude-qv-grip')?.focus();
};
window.saudeQuoteTogglePlan = (id, checked) => { const plan = quote.plans.find(item => item.tableId === id); if (plan) plan.selected = Boolean(checked); rerender(); };
window.saudeQuoteSetReference = id => {
  const cardId = id || quote.referenceTableId;
  quote.referenceTableId = id;
  rerender();
  [...document.querySelectorAll('.saude-qv-plan')].find(card => card.dataset.planId === cardId)?.querySelector('[data-ref-toggle]')?.focus({ preventScroll: true });
};
window.saudeQuoteToggleEditCompany = () => { quote.editingCompany = !quote.editingCompany; rerender(); };
function focusCompanyField() { document.querySelector('.saude-qv-company-fields input')?.focus(); }
function pendingPlanInput() { return Boolean(quote.addPlan) && (manualDraftDirty() || selectedCatalogIds().length > 0); }
// Antes de sair da etapa atual, leva o que foi digitado para a cotação.
function leaveStep() {
  if (quote.wizard.step === 0) return commitLivesDraft();
  if (quote.wizard.step === 1 && pendingPlanInput()) return window.confirm('Há planos marcados ou valores ainda não adicionados à cotação. Descartar e continuar?');
  return true;
}
window.saudeQuoteStep = step => { if (step !== quote.wizard.step && leaveStep()) goToStep(step); };
window.saudeQuoteCompanyKey = event => {
  if (!quote.wizard || event.key !== 'Enter' || event.defaultPrevented || event.target.tagName !== 'INPUT') return;
  event.preventDefault();
  focusDraftLife(quote.drawer.families[0][0].id);
};
window.saudeQuoteNext = async () => {
  const { step } = quote.wizard;
  if (quote.saving || !leaveStep()) return;
  if (step === 0 && !quote.lives.length) { showQuoteToast('Adicione ao menos uma vida para continuar.', { isError: true }); return; }
  if (step === 0) return goToStep(1);
  if (!quote.lives.length) { goToStep(0); showQuoteToast('Adicione ao menos uma vida para concluir.', { isError: true }); return; }
  if (!quote.plans.length) { showQuoteToast('Adicione ao menos um plano para concluir.', { isError: true }); return; }
  quote.saving = true; quote.notice = ''; rerender();
  try {
    const saved = await persistCurrentQuote();
    quote.wizard = null; quote.addPlan = null; quote.drawer = null; quote.editingCompany = false;
    quote.notice = `Cotação #${saved.codigo} concluída.`;
    encerrarFundoSimuladorSaude();
  }
  catch (error) { quote.notice = error.message || 'Não foi possível concluir a cotação.'; }
  finally { quote.saving = false; rerender(); }
};
window.saudeQuoteSaveLater = async () => {
  if (quote.saving || !leaveStep()) return;
  if (!quote.company.trim() && !quote.cnpj) { showQuoteToast('Informe o nome do cliente ou o CNPJ para salvar o rascunho.', { isError: true }); return; }
  quote.saving = true; quote.notice = ''; rerender();
  try {
    await persistCurrentQuote();
    leaveQuotePage();
    context.navegarParaRota?.(`${obterBaseHub(window.location.pathname)}/${SIMULADOR_SAUDE_ROUTE}`);
  }
  catch (error) { quote.notice = error.message || 'Não foi possível salvar o rascunho.'; }
  finally { quote.saving = false; rerender(); }
};
window.saudeQuoteToggleValueGroup = id => {
  quote.collapsedGroups.has(id) ? quote.collapsedGroups.delete(id) : quote.collapsedGroups.add(id);
  rerender();
  [...document.querySelectorAll('[data-group-id]')].find(button => button.dataset.groupId === id)?.focus({ preventScroll: true });
};
window.saudeQuoteValuesCopay = value => { quote.valuesCopay = value; rerender(); document.querySelector(`[data-values-copay="${value}"]`)?.focus({ preventScroll: true }); };
window.saudeQuoteValuesView = view => { quote.valuesView = view === 'faixa' ? 'faixa' : 'grupo'; rerender(); };
window.saudeQuoteDuplicate = () => {
  if (!quote.id) return;
  if (isQuoteDirty() && !window.confirm('Há alterações não salvas. A cópia usará a última versão salva. Continuar?')) return;
  context.navegarParaRota?.(`${obterBaseHub(window.location.pathname)}/${SIMULADOR_SAUDE_COTACAO_ROUTE}?duplicateQuoteId=${encodeURIComponent(quote.id)}`);
};
window.saudeQuoteDiscard = async () => {
  if (!isQuoteDirty() || !window.confirm('Descartar as alterações não salvas?')) return;
  if (!quote.id) { resetQuoteDraft(); rerender(); return; }
  const id = quote.id;
  quote.loading = true; rerender();
  try { await loadQuoteById(id); quote.notice = 'Alterações descartadas.'; }
  catch (error) { quote.notice = error.message || 'Não foi possível recarregar a cotação.'; }
  finally { quote.loading = false; rerender(); }
};
window.saudeQuoteFilter = (key, value) => { quote[key] = value; rerender(); };
window.saudeQuoteFiltersToggle = open => { quote.filtersOpen = open; };
// Fecha o painel de filtros ao clicar fora (a lista do select fica no body) ou com Esc.
document.addEventListener('click', event => {
  if (!event.target.isConnected || event.target.closest('.saude-qv-filter-menu, .hub-native-select-menu')) return;
  document.querySelector('.saude-qv-filter-menu[open]')?.removeAttribute('open');
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !event.defaultPrevented) document.querySelector('.saude-qv-filter-menu[open]')?.removeAttribute('open');
});
window.saudeQuoteClearFilters = () => { quote.operatorFilter = ''; quote.accommodationFilter = ''; quote.copayFilter = ''; rerender(); };
window.saudeQuoteReloadCatalog = () => { quoteToastKey = ''; loadCatalog(); };
async function persistCurrentQuote(status = 'rascunho') {
  // Rascunho do cadastro pode ser salvo ainda sem vidas.
  if (!quote.wizard && !quote.lives.length) throw new Error('Adicione ao menos uma vida antes de salvar a cotação.');
  const response = await chamarApi('saveSimuladorSaudeQuote', {
    id: quote.id || null,
    cliente_nome: quote.company,
    cliente_cnpj: quote.cnpj,
    cliente_cidade: quote.city,
    tipo_contratacao: quote.type,
    vigencia: quote.effectiveDate,
    status,
    snapshot: serializeSnapshot()
  });
  if (!response.ok) throw new Error(response.message || 'Não foi possível salvar a cotação.');
  const wasNewQuote = !quote.id;
  quote.id = response.data.id; quote.code = response.data.codigo; quote.version = response.data.snapshot_version || quote.version + 1;
  if (wasNewQuote) {
    const url = new URL(window.location.href);
    url.searchParams.delete('duplicateQuoteId');
    url.searchParams.set('quoteId', quote.id);
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
  }
  quote.savedSignature = draftSignature();
  return response.data;
}

window.saudeQuoteSave = async () => {
  if (quote.saving) return;
  quote.saving = true; quote.notice = ''; rerender();
  try {
    const saved = await persistCurrentQuote();
    quote.notice = `Cotação #${saved.codigo} salva com sucesso.`;
  }
  catch (error) { quote.notice = error.message || 'Não foi possível salvar a cotação.'; }
  finally { quote.saving = false; rerender(); }
};

window.saudeQuoteClear = () => {
  if (quote.lives.length || quote.plans.length || quote.company || quote.id) {
    if (!window.confirm('Limpar os dados desta cotação? A versão já salva permanecerá no histórico.')) return;
  }
  const hadQuoteId = Boolean(new URLSearchParams(window.location.search).get('quoteId'));
  resetQuoteDraft();
  quote.notice = 'Cotação limpa. A versão já salva foi preservada.';
  if (hadQuoteId) window.history.replaceState({}, '', window.location.pathname);
  rerender();
};

function proposalHtml(branding, saved, { autoPrint = true } = {}) {
  const entries = quote.plans.filter(item => item.selected).map(item => {
    const table = planFor(item.tableId); const plan = planInfo(table);
    return { ...item, table, plan, operator: operatorForEntry(item, plan) };
  }).filter(item => item.table.id);
  const current = entries.find(item => isCurrentPlan(item.table)) || null;
  const offered = entries.filter(item => !isCurrentPlan(item.table));
  const operatorKey = item => String(item.operator?.id || item.operator?.nome || '').trim().toLocaleLowerCase('pt-BR');
  const operatorModel = operator => ({ nome: operator?.nome || 'Operadora', logoUrl: operator?.logo_url || '', cor: safeBrandColor(operator?.cor_marca) || '#4f6d9a', monograma: operatorMonogram(operator?.nome) });
  // Coparticipação: sem tabela própria, usa a de outro plano com copart da mesma operadora.
  const copayValue = item => item.plan?.detalhes?.coparticipacao ?? item.table?.condicoes?.coparticipacao;
  const copayCells = item => {
    const own = celulasCoparticipacao(copayValue(item));
    if (own.length) return own;
    const sibling = offered.find(candidate => candidate !== item && operatorKey(candidate) === operatorKey(item) && isCopay(candidate.table) && celulasCoparticipacao(copayValue(candidate)).length);
    return sibling ? celulasCoparticipacao(copayValue(sibling)) : [];
  };
  const livesWithBand = quote.lives.map(life => ({ life, faixa: lifeBand(life) }));
  const faixas = agruparFaixas(livesWithBand, BANDS);
  const planos = offered.map(item => ({
    chave: item.tableId,
    grupo: isCopay(item.table) ? 'c' : 's',
    nome: item.plan.nome || 'Plano',
    abrangencia: item.plan.abrangencia || '',
    acomodacao: item.table.acomodacao || '',
    operadora: operatorModel(item.operator),
    total: planTotal(item.tableId),
    precosFaixa: Object.fromEntries(faixas.map(({ faixa }) => [faixa, planPrice(item.tableId, livesWithBand.find(entry => entry.faixa === faixa).life)])),
    coparticipacao: isCopay(item.table) ? copayCells(item) : []
  }));
  const familias = groupIds().map(groupId => ({
    numero: groupNumber(groupId),
    totais: Object.fromEntries(offered.map(item => [item.tableId, totalsFor(item.tableId, groupId).total])),
    vidas: livesInGroup(groupId).map(life => ({
      nome: String(life.nome || '').trim(),
      titular: life.tipo === 'titular',
      faixa: lifeBand(life),
      precos: Object.fromEntries(offered.map(item => [item.tableId, planPrice(item.tableId, life)]))
    }))
  }));
  // Carência é por operadora: usa o primeiro plano da operadora que tenha a tabela preenchida.
  const hasCarencias = value => normalizeCarenciaTable(value).linhas.some(row => row.celulas.regra.trim() || row.celulas.prazo.trim());
  const operatorGroups = [];
  offered.forEach(item => {
    const group = operatorGroups.find(entry => entry.key === operatorKey(item));
    if (group) group.items.push(item); else operatorGroups.push({ key: operatorKey(item), items: [item] });
  });
  const operadorasCarencia = operatorGroups.map(({ items }) => {
    const source = items.find(item => hasCarencias(carenciasForProposal(item))) || items[0];
    return { ...operatorModel(items[0].operator), carencias: carenciasForProposal(source) };
  });
  const titulares = quote.lives.filter(life => life.tipo === 'titular').length;
  const brokerName = branding.nome_fantasia || branding.razao_social || 'Transmares Corretora de Seguros';
  return renderPropostaHtml({
    tituloDocumento: `Proposta de Plano de Saúde${quote.code ? ` - ${quote.code}` : ''}`,
    codigo: saved?.codigo || quote.code || '',
    emitidaEm: new Date().toLocaleDateString('pt-BR'),
    corretora: {
      nome: brokerName,
      logoUrl: branding.logo_url || document.querySelector('.brand-logo-slot img')?.src || '',
      razaoSocial: String(branding.razao_social || brokerName).toLocaleUpperCase('pt-BR'),
      cnpj: branding.cnpj || '', telefone: branding.telefone || '', whatsapp: branding.whatsapp || '', site: branding.site || branding.email || ''
    },
    consultor: quote.consultor?.nome ? quote.consultor : null,
    cliente: {
      nome: quote.company || '',
      nomeExibicao: tituloNome(quote.company || ''),
      nomeCurto: nomeCurtoCliente(quote.company, quote.type === 'Individual'),
      cnpj: quote.cnpj ? maskCnpj(quote.cnpj) : '',
      cidade: quote.city || '',
      vidas: quote.lives.length, titulares, dependentes: quote.lives.length - titulares,
      tipo: quote.type || '',
      vigencia: quote.effectiveDate ? dateLabel(quote.effectiveDate) : ''
    },
    planoAtual: current ? { operadora: current.operator.nome || '', plano: current.plan.nome || '', coparticipacao: isCopay(current.table), valor: Number.isFinite(current.table.valor_fatura) ? current.table.valor_fatura : null } : null,
    totalOperadoras: operatorGroups.length,
    faixas, planos, familias,
    carencias: montarLinhaDoTempo(operadorasCarencia),
    operadorasSemCarencia: operadorasCarencia.filter(operadora => !hasCarencias(operadora.carencias))
  }, { autoPrint });
}

export async function carregarPropostaSalvaSimuladorSaude(id) {
  if (!id) throw new Error('Informe a cotação que deseja visualizar.');
  const quoteResponse = await chamarApi('getSimuladorSaudeQuoteById', { id });
  if (!quoteResponse.ok) throw new Error(quoteResponse.message || 'Não foi possível carregar a cotação.');
  if (!quoteResponse.data) throw new Error('Cotação não encontrada ou sem acesso.');
  const [catalogResponse, brandingResponse] = await Promise.all([
    chamarApi('getSimuladorSaudeCatalog'),
    chamarApi('getSimuladorSaudeBrokerBranding')
  ]);
  if (!catalogResponse.ok) throw new Error(catalogResponse.message || 'Não foi possível carregar o catálogo de planos.');

  const previousQuote = { ...quote };
  try {
    applySavedQuote(quoteResponse.data);
    quote.catalog = catalogResponse.data || { operators: [], plans: [], tables: [], bands: [] };
    const branding = brandingResponse.ok ? brandingResponse.data || {} : {};
    return proposalHtml(branding, quoteResponse.data, { autoPrint: false });
  } finally {
    Object.assign(quote, previousQuote);
  }
}

window.saudeQuoteProposal = async () => {
  const selected = quote.plans.filter(item => item.selected);
  if (!selected.length) { quote.notice = 'Selecione ao menos um plano para gerar a proposta.'; rerender(); return; }
  if (!quote.lives.length) { quote.notice = 'Adicione vidas antes de gerar a proposta.'; rerender(); return; }
  const incomplete = selected.some(item => planTotal(item.tableId) === null);
  if (incomplete && !window.confirm('Há planos com preços indisponíveis. A proposta os identificará como cotação incompleta. Deseja continuar?')) return;
  const proposalWindow = window.open('about:blank', '_blank');
  if (!proposalWindow) { quote.notice = 'Permita a abertura de nova janela para preparar o PDF.'; rerender(); return; }
  quote.saving = true; quote.notice = ''; rerender();
  try {
    // Consultor que gerou a proposta: fica salvo na cotação para a proposta reaberta mostrar o mesmo contato.
    const usuario = obterContextoAcessoHub()?.usuario;
    if (usuario?.nome) quote.consultor = { nome: String(usuario.nome), telefone: String(usuario.telefone || '') };
    const saved = await persistCurrentQuote('proposta');
    const brandingResponse = await chamarApi('getSimuladorSaudeBrokerBranding');
    const branding = brandingResponse.ok ? brandingResponse.data || {} : {};
    const proposalBlob = new Blob([proposalHtml(branding, saved)], { type: 'text/html;charset=utf-8' });
    const proposalUrl = URL.createObjectURL(proposalBlob);
    proposalWindow.location = proposalUrl;
    window.setTimeout(() => URL.revokeObjectURL(proposalUrl), 5 * 60 * 1000);
    quote.notice = 'Proposta pronta. Na janela aberta, escolha “Salvar como PDF” no diálogo de impressão.';
  } catch (error) {
    proposalWindow.close(); quote.notice = error.message || 'Não foi possível preparar a proposta.';
  } finally { quote.saving = false; rerender(); }
};
