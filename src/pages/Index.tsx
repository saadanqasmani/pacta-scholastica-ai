import { useEffect, useState } from 'react';
import { UniversityFactsCard } from '@/components/universities/UniversityFactsCard';
import { useUniversity } from '@/contexts/UniversityContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { 
  Building2, Users, FileText, Plane, TrendingUp, Globe,
  ArrowUpRight, ArrowDownRight, CheckCircle, Clock, AlertTriangle,
  Sparkles, BarChart3, PieChart,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { ImgIpiCard } from '@/components/dashboard/ImgIpiCard';
import { AgendaCard } from '@/components/dashboard/AgendaCard';
import { Spotlights } from '@/components/dashboard/Spotlights';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend } from 'recharts';
import { PageHero, HeroStat, StatTile, MiniDonut, BarList, NetworkMap, MoreDetails, type MapPoint } from '@/components/visual';

interface DashboardStats {
  activePartnerships: number;
  pendingMOUs: number;
  signedMOUs: number;
  draftMOUs: number;
  incomingMobility: number;
  outgoingMobility: number;
  totalProjects: number;
  pendingRequests: number;
  unreadMessages: number;
}

interface MobilityByYear {
  year: string;
  incoming: number;
  outgoing: number;
}

interface MOUByStatus {
  name: string;
  value: number;
  color: string;
}

interface PartnerByRegion {
  region: string;
  count: number;
}

