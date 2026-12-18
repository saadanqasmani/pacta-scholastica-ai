import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { useUniversity } from '@/contexts/UniversityContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { PageHero, HeroStat, StatTile, NetworkMap, ProgressRing, MiniDonut, MoreDetails, type Tone } from '@/components/visual';
import {
  TrendingUp, TrendingDown, AlertTriangle, CheckCircle, PauseCircle, XCircle,
  Globe, Users, Target, BarChart3, RefreshCw, Sparkles,
} from 'lucide-react';

interface MarketData {
  country: string;
  applications: number;
  offers: number;
  enrollments: number;
  capacity: number;
  agentDriven: number;
  organic: number;
  conversionRate: number;
  offerAcceptanceRate: number;
  overOfferingRatio: number;
  wasteRatio: number;
}

interface MarketRecommendation {
  country: string;
  action: 'scale' | 'pause' | 'exit';
  confidence: number;
  reasoning: string;
  riskLevel: 'low' | 'medium' | 'high';
  keyMetrics: {
    conversionEfficiency: number;
    recruitmentQuality: number;
    capacityAlignment: number;
  };
}

interface MarketAnalysis {
  markets: MarketData[];
  recommendations: MarketRecommendation[];
  summary: {
    totalApplications: number;
    averageConversion: number;
    marketsToScale: number;
    marketsToPause: number;
    marketsToExit: number;
  };
  generatedAt: string;
}

