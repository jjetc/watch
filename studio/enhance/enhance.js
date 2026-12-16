// Pure image-processing pipeline for portrait enhancement. Works on ImageData-like {data,width,height}.
const Enhance = (() => {
  const clamp = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);

  // Separable box blur using running sums: O(n) regardless of radius. Operates on Float32 RGB planes.
  function boxBlurPlane(src, w, h, r) {
    if (r < 1) return src.slice();
    const tmp = new Float32Array(src.length), out = new Float32Array(src.length);
    const d = 2 * r + 1;
    for (let y = 0; y < h; y++) {
      const row = y * w;
      let acc = src[row] * (r + 1);
      for (let x = 1; x <= r; x++) acc += src[row + Math.min(x, w - 1)];
      for (let x = 0; x < w; x++) {
        tmp[row + x] = acc / d;
        acc += src[row + Math.min(x + r + 1, w - 1)] - src[row + Math.max(x - r, 0)];
      }
    }
    for (let x = 0; x < w; x++) {
      let acc = tmp[x] * (r + 1);
      for (let y = 1; y <= r; y++) acc += tmp[Math.min(y, h - 1) * w + x];
      for (let y = 0; y < h; y++) {
        out[y * w + x] = acc / d;
        acc += tmp[Math.min(y + r + 1, h - 1) * w + x] - tmp[Math.max(y - r, 0) * w + x];
      }
    }
    return out;
  }
  // Three box passes ≈ Gaussian.
  function blurPlane(p, w, h, r) { r = Math.max(1, Math.round(r / 1.7)); return boxBlurPlane(boxBlurPlane(boxBlurPlane(p, w, h, r), w, h, r), w, h, r); }

  function split(img) {
    const n = img.width * img.height, R = new Float32Array(n), G = new Float32Array(n), B = new Float32Array(n);
    const d = img.data;
    for (let i = 0, j = 0; i < n; i++, j += 4) { R[i] = d[j]; G[i] = d[j + 1]; B[i] = d[j + 2]; }
    return [R, G, B];
  }
  function merge(img, [R, G, B]) {
    const d = img.data, n = img.width * img.height;
    for (let i = 0, j = 0; i < n; i++, j += 4) { d[j] = clamp(R[i]); d[j + 1] = clamp(G[i]); d[j + 2] = clamp(B[i]); }
  }
  function percentile(hist, total, p) {
    let acc = 0, target = total * p;
    for (let i = 0; i < 256; i++) { acc += hist[i]; if (acc >= target) return i; }
    return 255;
  }

  // Analyse the photo to pick automatic settings.
  function analyse(img) {
    const d = img.data, n = img.width * img.height;
    let sr = 0, sg = 0, sb = 0, lum = 0, sat = 0;
    const step = Math.max(1, Math.floor(n / 200000));
    let c = 0;
    for (let i = 0; i < n; i += step, c++) {
      const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
      sr += r; sg += g; sb += b;
      lum += 0.299 * r + 0.587 * g + 0.114 * b;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      sat += mx ? (mx - mn) / mx : 0;
    }
    return { avgR: sr / c, avgG: sg / c, avgB: sb / c, lum: lum / c, sat: sat / c };
  }

  function autoSettings(img) {
    const a = analyse(img);
    const s = { ...defaults() };
    // Brighten dark photos, tame bright ones.
    s.exposure = Math.round(Math.max(-20, Math.min(35, (118 - a.lum) * 0.35)));
    // Lift saturation of dull photos, but keep skin natural.
    s.vibrance = Math.round(Math.max(5, Math.min(30, (0.32 - a.sat) * 120)));
    return s;
  }

  function defaults() {
    return { levels: 60, whiteBalance: 50, exposure: 0, contrast: 12, vibrance: 15, warmth: 4,
      smooth: 45, sharpen: 55, clarity: 20, vignette: 18, upscale: 2 };
  }

  // Main pipeline. opts values are 0..100 (exposure/warmth may be negative). Returns a canvas.
  function run(sourceCanvas, opts, onProgress = () => {}) {
    const scale = opts.upscale || 1;
    const W = Math.round(sourceCanvas.width * scale), H = Math.round(sourceCanvas.height * scale);
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(sourceCanvas, 0, 0, W, H);
    const img = ctx.getImageData(0, 0, W, H);
    const n = W * H;
    let [R, G, B] = split(img);
    const px = Math.sqrt(n); // size reference so effects scale with resolution

    // 1. Auto levels + white balance (per-channel stretch, blended by strength).
    onProgress('Balancing light and color');
    if (opts.levels > 0 || opts.whiteBalance > 0) {
      const planes = [R, G, B], lo = [], hi = [];
      for (const p of planes) {
        const h = new Uint32Array(256);
        for (let i = 0; i < n; i++) h[p[i] | 0]++;
        lo.push(percentile(h, n, 0.005)); hi.push(percentile(h, n, 0.995));
      }
      const gLo = Math.min(...lo), gHi = Math.max(...hi);
      const kL = opts.levels / 100, kW = opts.whiteBalance / 100;
      planes.forEach((p, ci) => {
        // blend between global stretch (keeps color) and per-channel stretch (neutralises casts)
        const l = gLo + (lo[ci] - gLo) * kW * 0.8, hgh = gHi + (hi[ci] - gHi) * kW * 0.8;
        const span = Math.max(1, hgh - l);
        for (let i = 0; i < n; i++) {
          const v = p[i];
          p[i] = v + (((v - l) * 255) / span - v) * kL;
        }
      });
    }

    // 2. Exposure (gamma-ish, protects highlights), contrast (S-curve), warmth.
    onProgress('Adjusting tone');
    const lut = new Float32Array(256);
    const ex = opts.exposure / 100, ct = opts.contrast / 100;
    for (let i = 0; i < 256; i++) {
      let v = i / 255;
      v = ex >= 0 ? 1 - Math.pow(1 - v, 1 + ex * 1.5) : Math.pow(v, 1 - ex * 1.5);
      const s = v * v * (3 - 2 * v); // smoothstep S-curve
      v = v + (s - v) * ct * 1.6;
      lut[i] = v * 255;
    }
    const warm = (opts.warmth || 0) / 100;
    const applyLut = (v) => { v = v < 0 ? 0 : v > 255 ? 255 : v; const i = v | 0, f = v - i; return i >= 255 ? lut[255] : lut[i] + (lut[i + 1] - lut[i]) * f; };
    for (let i = 0; i < n; i++) {
      R[i] = applyLut(R[i]) + warm * 18;
      G[i] = applyLut(G[i]) + warm * 4;
      B[i] = applyLut(B[i]) - warm * 18;
    }

    // 3. Skin smoothing: edge-aware blur. Blend toward blurred only where local detail is low
    //    (pores, blemishes) and keep strong edges (eyes, lips, hair) sharp.
    if (opts.smooth > 0) {
      onProgress('Smoothing skin');
      const k = opts.smooth / 100;
      const r = Math.max(2, Math.round(px / 220));
      const bR = blurPlane(R, W, H, r), bG = blurPlane(G, W, H, r), bB = blurPlane(B, W, H, r);
      const sigma = 14 + 10 * k, inv = 1 / (2 * sigma * sigma);
      for (let i = 0; i < n; i++) {
        const dr = R[i] - bR[i], dg = G[i] - bG[i], db = B[i] - bB[i];
        const diff = (dr * dr + dg * dg + db * db) / 3;
        // skin-tone mask: r > g > b, reasonable brightness
        const skin = R[i] > 60 && R[i] > G[i] && G[i] > B[i] * 0.9 && R[i] - B[i] > 10 ? 1 : 0.35;
        const wgt = Math.exp(-diff * inv) * k * 0.85 * skin;
        R[i] -= dr * wgt; G[i] -= dg * wgt; B[i] -= db * wgt;
      }
    }

    // 4. Clarity: large-radius local contrast for "pop" (midtones only).
    if (opts.clarity > 0) {
      onProgress('Adding clarity');
      const k = opts.clarity / 100 * 0.6, r = Math.max(4, Math.round(px / 40));
      const L = new Float32Array(n);
      for (let i = 0; i < n; i++) L[i] = 0.299 * R[i] + 0.587 * G[i] + 0.114 * B[i];
      const bL = blurPlane(L, W, H, r);
      for (let i = 0; i < n; i++) {
        const mid = 1 - Math.abs(L[i] - 128) / 128; // fade near shadows/highlights
        const d = (L[i] - bL[i]) * k * mid;
        R[i] += d; G[i] += d; B[i] += d;
      }
    }

    // 5. Vibrance: boost low-saturation colors more than already-saturated ones, gentle on skin.
    if (opts.vibrance) {
      onProgress('Boosting color');
      const k = opts.vibrance / 100;
      for (let i = 0; i < n; i++) {
        const r = R[i], g = G[i], b = B[i];
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        const s = mx > 0 ? (mx - mn) / mx : 0;
        const skin = r > g && g > b ? 0.5 : 1;
        const amt = k * (1 - s) * skin;
        const avg = (r + g + b) / 3;
        R[i] = r + (r - avg) * amt; G[i] = g + (g - avg) * amt; B[i] = b + (b - avg) * amt;
      }
    }

    // 6. Sharpen: unsharp mask on luminance (avoids color fringes), threshold to skip noise.
    if (opts.sharpen > 0) {
      onProgress('Sharpening');
      const k = opts.sharpen / 100 * 1.4, r = Math.max(1, Math.round(px / 900 * (scale > 1 ? 1.5 : 1)));
      const L = new Float32Array(n);
      for (let i = 0; i < n; i++) L[i] = 0.299 * R[i] + 0.587 * G[i] + 0.114 * B[i];
      const bL = blurPlane(L, W, H, r + 1);
      for (let i = 0; i < n; i++) {
        let d = L[i] - bL[i];
        if (Math.abs(d) < 2) continue;
        d *= k;
        R[i] += d; G[i] += d; B[i] += d;
      }
    }

    // 7. Vignette: subtle edge darkening to draw the eye to the face.
    if (opts.vignette > 0) {
      onProgress('Finishing');
      const k = opts.vignette / 100 * 0.45, cx = W / 2, cy = H / 2, md = Math.sqrt(cx * cx + cy * cy);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const dx = x - cx, dy = y - cy, d = Math.sqrt(dx * dx + dy * dy) / md;
        const f = 1 - k * Math.pow(Math.max(0, d - 0.35) / 0.65, 2);
        const i = y * W + x;
        R[i] *= f; G[i] *= f; B[i] *= f;
      }
    }

    merge(img, [R, G, B]);
    ctx.putImageData(img, 0, 0);
    return c;
  }

  return { run, defaults, autoSettings, analyse };
})();
if (typeof module !== 'undefined') module.exports = Enhance;
