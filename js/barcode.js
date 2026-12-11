// Barcode scanning + product lookup.
// Camera: native BarcodeDetector where the browser has it (Android Chrome), otherwise ZXing
// (iPhone Safari). Product data: Open Food Facts, free and keyless.

const OFF_FIELDS = 'product_name,product_name_en,generic_name,brands,nutriments,serving_size,serving_quantity,quantity,categories_tags';

/** Candidate codes to try: US UPC-A (12) is stored by OFF as EAN-13 with a leading 0. */
export function codeVariants(raw) {
  const code = String(raw).replace(/\D/g, '');
  const out = [code];
  if (code.length === 12) out.push('0' + code);
  if (code.length === 13 && code.startsWith('0')) out.push(code.slice(1));
  return [...new Set(out)].filter((c) => c.length >= 8);
}

/** Validate an EAN/UPC check digit (works for 8, 12, 13 digits). */
export function validCheckDigit(code) {
  if (!/^\d{8}$|^\d{12,14}$/.test(code)) return false;
  const digits = code.split('').map(Number);
  const check = digits.pop();
  let sum = 0;
  digits.reverse().forEach((d, i) => { sum += d * (i % 2 === 0 ? 3 : 1); });
  return (10 - (sum % 10)) % 10 === check;
}

/** Turn an Open Food Facts product into one of our foods. Returns null if it has no calories. */
export function mapOffProduct(code, product) {
  if (!product) return null;
  const nu = product.nutriments || {};
  const num = (v) => (v === '' || v == null ? null : Number.isFinite(+v) ? +v : null);
  let kcal = num(nu['energy-kcal_100g']);
  if (kcal == null && num(nu.energy_100g) != null) kcal = num(nu.energy_100g) / 4.184;
  const servingG = num(product.serving_quantity);
  let per100 = {
    kcal,
    p: num(nu.proteins_100g),
    c: num(nu.carbohydrates_100g),
    f: num(nu.fat_100g),
  };
  // Some products only list per serving
  if (per100.kcal == null && servingG) {
    const k = num(nu['energy-kcal_serving']);
    if (k != null) {
      const m = 100 / servingG;
      per100 = {
        kcal: k * m,
        p: (num(nu.proteins_serving) || 0) * m,
        c: (num(nu.carbohydrates_serving) || 0) * m,
        f: (num(nu.fat_serving) || 0) * m,
      };
    }
  }
  if (per100.kcal == null) return null;
  const name = (product.product_name_en || product.product_name || product.generic_name || 'Scanned food').trim();
  const brand = (product.brands || '').split(',')[0].trim();
  const r = (x) => Math.round((x || 0) * 10) / 10;
  // Sodium (g -> mg), caffeine (g -> mg) and sugar, per 100 g, when the label lists them
  const x = {};
  let na = num(nu.sodium_100g);
  if (na == null && num(nu.salt_100g) != null) na = num(nu.salt_100g) / 2.5;
  if (na != null) x.na = Math.round(na * 1000);
  const caf = num(nu.caffeine_100g);
  if (caf != null) x.caf = Math.round(caf * 10000) / 10;
  const sug = num(nu.sugars_100g);
  if (sug != null) x.sug = r(sug);
  const cats = (product.categories_tags || []).join(' ');
  const tags = [];
  if (/energy-drink/.test(cats) || /\b(energy|celsius|monster|red bull|bang|ghost|alani|c4)\b/i.test(`${product.product_name || ''} ${product.brands || ''}`) && /beverage|drink/.test(cats)) tags.push('energy');
  const u = {};
  if (servingG && servingG > 0) u[`serving${product.serving_size ? ` (${product.serving_size})` : ''}`] = servingG;
  const du = Object.keys(u)[0] || 'g';
  return {
    id: `b:${code}`,
    barcode: code,
    name: brand && !name.toLowerCase().includes(brand.toLowerCase()) ? `${brand} ${name}` : name,
    brand,
    cat: 'Scanned',
    n: [Math.round(per100.kcal), r(per100.p), r(per100.c), r(per100.f)],
    g: true,
    u,
    du,
    dq: du === 'g' ? 100 : 1,
    ...(Object.keys(x).length ? { x } : {}),
    ...(tags.length ? { tags } : {}),
    src: 'Open Food Facts',
  };
}

/** Look a barcode up online. Resolves to a food or null. Throws on network failure. */
export async function lookupBarcode(rawCode, fetchFn = globalThis.fetch) {
  for (const code of codeVariants(rawCode)) {
    const url = `https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=${OFF_FIELDS}`;
    const res = await fetchFn(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) {
      if (res.status === 404) continue;
      throw new Error(`Lookup failed (${res.status})`);
    }
    const data = await res.json();
    if (data && data.status === 1 && data.product) {
      const food = mapOffProduct(codeVariants(rawCode)[0], data.product);
      if (food) return food;
    }
  }
  return null;
}

// ---------------- camera ----------------
let zxingLoading = null;
function loadZxing() {
  if (globalThis.ZXing) return Promise.resolve(globalThis.ZXing);
  if (!zxingLoading) {
    zxingLoading = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = new URL('./vendor/zxing.min.js', import.meta.url).href;
      s.onload = () => resolve(globalThis.ZXing);
      s.onerror = () => { zxingLoading = null; reject(new Error('Could not load the scanner')); };
      document.head.appendChild(s);
    });
  }
  return zxingLoading;
}

// One camera stream per app session, reused between scans. iOS asks for permission each time a
// new stream is requested, so we keep it open for a short while after a scan instead of closing
// it right away, and close it for real when the app goes to the background.
const KEEP_WARM_MS = 60000;
let liveStream = null;
let idleTimer = 0;
const streamAlive = (s) => !!s && s.getVideoTracks().some((t) => t.readyState === 'live');

