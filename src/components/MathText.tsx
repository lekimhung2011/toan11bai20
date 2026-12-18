import React from 'react';
import katex from 'katex';

export function normalizeTex(tex: string): string {
  return tex.replace(/\\lim(?!\\limits)\s*_/g, '\\lim\\limits_');
}

interface MathProps {
  tex: string;
  display?: boolean;
}

export const MathFormula: React.FC<MathProps> = ({ tex, display = false }) => {
  const normalized = normalizeTex(tex.trim());
  let html = '';
  let hasError = false;
  try {
    html = katex.renderToString(normalized, {
      displayMode: display,
      throwOnError: false,
      strict: false,
    });
    if (html.includes('katex-error')) {
      // Check if KaTeX flagged a real syntax error
      hasError = html.includes('title="ParseError');
    }
  } catch {
    hasError = true;
  }

  if (hasError) {
    return (
      <span className="text-red-500 dark:text-red-400 font-mono text-sm">
        {tex}
      </span>
    );
  }

  if (display) {
    return (
      <div
        className="overflow-x-auto py-1 my-1 max-w-full"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  // Inline: MUST be plain inline span with NO overflow/inline-block/align-middle/max-width
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
};

type Segment =
  | { type: 'text'; value: string }
  | { type: 'inline-math'; value: string }
  | { type: 'block-math'; value: string };

function parseSegments(line: string): Segment[] {
  const segments: Segment[] = [];
  let i = 0;
  let textBuf = '';

  const flushText = () => {
    if (textBuf) {
      segments.push({ type: 'text', value: textBuf });
      textBuf = '';
    }
  };

  while (i < line.length) {
    if (line[i] === '\\' && line[i + 1] === '$') {
      textBuf += '$';
      i += 2;
      continue;
    }

    if (line[i] === '$' && line[i + 1] === '$') {
      const end = line.indexOf('$$', i + 2);
      if (end !== -1) {
        flushText();
        segments.push({ type: 'block-math', value: line.slice(i + 2, end) });
        i = end + 2;
        continue;
      }
    }

    if (line[i] === '$') {
      let end = i + 1;
      let found = false;
      while (end < line.length) {
        if (line[end] === '\\' && line[end + 1] === '$') {
          end += 2;
          continue;
        }
        if (line[end] === '$') {
          found = true;
          break;
        }
        end++;
      }
      if (found) {
        flushText();
        segments.push({ type: 'inline-math', value: line.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }

    textBuf += line[i];
    i++;
  }
  flushText();
  return segments;
}

function renderInlineSegments(text: string, keyPrefix: string): React.ReactNode {
  const segments = parseSegments(text);
  return segments.map((seg, idx) => {
    if (seg.type === 'text') {
      return <React.Fragment key={`${keyPrefix}-${idx}`}>{seg.value}</React.Fragment>;
    }
    if (seg.type === 'inline-math') {
      return <MathFormula key={`${keyPrefix}-${idx}`} tex={seg.value} display={false} />;
    }
    return <MathFormula key={`${keyPrefix}-${idx}`} tex={seg.value} display={true} />;
  });
}

function isMarkdownSeparatorRow(cells: string[]): boolean {
  return cells.every((c) => /^:?-+:?$/.test(c.trim()) || c.trim() === '');
}

interface RichTextProps {
  text: string;
  className?: string;
}

export const RichText: React.FC<RichTextProps> = ({ text, className = '' }) => {
  // Handle multi-line $$...$$ blocks first by splitting on real newlines ONLY outside $$...$$
  // Scan text into blocks (paragraphs and tables)
  const blocks: Array<
    | { type: 'para'; content: string }
    | { type: 'table'; rows: string[][] }
  > = [];

  // Split by lines, keeping track of $$...$$ across lines if any
  const lines = text.split('\n');
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim().startsWith('|')) {
      const tableRows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        const rawRow = lines[i].trim();
        const trimmed = rawRow.replace(/^\|/, '').replace(/\|$/, '');
        const cells = trimmed.split('|').map((c) => c.trim());
        tableRows.push(cells);
        i++;
      }
      blocks.push({ type: 'table', rows: tableRows });
      continue;
    }

    // Check if there is an unclosed $$ on this line
    let combined = line;
    const countDoubleDollars = (s: string) => {
      let c = 0;
      for (let k = 0; k < s.length - 1; k++) {
        if (s[k] === '\\' && s[k + 1] === '$') {
          k++;
          continue;
        }
        if (s[k] === '$' && s[k + 1] === '$') {
          c++;
          k++;
        }
      }
      return c;
    };
    while (countDoubleDollars(combined) % 2 === 1 && i + 1 < lines.length) {
      i++;
      combined += '\n' + lines[i];
    }

    blocks.push({ type: 'para', content: combined });
    i++;
  }

  return (
    <div className={`space-y-1.5 leading-[1.8] ${className}`}>
      {blocks.map((block, bIdx) => {
        if (block.type === 'table') {
          const header = block.rows[0] ?? [];
          const rest = block.rows.slice(1).filter((r, rIdx) => !(rIdx === 0 && isMarkdownSeparatorRow(r)));
          return (
            <div key={`tbl-${bIdx}`} className="overflow-x-auto my-2 rounded-lg border border-slate-200 dark:border-slate-700">
              <table className="w-full text-sm text-left border-collapse">
                <thead className="bg-slate-50 dark:bg-slate-800/70">
                  <tr>
                    {header.map((cell, cIdx) => (
                      <th
                        key={`th-${cIdx}`}
                        className="px-3 py-2 font-semibold border-b border-r last:border-r-0 border-slate-200 dark:border-slate-700"
                      >
                        {renderInlineSegments(cell, `th-${bIdx}-${cIdx}`)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rest.map((row, rIdx) => (
                    <tr key={`tr-${rIdx}`} className="border-b last:border-b-0 border-slate-200 dark:border-slate-700">
                      {row.map((cell, cIdx) => (
                        <td
                          key={`td-${cIdx}`}
                          className="px-3 py-2 border-r last:border-r-0 border-slate-200 dark:border-slate-700 leading-[1.75]"
                        >
                          {renderInlineSegments(cell, `td-${bIdx}-${rIdx}-${cIdx}`)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        if (block.content.trim() === '') {
          return <div key={`sp-${bIdx}`} className="h-1" />;
        }

        return (
          <div key={`p-${bIdx}`} className="leading-[1.8] py-0.5 break-words" style={{ overflowWrap: 'anywhere' }}>
            {renderInlineSegments(block.content, `p-${bIdx}`)}
          </div>
        );
      })}
    </div>
  );
};
