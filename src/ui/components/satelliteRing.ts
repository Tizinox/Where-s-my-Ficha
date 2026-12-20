/**
 * @file src/ui/components/satelliteRing.ts
 * Spinner editorial inspirado en `@loading-ui/satellite-ring`:
 * anillo guía sutil + satélite orbitando suavemente sobre su perímetro (GPU-accelerated, `currentColor`).
 */

export function renderSatelliteRing(sizeClass = 'w-5 h-5', extraClass = ''): string {
  const cls = ['satellite-ring-loader', sizeClass, extraClass].filter(Boolean).join(' ');
  return `<svg class="${cls}" data-satellite-ring="true" data-export-ignore="true" aria-hidden="true" viewBox="0 0 24 24" fill="none">
    <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.75" opacity="0.22"></circle>
    <g class="satellite-ring-orbit">
      <circle cx="12" cy="3" r="2.1" fill="currentColor"></circle>
    </g>
  </svg>`;
}
