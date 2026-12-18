/**
 * Claude for the IRIS web edition.
 *
 * The browser never holds an API key. Every request goes to the site's own
 * route, /api/iris/claude, which checks the visitor's IRIS access, applies
 * limits, and calls Claude with the key kept in the server's environment
 * (ANTHROPIC_API_KEY on Vercel). The route owns the request shape too: it
 * accepts only the models below and caps the output, so this file cannot be
 * used to spend the key on anything IRIS does not need.
 *
 * The route answers with newline-delimited JSON:
 *   {"delta":"..."}       a piece of text as it is written
 *   {"done":true,"model":"..."}
 *   {"error":"...","code":"..."}
 */
import { siteApi } from '@/lib/siteApi';

export interface ClaudeModelOption {
  id: string;
  label: string;
  detail: string;
}

/** Models offered in Settings. Opus 5.5 is the default; the choice is the user's. */
export const CLAUDE_MODELS: ClaudeModelOption[] = [
  {
    id: 'claude-opus-5-5',
    label: 'Claude Opus 5.5 — most capable (default)',
    detail: 'Best analysis and recommendations',
  },
  {
    id: 'claude-sonnet-5-5',
    label: 'Claude Sonnet 5.5 — fast and capable',
    detail: 'Quicker answers for everyday questions',
  },
  {
    id: 'claude-haiku-5-5',
    label: 'Claude Haiku 5.5 — fastest',
    detail: 'Instant replies for simple questions',
  },
];

export const DEFAULT_CLAUDE_MODEL = 'claude-opus-5-5';

export interface ClaudeTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface ClaudeRequest {
  model: string;
  system: string;
  messages: ClaudeTurn[];
  /** Output ceiling; adaptive thinking counts toward it, so keep it generous. */
  maxTokens?: number;
  effort?: 'low' | 'medium' | 'high';
}

const ENDPOINT = siteApi('/api/iris/claude');

/** Which provider and model wrote the last answer (the route tries several in turn). */
export let lastAnswer: { provider: string; model: string } = { provider: '', model: '' };

/** A failure the route described, with a sentence a person can act on. */
export class ClaudeError extends Error {
  constructor(message: string, public code: string) {
    super(message);
    this.name = 'ClaudeError';
  }
}

async function run(req: ClaudeRequest, onText?: (delta: string) => void): Promise<string> {
  let res: Response;
  try {
    res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(req),
    });
  } catch {
    throw new ClaudeError('Could not reach IRIS AI. Check the internet connection.', 'network');
  }

  if (!res.ok || !res.body) {
    let message = `IRIS AI is temporarily unavailable (error ${res.status}).`;
    let code = 'http';
    try {
      const data = await res.json();
      if (data?.error) message = String(data.error);
      if (data?.code) code = String(data.code);
    } catch {
      // keep the generic sentence
    }
    throw new ClaudeError(message, code);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let text = '';

  const handle = (line: string) => {
    if (!line.trim()) return;
    const event = JSON.parse(line) as { delta?: string; done?: boolean; error?: string; code?: string; provider?: string; model?: string };
    if (event.done) lastAnswer = { provider: event.provider ?? 'claude', model: event.model ?? '' };
    if (event.error) throw new ClaudeError(event.error, event.code ?? 'stream');
    if (event.delta) {
      text += event.delta;
      onText?.(event.delta);
    }
  };

  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let nl: number;
    while ((nl = buffer.indexOf('\n')) >= 0) {
      handle(buffer.slice(0, nl));
      buffer = buffer.slice(nl + 1);
    }
  }
  handle(buffer + decoder.decode());

  const trimmed = text.trim();
  if (!trimmed) throw new ClaudeError('Claude returned an empty response. Try again.', 'empty');
  return trimmed;
}

/** One complete response (used for structured analyses that return JSON). */
export function claudeComplete(req: ClaudeRequest): Promise<string> {
  return run(req);
}

/** Streamed response: `onText` receives each text delta as it arrives. */
export function claudeStream(req: ClaudeRequest, onText: (delta: string) => void): Promise<string> {
  return run(req, onText);
}

/** The route already words its errors for people; anything else gets a plain sentence. */
export async function describeClaudeError(err: unknown): Promise<string> {
  if (err instanceof ClaudeError) return err.message;
  return err instanceof Error ? err.message : 'The AI request failed.';
}
