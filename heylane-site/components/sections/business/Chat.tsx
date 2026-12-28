import { ChatDemoLazy } from '@/components/demos/lazy';
import { Tag } from '@/components/ui/Tag';
import { Tick } from '@/components/ui/Tick';
import { businessHome } from '@/content/copy/business-home';

const { chat, plans } = businessHome;

/**
 * HeyLane Chat, the WhatsApp Business alternative (01-PRODUCT.md). A two-column comparison
 * (compact on mobile, the "Lane Pro" sub-label kept) and the chat window on Lane Pro.
 */
export function Chat() {
  return (
    <section id="chat" aria-labelledby="chat-h" className="section-pad bg-card">
      <div className="container-hl grid items-center gap-14 md:grid-cols-[0.9fr_1.1fr] md:gap-16">
        <div>
          <Tag>{chat.tag}</Tag>
          <h2 id="chat-h" className="mt-5 max-w-[16ch] font-display text-h2 font-semibold">
            {chat.title}
          </h2>
          <p className="mt-6 max-w-[44ch] text-lead text-ink-2">{chat.lead}</p>
          <table className="mt-9 w-full border-collapse text-base">
            <thead>
              <tr>
                <td />
                <th scope="col" className="w-[88px] px-1 pb-2.5 text-center align-bottom text-[13px] leading-tight font-semibold text-ink-3 sm:w-[132px]">
                  {chat.compare.other}
                </th>
                <th scope="col" className="w-[88px] px-1 pb-2.5 text-center align-bottom text-[13px] leading-tight font-semibold text-emerald-deep sm:w-[132px]">
                  {chat.compare.ours}
                </th>
              </tr>
            </thead>
            <tbody>
              {chat.compare.rows.map((r) => (
                <tr key={r.label}>
                  <th scope="row" className="border-t border-line py-3 pr-3 text-left font-normal text-ink-2">
                    {r.label}
                  </th>
                  <td className="border-t border-line px-1 py-3 text-center">
                    <Tick on={r.other} label={r.other ? plans.included : plans.notIncluded} />
                  </td>
                  <td className="border-t border-line px-1 py-3 text-center">
                    <Tick on label={plans.included} />
                    {'sub' in r && <span className="block text-[12px] leading-tight font-semibold text-gold-deep">{r.sub}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ChatDemoLazy />
      </div>
    </section>
  );
}
