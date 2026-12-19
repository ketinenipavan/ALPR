import type { BoundingBox } from '../types/alpr';

interface VehicleSvgOptions {
  plateText: string;
  bodyColor?: string;
  lampColor?: string;
  vehicleLabel?: string;
  cameraId?: string;
  box?: BoundingBox;
  plateBg?: string;
  plateFg?: string;
  blurPlate?: boolean;
}

/**
 * Generates synthetic matte CCTV vehicle snapshots for detection history thumbnails.
 * Coordinate space: 800 x 500 px.
 */
export function buildVehicleSvgDataUri({
  plateText,
  bodyColor = '#3D4039',
  lampColor = '#C56B62',
  vehicleLabel = 'SEDAN',
  cameraId = 'CAM-01 · NORTH GATE',
  box = { x: 280, y: 318, width: 240, height: 64 },
  plateBg = '#F4F3EE',
  plateFg = '#252824',
  blurPlate = false,
}: VehicleSvgOptions): string {
  const plateX = box.x + 8;
  const plateY = box.y + 8;
  const plateW = box.width - 16;
  const plateH = box.height - 16;

  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#141613"/>
      <stop offset="100%" stop-color="#20231E"/>
    </linearGradient>
    <linearGradient id="road" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#232621"/>
      <stop offset="100%" stop-color="#161815"/>
    </linearGradient>
    <linearGradient id="carBody" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${bodyColor}"/>
      <stop offset="100%" stop-color="#1B1D19"/>
    </linearGradient>
    ${blurPlate ? '<filter id="blur"><feGaussianBlur stdDeviation="4.0"/></filter>' : ''}
  </defs>

  <rect width="800" height="335" fill="url(#sky)"/>
  <rect y="335" width="800" height="165" fill="url(#road)"/>
  <line x1="0" y1="335" x2="800" y2="335" stroke="#363A33" stroke-width="2"/>

  <line x1="120" y1="500" x2="255" y2="335" stroke="#4D5248" stroke-width="4"/>
  <line x1="680" y1="500" x2="545" y2="335" stroke="#4D5248" stroke-width="4"/>

  <ellipse cx="400" cy="430" rx="255" ry="26" fill="#0B0C0A" fill-opacity="0.88"/>

  <path d="M 190 255 L 248 148 Q 264 128 296 126 L 504 126 Q 536 128 552 148 L 610 255 Z" fill="${bodyColor}" stroke="#383C34" stroke-width="2"/>
  <path d="M 215 248 L 262 164 Q 272 150 298 148 L 502 148 Q 528 150 538 164 L 585 248 Z" fill="#171916"/>

  <rect x="148" y="246" width="504" height="156" rx="20" fill="url(#carBody)" stroke="#484C43" stroke-width="2"/>
  <rect x="168" y="378" width="76" height="48" rx="10" fill="#10110F"/>
  <rect x="556" y="378" width="76" height="48" rx="10" fill="#10110F"/>

  <rect x="168" y="268" width="92" height="28" rx="6" fill="#171916" stroke="#484C43"/>
  <rect x="174" y="274" width="80" height="16" rx="4" fill="${lampColor}"/>
  <rect x="540" y="268" width="92" height="28" rx="6" fill="#171916" stroke="#484C43"/>
  <rect x="546" y="274" width="80" height="16" rx="4" fill="${lampColor}"/>

  <rect x="288" y="266" width="224" height="38" rx="6" fill="#141613" stroke="#363A33" stroke-width="1.5"/>

  <rect x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" rx="6" fill="#141613" stroke="#484C43" stroke-width="1.5"/>
  <g ${blurPlate ? 'filter="url(#blur)"' : ''}>
    <rect x="${plateX}" y="${plateY}" width="${plateW}" height="${plateH}" rx="4" fill="${plateBg}" stroke="#252824" stroke-width="2"/>
    <rect x="${plateX}" y="${plateY}" width="20" height="${plateH}" rx="3" fill="#405A45"/>
    <text x="${plateX + 10}" y="${plateY + plateH / 2 + 4}" text-anchor="middle" font-family="monospace" font-size="10" font-weight="700" fill="#FFFFFF">IN</text>
    <text x="${plateX + 20 + (plateW - 20) / 2}" y="${plateY + plateH / 2 + 10}" text-anchor="middle" font-family="monospace" font-size="26" font-weight="800" letter-spacing="2" fill="${plateFg}">${plateText}</text>
  </g>

  <rect x="16" y="16" width="260" height="26" rx="6" fill="#141613" fill-opacity="0.9" stroke="#363A33"/>
  <rect x="26" y="25" width="7" height="7" rx="2" fill="#78845A"/>
  <text x="42" y="33" font-family="monospace" font-size="12" font-weight="600" fill="#F7F6F2">${cameraId}</text>

  <rect x="640" y="16" width="144" height="26" rx="6" fill="#141613" fill-opacity="0.9" stroke="#363A33"/>
  <text x="712" y="33" text-anchor="middle" font-family="monospace" font-size="12" font-weight="600" fill="#D5D4CD">${vehicleLabel}</text>
</svg>`.trim();

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
