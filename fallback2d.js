/**
 * Offline / Fallback 2.5D Isometric Canvas Renderer
 * Ensures zero blank screen if WebGL or Three.js CDN is unavailable.
 */
export function createFallbackIsometricScene(canvas) {
  let targetCanvas = canvas;
  let ctx = targetCanvas ? targetCanvas.getContext('2d') : null;
  if (!ctx && targetCanvas && targetCanvas.parentNode) {
    const replacement = document.createElement('canvas');
    replacement.id = targetCanvas.id;
    replacement.className = targetCanvas.className;
    targetCanvas.parentNode.replaceChild(replacement, targetCanvas);
    targetCanvas = replacement;
    ctx = targetCanvas.getContext('2d');
  }
  let progress = 0;
  let rafId = null;

  function resize() {
    if (!ctx || !targetCanvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    targetCanvas.width = targetCanvas.clientWidth * dpr;
    targetCanvas.height = targetCanvas.clientHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  const stageCenters = [
    { x: 0.62, y: 0.52, zoom: 1.0 },
    { x: 0.72, y: 0.58, zoom: 1.55 },
    { x: 0.34, y: 0.52, zoom: 1.45 },
    { x: 0.66, y: 0.50, zoom: 1.55 },
    { x: 0.34, y: 0.46, zoom: 1.55 },
    { x: 0.52, y: 0.44, zoom: 1.2 },
  ];

  let curX = 0.62;
  let curY = 0.52;
  let curZ = 1.0;

  function isoBox(x, y, w, h, d, topCol, leftCol, rightCol) {
    ctx.beginPath();
    ctx.moveTo(x, y - d);
    ctx.lineTo(x + w, y - d + w * 0.5);
    ctx.lineTo(x, y - d + w);
    ctx.lineTo(x - w, y - d + w * 0.5);
    ctx.closePath();
    ctx.fillStyle = topCol;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(x - w, y - d + w * 0.5);
    ctx.lineTo(x, y - d + w);
    ctx.lineTo(x, y + w);
    ctx.lineTo(x - w, y + w * 0.5);
    ctx.closePath();
    ctx.fillStyle = leftCol;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(x + w, y - d + w * 0.5);
    ctx.lineTo(x, y - d + w);
    ctx.lineTo(x, y + w);
    ctx.lineTo(x + w, y + w * 0.5);
    ctx.closePath();
    ctx.fillStyle = rightCol;
    ctx.fill();
  }

  function draw(time) {
    rafId = requestAnimationFrame(draw);
    const t = time * 0.001;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    ctx.clearRect(0, 0, w, h);

    const idx = Math.floor(progress);
    const next = Math.min(5, idx + 1);
    const frac = progress - idx;
    const ease = frac * frac * (3 - 2 * frac);

    const targetX = stageCenters[idx].x + (stageCenters[next].x - stageCenters[idx].x) * ease;
    const targetY = stageCenters[idx].y + (stageCenters[next].y - stageCenters[idx].y) * ease;
    const targetZ = stageCenters[idx].zoom + (stageCenters[next].zoom - stageCenters[idx].zoom) * ease;

    curX += (targetX - curX) * 0.08;
    curY += (targetY - curY) * 0.08;
    curZ += (targetZ - curZ) * 0.08;

    ctx.save();
    ctx.translate(w * curX, h * curY);
    ctx.scale(curZ, curZ);

    // Isometric Plant Slab
    isoBox(0, -100, 260, 160, 22, '#f1f5f9', '#cbd5e1', '#e2e8f0');

    // Glowing Pipeline Path
    ctx.beginPath();
    ctx.moveTo(-140, 20);
    ctx.lineTo(-40, 40);
    ctx.lineTo(40, -10);
    ctx.lineTo(120, -45);
    ctx.lineTo(-100, -105);
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -t * 36;
    ctx.stroke();
    ctx.setLineDash([]);

    // Stage 1 Nursery Table
    isoBox(-140, 0, 46, 30, 18, '#ffffff', '#94a3b8', '#cbd5e1');
    isoBox(-140, -12, 32, 20, 8, '#059669', '#064e3b', '#047857');

    // Stage 2 NFT Channels & Vertical Trellis
    for (let r = 0; r < 3; r++) {
      const rx = -45 + r * 32;
      const ry = 10 + r * 14;
      isoBox(rx, ry, 28, 12, 10, '#e0f2fe', '#0284c7', '#38bdf8');
      isoBox(rx, ry - 45, 16, 10, 38, '#10b981', '#064e3b', '#059669');
    }

    // Stage 3 Conveyor
    isoBox(52, -25, 42, 14, 14, '#334155', '#64748b', '#94a3b8');

    // Stage 4 Clean Room
    isoBox(120, -68, 52, 32, 46, 'rgba(224,242,254,0.85)', 'rgba(186,230,253,0.75)', 'rgba(241,245,249,0.85)');

    // Stage 5 Reefer Truck & Store
    const truckX = 60 - ((t * 28) % 150);
    isoBox(truckX, -110, 28, 14, 18, '#ffffff', '#059669', '#e2e8f0');
    isoBox(-120, -128, 42, 24, 34, '#ffffff', '#064e3b', '#cbd5e1');

    ctx.restore();
  }

  rafId = requestAnimationFrame(draw);

  return {
    setProgress(p) {
      progress = Math.max(0, Math.min(5, p));
    },
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    },
  };
}
