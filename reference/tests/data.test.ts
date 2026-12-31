import { describe, it, expect } from 'vitest';
import {
  normalizeLoaders, toModel, scaledDuration, cssSnippet, playgroundSnippet, prefersReducedMotion, LOADER_IDS,
} from '../src/data';
import loadersRaw from '../../assets/loaders.json';

describe('normalizeLoaders', () => {
  it('returns exactly the six required loaders in canonical order', () => {
    const models = normalizeLoaders(loadersRaw);
    expect(models.map((m) => m.id)).toEqual([...LOADER_IDS]);
    expect(models).toHaveLength(6);
  });

  it('keeps the nominal durations from loaders.json', () => {
    const models = normalizeLoaders(loadersRaw);
    expect(models.map((m) => m.nominalDuration)).toEqual([1200, 900, 1500, 800, 1000, 2000]);
  });

  it('throws when a required loader is missing', () => {
    const broken = { loaders: (loadersRaw as any).loaders.filter((l: any) => l.id !== 'sweep') };
    expect(() => normalizeLoaders(broken)).toThrow(/missing loaders/);
  });

  it('throws on duplicate ids', () => {
    const broken = { loaders: [...(loadersRaw as any).loaders, (loadersRaw as any).loaders[0]] };
    expect(() => normalizeLoaders(broken)).toThrow(/duplicate loader/);
  });
});

describe('toModel validation', () => {
  it('rejects a non-hex colour', () => {
    expect(() => toModel({ id: 'x', name: 'X', duration: 1000, easing: 'linear', color: 'red', viewBox: '0 0 120 120' })).toThrow(/hex colour/);
  });
  it('rejects a zero duration', () => {
    expect(() => toModel({ id: 'x', name: 'X', duration: 0, easing: 'linear', color: '#ffffff', viewBox: '0 0 120 120' })).toThrow(/positive number/);
  });
  it('rejects a malformed viewBox', () => {
    expect(() => toModel({ id: 'x', name: 'X', duration: 1000, easing: 'linear', color: '#ffffff', viewBox: '120x120' })).toThrow(/viewBox/);
  });
});

describe('scaledDuration', () => {
  it('halves at 2x, doubles at 0.5x, keeps 1x', () => {
    expect(scaledDuration(1200, 2)).toBe(600);
    expect(scaledDuration(1200, 0.5)).toBe(2400);
    expect(scaledDuration(1200, 1)).toBe(1200);
    expect(scaledDuration(900, 2)).toBe(450);
    expect(scaledDuration(1500, 0.5)).toBe(3000);
  });
  it('throws on non-positive speed', () => {
    expect(() => scaledDuration(1200, 0)).toThrow(/positive/);
  });
});

describe('snippets', () => {
  it('cssSnippet uses the nominal duration and easing', () => {
    const m = normalizeLoaders(loadersRaw)[2];
    const s = cssSnippet(m);
    expect(s).toContain('animation-duration: 1500ms;');
    expect(s).toContain('animation-timing-function: cubic-bezier(0.4,0,0.2,1);');
  });
  it('playgroundSnippet reflects duration, easing, colour and iterations', () => {
    const s = playgroundSnippet({ name: 'Pulse', duration: 2000, easing: 'ease-in', color: '#123456', iterations: 3 });
    expect(s).toContain('animation-duration: 2000ms;');
    expect(s).toContain('animation-timing-function: ease-in;');
    expect(s).toContain('animation-iteration-count: 3;');
    expect(s).toContain('color: #123456;');
    const inf = playgroundSnippet({ name: 'Pulse', duration: 1200, easing: 'linear', color: '#ffffff', iterations: 'infinite' });
    expect(inf).toContain('animation-iteration-count: infinite;');
  });
});

describe('prefersReducedMotion', () => {
  it('true when matchMedia reports reduce, false otherwise, false when missing', () => {
    expect(prefersReducedMotion({ matchMedia: () => ({ matches: true }) })).toBe(true);
    expect(prefersReducedMotion({ matchMedia: () => ({ matches: false }) })).toBe(false);
    expect(prefersReducedMotion(undefined)).toBe(false);
  });
});
