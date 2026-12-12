'use client';
import { useLocale } from './locale.js';
import { createElement, Fragment, memo, type ReactNode } from 'react';
import { Lexer, type MarkedToken, type Token } from 'marked';
import { CodeBlock } from './code-block.js';
import { Table } from './table.js';

export interface StreamingMarkdownProps {
  markdown: string;
  /** Keep incomplete delimiters out of the reading surface while receiving chunks. */
  streaming?: boolean;
}

// Buffer an unfinished pipe header until its separator arrives. Commit each
// subsequent row as a unit so that cells don't jump as a new column starts.
function bufferTable(lines: string[]) {
  const last = lines.length - 1;
  const end = lines[last] ? last : last - 1;
  let start = end;
  while (start >= 0 && /^\s*\|/.test(lines[start])) start--;
  start++;
  if (start > end) return;
  if (start === end) {
    lines.splice(start);
    return;
  }
  const cells = (line: string) => line.trim().slice(1, -1).split(/(?<!\\)\|/);
  const columns = cells(lines[start]).length;
  const divider = lines[start + 1];
  const separator = cells(divider);
  if (!divider.trimEnd().endsWith('|') || separator.length !== columns ||
      !separator.every(cell => /^:?-+:?$/.test(cell.trim()))) {
    if (end === start + 1 && /^[|:\s-]*$/.test(divider)) lines.splice(start);
    return;
  }
  if (end === last && (!lines[last].trimEnd().endsWith('|') || cells(lines[last]).length !== columns)) {
    lines.pop();
  }
}

// Only repair the preview. Never append synthetic characters to the conversation.
function preview(source: string) {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  let fence = '';
  for (const line of lines) {
    const marker = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (!marker) continue;
    if (!fence) fence = marker;
    else if (marker.startsWith(fence) && line.trim() === marker) fence = '';
  }
  const last = lines.at(-1)!;
  if (/^ {0,3}(`{1,2}|~{1,2})$/.test(last)) return lines.slice(0, -1).join('\n');
  if (fence || /^ {0,3}(`{3,}|~{3,})\s*$/.test(last)) return source;
  bufferTable(lines);
  if (!lines.length) return '';
  const text = lines.at(-1)!;
  const inline = text.replace(/`[^`]*`|\\./g, '');
  if ((inline.match(/`/g)?.length ?? 0) % 2) {
    lines[lines.length - 1] = text.endsWith('`') ? text.slice(0, -1) : text + '`';
  } else if ((inline.match(/\*\*/g)?.length ?? 0) % 2) {
    lines[lines.length - 1] = text.endsWith('**') ? text.slice(0, -2) : text.replace(/\*$/, '') + '**';
  } else if (text.endsWith('*') && !text.endsWith('**') && !inline.slice(0, -1).includes('*')) {
    lines[lines.length - 1] = text.slice(0, -1);
  }
  return lines.join('\n');
}

// Render lexer tokens through an explicit React allowlist. Raw HTML stays text,
// and remote images never load as a side effect of reading a model response.
function renderTokens(en: boolean, tokens: readonly Token[]): ReactNode {
  return tokens.map((token, index) => <Fragment key={index}>{renderToken(en, token as MarkedToken)}</Fragment>);
}
function renderToken(en: boolean, token: MarkedToken): ReactNode {
  switch (token.type) {
    case 'space': case 'def': return null;
    case 'escape': case 'html': case 'image': return token.text;
    case 'text': return token.tokens ? renderTokens(en, token.tokens) : token.text;
    case 'br': return <br/>;
    case 'hr': return <hr/>;
    case 'paragraph': return <p>{renderTokens(en, token.tokens)}</p>;
    case 'heading': return createElement('h' + token.depth, null, renderTokens(en, token.tokens));
    case 'strong': case 'em': case 'del': case 'blockquote':
      return createElement(token.type, null, renderTokens(en, token.tokens));
    case 'codespan': return <code>{token.text}</code>;
    case 'code': return <CodeBlock code={token.text} language={token.lang?.split(/\s/)[0]} label={en ? "Code" : "代码"}/>;
    case 'link': {
      const children = renderTokens(en, token.tokens);
      return /^https?:\/\//i.test(token.href)
        ? <a href={token.href} target="_blank" rel="noopener noreferrer">{children}</a> : children;
    }
    case 'list': {
      const items = token.items.map((item, i) => <li key={i}>
        {item.task && (item.checked ? '☑ ' : '☐ ')}{renderTokens(en, item.tokens)}
      </li>);
      return token.ordered ? <ol start={token.start || 1}>{items}</ol> : <ul>{items}</ul>;
    }
    case 'table': return <Table label={en ? "Response table" : "回复表格"}>
      <thead><tr>{token.header.map((cell, i) => <th scope="col" key={i}>{renderTokens(en, cell.tokens)}</th>)}</tr></thead>
      <tbody>{token.rows.map((row, i) => <tr key={i}>
        {row.map((cell, j) => <td key={j} style={{ textAlign: cell.align ?? undefined }}>{renderTokens(en, cell.tokens)}</td>)}
      </tr>)}</tbody>
    </Table>;
    default: return token.raw;
  }
}

export const StreamingMarkdown = memo(function StreamingMarkdown({ markdown, streaming }: StreamingMarkdownProps) {
  const en = useLocale() === 'en-US';
  const source = streaming ? preview(markdown) : markdown;
  return <div className="rw-markdown">{renderTokens(en, Lexer.lex(source, { gfm: true, breaks: true }))}</div>;
});
