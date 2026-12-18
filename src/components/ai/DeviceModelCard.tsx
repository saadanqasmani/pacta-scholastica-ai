import { useEffect, useState } from 'react';
import { Cpu, Download, ShieldCheck, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  DEVICE_MODEL,
  checkDeviceSupport,
  deviceModelCached,
  deviceModelWanted,
  getDeviceState,
  startDeviceModel,
  stopDeviceModel,
  subscribeDevice,
  type DeviceState,
} from '@/lib/deviceModel';

const COPY = {
  en: {
    offer: 'Run Otto on this device',
    offerSub: 'Private: your questions never leave this device.',
    setUp: 'Set up',
    confirmTitle: 'Run Otto on this device?',
    confirmBody: `A one-time download of about ${DEVICE_MODEL.downloadLabel}. After that Otto answers right here, even offline, and no outside AI sees your questions. Needs a newer laptop or phone (about ${DEVICE_MODEL.memoryLabel} of graphics memory). Best on Wi-Fi.`,
    download: `Download (${DEVICE_MODEL.downloadLabel})`,
    notNow: 'Not now',
    downloading: 'Downloading Otto to this device',
    loading: 'Starting Otto on this device',
    stop: 'Stop',
    ready: 'Otto is running on this device',
    turnOff: 'Turn off',
    remove: 'Remove download',
    retry: 'Try again',
    cannot: "This device can't run Otto locally",
  },
  tr: {
    offer: "Otto'yu bu cihazda çalıştır",
    offerSub: 'Gizli: sorularınız bu cihazdan çıkmaz.',
    setUp: 'Kur',
    confirmTitle: "Otto bu cihazda çalışsın mı?",
    confirmBody: `Yaklaşık ${DEVICE_MODEL.downloadLabel} tek seferlik indirme. Sonrasında Otto burada, çevrimdışı bile yanıt verir ve sorularınızı hiçbir dış yapay zekâ görmez. Yeni bir dizüstü ya da telefon gerekir (yaklaşık ${DEVICE_MODEL.memoryLabel} grafik belleği). Wi-Fi önerilir.`,
    download: `İndir (${DEVICE_MODEL.downloadLabel})`,
    notNow: 'Şimdi değil',
    downloading: "Otto bu cihaza indiriliyor",
    loading: 'Otto bu cihazda başlatılıyor',
    stop: 'Durdur',
    ready: 'Otto bu cihazda çalışıyor',
    turnOff: 'Kapat',
    remove: 'İndirmeyi sil',
    retry: 'Tekrar dene',
    cannot: "Bu cihaz Otto'yu yerelde çalıştıramıyor",
  },
};

const HIDE_KEY = 'iris-otto-device-offer-hidden';

/**
 * The opt-in for Otto on this device, shown in the Ask Otto panel. `compact`
 * shows only the running or progress state (used once a chat has started).
 */
export function DeviceModelCard({ language, compact }: { language: string; compact?: boolean }) {
  const copy = language === 'tr' ? COPY.tr : COPY.en;
  const [s, setS] = useState<DeviceState>(getDeviceState());
  const [confirm, setConfirm] = useState(false);
  const [hidden, setHidden] = useState(() => {
    try {
      return sessionStorage.getItem(HIDE_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => subscribeDevice(setS), []);

  // Turned on before and already downloaded: load it from the cache. Never
  // start a download without the visitor agreeing to it.
  useEffect(() => {
    let live = true;
    void (async () => {
      if (getDeviceState().status !== 'off') return;
      if (!(await checkDeviceSupport()) || !live) return;
      if (deviceModelWanted() && (await deviceModelCached()) && live) void startDeviceModel();
    })();
    return () => {
      live = false;
    };
  }, []);

  if (s.status === 'unsupported') return null;

  if (s.status === 'downloading' || s.status === 'loading') {
    const pct = Math.round(s.progress * 100);
    return (
      <div className="mx-3 mb-1 rounded-2xl bg-primary/5 px-3 py-2 text-xs">
        <div className="flex items-center gap-2">
          <Cpu className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span className="flex-1 truncate">{s.status === 'downloading' ? copy.downloading : copy.loading}</span>
          <span className="tabular-nums text-muted-foreground">{pct}%</span>
          <button type="button" onClick={() => void stopDeviceModel()} className="font-medium text-primary hover:underline">
            {copy.stop}
          </button>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-primary/10" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${Math.max(2, pct)}%` }} />
        </div>
      </div>
    );
  }

  if (s.status === 'ready') {
    return (
      <div className="mx-3 mb-1 flex items-center gap-2 rounded-2xl bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-800">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
        <span className="flex-1 truncate">{copy.ready}</span>
        {!compact && (
          <>
            <button type="button" onClick={() => void stopDeviceModel()} className="font-medium hover:underline">
              {copy.turnOff}
            </button>
            <button type="button" onClick={() => void stopDeviceModel(true)} className="text-muted-foreground hover:underline">
              {copy.remove}
            </button>
          </>
        )}
      </div>
    );
  }

  if (s.status === 'error') {
    return (
      <div className="mx-3 mb-1 flex items-center gap-2 rounded-2xl bg-amber-500/10 px-3 py-1.5 text-xs text-amber-900">
        <Cpu className="h-3.5 w-3.5 shrink-0" />
        <span className="flex-1">{s.detail ?? copy.cannot}</span>
        <button type="button" onClick={() => void startDeviceModel()} className="font-medium hover:underline">
          {copy.retry}
        </button>
        <button type="button" onClick={() => void stopDeviceModel()} aria-label={copy.notNow} className="text-muted-foreground">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  // Off: offer it, only on the start screen, unless dismissed for this visit.
  if (compact || hidden) return null;

  if (confirm) {
    return (
      <div className="glass rounded-2xl p-3 text-sm">
        <div className="flex items-center gap-2 font-semibold">
          <Cpu className="h-4 w-4 text-primary" />
          {copy.confirmTitle}
        </div>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{copy.confirmBody}</p>
        <div className="mt-2.5 flex gap-2">
          <button
            type="button"
            onClick={() => {
              setConfirm(false);
              void startDeviceModel();
            }}
            className="btn-liquid flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-primary-foreground"
          >
            <Download className="h-3.5 w-3.5" />
            {copy.download}
          </button>
          <button type="button" onClick={() => setConfirm(false)} className="glass-pill rounded-full px-3.5 py-1.5 text-xs">
            {copy.notNow}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('glass-pill flex items-center gap-2 rounded-2xl px-3 py-2 text-xs')}>
      <Cpu className="h-4 w-4 shrink-0 text-primary" />
      <div className="min-w-0 flex-1">
        <div className="font-medium">{copy.offer}</div>
        <div className="truncate text-muted-foreground">{copy.offerSub}</div>
      </div>
      <button type="button" onClick={() => setConfirm(true)} className="rounded-full bg-primary/10 px-3 py-1 font-semibold text-primary hover:bg-primary/15">
        {copy.setUp}
      </button>
      <button
        type="button"
        aria-label={copy.notNow}
        onClick={() => {
          setHidden(true);
          try {
            sessionStorage.setItem(HIDE_KEY, '1');
          } catch {
            /* ignore */
          }
        }}
        className="text-muted-foreground hover:text-foreground"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
