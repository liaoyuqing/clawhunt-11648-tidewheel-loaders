import type { LoaderModel } from './data';

const NS = 'http://www.w3.org/2000/svg';

function svgOpen(m: LoaderModel, cls: string, label: string): string {
  return `<svg xmlns="${NS}" class="loader-svg ${cls}" viewBox="${m.viewBox}" role="img" aria-label="${label}" data-loader="${m.id}" data-duration="${m.nominalDuration}" data-easing="${m.easing}">`;
}

/** Orbit: 3 dots travel a circle of radius `orbitRadius` (120px diameter) at constant speed. */
export function renderOrbit(m: LoaderModel, label = '加载动画：' + m.name): string {
  const r = m.geometry.orbitRadius ?? 60;
  const n = m.geometry.dots ?? 3;
  const dr = m.geometry.dotRadius ?? 6;
  const dots = Array.from({ length: n }, (_, i) => {
    const a = (Math.PI * 2 * i) / n;
    const x = 60 + r * Math.cos(a);
    const y = 60 + r * Math.sin(a);
    return `<circle class="orbit-dot" cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${dr}" fill="currentColor" style="color:${m.color}"/>`;
  }).join('');
  return `${svgOpen(m, 'orbit-svg', label)}<g class="orbit-rotor" style="transform-origin:60px 60px">${dots}</g><circle cx="60" cy="60" r="${r}" fill="none" stroke="#243352" stroke-width="1" stroke-dasharray="2 6"/></svg>`;
}

/** Pulse: 3 concentric rings scale from 0.6 to 1.0. */
export function renderPulse(m: LoaderModel, label = '加载动画：' + m.name): string {
  const rings = m.geometry.rings ?? 3;
  const els = Array.from({ length: rings }, (_, i) => {
    const radius = 44 - i * 12;
    return `<circle class="pulse-ring pulse-ring-${i}" cx="60" cy="60" r="${radius}" fill="none" stroke="currentColor" stroke-width="4" style="color:${m.color};transform-origin:60px 60px;animation-delay:${i * 150}ms"/>`;
  }).join('');
  return `${svgOpen(m, 'pulse-svg', label)}${els}</svg>`;
}

/** Dash: a ring with stroke-dasharray that spins and its dash offset animates. */
export function renderDash(m: LoaderModel, label = '加载动画：' + m.name): string {
  const r = m.geometry.radius ?? 48;
  const w = m.geometry.strokeWidth ?? 8;
  const da = (m.geometry.dashArray ?? [14, 22]).join(' ');
  return `${svgOpen(m, 'dash-svg', label)}<circle class="dash-ring" cx="60" cy="60" r="${r}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${da}" stroke-dashoffset="0" style="color:${m.color};transform-origin:60px 60px"/></svg>`;
}

/** Wave: 5 bars breathing ±amplitude (30%) out of phase. */
export function renderWave(m: LoaderModel, label = '加载动画：' + m.name): string {
  const bars = m.geometry.bars ?? 5;
  const stagger = m.geometry.staggerMs ?? 80;
  const width = 10;
  const gap = 8;
  const total = bars * width + (bars - 1) * gap;
  const startX = 60 - total / 2;
  const els = Array.from({ length: bars }, (_, i) => {
    const x = startX + i * (width + gap);
    return `<rect class="wave-bar wave-bar-${i}" x="${x}" y="26" width="${width}" height="68" rx="4" fill="currentColor" style="color:${m.color};transform-origin:${x + width / 2}px 60px;animation-delay:${i * stagger}ms"/>`;
  }).join('');
  return `${svgOpen(m, 'wave-svg', label)}${els}</svg>`;
}

/** Spokes: 8 spokes light up one after another. */
export function renderSpokes(m: LoaderModel, label = '加载动画：' + m.name): string {
  const n = m.geometry.spokes ?? 8;
  const els = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 360;
    return `<line class="spoke spoke-${i}" x1="60" y1="16" x2="60" y2="34" stroke="currentColor" stroke-width="6" stroke-linecap="round" style="color:${m.color};transform-origin:60px 60px;transform:rotate(${a}deg);animation-delay:${i * 125}ms"/>`;
  }).join('');
  return `${svgOpen(m, 'spokes-svg', label)}${els}</svg>`;
}

/** Sweep: a 90-degree sector sweeps a full turn. */
export function renderSweep(m: LoaderModel, label = '加载动画：' + m.name): string {
  const r = m.geometry.radius ?? 46;
  return `${svgOpen(m, 'sweep-svg', label)}<path class="sweep-sector" d="M60 60 L60 ${60 - r} A${r} ${r} 0 0 1 ${60 + r} 60 Z" fill="currentColor" style="color:${m.color};transform-origin:60px 60px"/><circle cx="60" cy="60" r="${r}" fill="none" stroke="#243352" stroke-width="1"/></svg>`;
}

type Renderer = (m: LoaderModel, label?: string) => string;

export const RENDERERS: Record<string, Renderer> = {
  orbit: renderOrbit, pulse: renderPulse, dash: renderDash, wave: renderWave, spokes: renderSpokes, sweep: renderSweep,
};

export function renderLoader(m: LoaderModel, label?: string): string {
  const fn = RENDERERS[m.id];
  if (!fn) throw new Error('no renderer for ' + m.id);
  return fn(m, label);
}
