import React from 'react';

/** Renders the small set of Markdown the owner's guide uses: headings, lists, tables, bold and links. */
const inline = (text) => text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g).map((part, index) => {
  if (part.startsWith('**')) return <strong key={index} className="font-bold text-slate-900">{part.slice(2, -2)}</strong>;
  const link = part.match(/^\[([^\]]+)\]/);
  return link ? <span key={index}>{link[1]}</span> : part;
});
const cells = (row) => row.split('|').slice(1, -1).map((cell) => cell.trim());

export default function GuideMarkdown({ text }) {
  const lines = text.split(/\r?\n/);
  const blocks = [];
  for (let i = 0; i < lines.length;) {
    const line = lines[i];
    const take = (test) => { const found = []; while (i < lines.length && test.test(lines[i])) found.push(lines[i++]); return found; };
    if (!line.trim() || line === '---') { i += 1; continue; }
    if (line.startsWith('### ')) { blocks.push(<h3 key={i} className="pt-2 text-sm font-bold !text-slate-900">{line.slice(4)}</h3>); i += 1; } else if (line.startsWith('|')) {
      const [head, , ...rows] = take(/^\|/);
      // Phones stack each row as a card; three columns are too narrow to read there.
      blocks.push(
        <ul key={`cards-${i}`} className="space-y-2 sm:hidden">
          {rows.map((row, r) => {
            const [first, ...rest] = cells(row);
            const labels = cells(head).slice(1);
            return (
              <li key={r} className="rounded-xl border border-slate-200 p-3">
                <p className="font-bold text-slate-900">{inline(first)}</p>
                {rest.map((cell, index) => <p key={index} className="mt-1 text-[13px]"><span className="font-semibold text-slate-500">{labels[index]}: </span>{inline(cell)}</p>)}
              </li>
            );
          })}
        </ul>,
        <div key={i} className="hidden overflow-x-auto rounded-xl border border-slate-200 sm:block">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-slate-50"><tr>{cells(head).map((cell, index) => <th key={index} className="px-3 py-2 font-bold text-slate-900">{inline(cell)}</th>)}</tr></thead>
            <tbody>{rows.map((row, r) => <tr key={r} className="border-t border-slate-100 align-top">{cells(row).map((cell, index) => <td key={index} className="px-3 py-2">{inline(cell)}</td>)}</tr>)}</tbody>
          </table>
        </div>,
      );
    } else if (/^- /.test(line)) {
      blocks.push(<ul key={i} className="list-disc space-y-1 pl-5">{take(/^- /).map((item, index) => <li key={index}>{inline(item.slice(2))}</li>)}</ul>);
    } else if (/^\d+\. /.test(line)) {
      blocks.push(<ol key={i} className="list-decimal space-y-1 pl-5">{take(/^\d+\. /).map((item, index) => <li key={index}>{inline(item.replace(/^\d+\. /, ''))}</li>)}</ol>);
    } else { blocks.push(<p key={i}>{inline(line)}</p>); i += 1; }
  }
  return <div className="space-y-2.5 text-sm leading-relaxed text-slate-700">{blocks}</div>;
}
