'use client';
import { forwardRef, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, type CSSProperties } from 'react';
import { createHeyLaneAnimation, getLogoSvg, type AnimationOptions, type HeyLaneController } from '../index';

export interface HeyLaneLogoProps extends Omit<AnimationOptions, 'idPrefix'> {
  className?: string;
  style?: CSSProperties;
}
export interface HeyLaneLogoHandle {
  replay(): void; play(): void; pause(): void; seek(progress: number): void;
  finish(): void; setPlaybackRate(rate: number): void;
}
const useClientLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** SSR renders the approved static artwork. Client mount adds the animation. */
export const HeyLaneLogo = forwardRef<HeyLaneLogoHandle, HeyLaneLogoProps>(function HeyLaneLogo({
  variant = 'horizontal', theme = 'brand', duration = 1.2, autoplay = true,
  reducedMotion = 'system', onComplete, onUpdate, className, style,
}, ref) {
  const host = useRef<HTMLDivElement>(null);
  const animation = useRef<HeyLaneController | null>(null);
  const callbacks = useRef({ onComplete, onUpdate });
  callbacks.current = { onComplete, onUpdate };
  const idPrefix = `hl-react-${useId().replace(/[^a-zA-Z0-9_-]/g, '-')}`;
  useImperativeHandle(ref, () => ({
    replay: () => animation.current?.replay(), play: () => animation.current?.play(),
    pause: () => animation.current?.pause(), seek: p => animation.current?.seek(p),
    finish: () => animation.current?.finish(), setPlaybackRate: r => animation.current?.setPlaybackRate(r),
  }), []);
  useClientLayoutEffect(() => {
    if (!host.current) return;
    const instance = createHeyLaneAnimation(host.current, {
      variant, theme, duration, autoplay, reducedMotion, idPrefix,
      onComplete: () => callbacks.current.onComplete?.(),
      onUpdate: p => callbacks.current.onUpdate?.(p),
    });
    animation.current = instance;
    return () => { instance.destroy(); animation.current = null; };
  }, [variant, theme, duration, autoplay, reducedMotion, idPrefix]);
  return <div ref={host} className={className} style={{ width: '100%', ...style }}
    dangerouslySetInnerHTML={{ __html: getLogoSvg({ variant, theme, idPrefix }) }} />;
});
