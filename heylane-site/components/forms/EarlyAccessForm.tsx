'use client';

import { useId, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { customerHome } from '@/content/copy/customer-home';
import { earlyAccessEndpoint } from '@/lib/site';
import { cn } from '@/lib/cn';

const { early } = customerHome;
type Status = 'idle' | 'sending' | 'sent' | 'notSent' | 'failed' | 'invalid';

/**
 * Early-access email capture. Posts JSON to NEXT_PUBLIC_EARLY_ACCESS_ENDPOINT.
 * With no endpoint configured it says plainly that nothing was sent (01-PRODUCT.md, 07-KNOWN-ISSUES.md).
 * TODO(owner): the "Get early access" hook needs approval before launch (01-PRODUCT.md).
 */
export function EarlyAccessForm({ className }: { className?: string }) {
  const id = useId();
  const [status, setStatus] = useState<Status>('idle');

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const email = String(new FormData(form).get('email') ?? '').trim();
    if (!form.checkValidity() || !email) {
      setStatus('invalid');
      form.querySelector<HTMLElement>('input[name="email"]')?.focus();
      return;
    }
    if (!earlyAccessEndpoint) {
      setStatus('notSent');
      return;
    }
    setStatus('sending');
    try {
      const res = await fetch(earlyAccessEndpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, source: 'heylane.in' }),
      });
      setStatus(res.ok ? 'sent' : 'failed');
      if (res.ok) form.reset();
    } catch {
      setStatus('failed');
    }
  }

  const message = status === 'idle' || status === 'sending' ? '' : early[status];

  return (
    <div className={className}>
      <form noValidate onSubmit={onSubmit} className="mx-auto flex max-w-[560px] flex-col gap-2.5 sm:flex-row">
        <label htmlFor={`${id}-email`} className="sr-only">
          {early.emailLabel}
        </label>
        <input
          id={`${id}-email`}
          name="email"
          type="email"
          required
          autoComplete="email"
          inputMode="email"
          placeholder={early.placeholder}
          aria-invalid={status === 'invalid' || undefined}
          aria-describedby={`${id}-msg`}
          className={cn(
            'min-h-14 w-full flex-1 rounded-pill border bg-paper px-[22px] text-base text-ink placeholder:text-ink-3',
            'focus-visible:border-emerald',
            status === 'invalid' ? 'border-sos' : 'border-line',
          )}
        />
        <Button type="submit" variant="emerald" disabled={status === 'sending'}>
          {early.cta}
        </Button>
      </form>
      <p id={`${id}-msg`} role={status === 'invalid' || status === 'failed' ? 'alert' : 'status'} className={cn('mt-3.5 min-h-[22px] text-sm', status === 'invalid' || status === 'failed' ? 'text-sos' : 'text-ink-2')}>
        {message}
      </p>
    </div>
  );
}