async function getStream() {
  clearTimeout(idleTimer);
  if (streamAlive(liveStream)) {
    liveStream.getVideoTracks().forEach((t) => { t.enabled = true; });
    return liveStream;
  }
  liveStream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
    audio: false,
  });
  return liveStream;
}

function parkStream() {
  clearTimeout(idleTimer);
  if (!streamAlive(liveStream)) return;
  // Never leave the flashlight on while the camera waits for the next scan
  for (const t of liveStream.getVideoTracks()) {
    try { const p = t.applyConstraints && t.applyConstraints({ advanced: [{ torch: false }] }); if (p && p.catch) p.catch(() => {}); } catch { /* no torch */ }
  }
  idleTimer = setTimeout(releaseCamera, KEEP_WARM_MS);
}

/** Turn the camera fully off now. */
export function releaseCamera() {
  clearTimeout(idleTimer);
  if (liveStream) liveStream.getTracks().forEach((t) => t.stop());
  liveStream = null;
}
export const cameraIsWarm = () => streamAlive(liveStream);

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') releaseCamera(); });
  window.addEventListener('pagehide', releaseCamera);
}

export function cameraSupported() {
  return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
}

/**
 * Start scanning into a <video>. Calls onCode(code) once with a valid code, then stops itself.
 * Returns a stop() function.
 */
export async function startScanner(video, onCode, onError) {
  let stopped = false;
  let raf = 0;
  const finish = (code) => {
    if (stopped) return;
    stop();
    onCode(code);
  };
  function stop() {
    if (stopped) return;
    stopped = true;
    clearTimeout(raf);
    video.srcObject = null; // detach; the stream stays warm for the next scan
    parkStream();
  }

  try {
    const formats = ['ean_13', 'ean_8', 'upc_a', 'upc_e'];
    let native = null;
    if ('BarcodeDetector' in globalThis) {
      try {
        const supported = await globalThis.BarcodeDetector.getSupportedFormats();
        if (formats.some((f) => supported.includes(f))) native = new globalThis.BarcodeDetector({ formats });
      } catch { native = null; }
    }

    const stream = await getStream();
    if (stopped) { parkStream(); return stop; }
    video.setAttribute('playsinline', '');
    video.muted = true;
    video.srcObject = stream;
    await video.play().catch(() => { /* iOS sometimes needs a second try once metadata loads */ });

    let decodeFrame;
    if (native) {
      decodeFrame = async () => {
        const found = await native.detect(video);
        const hit = found.find((b) => validCheckDigit(b.rawValue));
        return hit ? hit.rawValue : null;
      };
    } else {
      const ZX = await loadZxing();
      const hints = new Map();
      hints.set(ZX.DecodeHintType.POSSIBLE_FORMATS, [ZX.BarcodeFormat.EAN_13, ZX.BarcodeFormat.EAN_8, ZX.BarcodeFormat.UPC_A, ZX.BarcodeFormat.UPC_E]);
      hints.set(ZX.DecodeHintType.TRY_HARDER, true);
      const zx = new ZX.MultiFormatReader();
      zx.setHints(hints);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      decodeFrame = async () => {
        const vw = video.videoWidth;
        const vh = video.videoHeight;
        if (!vw || !vh) return null;
        // Scale big frames down: faster on phones, and ZXing does not need 4K
        const k = Math.min(1, 960 / vw);
        canvas.width = Math.round(vw * k);
        canvas.height = Math.round(vh * k);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        try {
          const src = new ZX.HTMLCanvasElementLuminanceSource(canvas);
          const text = zx.decodeWithState(new ZX.BinaryBitmap(new ZX.HybridBinarizer(src))).getText();
          return validCheckDigit(text) ? text : null;
        } catch {
          return null; // no barcode in this frame
        }
      };
    }

    const loop = async () => {
      if (stopped) return;
      let code = null;
      try { code = await decodeFrame(); } catch { code = null; }
      if (code) return finish(code);
      raf = setTimeout(loop, 120);
    };
    loop();
  } catch (err) {
    stop();
    const msg = err && err.name === 'NotAllowedError'
      ? 'Camera permission was blocked. Allow camera access for this site in Settings, or type the barcode below.'
      : err && err.name === 'NotFoundError'
        ? 'No camera found. Type the barcode below instead.'
        : 'The camera could not start here. Type the barcode below instead.';
    onError(msg, err);
  }
  return stop;
}

// ---------------- flashlight ----------------
/**
 * Flashlight control for the scanner's camera track. Android Chrome and iPhone Safari (iOS 17+)
 * both turn the light on with applyConstraints({ advanced: [{ torch: true }] }).
 * iOS 18 can report a stale torch value in getSettings(), so we track the state ourselves.
 */
export function torchFor(video) {
  const stream = video && video.srcObject;
  const track = stream && stream.getVideoTracks ? stream.getVideoTracks()[0] : null;
  if (!track || typeof track.applyConstraints !== 'function') return null;
  let caps = {};
  try { caps = track.getCapabilities ? track.getCapabilities() || {} : {}; } catch { caps = {}; }
  // Some phones leave torch out of the capability list but still honor it, so only rule it
  // out when the browser says torch is explicitly unsupported.
  if (caps.torch === false) return null;
  let on = false;
  return {
    get on() { return on; },
    async set(next) {
      await track.applyConstraints({ advanced: [{ torch: !!next }] });
      on = !!next;
      return on;
    },
    toggle() { return this.set(!on); },
  };
}
