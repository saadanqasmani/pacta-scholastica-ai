import { useEffect, useRef, useState } from 'react';
import { ArrowUp, X, RotateCcw, Building2, WifiOff, Cloud, Paperclip, FileText, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useUniversity } from '@/contexts/UniversityContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { askIris, type AskIrisSource } from '@/lib/aiService';
import { cn } from '@/lib/utils';
import { OTTO, ottoStyle } from '@/lib/otto';
import { DeviceModelCard } from '@/components/ai/DeviceModelCard';
import { ActionCard } from '@/components/ai/ActionCard';
import type { OttoProposal, SaveResult } from '@/lib/ottoActions';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  source?: AskIrisSource;
  notice?: string;
  streaming?: boolean;
  /** A change Otto proposes, shown as a card to confirm. */
  proposal?: OttoProposal;
  done?: SaveResult | 'discarded';
  /** Files attached to a user message. `saved` is set once in the Data Library. */
  files?: { id: string; name: string; size: number; saved?: boolean }[];
}

const ATTACH_ACCEPT = '.pdf,.docx,.txt,.md,.csv,.json,.html,.htm';
const MAX_FILE_MB = 15;
const MAX_FILE_TEXT = 12000; // characters of file text sent with one question
const SAVE_ASK = /\b(save|store|add|put|upload|keep|file)\b[^.?!]*\b(library|data library)\b|kütüphane(ye|ye kaydet)?|kitaplığa/i;

/** A short offline look at a file: size and its opening sentences. */
function quickLook(name: string, text: string, tr: boolean): string {
  const words = text.split(/\s+/).filter(Boolean).length;
  const opening = (text.replace(/\s+/g, ' ').match(/[^.!?]+[.!?]/g) ?? [text.slice(0, 300)]).slice(0, 3).join(' ').trim();
  return tr ? `• ${name}: yaklaşık ${words} kelime. Başı: "${opening.slice(0, 400)}"` : `• ${name}: about ${words} words. It opens: "${opening.slice(0, 400)}"`;
}

const COPY = {
  en: {
    title: 'Ask Otto',
    tag: "AI assistant in Dr. Osman Gültekin's style. Not Osman himself.",
    trainNote: 'Your conversations with Otto are saved and used to train and improve Otto.',
    hello: 'hey, welcome. what are we working on today?',
    sub: 'Ask me anything: partnerships, students, your IMG/IPI, or international education in general.',
    placeholder: 'Message Otto…',
    thinking: 'Thinking',
    attach: 'Attach a file',
    summarise: 'What is in this file? Give me the key points.',
    saveFile: 'Save to Data Library',
    savedFile: 'In the Data Library',
    tooBig: (n: string) => `${n} is over ${MAX_FILE_MB} MB.`,
    savedReply: (n: number) => `done, ${n === 1 ? 'the file is' : `${n} files are`} in your Data Library now. I'll use ${n === 1 ? 'it' : 'them'} when you ask me things.`,
    unreadable: (n: string) => `couldn't read ${n}. PDF, Word, text, CSV, JSON or HTML work best.`,
    offlineLook: "I'm offline, so here's just a quick look:",
    openLibrary: 'Open Data Library',
    suggestions: [
      'How does Harvard compare with Koç?',
      'Which partnerships are about to slip, and why?',
      'Who should we partner with next?',
      'Explain our IMG and IPI in plain words.',
    ],
    clear: 'New conversation',
  },
  tr: {
    title: "Otto'ya Sor",
    tag: "Dr. Osman Gültekin'in üslubunda bir yapay zekâ asistanı. Osman'ın kendisi değil.",
    trainNote: "Otto ile konuşmalarınız kaydedilir ve Otto'yu eğitmek ve geliştirmek için kullanılır.",
    hello: 'selam, hoş geldiniz. bugün neyle uğraşıyoruz?',
    sub: 'Ortaklıklar, öğrenciler, IMG/IPI ya da genel olarak uluslararası eğitim: ne isterseniz sorun.',
    placeholder: "Otto'ya yazın…",
    thinking: 'Düşünüyor',
    attach: 'Dosya ekle',
    summarise: 'Bu dosyada ne var? Ana noktaları söyle.',
    saveFile: 'Veri Kütüphanesine kaydet',
    savedFile: 'Veri Kütüphanesinde',
    tooBig: (n: string) => `${n} ${MAX_FILE_MB} MB'tan büyük.`,
    savedReply: (n: number) => `tamam, ${n === 1 ? 'dosya' : `${n} dosya`} artık Veri Kütüphanenizde. soru sorduğunuzda kullanırım.`,
    unreadable: (n: string) => `${n} okunamadı. PDF, Word, metin, CSV, JSON veya HTML en iyisi.`,
    offlineLook: 'çevrimdışıyım, o yüzden sadece hızlı bir bakış:',
    openLibrary: 'Veri Kütüphanesini aç',
    suggestions: [
      "Harvard, Koç ile nasıl karşılaştırılır?",
      'Hangi ortaklıklar zayıflamak üzere ve neden?',
      'Sıradaki ortağımız kim olmalı?',
      'IMG ve IPI değerlerimizi sade bir dille açıkla.',
    ],
    clear: 'Yeni sohbet',
  },
};

