'use client';

import { Check, ChevronLeft, Navigation, PhoneCall, Shield, Users } from 'lucide-react';
import { Phone, StatusBar } from '@/components/phone/Phone';
import { Icon } from '@/components/ui/Icon';
import { Tag } from '@/components/ui/Tag';
import { ease } from '@/lib/gsap';
import { Stage, type StageBuild } from '../Stage';
import { enter, moveTo, placeAt, tap } from '../choreo';
import { Touch } from '../parts';

/**
 * Ride safety demo (planned): active ride → open safety tools sheet → share trip.
 * All tools labelled planned/demo; never accesses real device permissions.
 */
export function SafetyPhoneDemo({ className }: { className?: string }) {
  const build: StageBuild = ({ tl, q, at }) => {
    const touch = q('[data-touch]')[0] ?? null;
    const sheet = q('[data-c="sheet"]')[0] ?? null;
    const toast = q('[data-c="toast"]')[0] ?? null;
    const safetyBtn = at('[data-target="safety-btn"]');
    const shareBtn = at('[data-target="share-btn"]');

    tl.set(sheet, { y: 320, autoAlpha: 0 }, 0).set(toast, { y: 20, autoAlpha: 0 }, 0);
    placeAt(tl, touch, safetyBtn, 0);

    tap(tl, touch, 0.6);
    tl.to(sheet, { y: 0, autoAlpha: 1, duration: 0.5, ease: ease.entrance }, 0.8);

    moveTo(tl, touch, shareBtn, 1.4, 0.4);
    tap(tl, touch, 2.0);

    enter(tl, toast, 2.3, 10);
    tl.addLabel('poster', 3.0);

    tl.to(toast, { autoAlpha: 0, y: -10, duration: 0.3, ease: ease.tab }, 6.5);
    tl.to(sheet, { y: 320, autoAlpha: 0, duration: 0.4, ease: ease.tab }, 6.8);
    moveTo(tl, touch, safetyBtn, 7.3, 0.01);
  };

  return (
    <Stage
      width={390}
      height={640}
      compact={{ width: 358, height: 600, below: 560 }}
      label="Ride safety tools demo, coming soon"
      build={build}
      className={className}
      controlsClassName="right-0 bottom-0"
    >
      <Phone label="Ride safety tools demo, coming soon" className="absolute inset-0">
        <StatusBar time="18:42" />

        {/* Ride header */}
        <div className="absolute inset-x-0 top-[54px] flex items-center justify-between border-b border-[#EEF0EC] px-4 pt-1 pb-3">
          <div className="flex items-center gap-2">
            <Icon icon={ChevronLeft} size={20} />
            <b className="text-[17px] leading-tight font-semibold">HeyLane Ride</b>
          </div>
          <Tag tone="line">Coming soon</Tag>
        </div>

        {/* Ride status & route card */}
        <div className="absolute inset-x-4 top-[168px] flex flex-col gap-3">
          <div className="rounded-[20px] bg-card p-4 shadow-[0_0_0_1px_var(--color-line)]">
            <div className="flex items-center justify-between">
              <div>
                <small className="block text-[12px] font-semibold text-emerald-deep uppercase tracking-wider">Ride in progress</small>
                <b className="mt-0.5 block text-[18px] font-semibold">To Patia, Bhubaneswar</b>
              </div>
              <span className="rounded-full bg-mint px-2.5 py-1 text-[12px] font-semibold text-emerald-deep">ETA 8 min</span>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
              <div className="flex items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-full bg-paper text-ink">
                  <Icon icon={Navigation} size={18} />
                </span>
                <div>
                  <b className="block text-[14px] font-semibold">Auto · Sample plate</b>
                  <small className="block text-[12px] text-ink-3">Sample ride</small>
                </div>
              </div>
              <span className="text-[14px] font-semibold text-ink">₹85</span>
            </div>
          </div>

          {/* Quick action bar */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              tabIndex={-1}
              data-target="safety-btn"
              className="flex flex-1 items-center justify-center gap-2 rounded-[16px] bg-paper px-4 py-3 text-[14px] font-semibold text-ink shadow-[0_0_0_1px_var(--color-line)]"
            >
              <Icon icon={Shield} size={18} className="text-emerald-deep" />
              Safety tools
            </button>
            <div className="flex items-center gap-1.5 rounded-[16px] bg-paper px-4 py-3 text-[14px] font-semibold text-ink-2 shadow-[0_0_0_1px_var(--color-line)]">
              <Icon icon={PhoneCall} size={18} />
              Call driver
            </div>
          </div>
        </div>

        {/* Bottom Safety Sheet (slides up) */}
        <div
          data-c="sheet"
          className="absolute inset-x-0 bottom-0 rounded-t-[28px] bg-card p-5 shadow-[0_-8px_30px_rgba(0,0,0,0.12)] ring-1 ring-ink/5"
        >
          <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[#E1E4DF]" />
          <div className="flex items-center justify-between pb-3">
            <div>
              <b className="block text-[17px] font-semibold">Ride safety tools</b>
              <small className="block text-[12px] text-ink-3">Coming soon · Illustrative preview</small>
            </div>
            <Tag tone="line">Coming soon</Tag>
          </div>

          <div className="mt-2 space-y-2.5">
            <div className="flex items-center justify-between rounded-[16px] bg-paper p-3">
              <div className="flex items-center gap-3">
                <span className="flex size-8 items-center justify-center rounded-full bg-mint text-emerald-deep">
                  <Icon icon={Users} size={18} />
                </span>
                <div>
                  <b className="block text-[13px] font-semibold">Share trip</b>
                  <small className="block text-[12px] text-ink-3">Send live route to trusted contacts</small>
                </div>
              </div>
              <button
                type="button"
                tabIndex={-1}
                data-target="share-btn"
                className="rounded-pill bg-emerald px-3 py-1.5 text-[12px] font-semibold text-white shadow-sm"
              >
                Share
              </button>
            </div>

            <div className="flex items-center justify-between rounded-[16px] bg-paper p-3">
              <div className="flex items-center gap-3">
                <span className="flex size-8 items-center justify-center rounded-full bg-red-50 text-red-600">
                  <Icon icon={Shield} size={18} />
                </span>
                <div>
                  <b className="block text-[13px] font-semibold">Emergency SOS</b>
                  <small className="block text-[12px] text-ink-3">Alert your trusted contacts</small>
                </div>
              </div>
              <span className="rounded-pill bg-[#EEF0EC] px-3 py-1.5 text-[12px] font-medium text-ink-3">Shortcut</span>
            </div>
          </div>

          <p className="mt-4 text-center text-[12px] text-ink-3">
            Demo preview. No location or contacts are accessed on this website.
          </p>
        </div>

        {/* Success toast */}
        <div
          data-c="toast"
          className="absolute inset-x-6 top-[112px] z-30 flex items-center gap-2.5 rounded-[16px] bg-night px-4 py-3 text-[13px] font-semibold text-white shadow-float"
        >
          <span className="flex size-5 items-center justify-center rounded-full bg-emerald text-white">
            <Icon icon={Check} size={18} className="size-3.5" />
          </span>
          <span>Trip shared with 1 contact · Illustrative</span>
        </div>

        <Touch />
      </Phone>
    </Stage>
  );
}
