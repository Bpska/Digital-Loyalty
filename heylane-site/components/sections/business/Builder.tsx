import { PassBuilder } from '@/components/pass/PassBuilder';

export function Builder() {
  return (
    <section id="builder" aria-labelledby="builder-h" className="section-pad overflow-hidden bg-paper">
      <div className="container-hl">
        <PassBuilder />
      </div>
    </section>
  );
}
