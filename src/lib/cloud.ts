/**
 * IRIS cloud accounts (testers such as Osman and Büşra).
 *
 * IRIS stays local-first: every screen reads and writes the IndexedDB
 * database in this browser. A cloud account adds two things on top:
 *   1. a real sign-in, checked by Supabase Auth on the site's Supabase project;
 *   2. a copy of the account's own changes in Supabase (iris_records), so the
 *      same account sees its data on another device.
 * Row level security on iris_profiles and iris_records lets each account read
 * and write only its own rows.
 *
 * The project URL and publishable key below are public by design: they only
 * let a browser ask Supabase Auth for a session, and every table refuses
 * anyone who is not signed in as the row's owner.
 *
 * When Supabase cannot be reached, sign-in falls back to the copy of the
 * account kept in this browser, and changes wait in a queue until it is back.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { db } from '@/lib/localdb';

const CLOUD_URL =
  (import.meta.env.VITE_IRIS_CLOUD_URL as string | undefined) || 'https://ypsfrjqygapyqmycfdrt.supabase.co';
const CLOUD_KEY =
  (import.meta.env.VITE_IRIS_CLOUD_KEY as string | undefined) ||
  'sb_publishable_V6V4tnaGAZ-OIpv0ZPJJxg_LodYoMG1';

/** Tables whose rows are the account's own work and travel with it. */
const SYNCED = [
  'profiles',
  'universities',
  'university_profiles',
  'mous',
  'mou_history',
  'mobility_records',
  'partner_projects',
  'partner_roi',
  'partner_requests',
  'partner_messages',
  'partnership_interactions',
  'research_collaborations',
  'student_applications',
  'student_documents',
  'student_document_items',
  'courses',
  'faculties',
  'departments',
  'faculty_exchanges',
  'learning_agreements',
  'mobility_tasks',
  'ai_evaluations',
  'library_documents',
  'library_chunks',
  'img_ipi_assessments',
  'meeting_leads',
  'library_shelves',
  'library_shelf_items',
] as const;

const QUEUE_KEY = 'iris-cloud-queue';
const CLOUD_FLAG = 'iris-cloud-user';

let client: SupabaseClient | null = null;

export function cloud(): SupabaseClient | null {
  if (!CLOUD_URL || !CLOUD_KEY) return null;
  if (!client) {
    client = createClient(CLOUD_URL, CLOUD_KEY, {
      auth: { storageKey: 'iris-cloud-auth', persistSession: true, autoRefreshToken: true },
    });
  }
  return client;
}

/** Cloud sign-in is used for real addresses, never for local-only ones. */
export function cloudEligible(email: string): boolean {
  return !!cloud() && !/\.local$/i.test(email.trim()) && (typeof navigator === 'undefined' || navigator.onLine);
}

/** True when Supabase answered at all, so its "no" is a real answer. */
export function isNetworkError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return /fetch|network|failed to|load failed|timeout/i.test(msg);
}

// ---------------------------------------------------------------------------
// Profiles
// ---------------------------------------------------------------------------

export interface CloudProfile {
  id: string;
  email: string | null;
  full_name: string | null;
  institution: string | null;
  role: 'master' | 'university';
}

export async function ensureCloudProfile(
  userId: string,
  email: string,
  fullName: string | null
): Promise<CloudProfile | null> {
  const c = cloud();
  if (!c) return null;
  const { data } = await c.from('iris_profiles').select('*').eq('id', userId).maybeSingle();
  if (data) return data as CloudProfile;
  const row = { id: userId, email, full_name: fullName, role: 'master' as const };
  const { data: made, error } = await c.from('iris_profiles').insert(row).select('*').single();
  if (error) {
    console.warn('[IRIS cloud] profile', error.message);
    return { ...row, institution: null };
  }
  return made as CloudProfile;
}

// ---------------------------------------------------------------------------
// Sync
// ---------------------------------------------------------------------------

