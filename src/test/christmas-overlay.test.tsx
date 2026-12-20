import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChristmasOverlay } from '@/components/christmas-overlay';

afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe('Christmas motion controls', () => {
  function setup(reduced: boolean) {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 20));
    vi.spyOn(window, 'matchMedia').mockReturnValue({
      matches: reduced, media: '(prefers-reduced-motion: reduce)', onchange: null,
      addListener: vi.fn(), removeListener: vi.fn(), addEventListener: vi.fn(),
      removeEventListener: vi.fn(), dispatchEvent: vi.fn(),
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    render(<ChristmasOverlay />);
  }
  it('lets visitors pause and restart the celebration', () => {
    setup(false);
    fireEvent.click(screen.getByRole('button', { name: 'Pause Christmas animation' }));
    fireEvent.click(screen.getByRole('button', { name: 'Play Christmas animation' }));
    expect(screen.getByRole('button', { name: 'Pause Christmas animation' })).toBeVisible();
  });
  it('starts paused for visitors who prefer reduced motion', () => {
    setup(true);
    expect(screen.getByRole('button', { name: 'Play Christmas animation' })).toBeVisible();
  });
});