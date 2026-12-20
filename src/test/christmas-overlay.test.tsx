import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChristmasOverlay } from '@/components/christmas-overlay';

afterEach(() => { cleanup(); document.querySelector('.wooden-top-bar')?.remove(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe('Christmas decoration motion', () => {
  function setup(reduced: boolean) {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 20));
    vi.spyOn(window, 'matchMedia').mockReturnValue({
      matches: reduced, media: '(prefers-reduced-motion: reduce)', onchange: null,
      addListener: vi.fn(), removeListener: vi.fn(), addEventListener: vi.fn(),
      removeEventListener: vi.fn(), dispatchEvent: vi.fn(),
    });
    const context = { setTransform: vi.fn(), clearRect: vi.fn(), beginPath: vi.fn(),
      moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn(), fillRect: vi.fn(),
      ellipse: vi.fn(), fill: vi.fn(), arc: vi.fn(), save: vi.fn(),
      restore: vi.fn(), rect: vi.fn(), clip: vi.fn() };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D);
    const animation = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1);
    const bar = document.createElement('header');
    bar.className = 'wooden-top-bar';
    vi.spyOn(bar, 'getBoundingClientRect').mockReturnValue({ left: 0, right: 360, top: 0, bottom: 80, width: 360, height: 80, x: 0, y: 0, toJSON: () => ({}) });
    document.body.append(bar);
    render(<ChristmasOverlay />);
    return { context, animation };
  }
  it('animates snow without needing a visitor control', () => {
    const { context, animation } = setup(false);
    expect(animation).toHaveBeenCalled();
    expect(context.arc).toHaveBeenCalled();
  });
  it('keeps steady lights and no snowfall for reduced motion', () => {
    const { context, animation } = setup(true);
    expect(context.fillRect).toHaveBeenCalled();
    expect(context.arc).not.toHaveBeenCalled();
    expect(animation).not.toHaveBeenCalled();
  });
});