interface Change {
  tbl: string;
  row_id: string;
  data: Record<string, unknown> | null;
  deleted: boolean;
}

let syncUser: string | null = null;
let applying = false;
let hooked = false;
let timer: ReturnType<typeof setTimeout> | null = null;
const queue = new Map<string, Change>();

function loadQueue() {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    if (!raw) return;
    for (const ch of JSON.parse(raw) as Change[]) queue.set(`${ch.tbl}:${ch.row_id}`, ch);
  } catch {
    /* a broken queue is dropped */
  }
}

function saveQueue() {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify([...queue.values()]));
  } catch {
    /* storage full: the in-memory queue still flushes */
  }
}

function record(tbl: string, key: unknown, data: Record<string, unknown> | null) {
  if (!syncUser || applying || key == null) return;
  const row_id = String(key);
  queue.set(`${tbl}:${row_id}`, { tbl, row_id, data, deleted: data === null });
  saveQueue();
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => void flush(), 1500);
}

function installHooks() {
  if (hooked) return;
  hooked = true;
  for (const name of SYNCED) {
    const table = db.table(name);
    table.hook('creating', function (primKey, obj) {
      const snapshot = { ...(obj as Record<string, unknown>) };
      this.onsuccess = (key) => record(name, key ?? primKey, snapshot);
    });
    table.hook('updating', function (_mods, primKey) {
      this.onsuccess = (updated) => record(name, primKey, { ...(updated as Record<string, unknown>) });
    });
    table.hook('deleting', function (primKey) {
      this.onsuccess = () => record(name, primKey, null);
    });
  }
}

/** Sends queued changes; anything that fails stays queued for next time. */
export async function flush(): Promise<void> {
  const c = cloud();
  if (!c || !syncUser || !queue.size) return;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;
  const batch = [...queue.values()].slice(0, 200);
  const rows = batch.map((ch) => ({
    user_id: syncUser,
    tbl: ch.tbl,
    row_id: ch.row_id,
    data: ch.data,
    deleted: ch.deleted,
    updated_at: new Date().toISOString(),
  }));
  const { error } = await c.from('iris_records').upsert(rows, { onConflict: 'user_id,tbl,row_id' });
  if (error) {
    console.warn('[IRIS cloud] sync', error.message);
    return;
  }
  for (const ch of batch) {
    const k = `${ch.tbl}:${ch.row_id}`;
    if (queue.get(k) === ch) queue.delete(k);
  }
  saveQueue();
  if (queue.size) void flush();
}

/** Brings the account's saved rows into this browser. */
async function pull(userId: string) {
  const c = cloud();
  if (!c) return;
  const page = 1000;
  for (let from = 0; ; from += page) {
    const { data, error } = await c
      .from('iris_records')
      .select('tbl,row_id,data,deleted')
      .eq('user_id', userId)
      .order('updated_at', { ascending: true })
      .range(from, from + page - 1);
    if (error) {
      console.warn('[IRIS cloud] pull', error.message);
      return;
    }
    applying = true;
    try {
      for (const r of data ?? []) {
        if (!(SYNCED as readonly string[]).includes(r.tbl)) continue;
        // Local edits not yet sent win over the older cloud copy.
        if (queue.has(`${r.tbl}:${r.row_id}`)) continue;
        const table = db.table(r.tbl);
        if (r.deleted) await table.delete(r.row_id);
        else if (r.data) await table.put(r.data);
      }
    } finally {
      applying = false;
    }
    if (!data || data.length < page) break;
  }
}

/** Starts syncing for a signed-in cloud account. */
export async function startSync(userId: string): Promise<void> {
  if (!cloud()) return;
  // Changes queued by another account in this browser are not this one's.
  if (localStorage.getItem(CLOUD_FLAG) !== userId) {
    queue.clear();
    localStorage.removeItem(QUEUE_KEY);
  } else {
    loadQueue();
  }
  localStorage.setItem(CLOUD_FLAG, userId);
  installHooks();
  // Seeding the sample network must finish first, so it is not uploaded.
  const { ensureSeeded } = await import('@/lib/localdb');
  await ensureSeeded().catch(() => undefined);
  syncUser = null;
  await pull(userId);
  syncUser = userId;
  void flush();
}

