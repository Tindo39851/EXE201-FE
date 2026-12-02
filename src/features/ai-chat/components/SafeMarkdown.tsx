import React from 'react';

interface SafeMarkdownProps {
  content: string;
}

const INLINE_TOKEN_REGEX =
  /(`[^`\n]+`|\*\*[^*\n]+\*\*|\*[^*\n]+\*|\[[^\]\n]+\]\([^)\s]+\))/g;

function isSafeUrl(url: string): boolean {
  const trimmed = url.trim();
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    (trimmed.startsWith('/') && !trimmed.startsWith('//'))
  );
}

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let tokenIdx = 0;

  INLINE_TOKEN_REGEX.lastIndex = 0;
  while ((match = INLINE_TOKEN_REGEX.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    const key = `${keyPrefix}-tok-${tokenIdx++}`;

    if (token.startsWith('`') && token.endsWith('`') && token.length >= 2) {
      nodes.push(
        <code
          key={key}
          className="px-1.5 py-0.5 rounded bg-white/10 font-mono text-[12px] text-cyan-200"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('**') && token.endsWith('**') && token.length >= 4) {
      nodes.push(
        <strong key={key} className="font-bold text-white">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*') && token.length >= 2) {
      nodes.push(
        <em key={key} className="italic text-gray-200">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('[')) {
      const sep = token.indexOf('](');
      const label = sep > 1 ? token.slice(1, sep) : token;
      const href = sep > 1 ? token.slice(sep + 2, -1) : '';
      if (isSafeUrl(href)) {
        const isInternal = href.startsWith('/');
        nodes.push(
          <a
            key={key}
            href={href}
            target={isInternal ? undefined : '_blank'}
            rel={isInternal ? undefined : 'noopener noreferrer'}
            className="text-gt-cyan underline underline-offset-2 hover:text-cyan-300"
          >
            {label}
          </a>
        );
      } else {
        nodes.push(label);
      }
    } else {
      nodes.push(token);
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

function renderMarkdownBlocks(segment: string, baseKey: string): React.ReactNode[] {
  const lines = segment.split(/\r?\n/);
  const elements: React.ReactNode[] = [];
  let i = 0;
  let blockIdx = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    const key = `${baseKey}-blk-${blockIdx++}`;

    // Horizontal rule
    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      elements.push(<hr key={key} className="border-gray-800 my-2.5" />);
      i++;
      continue;
    }

    // Heading (#, ##, ###)
    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2];
      const headingClass =
        level === 1
          ? 'text-base font-bold text-white mt-2 mb-1'
          : level === 2
          ? 'text-sm font-bold text-white mt-2 mb-1'
          : 'text-[13px] font-bold text-cyan-200 mt-1.5 mb-0.5';
      elements.push(
        <div key={key} className={headingClass}>
          {renderInline(text, key)}
        </div>
      );
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      elements.push(
        <blockquote
          key={key}
          className="border-l-2 border-gt-cyan/60 pl-3 py-0.5 text-gray-300 italic my-1.5 space-y-1"
        >
          {quoteLines.map((qLine, qIdx) => (
            <p key={`${key}-q-${qIdx}`}>{renderInline(qLine, `${key}-q-${qIdx}`)}</p>
          ))}
        </blockquote>
      );
      continue;
    }

    // Bullet list (- , * , • )
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ''));
        i++;
      }
      elements.push(
        <ul key={key} className="list-disc pl-5 space-y-1 my-1">
          {items.map((item, idx) => (
            <li key={`${key}-li-${idx}`} className="leading-relaxed">
              {renderInline(item, `${key}-li-${idx}`)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list (1. , 2. )
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      elements.push(
        <ol key={key} className="list-decimal pl-5 space-y-1 my-1">
          {items.map((item, idx) => (
            <li key={`${key}-oli-${idx}`} className="leading-relaxed">
              {renderInline(item, `${key}-oli-${idx}`)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph (collect consecutive plain lines)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const nextTrimmed = lines[i].trim();
      if (
        !nextTrimmed ||
        /^(-{3,}|\*{3,})$/.test(nextTrimmed) ||
        /^(#{1,3})\s+/.test(nextTrimmed) ||
        nextTrimmed.startsWith('>') ||
        /^[-*•]\s+/.test(nextTrimmed) ||
        /^\d+\.\s+/.test(nextTrimmed)
      ) {
        break;
      }
      paraLines.push(lines[i]);
      i++;
    }
    elements.push(
      <p key={key} className="leading-relaxed">
        {paraLines.map((pLine, pIdx) => (
          <React.Fragment key={`${key}-p-${pIdx}`}>
            {pIdx > 0 && <br />}
            {renderInline(pLine, `${key}-p-${pIdx}`)}
          </React.Fragment>
        ))}
      </p>
    );
  }

  return elements;
}

export function SafeMarkdown({ content }: SafeMarkdownProps) {
  const parts = content.split(/```(?:[a-zA-Z0-9_-]+)?\r?\n?([\s\S]*?)```/g);

  return (
    <div className="space-y-2 text-sm text-gray-100 break-words">
      {parts.map((part, idx) => {
        if (idx % 2 === 1) {
          return (
            <pre
              key={`code-${idx}`}
              className="overflow-x-auto rounded-lg bg-[#06090F] border border-gray-800 p-3 text-xs font-mono text-cyan-200 my-1.5"
            >
              <code>{part.replace(/\n$/, '')}</code>
            </pre>
          );
        }
        if (!part.trim()) return null;
        return <React.Fragment key={`txt-${idx}`}>{renderMarkdownBlocks(part, `seg-${idx}`)}</React.Fragment>;
      })}
    </div>
  );
}
