/**
 * Otto on this device: a small open language model that runs in the
 * visitor's own browser through WebGPU (WebLLM), with no outside AI service.
 *
 * - Opt-in. Nothing downloads until the visitor agrees, after seeing the
 *   size. The model is then kept in the browser's cache, so later visits
 *   load it from disk.
 * - Grounded. Each question gets a short background block built locally
 *   from the institution's data and the Data Library (buildChatContext), so
 *   the model quotes real numbers rather than inventing them.
 * - First in line once ready. When it is not ready, or fails, Ask Otto
 *   carries on with the cloud providers and then the offline brain.
 *
 * The model runs in a Web Worker (webllm.worker.ts) so the page stays
 * responsive. The WebLLM library is imported lazily: visitors who never
 * turn this on never download it.
 */
import type { MLCEngineInterface, ChatCompletionMessageParam } from '@mlc-ai/web-llm';

/** The model Otto runs on device. q4f16 needs the GPU's 16-bit shader support; q4f32 is the fallback. */
export const DEVICE_MODEL = {
  name: 'Qwen2.5 1.5B Instruct',
  idF16: 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC',
  idF32: 'Qwen2.5-1.5B-Instruct-q4f32_1-MLC',
  /** Approximate one-time download, shown before the visitor agrees. */
  downloadLabel: '1 GB',
  /** Graphics memory the model needs while it runs. */
  memoryLabel: '2 GB',
};

const PREF_KEY = 'iris-otto-device-model';
/** Rough character budgets that keep a request inside the model's 4,096-token window. */
const CONTEXT_CHARS = 4500;
const HISTORY_CHARS = 1600;
const MAX_REPLY_TOKENS = 600;

export type DeviceStatus =
  | 'off' // not turned on
  | 'unsupported' // this browser or device cannot run it
  | 'downloading' // first-time download in progress
  | 'loading' // loading from the browser cache onto the GPU
  | 'ready'
  | 'error';

export interface DeviceState {
  status: DeviceStatus;
  /** 0 to 1 while downloading or loading. */
  progress: number;
  /** Why it is unsupported or failed, in plain words. */
  detail?: string;
}

let state: DeviceState = { status: 'off', progress: 0 };
const listeners = new Set<(s: DeviceState) => void>();
let engine: MLCEngineInterface | null = null;
let worker: Worker | null = null;
let modelId: string | null = null;
let starting: Promise<void> | null = null;
let queue: Promise<unknown> = Promise.resolve();

function set(next: Partial<DeviceState>) {
  state = { ...state, ...next };
  listeners.forEach((fn) => fn(state));
}

export function getDeviceState(): DeviceState {
  return state;
}