/** Otto's face (Dr. Osman Gültekin's illustrated portrait). */
function OttoFace({ className }: { className?: string }) {
  return <img src={OTTO.avatar} alt="" draggable={false} className={cn('rounded-full bg-white object-cover', className)} />;
}

function sourceLabel(source?: AskIrisSource, language?: string): { text: string; icon: typeof Cloud } | null {
  if (!source) return null;
  // Users see only whether Otto answered online or offline. Which model or
  // service wrote the answer stays internal (it is logged, never shown).
  const tr = language === 'tr';
  if (source === 'claude' || source === 'cloud') return { text: tr ? 'Çevrimiçi' : 'Online', icon: Cloud };
  return { text: tr ? 'Çevrimdışı' : 'Offline', icon: WifiOff };
}

/** Render an answer: paragraphs, "- " / "•" / "1." lists, faded footnotes. */
function Answer({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/);
  return (
    <div className="space-y-2.5">
      {blocks.map((block, bi) => {
        const lines = block.split('\n').filter((l) => l.trim());
        const isList = lines.length > 0 && lines.every((l) => /^\s*([•\-*]|\d+[.)])\s/.test(l));
        if (isList) {
          return (
            <ul key={bi} className="space-y-1.5">
              {lines.map((l, li) => (
                <li key={li} className="flex gap-2">
                  <span className="mt-[0.55em] h-1.5 w-1.5 shrink-0 rounded-full bg-primary/70" />
                  <span>{l.replace(/^\s*([•\-*]|\d+[.)])\s*/, '')}</span>
                </li>
              ))}
            </ul>
          );
        }
        const footnote = block.trim().startsWith('—');
        return (
          <p key={bi} className={cn('whitespace-pre-wrap', footnote && 'text-xs opacity-60')}>
            {block}
          </p>
        );
      })}
    </div>
  );
}

