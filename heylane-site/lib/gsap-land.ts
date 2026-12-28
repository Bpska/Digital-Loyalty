'use client';

// The only custom ease: the pin drop (04-MOTION.md - Easing vocabulary). Import this for its side effect
// in any module that tweens with `ease: 'land'`; CustomEase then ships only on those pages.
import { gsap } from '@/lib/gsap';
import { CustomEase } from 'gsap/CustomEase';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(CustomEase);
  CustomEase.create('land', 'M0,0 C0.25,0 0.35,1.12 0.6,1.04 0.8,0.98 0.9,1 1,1');
}
