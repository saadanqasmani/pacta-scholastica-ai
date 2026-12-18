import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { 
  Handshake, Building2, Sparkles, Loader2, RefreshCw, MessageSquare, FolderKanban, Inbox, Send, Check, X, Clock, TrendingUp, AlertTriangle, ArrowRight, Mail, Calendar, DollarSign
} from 'lucide-react';
import { useUniversity } from '@/contexts/UniversityContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { PartnerRequest, PartnerProject, PartnerMessage, University, PartnerROI } from '@/types/database';
import { useToast } from '@/hooks/use-toast';
import { MOUGeneratorDialog } from '@/components/partners/MOUGeneratorDialog';
import { MeetingRadar } from '@/components/partners/MeetingRadar';
import { PageHero, HeroStat, StatTile, MiniDonut, NetworkMap } from '@/components/visual';

interface PartnerWithData {
  university: University;
  projects: PartnerProject[];
  roi: PartnerROI[];
  messages: PartnerMessage[];
  mou_status?: string;
}

interface AIRecommendation {
  partner_name: string;
  action: 'expand' | 'maintain' | 'restructure' | 'pause';
  priority: 'high' | 'medium' | 'low';
  recommendation: string;
  next_steps: string;
  opportunity?: string;
  risk?: string;
}