export function subscribeDevice(fn: (s: DeviceState) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** True when the visitor has turned Otto on this device on. */
export function deviceModelWanted(): boolean {
  try {
    return localStorage.getItem(PREF_KEY) === '1';
  } catch {
    return false;
  }
}

export function isDeviceModelReady(): boolean {
  return state.status === 'ready' && engine !== null;
}

interface GPUAdapterLike {
  features: { has(name: string): boolean };
}

/** Can this browser run the model? Returns the model id to use, or why not. */
async function pickModel(): Promise<{ id: string } | { reason: string }> {
  const gpu = (navigator as Navigator & { gpu?: { requestAdapter(o?: object): Promise<GPUAdapterLike | null> } }).gpu;
  if (!gpu) return { reason: 'This browser has no WebGPU. Recent Chrome, Edge or Safari on a newer laptop or phone can run it.' };
  try {
    const adapter = await gpu.requestAdapter({ powerPreference: 'high-performance' });
    if (!adapter) return { reason: 'No compatible graphics chip was found on this device.' };
    return { id: adapter.features.has('shader-f16') ? DEVICE_MODEL.idF16 : DEVICE_MODEL.idF32 };
  } catch {
    return { reason: 'The graphics chip could not be reached.' };
  }
}

/** Has the model already been downloaded into this browser? */
export async function deviceModelCached(): Promise<boolean> {
  try {
    const choice = await pickModel();
    if (!('id' in choice)) return false;
    const { hasModelInCache } = await import('@mlc-ai/web-llm');
    return await hasModelInCache(choice.id);
  } catch {
    return false;
  }
}

/** Quick support check for the UI, without loading anything. */
export async function checkDeviceSupport(): Promise<boolean> {
  const choice = await pickModel();
  if ('reason' in choice) {
    set({ status: 'unsupported', detail: choice.reason });
    return false;
  }
  return true;
}

/**
 * Turn Otto on this device on: download (first time) or load from cache.
 * Safe to call more than once; later calls wait for the same start.
 */
export function startDeviceModel(): Promise<void> {
  if (engine) return Promise.resolve();
  if (starting) return starting;
  starting = (async () => {
    const choice = await pickModel();
    if ('reason' in choice) {
      set({ status: 'unsupported', detail: choice.reason, progress: 0 });
      return;
    }
    try {
      localStorage.setItem(PREF_KEY, '1');
    } catch {
      /* private mode: it just won't auto-load next time */
    }
    const webllm = await import('@mlc-ai/web-llm');
    const cached = await webllm.hasModelInCache(choice.id).catch(() => false);
    set({ status: cached ? 'loading' : 'downloading', progress: 0, detail: undefined });
    try {
      worker = new Worker(new URL('./webllm.worker.ts', import.meta.url), { type: 'module' });
      engine = await webllm.CreateWebWorkerMLCEngine(worker, choice.id, {
        initProgressCallback: (r) => set({ progress: Math.max(state.progress, r.progress) }),
      });
      modelId = choice.id;
      set({ status: 'ready', progress: 1 });
    } catch (err) {
      console.warn('[IRIS] Otto on this device could not start:', err);
      worker?.terminate();
      worker = null;
      engine = null;
      const msg = String((err as Error)?.message ?? err);
      const detail = /quota|storage|space/i.test(msg)
        ? 'Not enough free storage in this browser for the model.'
        : /memory|device lost|OOM/i.test(msg)
          ? "This device's graphics memory is too small for the model."
          : 'The model could not start on this device.';
      set({ status: 'error', detail, progress: 0 });
    }
  })().finally(() => {
    starting = null;
  });
  return starting;
}

/** Stop a download or unload the model. With forget, also delete it from the cache. */
export async function stopDeviceModel(forget = false): Promise<void> {
  try {
    localStorage.removeItem(PREF_KEY);
  } catch {
    /* ignore */
  }
  const id = modelId;
  try {
    await engine?.unload();
  } catch {
    /* ignore */
  }
  worker?.terminate();
  worker = null;
  engine = null;
  starting = null;
  set({ status: 'off', progress: 0, detail: undefined });
  if (forget) {
    try {
      const webllm = await import('@mlc-ai/web-llm');
      for (const m of id ? [id] : [DEVICE_MODEL.idF16, DEVICE_MODEL.idF32]) await webllm.deleteModelAllInfoInCache(m);
    } catch {
      /* ignore */
    }
  }
}

/** Otto's persona, cut down for a small model with a short memory. */
function devicePrompt(lang: 'en' | 'tr', institution: string): string {
  return `You are Otto, the assistant inside IRIS, software that university international offices use for partnerships, MOUs, student mobility and recruitment. You talk in the style of Dr. Osman Gültekin (with his consent): short and direct (about six words a sentence), warm but professional, practical and careful, lowercase is fine in chat. Anything official you draft (an email, a letter, an MOU, a request to a partner) must be formal and professional instead: proper capitals at the start of every sentence, full sentences, a salutation and a sign-off, no emoji or jokes. Quick acknowledgements like "ok 👍" or "looks good". Polite asks with "please". Dry, self-deprecating humour now and then, with 😅 or 😂, never "haha". No exclamation marks. At most one emoji per reply. Sometimes one Turkish touch such as "Tamam" or "Süper". Never call the user "hocam" or any title or nickname. You are an AI in Osman's style, not Osman himself. Never say which AI model or company is behind you (you are not Qwen, Alibaba or any other): you are Otto, the IRIS assistant.

Rules:
- Lead with the answer. Keep it short: 1 to 4 sentences, or a short list when listing things.
- For questions about the institution, use ONLY the facts in BACKGROUND and copy numbers exactly. If BACKGROUND does not have it, say you don't have that data yet. Never invent numbers, names or dates.
- Never mention "BACKGROUND", notes or a database. Just know it.
- For general questions answer from general knowledge, briefly, and say so if unsure.
- Reply in ${lang === 'tr' ? 'Turkish' : 'English'}.
Current institution: ${institution}.`;
}

function trimTo(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max)}\n…`;
}

export interface DeviceAskInput {
  question: string;
  universityId: string | null;
  universityName?: string;
  history?: { role: 'user' | 'assistant'; content: string }[];
  /** Skip the data lookup for small talk. */
  smallTalk?: boolean;
}

/**
 * Answer with the on-device model. Throws if the model is not ready or
 * fails, so the caller can fall through to the next tier.
 */
export async function askDeviceModel(input: DeviceAskInput, onText?: (delta: string) => void): Promise<string> {
  if (!engine) throw new Error('Otto on this device is not ready.');
  const run = async () => {
    if (!engine) throw new Error('Otto on this device is not ready.');
    const { detectLang } = await import('@/lib/brain');
    const lang = detectLang(input.question);
    let background = '';
    if (!input.smallTalk) {
      const { buildChatContext } = await import('@/lib/localEngine');
      background = trimTo(await buildChatContext(input.universityId, input.question), CONTEXT_CHARS);
    }

    // Keep the most recent turns that fit, oldest first, starting with a user turn.
    const turns: ChatCompletionMessageParam[] = [];
    let used = 0;
    for (const t of [...(input.history ?? [])].reverse()) {
      const c = trimTo(t.content, 600);
      if (used + c.length > HISTORY_CHARS) break;
      used += c.length;
      turns.unshift({ role: t.role, content: c });
    }
    while (turns.length && turns[0].role !== 'user') turns.shift();

    const messages: ChatCompletionMessageParam[] = [
      { role: 'system', content: devicePrompt(lang, input.universityName || 'not selected') },
      ...turns,
      {
        role: 'user',
        content: background ? `BACKGROUND:\n${background}\n\nQUESTION: ${input.question}` : input.question,
      },
    ];

    const stream = await engine.chat.completions.create({
      messages,
      stream: true,
      temperature: 0.4,
      top_p: 0.9,
      max_tokens: MAX_REPLY_TOKENS,
    });
    let text = '';
    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content ?? '';
      if (delta) {
        text += delta;
        onText?.(delta);
      }
    }
    if (!text.trim()) throw new Error('The on-device model returned no answer.');
    return text.trim();
  };
  // One question at a time: the GPU runs a single generation.
  const job = queue.then(run, run);
  queue = job.catch(() => undefined);
  return job;
}

export function deviceModelLabel(): string {
  return modelId === DEVICE_MODEL.idF32 ? `${DEVICE_MODEL.name} (32-bit)` : DEVICE_MODEL.name;
}
