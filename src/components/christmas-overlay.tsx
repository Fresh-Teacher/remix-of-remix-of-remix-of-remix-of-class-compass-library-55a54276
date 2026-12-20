import { useEffect, useRef, useState } from 'react';
import { isChristmasSeason } from '@/lib/christmas';

const bulbColors = ['#ff4d4d', '#ffd54a', '#42d392', '#4da3ff', '#e056fd'];

/** Self-contained decoration: no remote scripts, images or media requests. */
export function ChristmasOverlay() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(false);
  const [paused, setPaused] = useState(true);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotion = () => setPaused(motion.matches);
    const updateSeason = () => setActive(isChristmasSeason(new Date()));
    updateSeason();
    updateMotion();
    motion.addEventListener('change', updateMotion);
    const timer = window.setInterval(updateSeason, 60_000);
    return () => {
      window.clearInterval(timer);
      motion.removeEventListener('change', updateMotion);
    };
  }, []);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let width = 0;
    let height = 0;
    let frame = 0;
    let previous = 0;
    let elapsed = 0;
    let flakes: { x: number; y: number; size: number; speed: number; phase: number; crystal: boolean }[] = [];
    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      flakes = Array.from({ length: Math.min(90, Math.round(width / 15)) }, () => ({
        x: Math.random() * width, y: Math.random() * height,
        size: 1.5 + Math.random() * 3, speed: 14 + Math.random() * 24,
        phase: Math.random() * Math.PI * 2, crystal: Math.random() > 0.7,
      }));
      draw(0);
    };
    const draw = (delta: number) => {
      ctx.clearRect(0, 0, width, height);
      const wireY = (x: number) => 8 + Math.sin((x / 170) * Math.PI) ** 2 * 12;
      ctx.strokeStyle = '#284435';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let x = 0; x <= width; x += 2) {
        if (x === 0) ctx.moveTo(x, wireY(x));
        else ctx.lineTo(x, wireY(x));
      }
      ctx.stroke();
      for (let x = 18, i = 0; x < width; x += 34, i++) {
        const y = wireY(x);
        const color = bulbColors[i % bulbColors.length] ?? '#ffd54a';
        ctx.globalAlpha = paused ? 0.9 : 0.72 + Math.sin(elapsed * 1.4 + i) * 0.22;
        ctx.fillStyle = '#284435';
        ctx.fillRect(x - 2, y, 4, 5);
        ctx.shadowColor = color;
        ctx.shadowBlur = 12;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(x, y + 9, 3.5, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      ctx.globalAlpha = 1;
      // Paused/reduced-motion mode keeps only steady lights, not a frozen snow curtain.
      if (paused) return;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      for (const flake of flakes) {
        flake.y += flake.speed * delta;
        flake.x += Math.sin(elapsed * 0.6 + flake.phase) * 7 * delta;
        if (flake.y > height + 8) flake.y = -8;
        if (flake.x > width + 8) flake.x = -8;
        if (flake.x < -8) flake.x = width + 8;
        ctx.globalAlpha = flake.crystal ? 0.65 : 0.4;
        ctx.beginPath();
        if (flake.crystal) {
          for (let branch = 0; branch < 3; branch++) {
            const angle = (branch * Math.PI) / 3;
            const dx = Math.cos(angle) * flake.size;
            const dy = Math.sin(angle) * flake.size;
            ctx.moveTo(flake.x - dx, flake.y - dy);
            ctx.lineTo(flake.x + dx, flake.y + dy);
          }
          ctx.stroke();
        } else {
          ctx.arc(flake.x, flake.y, flake.size / 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    };
    const tick = (time: number) => {
      if (time - previous >= 1000 / 30) {
        const delta = previous ? Math.min((time - previous) / 1000, 0.08) : 0;
        previous = time;
        elapsed += delta;
        draw(delta);
      }
      frame = window.requestAnimationFrame(tick);
    };
    const syncVisibility = () => {
      window.cancelAnimationFrame(frame);
      previous = 0;
      if (!document.hidden && !paused) frame = window.requestAnimationFrame(tick);
      else draw(0);
    };
    resize();
    syncVisibility();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', syncVisibility);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', syncVisibility);
    };
  }, [active, paused]);

  if (!active) return null;
  return <>
    <canvas ref={canvasRef} className="christmas-canvas" data-testid="christmas-decoration" aria-hidden="true" />
    <button type="button" className="christmas-toggle" onClick={() => setPaused(value => !value)}
      aria-label={paused ? 'Play Christmas animation' : 'Pause Christmas animation'}
      title={paused ? 'Play Christmas animation' : 'Pause Christmas animation'}>
      <span aria-hidden="true">{paused ? '❄' : '⏸'}</span>
      <span>{paused ? 'Snow on' : 'Pause snow'}</span>
    </button>
  </>;
}