export default function MarketIntelligence() {
  const { selectedUniversity } = useUniversity();
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const [analysis, setAnalysis] = useState<MarketAnalysis | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const generateAnalysis = async () => {
    if (!selectedUniversity?.id) return;
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('market-intelligence', {
        body: { university_id: selectedUniversity.id, language },
      });
      if (error) throw error;
      if (data.error) throw new Error(data.error);
      setAnalysis(data.analysis);
      toast({ title: t('intelligence.analysisComplete'), description: t('intelligence.analysisCompleteDesc') });
    } catch (err) {
      const message = err instanceof Error ? err.message : t('intelligence.analysisFailed');
      toast({ title: t('intelligence.analysisError'), description: message, variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (selectedUniversity?.id) generateAnalysis();
  }, [selectedUniversity?.id]);

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'scale': return <TrendingUp className="h-4 w-4" />;
      case 'pause': return <PauseCircle className="h-4 w-4" />;
      case 'exit': return <XCircle className="h-4 w-4" />;
      default: return <Target className="h-4 w-4" />;
    }
  };

  const getActionColor = (action: string) => {
    switch (action) {
      case 'scale': return 'bg-green-500/10 text-green-600 border-green-500/20';
      case 'pause': return 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20';
      case 'exit': return 'bg-red-500/10 text-red-600 border-red-500/20';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'low': return 'bg-green-500/10 text-green-600';
      case 'medium': return 'bg-yellow-500/10 text-yellow-600';
      case 'high': return 'bg-red-500/10 text-red-600';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const ACTION_TONE: Record<MarketRecommendation['action'], Tone> = { scale: 'emerald', pause: 'amber', exit: 'rose' };
  const marketPoints = (analysis?.recommendations ?? []).map((r) => {
    const m = analysis?.markets.find((x) => x.country === r.country);
    return { id: r.country, name: r.country, country: r.country, weight: m?.applications ?? 1, tone: ACTION_TONE[r.action], detail: `${r.action} · ${r.confidence}% confidence` };
  });
  const actionSlices = (['scale', 'pause', 'exit'] as const).map((a) => ({
    label: a[0].toUpperCase() + a.slice(1), tone: ACTION_TONE[a], value: (analysis?.recommendations ?? []).filter((r) => r.action === a).length,
  })).filter((d) => d.value > 0);

  if (!selectedUniversity) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">{t('intelligence.selectUniversity')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHero
        icon={Globe}
        title={t('intelligence.title')}
        subtitle={<>Which recruitment markets to scale, pause or exit for <b className="text-foreground">{selectedUniversity.name}</b></>}
        tone="violet"
        actions={
          <Button onClick={generateAnalysis} disabled={isLoading}>
            {isLoading ? (
              <><RefreshCw className="mr-2 h-4 w-4 animate-spin" />{t('recruitment.analyzing')}</>
            ) : (
              <><Sparkles className="mr-2 h-4 w-4" />{t('intelligence.refreshAnalysis')}</>
            )}
          </Button>
        }
      >
        {analysis && <>
          <HeroStat icon={Globe} value={analysis.markets.length} label="markets" tone="violet" />
          <HeroStat icon={TrendingUp} value={analysis.summary.marketsToScale} label="to scale" tone="emerald" />
        </>}
      </PageHero>

      {analysis && (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4 xl:grid-cols-4">
            <StatTile icon={BarChart3} label={t('intelligence.totalApplications')} value={analysis.summary.totalApplications.toLocaleString()} tone="blue" hint="all markets" />
            <StatTile icon={TrendingUp} label={t('intelligence.avgConversion')} value={`${analysis.summary.averageConversion.toFixed(1)}%`} tone="emerald"
              ring={{ value: analysis.summary.averageConversion, max: 100, title: 'Applications that enrol' }} hint="applications to enrolment" />
            <StatTile icon={PauseCircle} label={t('intelligence.marketsToPause')} value={analysis.summary.marketsToPause} tone="amber" hint="review first" />
            <StatTile icon={XCircle} label={t('intelligence.marketsToExit')} value={analysis.summary.marketsToExit} tone="rose" hint="low return" />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Card className="min-w-0 lg:col-span-2"><CardContent className="p-4">
              <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><Globe className="h-4 w-4 text-violet-600" />Market map</p>
              <NetworkMap points={marketPoints} homeCountry={selectedUniversity.country} homeLabel={selectedUniversity.name} height={280} tone="violet" />
              <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-600" />Scale</span>
                <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-600" />Pause</span>
                <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-rose-600" />Exit</span>
              </div>
            </CardContent></Card>
            <Card className="min-w-0"><CardContent className="p-4">
              <p className="mb-3 text-sm font-semibold">Recommended actions</p>
              <MiniDonut data={actionSlices} center={analysis.recommendations.length} centerLabel="markets" />
            </CardContent></Card>
          </div>

          <Tabs defaultValue="recommendations" className="space-y-4">
            <TabsList>
              <TabsTrigger value="recommendations">{t('intelligence.recommendations')}</TabsTrigger>
              <TabsTrigger value="metrics">{t('intelligence.metrics')}</TabsTrigger>
            </TabsList>

            <TabsContent value="recommendations" className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {analysis.recommendations.map((rec) => (
                  <Card key={rec.country} className="relative overflow-hidden">
                    <div className={`absolute top-0 left-0 w-1 h-full ${
                      rec.action === 'scale' ? 'bg-green-500' : rec.action === 'pause' ? 'bg-yellow-500' : 'bg-red-500'
                    }`} />
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Globe className="h-4 w-4 text-muted-foreground" />
                          <CardTitle className="text-lg">{rec.country}</CardTitle>
                        </div>
                        <Badge className={getActionColor(rec.action)}>
                          {getActionIcon(rec.action)}
                          <span className="ml-1 capitalize">{rec.action}</span>
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-center gap-3">
                        <ProgressRing value={rec.confidence} max={100} size={56} stroke={6} tone={ACTION_TONE[rec.action]} label={`${rec.confidence}%`} title={t('intelligence.confidence')} />
                        <p className="line-clamp-3 text-sm text-muted-foreground">{rec.reasoning}</p>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">{t('intelligence.risk')}</span>
                        <Badge variant="outline" className={getRiskColor(rec.riskLevel)}>
                          {rec.riskLevel === 'high' && <AlertTriangle className="h-3 w-3 mr-1" />}
                          {rec.riskLevel === 'low' && <CheckCircle className="h-3 w-3 mr-1" />}
                          <span className="capitalize">{rec.riskLevel}</span>
                        </Badge>
                      </div>
                      <MoreDetails label="Key metrics"><div className="space-y-2">
                        <div className="flex justify-between text-xs">
                          <span className="text-muted-foreground">{t('intelligence.conversionEfficiency')}</span>
                          <span className="font-medium">{rec.keyMetrics.conversionEfficiency}%</span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-muted-foreground">{t('intelligence.recruitmentQuality')}</span>
                          <span className="font-medium">{rec.keyMetrics.recruitmentQuality}%</span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-muted-foreground">{t('intelligence.capacityAlignment')}</span>
                          <span className="font-medium">{rec.keyMetrics.capacityAlignment}%</span>
                        </div>
                        <p className="text-xs">{rec.reasoning}</p>
                      </div></MoreDetails>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="metrics" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5" />{t('intelligence.marketPerformance')}
                  </CardTitle>
                  <CardDescription>{t('intelligence.detailedBreakdown')}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left py-3 px-2 font-medium">{t('analytics.country')}</th>
                          <th className="text-right py-3 px-2 font-medium">{t('intelligence.applications')}</th>
                          <th className="text-right py-3 px-2 font-medium">{t('intelligence.offers')}</th>
                          <th className="text-right py-3 px-2 font-medium">{t('intelligence.enrollments')}</th>
                          <th className="text-right py-3 px-2 font-medium">{t('intelligence.conversionPct')}</th>
                          <th className="text-right py-3 px-2 font-medium">{t('intelligence.overOffering')}</th>
                          <th className="text-right py-3 px-2 font-medium">{t('intelligence.wasteRatio')}</th>
                          <th className="text-right py-3 px-2 font-medium">{t('intelligence.agentPct')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {analysis.markets.map((market) => (
                          <tr key={market.country} className="border-b hover:bg-muted/50">
                            <td className="py-3 px-2 font-medium">{market.country}</td>
                            <td className="text-right py-3 px-2">{market.applications.toLocaleString()}</td>
                            <td className="text-right py-3 px-2">{market.offers.toLocaleString()}</td>
                            <td className="text-right py-3 px-2">{market.enrollments.toLocaleString()}</td>
                            <td className="text-right py-3 px-2">
                              <span className={market.conversionRate >= 20 ? 'text-green-600' : market.conversionRate >= 10 ? 'text-yellow-600' : 'text-red-600'}>
                                {market.conversionRate.toFixed(1)}%
                              </span>
                            </td>
                            <td className="text-right py-3 px-2">
                              <span className={market.overOfferingRatio <= 1.2 ? 'text-green-600' : market.overOfferingRatio <= 1.5 ? 'text-yellow-600' : 'text-red-600'}>
                                {market.overOfferingRatio.toFixed(2)}x
                              </span>
                            </td>
                            <td className="text-right py-3 px-2">
                              <span className={market.wasteRatio <= 30 ? 'text-green-600' : market.wasteRatio <= 50 ? 'text-yellow-600' : 'text-red-600'}>
                                {market.wasteRatio.toFixed(0)}%
                              </span>
                            </td>
                            <td className="text-right py-3 px-2">
                              {((market.agentDriven / (market.agentDriven + market.organic)) * 100).toFixed(0)}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              <div className="grid gap-4 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Users className="h-4 w-4" />{t('intelligence.channelQuality')}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {analysis.markets.slice(0, 5).map((market) => {
                      const agentPct = (market.agentDriven / (market.agentDriven + market.organic)) * 100;
                      return (
                        <div key={market.country} className="space-y-1">
                          <div className="flex justify-between text-sm">
                            <span>{market.country}</span>
                            <span className="text-muted-foreground">
                              {agentPct.toFixed(0)}% Agent / {(100 - agentPct).toFixed(0)}% Organic
                            </span>
                          </div>
                          <div className="flex h-2 rounded-full overflow-hidden bg-muted">
                            <div className="bg-blue-500" style={{ width: `${agentPct}%` }} />
                            <div className="bg-green-500" style={{ width: `${100 - agentPct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4" />{t('intelligence.highRiskMarkets')}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {analysis.recommendations
                        .filter((r) => r.riskLevel === 'high')
                        .map((rec) => (
                          <div key={rec.country} className="flex items-center justify-between p-3 rounded-lg bg-red-500/5 border border-red-500/10">
                            <div>
                              <p className="font-medium">{rec.country}</p>
                              <p className="text-xs text-muted-foreground">{rec.reasoning.slice(0, 60)}...</p>
                            </div>
                            <Badge variant="outline" className="bg-red-500/10 text-red-600">{rec.action}</Badge>
                          </div>
                        ))}
                      {analysis.recommendations.filter((r) => r.riskLevel === 'high').length === 0 && (
                        <p className="text-sm text-muted-foreground text-center py-4">{t('intelligence.noHighRisk')}</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </>
      )}

      {isLoading && !analysis && (
        <div className="flex flex-col items-center justify-center py-12 space-y-4">
          <RefreshCw className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">{t('intelligence.generatingReport')}</p>
        </div>
      )}
    </div>
  );
}
