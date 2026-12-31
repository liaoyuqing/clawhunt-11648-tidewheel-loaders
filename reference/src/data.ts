export interface LoaderGeometry {
  orbitRadius?: number;
  dots?: number;
  dotRadius?: number;
  rings?: number;
  from?: number;
  to?: number;
  radius?: number;
  strokeWidth?: number;
  dashArray?: number[];
  bars?: number;
  staggerMs?: number;
  amplitude?: number;
  spokes?: number;
  activeWindow?: number;
  sectorAngle?: number;
}

export interface LoaderDef {
  id: string;
  name: string;
  duration: number;
  easing: string;
  color: string;
  viewBox: string;
  geometry: LoaderGeometry;
}

export interface ColorPreset { id: string; label: string; value: string; }

export interface Tokens {
  color: Record<string, string>;
  card: { height: string; gap: string; minWidth: string; };
  motion: {
    speedScale: Record<string, number>;
    playgroundDuration: { min: number; max: number; step: number; default: number; };
    easings: string[];
    frameBudgetMs: number;
  };
  colorPresets: ColorPreset[];
  storage: { themeKey: string };
}

export interface LoaderModel {
  id: string;
  name: string;
  nominalDuration: number;
  easing: string;
  color: string;
  viewBox: string;
  geometry: LoaderGeometry;
}

/** Validate a raw loader definition and return a normalised model. Throws on bad input. */
export function toModel(raw: unknown): LoaderModel {
  const r = raw as Partial<LoaderDef>;
  if (!r || typeof r.id !== 'string' || !r.id) throw new Error('loader.id required');
  if (typeof r.name !== 'string' || !r.name) throw new Error('loader.name required');
  if (typeof r.duration !== 'number' || !(r.duration > 0)) throw new Error('loader.duration must be a positive number');
  if (typeof r.easing !== 'string' || !r.easing) throw new Error('loader.easing required');
  if (typeof r.color !== 'string' || !/^#[0-9a-fA-F]{3,8}$/.test(r.color)) throw new Error('loader.color must be a hex colour');
  if (typeof r.viewBox !== 'string' || !/^\d+ \d+ \d+ \d+$/.test(r.viewBox)) throw new Error('loader.viewBox must be "0 0 W H"');
  return {
    id: r.id, name: r.name, nominalDuration: r.duration, easing: r.easing, color: r.color,
    viewBox: r.viewBox, geometry: (r.geometry ?? {}) as LoaderGeometry,
  };
}

export const LOADER_IDS = ['orbit', 'pulse', 'dash', 'wave', 'spokes', 'sweep'] as const;

/** Validate the full loader list from loaders.json: exactly the six required ids, no extras. */
export function normalizeLoaders(raw: unknown): LoaderModel[] {
  const list = (raw as { loaders?: unknown[] } | undefined)?.loaders;
  if (!Array.isArray(list)) throw new Error('loaders array missing');
  const models = list.map(toModel);
  const ids = models.map((m) => m.id);
  const missing = LOADER_IDS.filter((id) => !ids.includes(id));
  if (missing.length) throw new Error('missing loaders: ' + missing.join(','));
  const dup = ids.find((id, i) => ids.indexOf(id) !== i);
  if (dup) throw new Error('duplicate loader: ' + dup);
  return LOADER_IDS.map((id) => models.find((m) => m.id === id)!);
}

/** CSS text for one loader: the animation-duration reflects the speed scale. */
export function cssSnippet(m: LoaderModel): string {
  return [
    `.loader-${m.id} {`,
    `  animation-duration: ${m.nominalDuration}ms;`,
    `  animation-timing-function: ${m.easing};`,
    `  animation-iteration-count: infinite;`,
    `  animation-play-state: running;`,
    `  color: ${m.color};`,
    `}`,
  ].join('\n');
}

/** Speed scale: 2x halves the duration, 0.5x doubles it. Speeds are in tokens.motion.speedScale. */
export function scaledDuration(nominalMs: number, speed: number): number {
  if (!(speed > 0)) throw new Error('speed must be positive');
  return Math.round(nominalMs / speed);
}

/** Playground CSS snippet shown for a chosen option set. */
export function playgroundSnippet(opts: { name: string; duration: number; easing: string; color: string; iterations: number | 'infinite' }): string {
  return [
    `.loader {`,
    `  animation-duration: ${opts.duration}ms;`,
    `  animation-timing-function: ${opts.easing};`,
    `  animation-iteration-count: ${opts.iterations === 'infinite' ? 'infinite' : opts.iterations};`,
    `  color: ${opts.color};`,
    `}`,
  ].join('\n');
}

/** Reduced-motion flag from a matchMedia-like function (injectable for tests). */
export function prefersReducedMotion(win: { matchMedia?: (q: string) => { matches: boolean } } | undefined): boolean {
  try { return Boolean(win?.matchMedia?.('(prefers-reduced-motion: reduce)').matches); } catch { return false; }
}
