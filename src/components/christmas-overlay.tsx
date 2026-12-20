import { useEffect, useRef, useState } from 'react';
import { isChristmasSeason } from '@/lib/christmas';

const bulbColors = ['#ff4d4d', '#ffd54a', '#42d392', '#4da3ff', '#e056fd'];

/** Self-contained decoration: no remote scripts, images or media requests. */
export function ChristmasOverlay() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotion = () => setReducedMotion(motion.matches);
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
      // Measure the real plank so the lights follow every section and viewport.
      const barElement = Array.from(document.querySelectorAll<HTMLElement>('.wooden-top-bar'))
        .find(element => {
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.bottom > 0 && rect.top < height;
        });
      if (barElement) {
        const bar = barElement.getBoundingClientRect();
        const sloganElement = barElement.querySelector<HTMLElement>('.library-brand-caption, .ff-brand-slogan');
        const sloganRange = document.createRange();
        if (sloganElement) sloganRange.selectNodeContents(sloganElement);
        // Measure lettering, not the wide rotated brand container.
        const slogan = sloganElement ? sloganRange.getBoundingClientRect() : undefined;
        // Leave room for the shallow drape and the bulbs below the lettering.
        const baseline = slogan && slogan.height > 0 ? slogan.bottom + 3 : bar.bottom - 20;
        const lightScale = Math.max(0, Math.min(1, (bar.bottom - baseline - 1) / 18.5));
        const start = bar.left;
        const end = bar.right;
        const wireY = (x: number) => baseline + Math.sin(((x - start) / 150) * Math.PI) ** 2 * 4 * lightScale;
        // Keep the decoration and its glow on the wood, clear of page content.
        ctx.save();
        ctx.beginPath();
        ctx.rect(bar.left, bar.top, bar.width, bar.height);
        ctx.clip();
        ctx.strokeStyle = '#284435';
        ctx.lineWidth = 1.5;
        ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
        ctx.shadowBlur = 3;
        ctx.shadowOffsetY = 2;
        ctx.beginPath();
        for (let x = start; x <= end; x += 2) {
          if (x === start) ctx.moveTo(x, wireY(x));
          else ctx.lineTo(x, wireY(x));
        }
        ctx.stroke();
        // Tiny retaining loops fasten the string to the plank.
        for (let x = start; x < end; x += 150) {
          ctx.beginPath();
          ctx.ellipse(x, baseline, 3, 2, 0, Math.PI, Math.PI * 2);
          ctx.stroke();
        }
        ctx.shadowOffsetY = 0;
        ctx.shadowBlur = 0;
        for (let x = start + 18, i = 0; x < end; x += 34, i++) {
          const y = wireY(x);
          const color = bulbColors[i % bulbColors.length] ?? '#ffd54a';
          ctx.globalAlpha = reducedMotion ? 0.9 : 0.72 + Math.sin(elapsed * 1.4 + i) * 0.22;
          ctx.fillStyle = '#284435';
          ctx.fillRect(x - 2, y, 4, 5 * lightScale);
          ctx.shadowColor = color;
          ctx.shadowBlur = 12;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.ellipse(x, y + 9 * lightScale, 3.5 * lightScale, 5.5 * lightScale, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      // Reduced motion keeps only steady lights, not a frozen snow curtain.
      if (reducedMotion) return;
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
      if (!document.hidden && !reducedMotion) frame = window.requestAnimationFrame(tick);
      else draw(0);
    };
    resize();
    syncVisibility();
    const redraw = () => draw(0);
    const observer = new MutationObserver(redraw);
    observer.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('scroll', redraw, { passive: true, capture: true });
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', syncVisibility);
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', redraw, true);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', syncVisibility);
    };
  }, [active, reducedMotion]);

  if (!active) return null;
  return <canvas ref={canvasRef} className="christmas-canvas" data-testid="christmas-decoration" aria-hidden="true" />;
}
