import { useUniversity } from '@/contexts/UniversityContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Building2, MapPin, Users, GraduationCap, Globe2 } from 'lucide-react';
import { PageHero, HeroStat } from '@/components/visual';
import { HealthIndexCard } from '@/components/profile/HealthIndexCard';
import { StrengthsWeaknessesCard } from '@/components/profile/StrengthsWeaknessesCard';
import { DepartmentROICard } from '@/components/profile/DepartmentROICard';

export default function Profile() {
  const { selectedUniversity, isLoading } = useUniversity();
  const { t } = useLanguage();

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-muted-foreground">{t('common.loading')}</div>
      </div>
    );
  }

  if (!selectedUniversity) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-muted-foreground">{t('profile.selectUniversity')}</div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHero icon={Building2} title={selectedUniversity.name} subtitle={t('profile.subtitle')} tone="blue">
        <HeroStat icon={MapPin} value={selectedUniversity.country} label={selectedUniversity.region} tone="blue" />
        <HeroStat icon={Users} value={<span className="capitalize">{selectedUniversity.size}</span>} label={t('profile.institution')} tone="emerald" />
        <HeroStat icon={GraduationCap} value={<span className="capitalize">{selectedUniversity.type}</span>} label="type" tone="violet" />
        <HeroStat icon={Globe2} value={<span className="capitalize">{selectedUniversity.internationalization_maturity}</span>} label={t('dashboard.internationalization')} tone="amber" />
      </PageHero>

      <HealthIndexCard />
      <StrengthsWeaknessesCard />
      <DepartmentROICard />
    </div>
  );
}
