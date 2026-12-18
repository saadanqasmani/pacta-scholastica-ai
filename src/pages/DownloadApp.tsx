import { useState } from 'react';
import { Download, KeyRound, Loader2, Monitor, Smartphone, Apple } from 'lucide-react';
import { PageHero } from '@/components/visual';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/LanguageContext';
import { siteApi } from '@/lib/siteApi';

interface AppDownload {
  platform: 'windows' | 'android';
  name: string;
  url: string;
  size: number;
  uploadedAt: string;
}

const COPY = {
  en: {
    title: 'Download the app',
    subtitle: 'IRIS for Windows and Android, for invited testers.',
    codeTitle: 'Enter your download code',
    codeDesc: 'Ask the IRIS team for the code. It is checked on our server.',
    placeholder: 'Download code',
    unlock: 'Show downloads',
    windows: 'Windows',
    windowsHow: 'Portable app: download, double-click, done. If Windows SmartScreen appears, choose "More info" then "Run anyway".',
    android: 'Android',
    androidHow: 'Download the .apk on your phone, tap it, and allow installing from your browser when Android asks. A newer build installs over the old one and keeps your data.',
    ios: 'iPhone and iPad',
    iosHow: 'Not available yet. An iOS app needs an Apple developer account and Apple’s review. Until then, open this page in Safari and choose Share → Add to Home Screen.',
    notReady: 'Not built yet. Check back soon.',
    built: 'Built',
    linksExpire: 'Links work for 30 minutes. Enter the code again for fresh ones.',
    offline: 'Downloads need an internet connection.',
  },
  tr: {
    title: 'Uygulamayı indir',
    subtitle: 'Davetli test kullanıcıları için Windows ve Android IRIS.',
    codeTitle: 'İndirme kodunu girin',
    codeDesc: 'Kodu IRIS ekibinden isteyin. Kod sunucumuzda kontrol edilir.',
    placeholder: 'İndirme kodu',
    unlock: 'İndirmeleri göster',
    windows: 'Windows',
    windowsHow: 'Taşınabilir uygulama: indirin, çift tıklayın, hazır. Windows SmartScreen çıkarsa "Ek bilgi" ve "Yine de çalıştır"ı seçin.',
    android: 'Android',
    androidHow: '.apk dosyasını telefonunuza indirin, dokunun ve Android sorduğunda tarayıcıdan yüklemeye izin verin. Yeni sürüm eskisinin üzerine kurulur ve verilerinizi korur.',
    ios: 'iPhone ve iPad',
    iosHow: 'Henüz yok. iOS uygulaması için Apple geliştirici hesabı ve Apple incelemesi gerekir. O zamana kadar bu sayfayı Safari’de açıp Paylaş → Ana Ekrana Ekle’yi seçin.',
    notReady: 'Henüz hazır değil. Yakında tekrar bakın.',
    built: 'Oluşturulma',
    linksExpire: 'Bağlantılar 30 dakika geçerlidir. Yenileri için kodu tekrar girin.',
    offline: 'İndirmek için internet bağlantısı gerekir.',
  },
};

const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(0)} MB`;

export default function DownloadApp() {
  const { language } = useLanguage();
  const t = language === 'tr' ? COPY.tr : COPY.en;
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [downloads, setDownloads] = useState<AppDownload[] | null>(null);

  const unlock = async () => {
    if (!code.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(siteApi('/api/iris/app'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      const data = (await res.json().catch(() => ({}))) as { downloads?: AppDownload[]; error?: string };
      if (!res.ok || !data.downloads) setError(data.error ?? t.offline);
      else setDownloads(data.downloads);
    } catch {
      setError(t.offline);
    } finally {
      setBusy(false);
    }
  };

  const item = (platform: 'windows' | 'android', Icon: typeof Monitor, title: string, how: string) => {
    const d = downloads?.find((x) => x.platform === platform);
    return (
      <Card key={platform}>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Icon className="h-5 w-5 text-primary" /> {title}
          </CardTitle>
          <CardDescription>{how}</CardDescription>
        </CardHeader>
        <CardContent>
          {d ? (
            <div className="flex flex-wrap items-center gap-3">
              <Button asChild>
                <a href={d.url} download={d.name} data-download={platform}>
                  <Download className="mr-1 h-4 w-4" /> {d.name.replace(/-[A-Za-z0-9]{20,}(?=\.\w+$)/, '')} ({mb(d.size)})
                </a>
              </Button>
              <span className="text-xs text-muted-foreground">
                {t.built} {new Date(d.uploadedAt).toLocaleString(language === 'tr' ? 'tr-TR' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
              </span>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">{t.notReady}</p>
          )}
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="max-w-3xl space-y-6">
      <PageHero icon={Download} title={t.title} subtitle={t.subtitle} tone="slate" />

      {!downloads ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="h-5 w-5" /> {t.codeTitle}
            </CardTitle>
            <CardDescription>{t.codeDesc}</CardDescription>
          </CardHeader>
          <CardContent>
            <form
              className="flex flex-wrap gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void unlock();
              }}
            >
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder={t.placeholder}
                autoComplete="off"
                spellCheck={false}
                className="max-w-xs"
                aria-label={t.placeholder}
              />
              <Button type="submit" disabled={busy || !code.trim()}>
                {busy && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
                {t.unlock}
              </Button>
            </form>
            {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
          </CardContent>
        </Card>
      ) : (
        <>
          {item('windows', Monitor, t.windows, t.windowsHow)}
          {item('android', Smartphone, t.android, t.androidHow)}
          <p className="text-xs text-muted-foreground">{t.linksExpire}</p>
        </>
      )}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Apple className="h-5 w-5 text-muted-foreground" /> {t.ios}
          </CardTitle>
          <CardDescription>{t.iosHow}</CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
