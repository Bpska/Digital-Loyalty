import { reportDate } from '../../modules/hotel/utils/weeklyReport.js';

// Separate A4 pages keep tables readable and repeat their headings across page breaks.
// Browser-rendered text preserves hotel/guest names and currency in any installed script.
export async function renderWeeklyReportPdf(report, layout, { save = true } = {}) {
  report = { ...report, property: report.property || report.business };
  const [{ jsPDF }, { default: html2canvas }] = await Promise.all([import('jspdf'), import('html2canvas')]);
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  Object.assign(host.style, { position: 'absolute', left: '-12000px', top: '0', width: '794px', pointerEvents: 'none', zIndex: '-1' });
  document.body.appendChild(host);
  const pages = [];
  let content;
  const node = (tag, text, styles = {}) => {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = String(text);
    Object.assign(el.style, styles);
    return el;
  };
  const heading = text => node('h2', text, { fontSize: '15px', fontWeight: '700', margin: '12px 0 10px', color: '#0b4b3b' });
  const muted = { fontSize: '10px', lineHeight: '1.55', color: '#5b6876' };
  const newPage = () => {
    const page = node('section', undefined, { boxSizing: 'border-box', width: '794px', height: '1123px', padding: '32px 38px 24px', background: '#fff', color: '#14232c', fontFamily: 'Arial, sans-serif', display: 'flex', flexDirection: 'column', gap: '14px' });
    const header = node('header', undefined, { borderBottom: '2px solid #0b7256', paddingBottom: '12px', flexShrink: '0' });
    header.append(node('div', `${report.systemName}  /  ${layout.kindLabel.toUpperCase()} WEEKLY REPORT`, { fontSize: '10px', fontWeight: '700', letterSpacing: '1px', color: '#0b7256' }));
    header.append(node('h1', report.property.name, { fontSize: '23px', fontWeight: '700', lineHeight: '1.25', margin: '7px 0', overflowWrap: 'anywhere' }));
    header.append(node('p', report.property.address, { ...muted, margin: '0 0 5px' }));
    header.append(node('strong', `${reportDate(report.period.startDate)} – ${reportDate(report.period.endDate)}`, { fontSize: '12px' }));
    header.append(node('div', `Monday–Sunday · IST · ${report.period.isCurrentWeek ? 'Current week, figures recorded so far' : 'Completed week'}${report.property.gstin ? ` · GSTIN: ${report.property.gstin}` : ''}`, { ...muted, marginTop: '4px' }));
    content = node('main', undefined, { flex: '1', minHeight: '0', overflow: 'hidden' });
    const footer = node('footer', undefined, { ...muted, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '15px', borderTop: '1px solid #dfe6e3', paddingTop: '8px', flexShrink: '0' });
    footer.append(node('span', `${report.systemName} · Generated ${new Date(report.generatedAt).toLocaleString('en-GB', { timeZone: 'Asia/Kolkata' })} IST`));
    footer.append(node('span', ''));
    page.append(header, content, footer); host.append(page); pages.push(page);
  };
  const overflow = () => content.scrollHeight > content.clientHeight + 1;
  const append = block => {
    content.append(block);
    if (overflow() && content.children.length > 1) { block.remove(); newPage(); content.append(block); }
    if (overflow()) throw new Error('A report section could not fit on a PDF page. Please try again.');
  };
  const table = (title, headers, rows) => {
    let section, tbody;
    const begin = continued => {
      section = node('section'); section.append(heading(`${title}${continued ? ' (continued)' : ''}`));
      const t = node('table', undefined, { width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', fontSize: '10px', lineHeight: '1.4' });
      const thead = node('thead'); const tr = node('tr');
      headers.forEach(title => tr.append(node('th', title, { padding: '8px 6px', background: '#eaf5ef', color: '#174b3c', borderBottom: '1px solid #cee2d8', textAlign: 'left', fontWeight: '700', overflowWrap: 'anywhere' })));
      thead.append(tr); tbody = node('tbody'); t.append(thead, tbody); section.append(t); content.append(section);
    };
    begin(false);
    const values = rows.length ? rows : [headers.map((_, i) => i === 0 ? 'No records in this week.' : '')];
    for (const valuesRow of values) {
      const tr = node('tr');
      valuesRow.forEach(value => tr.append(node('td', value, { padding: '7px 6px', borderBottom: '1px solid #e3e8e5', verticalAlign: 'top', overflowWrap: 'anywhere', whiteSpace: 'pre-line' })));
      tbody.append(tr);
      if (overflow()) {
        tr.remove();
        if (!tbody.children.length) section.remove();
        newPage(); begin(true); tbody.append(tr);
      }
      if (overflow()) throw new Error('A report row is too large to fit on a PDF page.');
    }
  };
  try {
    await document.fonts.ready;
    newPage();
    const cards = node('div', undefined, { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '14px' });
    layout.cards.forEach(([title, value, color]) => {
      const card = node('div', undefined, { background: color, border: '1px solid #e1e7e3', borderRadius: '12px', padding: '12px 14px' });
      card.append(node('div', title, muted), node('strong', value, { display: 'block', marginTop: '4px', fontSize: '19px', fontWeight: '700' })); cards.append(card);
    });
    append(cards);
    layout.tables.forEach(section => table(section.title, section.headers, section.rows));
    append(heading('Report definitions'));
    layout.notes.forEach(note => append(node('p', note, { ...muted, margin: '7px 0' })));
    pages.forEach((page, index) => { page.querySelector('footer').lastElementChild.textContent = `Page ${index + 1} of ${pages.length}`; });
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
    pdf.setProperties({ title: `${report.property.name} · Weekly Report · ${report.period.startDate} to ${report.period.endDate}`, author: report.systemName, subject: `${layout.kindLabel} weekly activity, revenue and recorded expenses` });
    for (let index = 0; index < pages.length; index++) {
      const canvas = await html2canvas(pages[index], { scale: 1.6, backgroundColor: '#ffffff', logging: false, useCORS: false, windowWidth: 1100 });
      if (index) pdf.addPage();
      pdf.addImage(canvas.toDataURL('image/jpeg', 0.94), 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
      canvas.width = 0; canvas.height = 0;
    }
    const name = report.property.name.replace(/[^\p{L}\p{N}-]+/gu, '-').slice(0, 70) || 'Business';
    const fileName = `${name}-Weekly-Report-${report.period.startDate}-to-${report.period.endDate}.pdf`;
    if (save) await pdf.save(fileName, { returnPromise: true });
    return { fileName, pages: pages.length, blob: pdf.output('blob') };
  } finally { host.remove(); }
}
