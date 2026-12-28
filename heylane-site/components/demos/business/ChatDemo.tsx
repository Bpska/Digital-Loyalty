'use client';

import { SendHorizontal } from 'lucide-react';
import { Avatar, type AvatarTone } from '@/components/ui/Avatar';
import { Icon } from '@/components/ui/Icon';
import { Tag } from '@/components/ui/Tag';
import { businessHome } from '@/content/copy/business-home';
import { cn } from '@/lib/cn';
import { Stage, type StageBuild } from '../Stage';
import { enter, moveTo, placeAt, press, typeText } from '../choreo';
import { Bar, Bubble, Chip, Cursor, Thread, Window } from '../parts';

const { chat } = businessHome;

/**
 * HeyLane Chat as the business sees it on Lane Pro (docs/08 → Business homepage, 7), as a
 * stageshow loop. The customer's visit count and member badge sit in the conversation header.
 *
 * Story (≈15s): Ananya asks for a table → the pointer clicks the reply field and types →
 * Send → the reply lands → she asks about her pass → the business types and sends the answer.
 * Hold, then the thread dims and rewrites from her first message. Poster: the full conversation.
 */
export function ChatDemo({ className }: { className?: string }) {
  const active = chat.threads[0];
  const replies = chat.messages.filter((m) => m.from === 'business').map((m) => m.text);

  const build: StageBuild = ({ tl, q, at }) => {
    const cursor = q('[data-cursor]')[0] ?? null;
    const msgs = q('[data-msg]');
    const typed = q('[data-typed]')[0] ?? null;
    const ph = q('[data-placeholder]');
    const field = at('[data-target="field"]');
    const send = at('[data-target="send"]');
    const offField = { x: -field.w / 2 + 120, y: 2 };

    tl.set(msgs.slice(1), { autoAlpha: 0, y: 0 }, 0).set(ph, { autoAlpha: 1 }, 0);
    if (typed) tl.call(() => void (typed.textContent = ''), undefined, 0);
    placeAt(tl, cursor, send, 0, { x: 4, y: 4 });

    let t = 0.3;
    const reply = (k: number, msgIndex: number) => {
      moveTo(tl, cursor, field, t, 0.7, offField);
      press(tl, cursor, t + 0.75);
      tl.set(ph, { autoAlpha: 0 }, t + 0.85);
      typeText(tl, typed, replies[k] ?? '', t + 0.85, 18);
      const typedEnd = t + 0.85 + (replies[k] ?? '').length / 18;
      moveTo(tl, cursor, send, typedEnd + 0.1, 0.55, { x: 4, y: 4 });
      press(tl, cursor, typedEnd + 0.65);
      if (typed) tl.call(() => void (typed.textContent = ''), undefined, typedEnd + 0.72);
      tl.set(ph, { autoAlpha: 1 }, typedEnd + 0.72);
      enter(tl, msgs[msgIndex] ?? null, typedEnd + 0.72, 10, 0.5);
      t = typedEnd + 0.72;
    };
    reply(0, 1);
    enter(tl, msgs[2] ?? null, t + 0.9, 10, 0.5);
    t += 1.5;
    reply(1, 3);
    tl.addLabel('poster', t + 0.6);
    // Hold, then the thread dims and rewrites from her first message
    tl.to(msgs.slice(1), { autoAlpha: 0, duration: 0.4, ease: 'power2.inOut' }, t + 3.6).to({}, { duration: 0.6 }, t + 4);
  };

  return (
    <Stage
      width={720}
      height={470}
      compact={{ width: 358, height: 612, below: 560 }}
      label={chat.label}
      build={build}
      className={className}
      controlsClassName="left-3 bottom-3 max-[559px]:left-auto max-[559px]:right-0 max-[559px]:bottom-0"
    >
      {(compact) => (
        <>
          <Window
            title={chat.window}
            aside={<Tag tone="line">{chat.illustrative}</Tag>}
            className={cn('absolute inset-x-0 top-0', compact ? 'bottom-12' : 'bottom-0')}
            bodyClassName={cn('grid', !compact && 'grid-cols-[220px_1fr]')}
          >
            {!compact && (
              <ul className="grid content-start gap-1.5 border-r border-line bg-[#FAFAF7] p-3">
                {chat.threads.map((t, i) => (
                  <li key={t.initials} className={cn('grid grid-cols-[32px_1fr] items-center gap-2.5 rounded-[14px] p-2.5 text-[13px]', i === 0 && 'bg-card shadow-[0_1px_3px_rgb(13_23_20/0.08)]')}>
                    <Avatar initials={t.initials} tone={t.tone as AvatarTone} className="size-8 text-[12px]" />
                    <span className="min-w-0">
                      <b className="block font-semibold">{t.name}</b>
                      <small className="block truncate text-[12px] text-ink-3">{t.preview}</small>
                    </span>
                  </li>
                ))}
                {/* Older threads: filler, kept at the edge */}
                {[0, 1].map((k) => (
                  <li key={`f${k}`} className="grid grid-cols-[32px_1fr] items-center gap-2.5 p-2.5">
                    <i className="block size-8 rounded-full bg-[#E8EBE6]" />
                    <span className="grid gap-1.5">
                      <Bar w={k ? '48%' : '62%'} />
                      <Bar w={k ? '70%' : '80%'} className="h-2" />
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex min-w-0 flex-col">
              <div className="flex items-center gap-3 border-b border-line px-4 py-3">
                <Avatar initials={active.initials} tone={active.tone as AvatarTone} className="size-10 text-[13px]" />
                <div className="min-w-0">
                  <b className="block font-display text-[17px] leading-tight font-semibold tracking-[-0.01em]">{active.name}</b>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    <Chip>
                      {chat.visitCount} {chat.visitsWord}
                    </Chip>
                    <Chip tone="night">{chat.member}</Chip>
                  </div>
                </div>
                <span className="ml-auto shrink-0 self-start rounded-pill px-2.5 py-1 text-[12px] font-semibold text-gold-deep shadow-[inset_0_0_0_1px_var(--color-gold)]">{chat.proTag}</span>
              </div>
              <Thread className="flex-1 p-4">
                {chat.messages.map((m, i) => (
                  <Bubble key={i} from={m.from === 'customer' ? 'them' : 'me'} data-msg>
                    {m.text}
                  </Bubble>
                ))}
              </Thread>
              <div className="mx-3 mb-3 flex h-[50px] items-center gap-2 rounded-[14px] bg-paper pr-1.5 pl-4 text-[14px]">
                <span data-target="field" className="relative h-full min-w-0 flex-1">
                  <span data-placeholder className="absolute inset-0 flex items-center text-ink-3">
                    {chat.reply}
                  </span>
                  <span data-typed className="absolute inset-0 flex items-center truncate text-ink" />
                </span>
                <span data-target="send" className="flex h-[38px] items-center gap-1.5 rounded-[10px] bg-ink px-3.5 font-semibold text-white">
                  <Icon icon={SendHorizontal} size={18} className="size-4" />
                  {chat.send}
                </span>
              </div>
            </div>
          </Window>
          <Cursor />
        </>
      )}
    </Stage>
  );
}
