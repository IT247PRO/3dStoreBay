import * as THREE from 'three';
import { DOCK_X_POSITIONS, STAGING_STALLS } from '../simulation/initialData';

export interface YardTextureSet {
  asphaltMap: THREE.CanvasTexture;
  asphaltDarkMap: THREE.CanvasTexture;
  corrugatedMap: THREE.CanvasTexture;
  corrugatedBump: THREE.CanvasTexture;
  solarMap: THREE.CanvasTexture;
  signageMap: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dockNumberMaps: THREE.CanvasTexture[];
  dispose: () => void;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  isColor = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, anisotropy));
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates high-resolution painted yard apron markings directly onto asphalt texture
 * covering world area x: [-40, +44], z: [-6, +34] (width = 84m, depth = 40m).
 */
function buildYardAsphaltCanvas(darkMode: boolean): HTMLCanvasElement {
  const w = 2048;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const worldMinX = -40;
  const worldW = 84;
  const worldMinZ = -6;
  const worldH = 40;
  const toPxX = (wx: number) => ((wx - worldMinX) / worldW) * w;
  const toPxY = (wz: number) => ((wz - worldMinZ) / worldH) * h;

  // Base asphalt tone
  ctx.fillStyle = darkMode ? '#1e2634' : '#4a5565';
  ctx.fillRect(0, 0, w, h);

  // Subtle concrete apron band in front of docks (-6 to +11)
  ctx.fillStyle = darkMode ? '#293446' : '#737f8e';
  ctx.fillRect(toPxX(-31), toPxY(-6), toPxX(29) - toPxX(-31), toPxY(11.2) - toPxY(-6));

  // Procedural aggregate grain
  for (let i = 0; i < 6500; i++) {
    const gx = (i * 7919) % w;
    const gy = (i * 104729) % h;
    const light = (i % 3 === 0 ? 1 : 0) * 14 - 7;
    ctx.fillStyle = darkMode
      ? `rgba(${180 + light}, ${195 + light}, ${215 + light}, 0.035)`
      : `rgba(${220 + light}, ${225 + light}, ${232 + light}, 0.055)`;
    ctx.fillRect(gx, gy, 2, 2);
  }

  // Expansion joints on concrete apron
  ctx.strokeStyle = darkMode ? 'rgba(10, 15, 25, 0.45)' : 'rgba(40, 48, 60, 0.25)';
  ctx.lineWidth = 2;
  for (let x = -27; x <= 27; x += 6) {
    ctx.beginPath();
    ctx.moveTo(toPxX(x), toPxY(-4.5));
    ctx.lineTo(toPxX(x), toPxY(11.2));
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(toPxX(-31), toPxY(3.5));
  ctx.lineTo(toPxX(29), toPxY(3.5));
  ctx.stroke();

  // Dock bay guide lines & painted ground numbers (01..08)
  const yellow = darkMode ? '#e5b842' : '#f4c542';
  const white = darkMode ? 'rgba(226, 232, 240, 0.65)' : 'rgba(248, 250, 252, 0.78)';

  DOCK_X_POSITIONS.forEach((dx, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    // Subtle dark tire wear strip down center of bay
    ctx.fillStyle = darkMode ? 'rgba(10, 14, 22, 0.22)' : 'rgba(30, 38, 48, 0.14)';
    ctx.fillRect(toPxX(dx - 1.3), toPxY(-3.5), toPxX(dx + 1.3) - toPxX(dx - 1.3), toPxY(10.5) - toPxY(-3.5));

    // Side yellow guide stripes
    ctx.strokeStyle = yellow;
    ctx.lineWidth = 5;
    [-2.45, 2.45].forEach((off) => {
      ctx.beginPath();
      ctx.moveTo(toPxX(dx + off), toPxY(-3.8));
      ctx.lineTo(toPxX(dx + off), toPxY(10.5));
      ctx.stroke();
    });

    // Subtle hazard hatching right at dock lip
    ctx.save();
    ctx.beginPath();
    ctx.rect(toPxX(dx - 2.35), toPxY(-3.8), toPxX(dx + 2.35) - toPxX(dx - 2.35), toPxY(-2.0) - toPxY(-3.8));
    ctx.clip();
    ctx.strokeStyle = darkMode ? 'rgba(229, 184, 66, 0.35)' : 'rgba(244, 197, 66, 0.55)';
    ctx.lineWidth = 4;
    for (let hx = dx - 4; hx <= dx + 4; hx += 0.9) {
      ctx.beginPath();
      ctx.moveTo(toPxX(hx), toPxY(-3.8));
      ctx.lineTo(toPxX(hx + 1.4), toPxY(-2.0));
      ctx.stroke();
    }
    ctx.restore();

    // Painted ground bay number facing camera (+Z)
    ctx.save();
    ctx.fillStyle = white;
    ctx.font = '700 44px "Outfit", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(num, toPxX(dx), toPxY(12.2));
    ctx.restore();
  });

  // Main two-lane circulation road center dashes (z = 18.1)
  ctx.strokeStyle = yellow;
  ctx.lineWidth = 4;
  ctx.setLineDash([28, 22]);
  ctx.beginPath();
  ctx.moveTo(toPxX(-36), toPxY(18.15));
  ctx.lineTo(toPxX(43), toPxY(18.15));
  ctx.stroke();
  ctx.setLineDash([]);

  // Edge solid lane lines
  ctx.strokeStyle = white;
  ctx.lineWidth = 3.5;
  [14.3, 22.0].forEach((rz) => {
    ctx.beginPath();
    ctx.moveTo(toPxX(-36), toPxY(rz));
    ctx.lineTo(toPxX(43), toPxY(rz));
    ctx.stroke();
  });

  // Directional arrows on inbound (z=16.2, pointing -X) and outbound (z=20.1, pointing +X)
  const drawArrow = (wx: number, wz: number, dir: number) => {
    ctx.save();
    ctx.translate(toPxX(wx), toPxY(wz));
    ctx.fillStyle = white;
    ctx.beginPath();
    ctx.moveTo(dir * 26, 0);
    ctx.lineTo(dir * 6, -12);
    ctx.lineTo(dir * 6, -5);
    ctx.lineTo(-dir * 22, -5);
    ctx.lineTo(-dir * 22, 5);
    ctx.lineTo(dir * 6, 5);
    ctx.lineTo(dir * 6, 12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  [-12, 6, 24].forEach((ax) => drawArrow(ax, 16.2, -1));
  [-18, 0, 18, 30].forEach((ax) => drawArrow(ax, 20.1, 1));

  // Crosswalk near gatehouse x = 31.2
  ctx.fillStyle = white;
  for (let cz = 14.8; cz <= 21.6; cz += 0.9) {
    ctx.fillRect(toPxX(30.6), toPxY(cz), toPxX(32.0) - toPxX(30.6), 10);
  }

  // Staging parking stalls (S1..S6) south side
  STAGING_STALLS.forEach((stall, idx) => {
    ctx.strokeStyle = yellow;
    ctx.lineWidth = 4;
    [-2.4, 2.4].forEach((off) => {
      ctx.beginPath();
      ctx.moveTo(toPxX(stall.x + off), toPxY(22.6));
      ctx.lineTo(toPxX(stall.x + off), toPxY(32.4));
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.moveTo(toPxX(stall.x - 2.4), toPxY(32.4));
    ctx.lineTo(toPxX(stall.x + 2.4), toPxY(32.4));
    ctx.stroke();

    ctx.fillStyle = darkMode ? 'rgba(226, 232, 240, 0.5)' : 'rgba(248, 250, 252, 0.65)';
    ctx.font = '600 28px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`S${idx + 1}`, toPxX(stall.x), toPxY(23.8));
  });

  // Charging zone markings on west edge (-30..-25, z: 0..13)
  ctx.strokeStyle = darkMode ? '#38bdf8' : '#0284c7';
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 10]);
  ctx.strokeRect(toPxX(-30.2), toPxY(0.2), toPxX(-25.2) - toPxX(-30.2), toPxY(12.6) - toPxY(0.2));
  ctx.setLineDash([]);

  // Subtle STOWBAY apron stencil near west entrance
  ctx.save();
  ctx.fillStyle = darkMode ? 'rgba(226, 232, 240, 0.16)' : 'rgba(255, 255, 255, 0.25)';
  ctx.font = '700 42px "Outfit", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('STOWBAY YARD A', toPxX(-34), toPxY(11.6));
  ctx.restore();

  return canvas;
}

function buildCorrugatedCanvas(): { albedo: HTMLCanvasElement; bump: HTMLCanvasElement } {
  const w = 512;
  const h = 256;
  const albedo = document.createElement('canvas');
  albedo.width = w;
  albedo.height = h;
  const actx = albedo.getContext('2d')!;

  const bump = document.createElement('canvas');
  bump.width = w;
  bump.height = h;
  const bctx = bump.getContext('2d')!;

  actx.fillStyle = '#dde4ec';
  actx.fillRect(0, 0, w, h);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, w, h);

  const ribWidth = 16;
  for (let x = 0; x < w; x += ribWidth) {
    const grad = actx.createLinearGradient(x, 0, x + ribWidth, 0);
    grad.addColorStop(0, '#cfd8e3');
    grad.addColorStop(0.25, '#e8eef4');
    grad.addColorStop(0.55, '#d5dde7');
    grad.addColorStop(1, '#c3cedb');
    actx.fillStyle = grad;
    actx.fillRect(x, 0, ribWidth, h);

    const bgrad = bctx.createLinearGradient(x, 0, x + ribWidth, 0);
    bgrad.addColorStop(0, '#444');
    bgrad.addColorStop(0.3, '#dcdcdc');
    bgrad.addColorStop(0.7, '#b0b0b0');
    bgrad.addColorStop(1, '#333');
    bctx.fillStyle = bgrad;
    bctx.fillRect(x, 0, ribWidth, h);
  }

  // Horizontal panel seam
  actx.fillStyle = 'rgba(71, 85, 105, 0.25)';
  actx.fillRect(0, h / 2 - 1, w, 2);

  return { albedo, bump };
}

function buildSolarCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#14243e';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle cell sheen
  const g = ctx.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0, 'rgba(56, 189, 248, 0.16)');
  g.addColorStop(0.5, 'rgba(14, 165, 233, 0.04)');
  g.addColorStop(1, 'rgba(125, 211, 252, 0.14)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  return canvas;
}

function buildSignageCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 1024, 192);

  // Subtle accent bar at bottom edge
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(0, 174, 1024, 18);

  // Crisp brand mark square
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(156, 56, 66, 66);
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(168, 68, 18, 42);
  ctx.fillRect(192, 68, 18, 22);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(192, 96, 18, 14);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 84px "Outfit", system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('STOWBAY', 252, 92);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 28px "JetBrains Mono", monospace';
  ctx.fillText('HUB 04', 735, 95);

  return canvas;
}

function buildWoodPalletCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#b98b56';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 22) {
    ctx.fillStyle = y % 44 === 0 ? '#a87b48' : '#c69963';
    ctx.fillRect(0, y, 128, 19);
    ctx.fillStyle = '#6f4e2a';
    ctx.fillRect(0, y + 19, 128, 3);
  }
  return canvas;
}

function buildContactShadowCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 60);
  grad.addColorStop(0, 'rgba(2, 6, 23, 0.5)');
  grad.addColorStop(0.55, 'rgba(2, 6, 23, 0.22)');
  grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return canvas;
}

function buildDockNumberBadge(num: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 128, 64);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 124, 60);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 34px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(num).padStart(2, '0'), 64, 34);
  return canvas;
}

export function createYardTextures(anisotropy: number): YardTextureSet {
  const asphaltMap = finalizeTexture(buildYardAsphaltCanvas(false), anisotropy, true);
  const asphaltDarkMap = finalizeTexture(buildYardAsphaltCanvas(true), anisotropy, true);

  const corr = buildCorrugatedCanvas();
  const corrugatedMap = finalizeTexture(corr.albedo, anisotropy, true);
  corrugatedMap.wrapS = THREE.RepeatWrapping;
  corrugatedMap.wrapT = THREE.RepeatWrapping;
  corrugatedMap.repeat.set(8, 2);

  const corrugatedBump = finalizeTexture(corr.bump, anisotropy, false);
  corrugatedBump.wrapS = THREE.RepeatWrapping;
  corrugatedBump.wrapT = THREE.RepeatWrapping;
  corrugatedBump.repeat.set(8, 2);

  const solarMap = finalizeTexture(buildSolarCanvas(), anisotropy, true);
  solarMap.wrapS = THREE.RepeatWrapping;
  solarMap.wrapT = THREE.RepeatWrapping;
  solarMap.repeat.set(4, 2);

  const signageMap = finalizeTexture(buildSignageCanvas(), anisotropy, true);
  const woodMap = finalizeTexture(buildWoodPalletCanvas(), anisotropy, true);
  const contactShadowMap = finalizeTexture(buildContactShadowCanvas(), anisotropy, true);

  const dockNumberMaps = DOCK_X_POSITIONS.map((_, idx) =>
    finalizeTexture(buildDockNumberBadge(idx + 1), anisotropy, true),
  );

  return {
    asphaltMap,
    asphaltDarkMap,
    corrugatedMap,
    corrugatedBump,
    solarMap,
    signageMap,
    woodMap,
    contactShadowMap,
    dockNumberMaps,
    dispose: () => {
      asphaltMap.dispose();
      asphaltDarkMap.dispose();
      corrugatedMap.dispose();
      corrugatedBump.dispose();
      solarMap.dispose();
      signageMap.dispose();
      woodMap.dispose();
      contactShadowMap.dispose();
      dockNumberMaps.forEach((t) => t.dispose());
    },
  };
}
