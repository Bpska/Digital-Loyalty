import { MapPin, Ticket } from 'lucide-react';
import { ChatPhoneDemoLazy } from '@/components/demos/lazy';
import { Icon } from '@/components/ui/Icon';
import { Tag } from '@/components/ui/Tag';
import { customerHome } from '@/content/copy/customer-home';

const { chat } = customerHome;
const ICONS = [MapPin, Ticket];

/** HeyLane Chat for people (docs/08 → Customer homepage, 6): the phone thread beside the copy */
export function Chat() {
  return (
    <section id="chat" aria-labelledby="cchat-h" className="section-pad bg-card">
      <div className="container-hl grid items-center gap-12 md:grid-cols-[0.85fr_1.15fr] md:gap-16">
        <ChatPhoneDemoLazy className="mx-auto h-[min(680px,78svh)] w-auto min-w-0 max-w-full max-md:order-2" />
        <div>
          <Tag>{chat.tag}</Tag>
          <h2 id="cchat-h" className="mt-5 max-w-[15ch] font-display text-h2 font-semibold">
            {chat.title}
          </h2>
          <p className="mt-6 max-w-[44ch] text-lead text-ink-2">{chat.lead}</p>
          <ul className="mt-10">
            {chat.points.map((p, i) => (
              <li key={p.title} className="grid grid-cols-[28px_1fr] gap-3.5 border-t border-line py-[18px]">
                <span className="mt-0.5 grid size-7 place-items-center rounded-full bg-mint text-emerald">
                  <Icon icon={ICONS[i] ?? MapPin} size={18} className="size-4" />
                </span>
                <span>
                  <b className="block font-semibold">{p.title}</b>
                  <span className="text-ink-2">{p.body}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