const Index = () => {
  const { selectedUniversity, isLoading: universityLoading } = useUniversity();
  const { t } = useLanguage();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [mobilityByYear, setMobilityByYear] = useState<MobilityByYear[]>([]);
  const [mouByStatus, setMouByStatus] = useState<MOUByStatus[]>([]);
  const [partnersByRegion, setPartnersByRegion] = useState<PartnerByRegion[]>([]);
  const [mapPoints, setMapPoints] = useState<MapPoint[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!selectedUniversity?.id) return;

    const fetchDashboardData = async () => {
      setIsLoading(true);
      try {
        const { data: mous } = await supabase
          .from('mous')
          .select('status, initiator_university_id, partner_university_id')
          .or(`initiator_university_id.eq.${selectedUniversity.id},partner_university_id.eq.${selectedUniversity.id}`);

        const { data: mobility } = await supabase
          .from('mobility_records')
          .select('direction, academic_year, student_count, partner_university_id')
          .eq('university_id', selectedUniversity.id);

        const { data: projects } = await supabase
          .from('partner_projects')
          .select('status')
          .eq('university_id', selectedUniversity.id);

        const { data: requests } = await supabase
          .from('partner_requests')
          .select('status')
          .eq('to_university_id', selectedUniversity.id);

        const { data: messages } = await supabase
          .from('partner_messages')
          .select('is_read')
          .eq('to_university_id', selectedUniversity.id)
          .eq('is_read', false);

        const partnerIds = new Set<string>();
        mobility?.forEach(m => partnerIds.add(m.partner_university_id));
        // Agreement partners count too, so the map shows the whole network.
        const weightById = new Map<string, number>();
        mobility?.forEach(m => weightById.set(m.partner_university_id, (weightById.get(m.partner_university_id) ?? 0) + m.student_count));
        mous?.forEach(m => {
          const other = m.initiator_university_id === selectedUniversity.id ? m.partner_university_id : m.initiator_university_id;
          if (other && other !== selectedUniversity.id) {
            partnerIds.add(other);
            weightById.set(other, (weightById.get(other) ?? 0) + 5);
          }
        });

        const uniquePartnerIds = Array.from(partnerIds);
        let partnerRegions: { region: string }[] = [];
        if (uniquePartnerIds.length > 0) {
          const { data: partners } = await supabase
            .from('universities')
            .select('id, name, country, region')
            .in('id', uniquePartnerIds);
          partnerRegions = partners || [];
          setMapPoints(
            (partners || []).map((p: { id: string; name: string; country: string }) => ({
              id: p.id,
              name: p.name,
              country: p.country,
              weight: weightById.get(p.id) ?? 1,
            }))
          );
        } else {
          setMapPoints([]);
        }

        // Status values follow the MOU schema: accepted = signed/active,
        // pending/revised/counter_proposed = awaiting a response.
        const signedMOUs = mous?.filter(m => m.status === 'accepted').length || 0;
        const pendingMOUs = mous?.filter(m => ['pending', 'revised', 'counter_proposed'].includes(m.status)).length || 0;
        const draftMOUs = mous?.filter(m => m.status === 'draft').length || 0;

        const incomingMobility = mobility?.filter(m => m.direction === 'incoming').reduce((sum, m) => sum + m.student_count, 0) || 0;
        const outgoingMobility = mobility?.filter(m => m.direction === 'outgoing').reduce((sum, m) => sum + m.student_count, 0) || 0;

        setStats({
          activePartnerships: signedMOUs,
          pendingMOUs,
          signedMOUs,
          draftMOUs,
          incomingMobility,
          outgoingMobility,
          totalProjects: projects?.length || 0,
          pendingRequests: requests?.filter(r => r.status === 'pending').length || 0,
          unreadMessages: messages?.length || 0,
        });

        const yearMap = new Map<string, { incoming: number; outgoing: number }>();
        mobility?.forEach(m => {
          const current = yearMap.get(m.academic_year) || { incoming: 0, outgoing: 0 };
          if (m.direction === 'incoming') {
            current.incoming += m.student_count;
          } else {
            current.outgoing += m.student_count;
          }
          yearMap.set(m.academic_year, current);
        });
        const sortedYears = Array.from(yearMap.entries())
          .sort((a, b) => a[0].localeCompare(b[0]))
          .map(([year, data]) => ({ year, ...data }));
        setMobilityByYear(sortedYears);

        setMouByStatus([
          { name: t('dashboard.draft'), value: draftMOUs, color: 'hsl(var(--muted-foreground))' },
          { name: t('dashboard.pending'), value: pendingMOUs, color: 'hsl(220 70% 50%)' },
          { name: t('dashboard.signed'), value: signedMOUs, color: 'hsl(var(--primary))' },
        ]);

        const regionMap = new Map<string, number>();
        partnerRegions.forEach(p => {
          const region = p.region || t('common.unknown');
          regionMap.set(region, (regionMap.get(region) || 0) + 1);
        });
        setPartnersByRegion(
          Array.from(regionMap.entries())
            .map(([region, count]) => ({ region, count }))
            .sort((a, b) => b.count - a.count)
        );

      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDashboardData();
  }, [selectedUniversity?.id]);

  if (universityLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-muted-foreground">{t('common.loading')}</div>
      </div>
    );
  }

  const mobilityBalance = stats ? stats.incomingMobility - stats.outgoingMobility : 0;
  const totalMobility = stats ? stats.incomingMobility + stats.outgoingMobility : 0;

  const totalMous = (stats?.signedMOUs ?? 0) + (stats?.pendingMOUs ?? 0) + (stats?.draftMOUs ?? 0);
  const yearTotals = mobilityByYear.map((y) => y.incoming + y.outgoing);
  const actionCount = (stats?.pendingRequests ?? 0) + (stats?.unreadMessages ?? 0);

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHero
        icon={Building2}
        title={t('dashboard.title')}
        subtitle={selectedUniversity?.name || t('dashboard.yourInstitution')}
        actions={
          <Button asChild>
            <Link to="/intelligence">
              <Sparkles className="mr-2 h-4 w-4" />
              {t('dashboard.marketIntelligence')}
            </Link>
          </Button>
        }
      >
        {selectedUniversity && (
          <>
            <HeroStat icon={Globe} value={selectedUniversity.country} label={selectedUniversity.type ?? ''} />
            {selectedUniversity.ranking ? <HeroStat icon={TrendingUp} value={`#${selectedUniversity.ranking}`} label={t('dashboard.rank')} tone="violet" /> : null}
            <HeroStat
              icon={Sparkles}
              value={<span className="capitalize">{selectedUniversity.internationalization_maturity}</span>}
              label={t('dashboard.internationalization')}
              tone="emerald"
            />
          </>
        )}
      </PageHero>

      {/* The two headline tools */}
      <Spotlights />

      {/* Key Metrics */}
      <div data-tour="metrics" className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4 xl:grid-cols-4">
        <StatTile
          icon={Users}
          label={t('dashboard.activePartnerships')}
          value={stats?.activePartnerships ?? '-'}
          hint={t('dashboard.viaSigned')}
          tone="blue"
          ring={totalMous ? { value: stats?.signedMOUs ?? 0, max: totalMous, title: 'Share of agreements signed' } : undefined}
          to="/partnerships"
        />
        <StatTile
          icon={FileText}
          label={t('dashboard.pendingMOUs')}
          value={stats?.pendingMOUs ?? '-'}
          hint={stats?.draftMOUs ? `+ ${stats.draftMOUs} ${t('dashboard.drafts')}` : t('dashboard.awaitingResponse')}
          tone="amber"
          ring={totalMous ? { value: stats?.pendingMOUs ?? 0, max: totalMous, title: 'Share of agreements pending' } : undefined}
          to="/mou"
        />
        <StatTile
          icon={Plane}
          label={t('dashboard.mobilityBalance')}
          value={totalMobility}
          hint={
            <span className="flex items-center gap-1">
              {stats?.incomingMobility ?? 0} {t('dashboard.in')} / {stats?.outgoingMobility ?? 0} {t('dashboard.out')}
              {mobilityBalance !== 0 && (mobilityBalance > 0 ? <ArrowDownRight className="h-3 w-3 text-emerald-600" /> : <ArrowUpRight className="h-3 w-3 text-amber-600" />)}
            </span>
          }
          tone="emerald"
          spark={yearTotals}
          to="/mobility"
        />
        <StatTile
          icon={AlertTriangle}
          label={t('dashboard.actionItems')}
          value={actionCount}
          hint={`${stats?.pendingRequests ?? 0} ${t('dashboard.requests')}, ${stats?.unreadMessages ?? 0} ${t('dashboard.messages')}`}
          tone={actionCount > 0 ? 'rose' : 'slate'}
          to="/partnerships"
        />
      </div>

      {/* Network map + MOU donut */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Globe className="h-4 w-4 text-primary" />
              Partner network
            </CardTitle>
            <CardDescription>Every partner by country. Bigger pins mean more students and agreements.</CardDescription>
          </CardHeader>
          <CardContent>
            <NetworkMap points={mapPoints} homeCountry={selectedUniversity?.country} homeLabel={selectedUniversity?.name ?? 'Home'} height={340} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <PieChart className="h-4 w-4 text-primary" />
              {t('dashboard.mouStatus')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {mouByStatus.some(m => m.value > 0) ? (
              <MiniDonut
                data={[
                  { label: t('dashboard.signed'), value: stats?.signedMOUs ?? 0, tone: 'blue' },
                  { label: t('dashboard.pending'), value: stats?.pendingMOUs ?? 0, tone: 'amber' },
                  { label: t('dashboard.draft'), value: stats?.draftMOUs ?? 0, tone: 'slate' },
                ]}
                centerLabel="MOUs"
              />
            ) : (
              <p className="py-8 text-center text-sm text-muted-foreground">{t('dashboard.noMOUData')}</p>
            )}
            <div>
              <p className="mb-2 flex items-center gap-2 text-sm font-medium">
                <Globe className="h-4 w-4 text-muted-foreground" /> {t('dashboard.partnersByRegion')}
              </p>
              {partnersByRegion.length > 0 ? (
                <BarList data={partnersByRegion.map(r => ({ label: r.region, value: r.count }))} limit={5} tone="violet" />
              ) : (
                <p className="text-sm text-muted-foreground">{t('dashboard.noPartnerData')}</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Agenda, IMG/IPI, mobility trend */}
      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div data-tour="agenda"><AgendaCard /></div>
        <ImgIpiCard />
        <Card className="md:col-span-2 lg:col-span-1">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart3 className="h-4 w-4 text-primary" />
              {t('dashboard.mobilityTrends')}
            </CardTitle>
            <CardDescription>{t('dashboard.studentExchangesByYear')}</CardDescription>
          </CardHeader>
          <CardContent>
            {mobilityByYear.length > 0 ? (
              <ChartContainer
                config={{
                  incoming: { label: t('dashboard.incoming'), color: 'hsl(221 83% 47%)' },
                  outgoing: { label: t('dashboard.outgoing'), color: 'hsl(38 92% 50%)' },
                }}
                className="h-[220px] w-full"
              >
                <BarChart data={mobilityByYear}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-muted" />
                  <XAxis dataKey="year" className="text-xs" tickLine={false} axisLine={false} />
                  <YAxis className="text-xs" width={28} tickLine={false} axisLine={false} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Legend />
                  <Bar dataKey="incoming" fill="hsl(221 83% 47%)" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="outgoing" fill="hsl(38 92% 50%)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ChartContainer>
            ) : (
              <div className="flex h-[220px] items-center justify-center text-muted-foreground">
                {t('dashboard.noMobilityData')}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Key figures, with sources, tucked behind a toggle on small screens */}
      <div data-tour="key-figures">
        <UniversityFactsCard universityId={selectedUniversity?.id} compact />
      </div>

      {/* Quick actions as icon cards */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { to: '/partners', icon: Users, label: t('dashboard.discoverPartners'), tone: 'bg-blue-100 text-blue-700' },
          { to: '/mobility', icon: Plane, label: t('dashboard.trackMobility'), tone: 'bg-emerald-100 text-emerald-700' },
          { to: '/mou', icon: FileText, label: t('dashboard.manageMOUs'), tone: 'bg-amber-100 text-amber-700' },
          { to: '/partnerships', icon: TrendingUp, label: `${t('dashboard.viewAllProjects')} (${stats?.totalProjects ?? 0})`, tone: 'bg-violet-100 text-violet-700' },
        ].map(({ to, icon: Icon, label, tone }) => (
          <Link key={to} to={to} className="glass group flex items-center gap-3 rounded-2xl p-3 transition-shadow hover:shadow-md">
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}>
              <Icon className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1 text-sm font-medium leading-tight">{label}</span>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
          </Link>
        ))}
      </div>

      <MoreDetails label="Status summary">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <span className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-emerald-600" />{stats?.signedMOUs ?? 0} {t('dashboard.activeAgreements')}</span>
          <span className="flex items-center gap-2"><Clock className="h-4 w-4 text-amber-600" />{stats?.pendingMOUs ?? 0} {t('dashboard.pendingReview')}</span>
          <span className="flex items-center gap-2"><Plane className="h-4 w-4 text-primary" />{totalMobility} {t('dashboard.totalExchanges')}</span>
          <span className="flex items-center gap-2"><TrendingUp className="h-4 w-4 text-primary" />{stats?.totalProjects ?? 0} {t('dashboard.activeProjects')}</span>
        </div>
      </MoreDetails>
    </div>
  );
};

export default Index;
