import { useEffect, useRef } from 'react';
import { useGameStore } from './store';

export function useTouchControls() {
  const isPlaying = useGameStore((s) => s.isPlaying);
  const isGameOver = useGameStore((s) => s.isGameOver);
  const isPaused = useGameStore((s) => s.isPaused);
  const touchStart = useRef<{ x: number; y: number; handled: boolean } | null>(null);

  useEffect(() => {
    if (!isPlaying || isGameOver || isPaused) return;

    const triggerKey = (key: string) => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key }));
    };

    const handleTouchStart = (e: TouchEvent) => {
      // Ignore taps on buttons/interactive HUD controls
      const target = e.target as HTMLElement | null;
      if (target && target.closest('button, a')) return;
      const t = e.touches[0];
      if (!t) return;
      touchStart.current = { x: t.clientX, y: t.clientY, handled: false };
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!touchStart.current || touchStart.current.handled) return;
      const t = e.touches[0];
      if (!t) return;
      const dx = t.clientX - touchStart.current.x;
      const dy = t.clientY - touchStart.current.y;
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);

      if (Math.max(absDx, absDy) > 26) {
        touchStart.current.handled = true;
        if (absDx > absDy) {
          triggerKey(dx > 0 ? 'ArrowRight' : 'ArrowLeft');
        } else {
          triggerKey(dy > 0 ? 'ArrowDown' : 'ArrowUp');
        }
      }
    };

    const handleTouchEnd = () => {
      touchStart.current = null;
    };

    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isPlaying, isGameOver, isPaused]);
}