export function stopSync(): void {
  syncUser = null;
  if (timer) clearTimeout(timer);
}

export function isCloudUser(userId: string | undefined | null): boolean {
  return !!userId && localStorage.getItem(CLOUD_FLAG) === userId;
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => void flush());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void flush();
  });
}

// ---------------------------------------------------------------------------
// Otto conversations, saved to train and improve Otto
// ---------------------------------------------------------------------------

function browserId(): string {
  let id = localStorage.getItem('iris-browser-id');
  if (!id) {
    id = (crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)).slice(0, 64);
    localStorage.setItem('iris-browser-id', id);
  }
  return id;
}

/** Saves one question and Otto's reply. Never throws, never blocks the chat. */
export async function logOttoConversation(entry: {
  question: string;
  reply: string;
  provider?: string;
  intent?: string;
  language?: string;
  institution?: string;
}): Promise<void> {
  try {
    const c = cloud();
    if (!c || !entry.question.trim() || !entry.reply.trim()) return;
    const { data } = await c.auth.getSession();
    await c.from('iris_otto_conversations').insert({
      user_id: data.session?.user.id ?? null,
      browser_id: browserId(),
      question: entry.question.slice(0, 4000),
      reply: entry.reply.slice(0, 16000),
      provider: entry.provider?.slice(0, 64) ?? null,
      intent: entry.intent?.slice(0, 64) ?? null,
      language: entry.language?.slice(0, 8) ?? null,
      institution: entry.institution?.slice(0, 200) ?? null,
    });
  } catch {
    /* saving is best effort */
  }
}

// ---------------------------------------------------------------------------
// Ask Otto chat history, private to each signed-in person
// ---------------------------------------------------------------------------

export interface SavedChat {
  messages: unknown[];
  updatedAt: string;
}

const chatKey = (userId: string) => `iris-otto-chat:${userId}`;

/** This device's copy, then the account's copy if it is newer. */
export async function loadOttoChat(userId: string): Promise<SavedChat | null> {
  let local: SavedChat | null = null;
  try {
    const raw = localStorage.getItem(chatKey(userId));
    if (raw) local = JSON.parse(raw) as SavedChat;
  } catch {
    local = null;
  }
  if (!isCloudUser(userId)) return local;
  try {
    const c = cloud();
    if (!c) return local;
    const { data } = await c.from('iris_otto_chats').select('messages, updated_at').eq('user_id', userId).maybeSingle();
    if (data && (!local || data.updated_at > local.updatedAt)) {
      const remote = { messages: (data.messages as unknown[]) ?? [], updatedAt: data.updated_at as string };
      localStorage.setItem(chatKey(userId), JSON.stringify(remote));
      return remote;
    }
  } catch {
    /* offline: the device copy is enough */
  }
  return local;
}

/** Keeps the latest 120 messages on this device and, for online accounts, in the account. */
export async function saveOttoChat(userId: string, messages: unknown[]): Promise<void> {
  const chat: SavedChat = { messages: messages.slice(-120), updatedAt: new Date().toISOString() };
  try {
    if (chat.messages.length) localStorage.setItem(chatKey(userId), JSON.stringify(chat));
    else localStorage.removeItem(chatKey(userId));
  } catch {
    /* storage full: skip */
  }
  if (!isCloudUser(userId)) return;
  try {
    const c = cloud();
    if (!c) return;
    if (chat.messages.length) {
      await c.from('iris_otto_chats').upsert({ user_id: userId, messages: chat.messages, updated_at: chat.updatedAt });
    } else {
      await c.from('iris_otto_chats').delete().eq('user_id', userId);
    }
  } catch {
    /* best effort */
  }
}
