'use client';

import Link from '@/components/ui/Link';
import { useEffect, useId, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import type { FormPageContent } from '@/content/pages/types';
import { fetchPublicPricing } from '@/lib/pricing-api';
import { demoEndpoint, earlyAccessEndpoint, siteHref, type Audience } from '@/lib/site';
import { cn } from '@/lib/cn';

type Status = 'idle' | 'sending' | 'sent' | 'notSent' | 'failed' | 'invalid';
type FormContent = FormPageContent['form'];

const field = 'min-h-14 w-full rounded-control-lg border bg-paper px-5 text-base text-ink placeholder:text-ink-3 focus-visible:border-emerald';

/**
 * The form on a FormPage, built from its content (fields, button, status messages). Posts JSON
 * to the page's configurable endpoint (lib/site.ts). With no endpoint it says plainly that nothing
 * was sent (01-PRODUCT.md, 07-KNOWN-ISSUES.md). Invalid fields get a red border and a message;
 * it never asks for payment details, passwords, location or contacts.
 */
export function ContentForm({ form, audience, className }: { form: FormContent; audience: Audience; className?: string }) {
  const id = useId();
  const [status, setStatus] = useState<Status>('idle');
  const [invalid, setInvalid] = useState<string[]>([]);
  const [livePlanOptions, setLivePlanOptions] = useState<Array<{ value: string; label: string }> | null>(null);
  const endpoint = form.endpoint === 'demo' ? demoEndpoint : earlyAccessEndpoint;

  useEffect(() => {
    if (!form.fields.some((f) => f.name === 'plan')) return;
    const ctrl = new AbortController();
    fetchPublicPricing('', ctrl.signal)
      .then((res) => {
        if (!res || res.plans.length === 0) return;
        setLivePlanOptions(
          res.plans.map((p) => ({
            value: p.id,
            label:
              p.priceValue === null
                ? `${p.name} — ${p.positioning}`
                : `${p.name} — ${p.price}/year`,
          })),
        );
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, [form.fields]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const el = e.currentTarget;
    const data = new FormData(el);
    const value = (name: string) => String(data.get(name) ?? '').trim();
    const bad = form.fields.filter((f) => f.required && !value(f.name)).map((f) => f.name);
    const badEmail = form.fields.filter((f) => f.type === 'email' && value(f.name) && !/^\S+@\S+\.\S+$/.test(value(f.name))).map((f) => f.name);
    const all = [...bad, ...badEmail];
    setInvalid(all);
    if (all.length) {
      setStatus('invalid');
      // Move focus to the first problem so keyboard and screen-reader users land on it
      el.querySelector<HTMLElement>(`[name="${all[0]}"]`)?.focus();
      return;
    }
    if (!endpoint) {
      setStatus('notSent');
      return;
    }
    setStatus('sending');
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...Object.fromEntries(data.entries()), source: form.source }),
      });
      setStatus(res.ok ? 'sent' : 'failed');
      if (res.ok) el.reset();
    } catch {
      setStatus('failed');
    }
  }

  const message = status === 'idle' || status === 'sending' ? '' : form.status[status];

  return (
    <form noValidate onSubmit={onSubmit} className={cn('grid gap-5', className)} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="font-display text-[26px] leading-tight font-semibold tracking-[-0.02em]">
        {form.title}
      </h2>
      {form.fields.map((f) => {
        const bad = invalid.includes(f.name);
        const common = {
          id: `${id}-${f.name}`,
          name: f.name,
          required: f.required,
          autoComplete: f.autoComplete,
          'aria-invalid': bad || undefined,
          'aria-describedby': bad ? `${id}-msg` : undefined,
          className: cn(field, bad ? 'border-sos' : 'border-line'),
        };
        return (
          <div key={f.name} className="grid gap-2">
            <label htmlFor={common.id} className="text-[15px] font-medium">
              {f.label}
            </label>
            {f.type === 'textarea' ? (
              <textarea {...common} rows={4} placeholder={f.placeholder} className={cn(common.className, 'min-h-32 py-4')} />
            ) : f.type === 'select' ? (
              <select {...common} defaultValue="" className={cn(common.className, 'appearance-none')}>
                <option value="" disabled>
                  Choose one
                </option>
                {(f.name === 'plan' && livePlanOptions ? livePlanOptions : f.options)?.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            ) : (
              <input {...common} type={f.type} placeholder={f.placeholder} inputMode={f.type === 'tel' ? 'tel' : f.type === 'email' ? 'email' : undefined} />
            )}
          </div>
        );
      })}
      <div>
        <Button type="submit" variant="emerald" disabled={status === 'sending'}>
          {form.submit}
        </Button>
        <p id={`${id}-msg`} role={status === 'invalid' || status === 'failed' ? 'alert' : 'status'} className={cn('mt-4 min-h-[22px] text-sm', status === 'invalid' || status === 'failed' ? 'text-sos' : 'text-ink-2')}>
          {message}
        </p>
        {form.note && (
          <p className="mt-2 text-sm text-ink-3">
            {form.note.text}{' '}
            <Link href={siteHref(form.note.link.audience ?? audience, form.note.link.href)} className="link-draw pb-0.5 font-medium text-ink-2">
              {form.note.link.label}
            </Link>
            .
          </p>
        )}
      </div>
    </form>
  );
}