export default function PartnershipManagement() {
  const { selectedUniversity, universities } = useUniversity();
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState('overview');
  const [isLoading, setIsLoading] = useState(true);
  const [partners, setPartners] = useState<PartnerWithData[]>([]);
  const [requests, setRequests] = useState<PartnerRequest[]>([]);
  const [allProjects, setAllProjects] = useState<PartnerProject[]>([]);
  const [allMessages, setAllMessages] = useState<PartnerMessage[]>([]);
  const [aiRecommendations, setAiRecommendations] = useState<AIRecommendation[]>([]);
  const [overallStrategy, setOverallStrategy] = useState('');
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [messageDialog, setMessageDialog] = useState<{ open: boolean; partnerId?: string; partnerName?: string }>({ open: false });
  const [newMessage, setNewMessage] = useState({ subject: '', message: '', type: 'general' });
  const [isSending, setIsSending] = useState(false);
  const [requestDialog, setRequestDialog] = useState<{ open: boolean; request?: PartnerRequest; action?: 'accept' | 'reject' }>({ open: false });
  const [mouGeneratorDialog, setMouGeneratorDialog] = useState<{ open: boolean; partnerId?: string; partnerName?: string; recommendation?: AIRecommendation }>({ open: false });

  useEffect(() => {
    if (selectedUniversity) fetchAllData();
  }, [selectedUniversity?.id]);

  const fetchAllData = async () => {
    if (!selectedUniversity) return;
    setIsLoading(true);
    try {
      const { data: projectsData } = await supabase.from('partner_projects').select('*').eq('university_id', selectedUniversity.id);
      setAllProjects((projectsData || []) as PartnerProject[]);
      const { data: messagesData } = await supabase.from('partner_messages').select('*').or(`from_university_id.eq.${selectedUniversity.id},to_university_id.eq.${selectedUniversity.id}`).order('created_at', { ascending: false });
      setAllMessages((messagesData || []) as PartnerMessage[]);
      const { data: requestsData } = await supabase.from('partner_requests').select('*').eq('to_university_id', selectedUniversity.id).eq('status', 'pending').order('created_at', { ascending: false });
      setRequests((requestsData || []) as PartnerRequest[]);
      const { data: roiData } = await supabase.from('partner_roi').select('*').eq('university_id', selectedUniversity.id);
      const { data: mousData } = await supabase.from('mous').select('*').or(`initiator_university_id.eq.${selectedUniversity.id},partner_university_id.eq.${selectedUniversity.id}`);

      const partnerIds = new Set<string>();
      (projectsData || []).forEach((p) => partnerIds.add(p.partner_university_id));
      (roiData || []).forEach((r) => partnerIds.add(r.partner_university_id));
      (mousData || []).forEach((m) => { if (m.initiator_university_id === selectedUniversity.id) partnerIds.add(m.partner_university_id); else partnerIds.add(m.initiator_university_id); });

      const partnersWithData: PartnerWithData[] = [];
      partnerIds.forEach(partnerId => {
        const uni = universities.find(u => u.id === partnerId);
        if (uni) {
          const partnerProjects = (projectsData || []).filter((p) => p.partner_university_id === partnerId) as PartnerProject[];
          const partnerRoi = (roiData || []).filter((r) => r.partner_university_id === partnerId) as PartnerROI[];
          const partnerMessages = (messagesData || []).filter((m) => m.from_university_id === partnerId || m.to_university_id === partnerId) as PartnerMessage[];
          const mou = (mousData || []).find((m) => (m.initiator_university_id === selectedUniversity.id && m.partner_university_id === partnerId) || (m.partner_university_id === selectedUniversity.id && m.initiator_university_id === partnerId));
          partnersWithData.push({ university: uni, projects: partnerProjects, roi: partnerRoi, messages: partnerMessages, mou_status: mou?.status });
        }
      });
      setPartners(partnersWithData);
    } catch (error) { console.error('Error fetching data:', error); } finally { setIsLoading(false); }
  };

  const generateAIRecommendations = async () => {
    if (!selectedUniversity || partners.length === 0) return;
    setIsGeneratingAI(true);
    try {
      const partnerSummary = partners.map(p => ({ name: p.university.name, country: p.university.country, projects_count: p.projects.length, mou_status: p.mou_status, satisfaction: p.roi.length > 0 ? (p.roi.reduce((sum, r) => sum + Number(r.satisfaction_score), 0) / p.roi.length).toFixed(1) : null }));
      const { data, error } = await supabase.functions.invoke('partner-advisor', { body: { partners: partnerSummary, university_name: selectedUniversity.name, language } });
      if (error) throw error;
      if (data?.recommendations) { setAiRecommendations(data.recommendations); setOverallStrategy(data.overall_strategy || ''); }
    } catch (error) { console.error('Error generating AI recommendations:', error); toast({ title: t('common.error'), description: 'Failed to generate AI recommendations', variant: 'destructive' }); } finally { setIsGeneratingAI(false); }
  };

  const handleSendMessage = async () => {
    if (!selectedUniversity || !messageDialog.partnerId || !newMessage.subject || !newMessage.message) return;
    setIsSending(true);
    try {
      const { error } = await supabase.from('partner_messages').insert({ from_university_id: selectedUniversity.id, to_university_id: messageDialog.partnerId, subject: newMessage.subject, message: newMessage.message, message_type: newMessage.type });
      if (error) throw error;
      toast({ title: t('partnerships.sent'), description: t('partnerships.sentDesc') });
      setMessageDialog({ open: false }); setNewMessage({ subject: '', message: '', type: 'general' }); fetchAllData();
    } catch (error) { console.error('Error sending message:', error); toast({ title: t('common.error'), variant: 'destructive' }); } finally { setIsSending(false); }
  };

  const handleRequestAction = async (action: 'accept' | 'reject') => {
    if (!requestDialog.request) return;
    try {
      const { error } = await supabase.from('partner_requests').update({ status: action === 'accept' ? 'accepted' : 'rejected', responded_at: new Date().toISOString() }).eq('id', requestDialog.request.id);
      if (error) throw error;
      toast({ title: action === 'accept' ? t('partnerships.accepted') : t('partnerships.rejected'), description: `${t('partnerships.requestUpdated')} ${action}ed` });
      setRequestDialog({ open: false }); fetchAllData();
    } catch (error) { console.error('Error updating request:', error); toast({ title: t('common.error'), variant: 'destructive' }); }
  };

  const getActionBadgeColor = (action: string) => {
    switch (action) {
      case 'expand': return 'bg-green-500/10 text-green-600';
      case 'maintain': return 'bg-blue-500/10 text-blue-600';
      case 'restructure': return 'bg-amber-500/10 text-amber-600';
      case 'pause': return 'bg-red-500/10 text-red-600';
      default: return 'bg-gray-500/10 text-gray-600';
    }
  };

  const getPriorityBadgeColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-500/10 text-red-600 border-red-300';
      case 'medium': return 'bg-amber-500/10 text-amber-600 border-amber-300';
      case 'low': return 'bg-green-500/10 text-green-600 border-green-300';
      default: return '';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-500/10 text-green-600';
      case 'planning': return 'bg-blue-500/10 text-blue-600';
      case 'completed': return 'bg-gray-500/10 text-gray-600';
      case 'paused': return 'bg-amber-500/10 text-amber-600';
      default: return '';
    }
  };

  if (isLoading) return <div className="flex h-64 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  const unreadMessages = allMessages.filter(m => m.to_university_id === selectedUniversity?.id && !m.is_read).length;
  const activeProjects = allProjects.filter(p => p.status === 'active').length;
  const STAGES = [['planning', 'Planning', 'sky'], ['active', 'Active', 'emerald'], ['paused', 'Paused', 'amber'], ['completed', 'Completed', 'violet'], ['cancelled', 'Cancelled', 'slate']] as const;
  const projectSlices = STAGES.map(([k, label, tone]) => ({ label, tone, value: allProjects.filter(p => p.status === k).length })).filter(d => d.value > 0);
  const partnerPoints = partners.map(p => ({ id: p.university.id, name: p.university.name, country: p.university.country, weight: 1 + p.projects.length }));

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHero icon={Handshake} title={t('partnerships.title')} subtitle="Projects, requests and messages with your partners." tone="blue">
        <HeroStat icon={Handshake} value={partners.length} label="partners" tone="blue" />
        <HeroStat icon={FolderKanban} value={allProjects.length} label="projects" tone="emerald" />
      </PageHero>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4 xl:grid-cols-4">
        <StatTile icon={Handshake} label={t('partnerships.activePartners')} value={partners.length} tone="blue" hint="with a signed MOU" />
        <StatTile icon={FolderKanban} label={t('partnerships.activeProjects')} value={activeProjects} tone="emerald"
          ring={{ value: activeProjects, max: allProjects.length || 1, title: 'Share of all projects' }} hint={`of ${allProjects.length} projects`} />
        <StatTile icon={Inbox} label={t('partnerships.pendingRequests')} value={requests.length} tone="amber" hint={requests.length ? 'waiting for you' : 'all clear'} />
        <StatTile icon={Mail} label={t('partnerships.unreadMessages')} value={unreadMessages} tone="violet" hint={unreadMessages ? 'to read' : 'inbox clear'} />
      </div>
      {(partners.length > 0 || allProjects.length > 0) && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Card className="min-w-0 lg:col-span-2"><CardContent className="p-4">
            <p className="mb-2 text-sm font-semibold">Active partners</p>
            <NetworkMap points={partnerPoints} homeCountry={selectedUniversity?.country} homeLabel={selectedUniversity?.name ?? 'Home'} height={260} />
          </CardContent></Card>
          <Card className="min-w-0"><CardContent className="p-4">
            <p className="mb-3 text-sm font-semibold">Projects by stage</p>
            {allProjects.length ? <MiniDonut data={projectSlices} center={allProjects.length} centerLabel="projects" /> : <p className="text-sm text-muted-foreground">No projects yet.</p>}
          </CardContent></Card>
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="h-auto max-w-full flex-wrap justify-start">
          <TabsTrigger value="overview">{t('partnerships.aiAdvisor')}</TabsTrigger>
          <TabsTrigger value="projects">{t('partnerships.projects')}</TabsTrigger>
          <TabsTrigger value="requests">{t('partnerships.requests')}{requests.length > 0 && <Badge variant="destructive" className="ml-2 h-5 w-5 rounded-full p-0 text-xs">{requests.length}</Badge>}</TabsTrigger>
          <TabsTrigger value="messages">{t('partnerships.messagesTab')}</TabsTrigger>
          <TabsTrigger value="meeting-radar">Meeting Radar<Badge variant="outline" className="ml-2 text-[10px] px-1.5 py-0">Beta</Badge></TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <CardTitle className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-primary" />{t('partnerships.aiPartnershipAdvisor')}</CardTitle>
                <Button onClick={generateAIRecommendations} disabled={isGeneratingAI || partners.length === 0}>
                  {isGeneratingAI ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <RefreshCw className="h-4 w-4 mr-2" />}{t('partnerships.generateRecommendations')}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {overallStrategy && (
                <div className="mb-6 rounded-lg border border-primary/20 bg-primary/5 p-4">
                  <h4 className="font-medium mb-2 flex items-center gap-2"><TrendingUp className="h-4 w-4" />{t('partnerships.overallStrategy')}</h4>
                  <p className="text-sm text-muted-foreground">{overallStrategy}</p>
                </div>
              )}
              {aiRecommendations.length > 0 ? (
                <div className="space-y-4">
                  {aiRecommendations.map((rec, idx) => (
                    <Card key={idx}><CardContent className="p-4"><div className="flex items-start justify-between gap-4"><div className="flex-1"><div className="flex items-center gap-2 mb-2"><h4 className="font-medium">{rec.partner_name}</h4><Badge className={getActionBadgeColor(rec.action)}>{rec.action}</Badge><Badge variant="outline" className={getPriorityBadgeColor(rec.priority)}>{rec.priority} {t('partnerships.priority')}</Badge></div><p className="text-sm text-muted-foreground mb-3">{rec.recommendation}</p><div className="grid gap-2 md:grid-cols-2"><div className="rounded-md bg-muted/50 p-2"><p className="text-xs font-medium text-muted-foreground mb-1">{t('partnerships.nextSteps')}</p><p className="text-sm">{rec.next_steps}</p></div>{rec.opportunity && <div className="rounded-md bg-green-500/5 p-2"><p className="text-xs font-medium text-green-600 mb-1">{t('partnerships.opportunity')}</p><p className="text-sm">{rec.opportunity}</p></div>}{rec.risk && <div className="rounded-md bg-red-500/5 p-2"><p className="text-xs font-medium text-red-600 mb-1">{t('partnerships.risk')}</p><p className="text-sm">{rec.risk}</p></div>}</div></div><Button variant="outline" size="sm" onClick={() => { const partner = partners.find(p => p.university.name === rec.partner_name); if (partner) setMouGeneratorDialog({ open: true, partnerId: partner.university.id, partnerName: partner.university.name, recommendation: rec }); }}><Handshake className="h-4 w-4 mr-1" />{t('partnerships.initiateMOU')}</Button></div></CardContent></Card>
                  ))}
                </div>
              ) : <div className="text-center py-8"><Sparkles className="h-12 w-12 text-muted-foreground/50 mx-auto mb-3" /><p className="text-muted-foreground">Click "{t('partnerships.generateRecommendations')}" to get AI insights</p></div>}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>{t('analytics.partnerPerformance')}</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-3">
                {partners.map((partner) => {
                  const avgSatisfaction = partner.roi.length > 0 ? partner.roi.reduce((sum, r) => sum + Number(r.satisfaction_score), 0) / partner.roi.length : 0;
                  return (
                    <div key={partner.university.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4">
                      <div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary"><Building2 className="h-5 w-5 text-muted-foreground" /></div><div><p className="font-medium">{partner.university.name}</p><p className="text-sm text-muted-foreground">{partner.university.country}</p></div></div>
                      <div className="flex items-center gap-4"><div className="text-right"><p className="text-sm font-medium">{partner.projects.length} {t('partnerships.projects')}</p><p className="text-xs text-muted-foreground">{avgSatisfaction > 0 ? `${avgSatisfaction.toFixed(1)}/5` : t('common.noData')}</p></div>{partner.mou_status && <Badge variant="outline" className="capitalize">{partner.mou_status}</Badge>}<Button variant="ghost" size="icon" onClick={() => setMessageDialog({ open: true, partnerId: partner.university.id, partnerName: partner.university.name })}><MessageSquare className="h-4 w-4" /></Button></div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="projects" className="space-y-4">
          <div className="grid gap-4">
            {allProjects.length > 0 ? allProjects.map((project) => {
              const partner = universities.find(u => u.id === project.partner_university_id);
              return (
                <Card key={project.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2"><h4 className="font-medium">{project.project_name}</h4><Badge className={getStatusColor(project.status)}>{project.status}</Badge><Badge variant="outline">{project.project_type}</Badge></div>
                        <p className="text-sm text-muted-foreground mb-2">{t('mou.partner')}: {partner?.name || 'Unknown'}</p>
                        {project.description && <p className="text-sm text-muted-foreground mb-3">{project.description}</p>}
                        <div className="space-y-2"><div className="flex items-center justify-between text-sm"><span>{t('partnerships.progress')}</span><span className="font-medium">{project.progress}%</span></div><Progress value={project.progress} /></div>
                        <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">{project.start_date && <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{new Date(project.start_date).toLocaleDateString()} - {project.end_date ? new Date(project.end_date).toLocaleDateString() : 'Ongoing'}</span>}{project.budget_usd && <span className="flex items-center gap-1"><DollarSign className="h-3 w-3" />${Number(project.budget_usd).toLocaleString()}</span>}</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            }) : <p className="text-center text-muted-foreground py-8">{t('partnerships.noProjects')}</p>}
          </div>
        </TabsContent>

        <TabsContent value="requests" className="space-y-4">
          {requests.length > 0 ? requests.map((request) => {
            const fromUni = universities.find(u => u.id === request.from_university_id);
            return (
              <Card key={request.id} className={request.priority === 'high' ? 'border-red-300' : ''}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2"><h4 className="font-medium">{request.subject}</h4><Badge variant="outline" className={getPriorityBadgeColor(request.priority)}>{request.priority}</Badge><Badge variant="secondary">{request.request_type}</Badge></div>
                      <p className="text-sm text-muted-foreground mb-2">{t('partnerships.from')}: <span className="font-medium">{fromUni?.name || 'Unknown'}</span></p>
                      <p className="text-sm text-muted-foreground mb-3">{request.message}</p>
                      <p className="text-xs text-muted-foreground"><Clock className="h-3 w-3 inline mr-1" />{new Date(request.created_at).toLocaleDateString()}</p>
                    </div>
                    <div className="flex gap-2"><Button variant="outline" size="sm" className="text-red-600" onClick={() => setRequestDialog({ open: true, request, action: 'reject' })}><X className="h-4 w-4 mr-1" />{t('partnerships.reject')}</Button><Button size="sm" onClick={() => setRequestDialog({ open: true, request, action: 'accept' })}><Check className="h-4 w-4 mr-1" />{t('partnerships.accept')}</Button></div>
                  </div>
                </CardContent>
              </Card>
            );
          }) : <Card><CardContent className="flex flex-col items-center justify-center py-12"><Inbox className="h-12 w-12 text-muted-foreground/50 mb-3" /><p className="text-muted-foreground">{t('partnerships.noRequests')}</p></CardContent></Card>}
        </TabsContent>

        <TabsContent value="messages" className="space-y-4">
          {allMessages.length > 0 ? allMessages.slice(0, 10).map((msg) => {
            const fromUni = universities.find(u => u.id === msg.from_university_id);
            const isIncoming = msg.to_university_id === selectedUniversity?.id;
            return (
              <Card key={msg.id} className={!msg.is_read && isIncoming ? 'border-primary/50' : ''}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className={`flex h-8 w-8 items-center justify-center rounded-full ${isIncoming ? 'bg-primary/10' : 'bg-secondary'}`}>{isIncoming ? <Inbox className="h-4 w-4 text-primary" /> : <Send className="h-4 w-4 text-muted-foreground" />}</div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1"><span className="font-medium">{msg.subject}</span>{!msg.is_read && isIncoming && <Badge variant="default" className="text-xs">New</Badge>}</div>
                      <p className="text-sm text-muted-foreground mb-2">{isIncoming ? t('partnerships.from') : t('partnerships.to')}: {fromUni?.name || 'Unknown'}</p>
                      <p className="text-sm text-muted-foreground">{msg.message}</p>
                      <p className="text-xs text-muted-foreground mt-2">{new Date(msg.created_at).toLocaleString()}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          }) : <p className="text-center text-muted-foreground py-8">{t('partnerships.noMessages')}</p>}
        </TabsContent>

        <TabsContent value="meeting-radar" className="space-y-4">
          <MeetingRadar />
        </TabsContent>
      </Tabs>

      <Dialog open={messageDialog.open} onOpenChange={() => setMessageDialog({ open: false })}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t('partnerships.sendMessage')}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2"><label className="text-sm font-medium">{t('partnerships.subject')}</label><Input value={newMessage.subject} onChange={(e) => setNewMessage({ ...newMessage, subject: e.target.value })} /></div>
            <div className="space-y-2"><label className="text-sm font-medium">{t('partnerships.messageContent')}</label><Textarea value={newMessage.message} onChange={(e) => setNewMessage({ ...newMessage, message: e.target.value })} rows={5} /></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setMessageDialog({ open: false })}>{t('common.cancel')}</Button><Button onClick={handleSendMessage} disabled={isSending || !newMessage.subject || !newMessage.message}>{isSending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}{t('partnerships.send')}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={requestDialog.open} onOpenChange={() => setRequestDialog({ open: false })}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>{requestDialog.action === 'accept' ? t('partnerships.accept') : t('partnerships.reject')}?</AlertDialogTitle></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel><AlertDialogAction onClick={() => handleRequestAction(requestDialog.action!)} className={requestDialog.action === 'reject' ? 'bg-destructive text-destructive-foreground' : ''}>{requestDialog.action === 'accept' ? t('partnerships.accept') : t('partnerships.reject')}</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {mouGeneratorDialog.partnerId && selectedUniversity && (() => {
        const partnerUni = universities.find(u => u.id === mouGeneratorDialog.partnerId);
        if (!partnerUni) return null;
        return <MOUGeneratorDialog open={mouGeneratorDialog.open} onOpenChange={(open) => setMouGeneratorDialog({ ...mouGeneratorDialog, open })} selectedUniversity={selectedUniversity} partnerUniversity={partnerUni} recommendation={mouGeneratorDialog.recommendation} onSuccess={fetchAllData} />;
      })()}
    </div>
  );
}
