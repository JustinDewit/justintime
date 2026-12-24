import { useEffect, useRef } from 'react';
import type { Mood } from '../domain/types';
import { MOODS, type RGB } from './moods';

/**
 * Isolated procedural background engine (Canvas 2D).
 *  - Atmospheric horizon gradient + banded synth sun
 *  - Perspective synth-grid scrolling toward the viewer
 *  - Drifting telemetry particles
 * Colours lerp between workout moods; brightness follows local time of day.
 * `frozen` renders a single static frame (battery saver / reduced motion).
 * Scanlines + grain live in CSS (.bg-overlay) — zero per-frame cost.
 */

interface Props {
  mood: Mood;
  frozen: boolean;
}

interface Particle {
  x: number;
  y: number;
  vy: number;
  r: number;
  phase: number;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mix = (a: RGB, b: RGB, t: number): RGB => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const rgba = (c: RGB, a: number) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

type Pal = { skyTop: RGB; skyMid: RGB; horizon: RGB; sun: RGB; grid: RGB; particle: RGB };
const KEYS: (keyof Pal)[] = ['skyTop', 'skyMid', 'horizon', 'sun', 'grid', 'particle'];

function pick(m: Mood): Pal {
  const p = MOODS[m];
  return { skyTop: p.skyTop, skyMid: p.skyMid, horizon: p.horizon, sun: p.sun, grid: p.grid, particle: p.particle };
}

/** 0 = deep night, 1 = full day. Smooth curve peaking ~13:00. */
function daylight(d = new Date()): number {
  const h = d.getHours() + d.getMinutes() / 60;
  return Math.max(0, Math.sin(((h - 6) / 15) * Math.PI));
}

export function DynamicBackground({ mood, frozen }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const target = useRef<Pal>(pick(mood));
  const current = useRef<Pal>(pick(mood));
  const frozenRef = useRef(frozen);
  const redraw = useRef<() => void>(() => {});

  useEffect(() => {
    target.current = pick(mood);
    if (frozenRef.current) {
      current.current = pick(mood);
      redraw.current();
    }
  }, [mood]);

  useEffect(() => {
    frozenRef.current = frozen;
    redraw.current();
  }, [frozen]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let raf = 0;
    let last = performance.now();
    let scroll = 0;
    let particles: Particle[] = [];
    let light = daylight();

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(46, (w * h) / 14000));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h * 0.62,
        vy: 4 + Math.random() * 10,
        r: Math.random() < 0.15 ? 1.6 : 0.9,
        phase: Math.random() * Math.PI * 2,
      }));
      draw(0, performance.now());
    };

    const draw = (dt: number, now: number) => {
      const p = current.current;
      const horizonY = h * 0.6;
      const dim = 0.72 + light * 0.28;

      // Sky
      const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
      sky.addColorStop(0, rgba(p.skyTop, 1));
      sky.addColorStop(0.55, rgba(mix(p.skyTop, p.skyMid, dim), 1));
      sky.addColorStop(1, rgba(mix(p.skyMid, p.horizon, 0.55 * dim), 1));
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, horizonY + 1);

      // Sun (sits lower at night)
      const sunR = Math.min(w, h) * 0.26;
      const sunY = horizonY - sunR * (0.25 + light * 0.45);
      const cx = w * 0.5;
      const glow = ctx.createRadialGradient(cx, sunY, sunR * 0.2, cx, sunY, sunR * 2.4);
      glow.addColorStop(0, rgba(p.sun, 0.32 * dim));
      glow.addColorStop(1, rgba(p.sun, 0));
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, horizonY);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, horizonY);
      ctx.clip();
      const sunG = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
      sunG.addColorStop(0, rgba(p.sun, 0.95));
      sunG.addColorStop(1, rgba(p.horizon, 0.85));
      ctx.fillStyle = sunG;
      ctx.beginPath();
      ctx.arc(cx, sunY, sunR, 0, Math.PI * 2);
      ctx.fill();
      // Synth bands cut through the lower half of the sun
      ctx.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 7; i++) {
        const t = i / 7;
        const y = sunY + sunR * (0.05 + t * 0.95);
        ctx.fillRect(cx - sunR, y, sunR * 2, 1.5 + t * 6);
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.restore();

      // Ground
      const ground = ctx.createLinearGradient(0, horizonY, 0, h);
      ground.addColorStop(0, rgba(mix(p.skyMid, p.horizon, 0.25), 1));
      ground.addColorStop(0.25, rgba(p.skyTop, 1));
      ground.addColorStop(1, rgba([2, 2, 6], 1));
      ctx.fillStyle = ground;
      ctx.fillRect(0, horizonY, w, h - horizonY);

      // Horizon haze line
      const haze = ctx.createLinearGradient(0, horizonY - 30, 0, horizonY + 30);
      haze.addColorStop(0, rgba(p.horizon, 0));
      haze.addColorStop(0.5, rgba(p.horizon, 0.55 * dim));
      haze.addColorStop(1, rgba(p.horizon, 0));
      ctx.fillStyle = haze;
      ctx.fillRect(0, horizonY - 30, w, 60);

      // Perspective grid
      scroll = (scroll + dt * 0.00025) % 1;
      ctx.lineWidth = 1;
      const rows = 14;
      for (let i = 0; i < rows; i++) {
        const z = (i + scroll) / rows; // 0 near horizon → 1 viewer
        const y = horizonY + (h - horizonY) * z * z;
        ctx.strokeStyle = rgba(p.grid, 0.05 + z * 0.32);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      const cols = 18;
      const colG = ctx.createLinearGradient(0, horizonY, 0, h);
      colG.addColorStop(0, rgba(p.grid, 0));
      colG.addColorStop(1, rgba(p.grid, 0.34));
      ctx.strokeStyle = colG;
      ctx.beginPath();
      for (let i = -cols; i <= cols; i++) {
        ctx.moveTo(cx + (i / cols) * w * 0.08, horizonY);
        ctx.lineTo(cx + (i / cols) * w * 2.2, h);
      }
      ctx.stroke();

      // Telemetry particles
      for (const pt of particles) {
        if (dt) {
          pt.y -= (pt.vy * dt) / 1000;
          if (pt.y < -4) {
            pt.y = horizonY;
            pt.x = Math.random() * w;
          }
        }
        const tw = 0.35 + 0.35 * Math.sin(now / 900 + pt.phase);
        ctx.fillStyle = rgba(p.particle, tw * (pt.y / horizonY) * 0.9 + 0.05);
        ctx.fillRect(pt.x, pt.y, pt.r, pt.r * 2.4);
      }
    };

    const step = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      const c = current.current;
      const t = target.current;
      const k = Math.min(1, dt / 900);
      for (const key of KEYS) c[key] = mix(c[key], t[key], k);
      draw(dt, now);
      raf = requestAnimationFrame(step);
    };

    const start = () => {
      cancelAnimationFrame(raf);
      light = daylight();
      if (frozenRef.current || document.hidden) {
        current.current = { ...target.current };
        draw(0, performance.now());
        return;
      }
      last = performance.now();
      raf = requestAnimationFrame(step);
    };
    redraw.current = start;

    const lightTimer = window.setInterval(() => (light = daylight()), 60_000);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', start);
    resize();
    start();
    return () => {
      cancelAnimationFrame(raf);
      clearInterval(lightTimer);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', start);
    };
  }, []);

  return (
    <>
      <canvas ref={ref} className="bg-canvas" aria-hidden="true" />
      <div className="bg-overlay" aria-hidden="true" />
    </>
  );
}
