import type { AIChatRequest } from './ai-chat.js';

export type ChatMedia = { type: 'image'; url: string } | { type: 'audio'; wav: string };

/** OpenAI-compatible SSE via a host-owned proxy. Credentials belong on the server. */
export function createChatStream({ model, endpoint = '/api/chat/completions', media = [], request = fetch }: {
  model: string; endpoint?: string; media?: readonly ChatMedia[]; request?: typeof fetch;
}) {
  return async function* ({ messages, signal }: AIChatRequest): AsyncGenerator<string> {
    const body = messages.map(({ role, content, references, attachments }, index) => {
      const text = [content, ...(references ?? []).map(r => r.content), ...(attachments ?? []).map(a => a.content)].join('\n\n');
      if (!media.length || role !== 'user' || index !== messages.length-1) return { role, content: text };
      return { role, content: [{ type: 'text', text }, ...media.map(item => item.type === 'image'
        ? { type: 'image_url', image_url: { url: item.url } }
        : { type: 'input_audio', input_audio: { format: 'wav', data: item.wav } })] };
    });
    const response = await request(endpoint, {
      method: 'POST', signal, redirect: 'error', mode: 'same-origin',
      headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
      body: JSON.stringify({ model, stream: true, messages: body }),
    });
    if (!response.ok || !response.body || !response.headers.get('content-type')?.includes('text/event-stream'))
      throw Error('Chat stream unavailable');
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let finished = false;
    try {
      while (true) {
        signal.throwIfAborted();
        const { value, done } = await reader.read();
        buffer += decoder.decode(value, { stream: !done });
        if (done) buffer += '\n\n';
        const events = buffer.split(/\r?\n\r?\n/);
        buffer = events.pop()!;
        if (buffer.length > 2_000_000) throw Error('Stream event too large');
        for (const event of events) {
          signal.throwIfAborted();
          const data = event.split(/\r?\n/).filter(line => line.startsWith('data:'))
            .map(line => line.slice(5).trimStart()).join('\n').trim();
          if (!data) continue;
          if (data === '[DONE]') return;
          const payload = JSON.parse(data);
          if (payload.error) throw Error('Provider error');
          const choice = payload.choices?.[0];
          if (choice?.finish_reason) finished = true;
          const chunk = choice?.delta?.content;
          if (typeof chunk === 'string' && chunk) yield chunk;
        }
        if (done) {
          if (!finished) throw Error('Incomplete chat stream');
          return;
        }
      }
    } finally {
      await reader.cancel().catch(() => {});
      reader.releaseLock();
    }
  };
}