export function AskAI() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [attachError, setAttachError] = useState<string | null>(null);
  const fileStore = useRef(new Map<string, File>());
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const { selectedUniversity } = useUniversity();
  const { language } = useLanguage();
  const copy = language === 'tr' ? COPY.tr : COPY.en;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  // Personal accounts keep their chat history (the sample account does not).
  const { user } = useAuth();
  const historyUser = user && user.email !== 'demo@iris.local' ? user.id : null;
  const loadedFor = useRef<string | null>(null);
  useEffect(() => {
    loadedFor.current = null;
    setMessages([]);
    if (!historyUser) return;
    let alive = true;
    void import('@/lib/cloud').then(async ({ loadOttoChat }) => {
      const saved = await loadOttoChat(historyUser);
      if (!alive) return;
      if (saved?.messages?.length) setMessages(saved.messages as Message[]);
      loadedFor.current = historyUser;
    });
    return () => {
      alive = false;
    };
  }, [historyUser]);
  useEffect(() => {
    if (!historyUser || loadedFor.current !== historyUser || messages.some((m) => m.streaming)) return;
    const t = setTimeout(() => {
      const keep = messages.map(({ role, content, source, notice, done, files }) => ({
        role,
        content,
        source,
        notice,
        files,
        done: done ? (done === 'discarded' ? done : { ...done }) : undefined,
      }));
      void import('@/lib/cloud').then(({ saveOttoChat }) => saveOttoChat(historyUser, keep));
    }, 800);
    return () => clearTimeout(t);
  }, [messages, historyUser]);

  useEffect(() => {
    if (isOpen) setTimeout(() => inputRef.current?.focus(), 150);
  }, [isOpen]);

  const saveFileToLibrary = async (fileId: string) => {
    const file = fileStore.current.get(fileId);
    if (!file) return false;
    try {
      const { ingestFile, listDocuments } = await import('@/lib/libraryIndex');
      // The same file saved twice stays one document.
      const already = (await listDocuments()).some((d) => d.filename === file.name && d.size === file.size);
      if (!already) await ingestFile(file, { universityId: selectedUniversity?.id ?? null });
      setMessages((prev) => prev.map((m) => (m.files?.some((f) => f.id === fileId) ? { ...m, files: m.files.map((f) => (f.id === fileId ? { ...f, saved: true } : f)) } : m)));
      return true;
    } catch {
      return false;
    }
  };

  const pickFiles = (list: FileList | null) => {
    setAttachError(null);
    const picked = Array.from(list ?? []);
    const big = picked.find((f) => f.size > MAX_FILE_MB * 1024 * 1024);
    if (big) setAttachError(copy.tooBig(big.name));
    setAttachments((prev) => [...prev, ...picked.filter((f) => f.size <= MAX_FILE_MB * 1024 * 1024)].slice(0, 3));
  };

  const send = async (text?: string) => {
    const files = attachments;
    const question = (text ?? input).trim() || (files.length ? copy.summarise : '');
    if (!question || busy) return;
    setInput('');
    setAttachments([]);
    setAttachError(null);
    if (inputRef.current) inputRef.current.style.height = 'auto';
    const history = messages
      .filter((m) => !m.streaming && m.content)
      .map((m) => ({ role: m.role, content: m.content }));
    const fileMeta = files.map((f) => {
      const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
      fileStore.current.set(id, f);
      return { id, name: f.name, size: f.size };
    });
    setMessages((prev) => [
      ...prev,
      { role: 'user', content: question, files: fileMeta.length ? fileMeta : undefined },
      { role: 'assistant', content: '', streaming: true },
    ]);
    setBusy(true);
    const finish = (content: string, source: AskIrisSource, intent: string) => {
      setMessages((prev) => {
        const next = [...prev];
        next[next.length - 1] = { role: 'assistant', content, source };
        return next;
      });
      setBusy(false);
      void import('@/lib/cloud').then(({ logOttoConversation }) =>
        logOttoConversation({ question, reply: content, provider: 'otto-files', intent, language, institution: selectedUniversity?.name })
      );
    };

    // Attached files: save them to the Data Library when asked, otherwise read them.
    let fileBlock = '';
    const fileTexts: { name: string; text: string }[] = [];
    if (fileMeta.length) {
      if (SAVE_ASK.test(question)) {
        let saved = 0;
        for (const f of fileMeta) if (await saveFileToLibrary(f.id)) saved++;
        finish(saved ? copy.savedReply(saved) : copy.unreadable(fileMeta.map((f) => f.name).join(', ')), 'engine', 'files:save');
        return;
      }
      const { extractText } = await import('@/lib/libraryIndex');
      const problems: string[] = [];
      for (const f of files) {
        try {
          fileTexts.push({ name: f.name, text: (await extractText(f)).trim() });
        } catch {
          problems.push(f.name);
        }
      }
      if (!fileTexts.some((f) => f.text)) {
        finish(copy.unreadable(fileMeta.map((f) => f.name).join(', ')), 'engine', 'files:unreadable');
        return;
      }
      const share = Math.floor(MAX_FILE_TEXT / fileTexts.length);
      fileBlock = fileTexts
        .map((f) => `[Attached file: ${f.name}]\n${f.text.slice(0, share)}${f.text.length > share ? '\n[…file continues]' : ''}`)
        .join('\n\n');
      if (problems.length) fileBlock += `\n\n[Could not read: ${problems.join(', ')}]`;
    }

    // Requests to draft or record something get a card to confirm, not an AI answer.
    const actions = await import('@/lib/ottoActions');
    const kind = fileBlock ? null : actions.detectAction(question);
    const email = !fileBlock && actions.wantsEmail(question);
    if (!kind && email) {
      const content = actions.emailNote(language);
      setMessages((prev) => {
        const next = [...prev];
        next[next.length - 1] = { role: 'assistant', content, source: 'engine' };
        return next;
      });
      setBusy(false);
      void import('@/lib/cloud').then(({ logOttoConversation }) =>
        logOttoConversation({ question, reply: content, provider: 'otto-actions', intent: 'action:email', language, institution: selectedUniversity?.name })
      );
      return;
    }
    if (kind) {
      const built = await actions.buildProposal(kind, question, selectedUniversity?.id ?? null, language);
      const intro = 'error' in built ? built.error : actions.proposalIntro(built);
      const content = email ? `${intro}\n\n${actions.emailNote(language)}` : intro;
      setMessages((prev) => {
        const next = [...prev];
        next[next.length - 1] = { role: 'assistant', content, source: 'engine', proposal: 'error' in built ? undefined : built };
        return next;
      });
      setBusy(false);
      void import('@/lib/cloud').then(({ logOttoConversation }) =>
        logOttoConversation({ question, reply: content, provider: 'otto-actions', intent: `action:${kind}`, language, institution: selectedUniversity?.name })
      );
      return;
    }

    const result = await askIris(
      {
        message: fileBlock ? `${question}\n\nThe user attached these files. Answer from them.\n\n${fileBlock}` : question,
        university_id: selectedUniversity?.id,
        university_name: selectedUniversity?.name,
        language,
        history,
      },
      (delta) =>
        setMessages((prev) => {
          const next = [...prev];
          const last = next[next.length - 1];
          next[next.length - 1] = { ...last, content: last.content + delta };
          return next;
        })
    );

    // Offline, the built-in brain cannot read documents: give a quick look instead.
    if (fileBlock && !['claude', 'cloud', 'device'].includes(result.source)) {
      result.response = [copy.offlineLook, ...fileTexts.filter((f) => f.text).map((f) => quickLook(f.name, f.text, language === 'tr'))].join('\n');
    }
    setMessages((prev) => {
      const next = [...prev];
      next[next.length - 1] = {
        role: 'assistant',
        content: result.response,
        source: result.source,
        notice: result.notice,
      };
      return next;
    });
    setBusy(false);
    void import('@/lib/cloud').then(({ logOttoConversation }) =>
      logOttoConversation({
        question,
        reply: ottoStyle(result.response),
        provider: result.provider ?? result.source,
        intent: result.intent,
        language,
        institution: selectedUniversity?.name,
      })
    );
  };

  // The search palette (and anything else) can open Ask Otto with a question.
  const sendRef = useRef(send);
  sendRef.current = send;
  useEffect(() => {
    const onAsk = (e: Event) => {
      const question = (e as CustomEvent<{ question?: string }>).detail?.question;
      setIsOpen(true);
      if (question) void sendRef.current(question);
    };
    window.addEventListener('iris:ask', onAsk);
    return () => window.removeEventListener('iris:ask', onAsk);
  }, []);

  return (
    <>
      {/* Floating orb */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={copy.title}
        data-tour="ask"
        className={cn(
          'fixed right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full text-white transition-all active:scale-95',
          'bottom-[calc(env(safe-area-inset-bottom,0px)+6rem)] lg:bottom-6 lg:right-6',
          'bg-gradient-to-br from-primary via-blue-500 to-violet-500 p-[3px] hover:scale-105',
          'shadow-[0_10px_30px_-8px_hsl(var(--primary)/0.75)]',
          isOpen && 'pointer-events-none scale-75 opacity-0'
        )}
        title={copy.title}
      >
        <OttoFace className="h-full w-full" />
        <span className="absolute -bottom-0.5 -right-0.5 rounded-full bg-primary px-1.5 py-px text-[9px] font-bold uppercase tracking-wide text-white ring-2 ring-white">AI</span>
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label={copy.title}
          className={cn(
            'glass-strong fixed z-50 flex flex-col overflow-hidden rounded-[28px] animate-fade-in',
            'inset-x-2 bottom-[calc(env(safe-area-inset-bottom,0px)+0.5rem)] top-[calc(env(safe-area-inset-top,0px)+0.5rem)]',
            'lg:inset-x-auto lg:bottom-6 lg:right-6 lg:top-auto lg:h-[min(680px,calc(100dvh-7rem))] lg:w-[430px]'
          )}
        >
          {/* Header */}
          <div className="flex items-center gap-3 px-4 pb-2 pt-4">
            <span className="h-10 w-10 shrink-0 rounded-full bg-gradient-to-br from-primary via-blue-500 to-violet-500 p-[2px]">
              <OttoFace className="h-full w-full" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 font-semibold leading-tight">
                {copy.title}
                <span className="rounded-full bg-primary/10 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-primary">AI</span>
              </div>
              <div className="truncate text-[11px] text-muted-foreground" title={copy.tag}>{copy.tag}</div>
              {selectedUniversity && (
                <div className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                  <Building2 className="h-3 w-3 shrink-0" />
                  <span className="truncate">{selectedUniversity.name}</span>
                </div>
              )}
            </div>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => setMessages([])}
                disabled={busy}
                aria-label={copy.clear}
                title={copy.clear}
                className="glass-pill flex h-9 w-9 items-center justify-center text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close"
              className="glass-pill flex h-9 w-9 items-center justify-center text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Conversation */}
          <div ref={scrollRef} className="scrollbar-thin flex-1 overflow-y-auto px-4 py-3">
            {messages.length === 0 ? (
              <div className="flex min-h-full flex-col justify-end gap-4 pb-2">
                <div>
                  <div className="text-xl font-semibold tracking-tight">{copy.hello}</div>
                  <p className="mt-1 text-sm text-muted-foreground">{copy.sub}</p>
                </div>
                <DeviceModelCard language={language} />
                <div className="grid gap-2">
                  {copy.suggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => send(s)}
                      className="glass-pill rounded-2xl px-4 py-3 text-left text-sm transition hover:brightness-105 active:scale-[0.99]"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((m, i) => {
                  if (m.role === 'user') {
                    return (
                      <div key={i} className="flex flex-col items-end gap-1">
                        <div className="btn-liquid max-w-[85%] whitespace-pre-wrap rounded-[20px] rounded-br-md px-4 py-2.5 text-sm text-primary-foreground">
                          {m.content}
                        </div>
                        {m.files?.map((f) => (
                          <div key={f.id} className="glass-pill flex max-w-[85%] items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px]">
                            <FileText className="h-3.5 w-3.5 shrink-0 text-primary" />
                            <span className="truncate">{f.name}</span>
                            {f.saved ? (
                              <Link to="/library" className="flex shrink-0 items-center gap-0.5 text-emerald-700">
                                <Check className="h-3 w-3" />
                                {copy.savedFile}
                              </Link>
                            ) : (
                              fileStore.current.has(f.id) && (
                                <button type="button" onClick={() => void saveFileToLibrary(f.id)} className="shrink-0 font-medium text-primary">
                                  {copy.saveFile}
                                </button>
                              )
                            )}
                          </div>
                        ))}
                      </div>
                    );
                  }
                  const label = sourceLabel(m.source, language);
                  return (
                    <div key={i} className="flex flex-col items-start gap-1">
                      <div className="flex max-w-full items-end gap-2">
                      <OttoFace className="mb-0.5 h-7 w-7 shrink-0 ring-1 ring-black/5" />
                      <div className="glass max-w-[calc(92%-2.25rem)] rounded-[20px] rounded-bl-md px-4 py-3 text-sm leading-relaxed">
                        {m.streaming && !m.content ? (
                          <span className="flex items-center gap-2 text-muted-foreground">
                            {copy.thinking}
                            <span className="flex gap-1">
                              {[0, 1, 2].map((d) => (
                                <span
                                  key={d}
                                  className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary/70"
                                  style={{ animationDelay: `${d * 150}ms` }}
                                />
                              ))}
                            </span>
                          </span>
                        ) : (
                          <>
                            <Answer text={ottoStyle(m.content)} />
                            {m.streaming && (
                              <span className="ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 animate-pulse bg-primary" />
                            )}
                          </>
                        )}
                      </div>
                      </div>
                      {m.proposal && (
                        <div className="w-full pl-9">
                          <ActionCard
                            proposal={m.proposal}
                            done={m.done}
                            onDone={(result, final) =>
                              setMessages((prev) => prev.map((x, j) => (j === i ? { ...x, proposal: final, done: result } : x)))
                            }
                          />
                        </div>
                      )}
                      {label && !m.proposal && (
                        <div className="flex items-center gap-1 pl-11 pr-2 text-[11px] text-muted-foreground">
                          <label.icon className="h-3 w-3" />
                          {label.text}
                        </div>
                      )}

                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Composer */}
          <div className="p-3">
            {messages.length > 0 && <DeviceModelCard language={language} compact />}
            {(attachments.length > 0 || attachError) && (
              <div className="mb-1.5 flex flex-wrap gap-1.5 px-1">
                {attachments.map((f, k) => (
                  <span key={`${f.name}-${k}`} className="glass-pill flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px]">
                    <FileText className="h-3.5 w-3.5 text-primary" />
                    <span className="max-w-[180px] truncate">{f.name}</span>
                    <button type="button" aria-label="Remove" onClick={() => setAttachments((prev) => prev.filter((_, j) => j !== k))} className="text-muted-foreground hover:text-foreground">
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                {attachError && <span className="text-[11.5px] text-destructive">{attachError}</span>}
              </div>
            )}
            <div className="glass-pill flex items-end gap-2 rounded-[24px] p-1.5 pl-2">
              <input ref={fileInputRef} type="file" multiple accept={ATTACH_ACCEPT} className="hidden" onChange={(e) => { pickFiles(e.target.files); e.target.value = ''; }} />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={busy || attachments.length >= 3}
                aria-label={copy.attach}
                title={copy.attach}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition hover:text-foreground disabled:opacity-40"
              >
                <Paperclip className="h-[18px] w-[18px]" />
              </button>
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  e.target.style.height = 'auto';
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                placeholder={copy.placeholder}
                className="max-h-[120px] flex-1 resize-none bg-transparent py-2 text-[15px] outline-none placeholder:text-muted-foreground"
              />
              <button
                type="button"
                onClick={() => send()}
                disabled={busy || (!input.trim() && attachments.length === 0)}
                aria-label="Send"
                className="btn-liquid flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-primary-foreground transition disabled:opacity-40"
              >
                <ArrowUp className="h-5 w-5" />
              </button>
            </div>
            <p className="px-3 pt-1.5 text-center text-[10.5px] leading-snug text-muted-foreground">{copy.trainNote}</p>
          </div>
        </div>
      )}
    </>
  );
}
