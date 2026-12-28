'use client';

// MotionPathPlugin, registered only where a vehicle follows a route (Rides). Import for its side effect.
import { gsap } from '@/lib/gsap';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';

if (typeof window !== 'undefined') gsap.registerPlugin(MotionPathPlugin);
