import { useEffect, useRef, useState } from 'react';
import type { ChatSession, ComposerDraft, MessagePart } from '../src';

export type Conversation = { id: string; name?: string; session?: ChatSession };
interface Archive { sessions: Conversation[]; active: string }

const storageKey = 'wild-ui:code:v1';
const text = (value: unknown) => typeof value === 'string';
function validDraft(draft: ComposerDraft) {
  return draft && text(draft.text) && (draft.attachments === undefined ||
    Array.isArray(draft.attachments) && draft.attachments.every(a => text(a.id) && text(a.name) && text(a.content))) &&
    (draft.references === undefined || Array.isArray(draft.references) &&
      draft.references.every(r => text(r.id) && text(r.label) && text(r.content)));
}
// The code demo never restores executable tasks or pending confirmations from storage.
function validPart(part: MessagePart) {
  if (!part || !text(part.id)) return false;
  switch (part.type) {
    case 'text': return text(part.markdown);
    case 'tool': return text(part.name) && ['running','success','cancelled','error'].includes(part.status)
      && (part.error === undefined || text(part.error));
    case 'artifact': return text(part.title) && text(part.content) && Number.isInteger(part.version) &&
      ['code','markdown','json'].includes(part.kind) && (part.language === undefined || text(part.language));
    default: return false;
  }
}
function validSession({ id, name, session }: Conversation) {
  return text(id) && /^[1-9]\d{0,9}$/.test(id) && (name === undefined || text(name)) &&
    (session === undefined || (validDraft(session.draft) && Array.isArray(session.turns) &&
      session.turns.every(turn => validDraft(turn.prompt) && Array.isArray(turn.answers) &&
        Number.isInteger(turn.selected) && turn.selected >= 0 && turn.selected < turn.answers.length &&
        turn.answers.every(answer => [undefined, 'streaming', 'error', 'stopped'].includes(answer.status) &&
          Array.isArray(answer.parts) && answer.parts.every(validPart)))));
}

export function readArchive(): Archive {
  try {
    const raw = sessionStorage.getItem(storageKey);
    if (raw) {
      const saved: Archive = JSON.parse(raw);
      if (Array.isArray(saved.sessions) && saved.sessions.every(validSession)) {
        const ids = new Set(saved.sessions.map(item => item.id));
        if (ids.size === saved.sessions.length && ids.has(saved.active)) return saved;
      }
    }
  } catch { /* Corrupt records and unavailable storage must not block chat. */ }
  return { sessions: [{ id: '1' }], active: '1' };
}

export function useArchive(sessions: Conversation[], active: string) {
  const [failed, setFailed] = useState(false);
  const flush = useRef<() => void>(() => {});
  useEffect(() => () => flush.current(), []);
  useEffect(() => {
    let pending = true;
    function save() {
      if (!pending) return;
      pending = false;
      try {
        sessionStorage.setItem(storageKey, JSON.stringify({ sessions, active }));
        setFailed(false);
      } catch {
        // Do not resurrect deleted chats from an older, smaller snapshot.
        try { sessionStorage.removeItem(storageKey); } catch { /* Storage disabled. */ }
        setFailed(true);
      }
    }
    flush.current = save;
    const timer = setTimeout(save, 180);
    window.addEventListener('pagehide', save);
    return () => { clearTimeout(timer); window.removeEventListener('pagehide', save); };
  }, [sessions, active]);
  return failed;
}
