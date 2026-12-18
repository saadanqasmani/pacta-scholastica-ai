import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { UniversityProvider } from "@/contexts/UniversityContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { MainLayout } from "@/components/layout/MainLayout";
import Index from "./pages/Index";
import Profile from "./pages/Profile";
import Partners from "./pages/Partners";
import Mobility from "./pages/Mobility";
import MOUManagement from "./pages/MOUManagement";
import PartnershipManagement from "./pages/PartnershipManagement";
import Recruitment from "./pages/Recruitment";
import MarketIntelligence from "./pages/MarketIntelligence";
import Documentation from "./pages/Documentation";
import PartnerAnalytics from "./pages/PartnerAnalytics";
import Auth from "./pages/Auth";
import RegisterUniversity from "./pages/RegisterUniversity";
import Diagnostics from "./pages/Diagnostics";
import DataLibrary from "./pages/DataLibrary";
import AddUniversity from "./pages/AddUniversity";
import Settings from "./pages/Settings";
import DownloadApp from "./pages/DownloadApp";
import EarlyWarning from "./pages/EarlyWarning";
import Matchmaker from "./pages/Matchmaker";
import NotFound from "./pages/NotFound";
import { GuidedTour } from "@/components/tour/GuidedTour";
import { ExplainerHost } from "@/components/explainer/ExplainerHost";

const queryClient = new QueryClient();

const App = () => (
  <ThemeProvider attribute="class" defaultTheme="light" storageKey="iris-theme" enableSystem disableTransitionOnChange>
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <LanguageProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, "") || undefined}>
          <AuthProvider>
            <UniversityProvider>
              <Toaster />
              <Sonner />
              <Routes>
                <Route path="/auth" element={<Auth />} />
                <Route path="/register-university" element={<RegisterUniversity />} />
                <Route path="/" element={<ProtectedRoute><MainLayout><Index /></MainLayout></ProtectedRoute>} />
                <Route path="/early-warning" element={<ProtectedRoute><MainLayout><EarlyWarning /></MainLayout></ProtectedRoute>} />
                <Route path="/matchmaker" element={<ProtectedRoute><MainLayout><Matchmaker /></MainLayout></ProtectedRoute>} />
                <Route path="/profile" element={<ProtectedRoute><MainLayout><Profile /></MainLayout></ProtectedRoute>} />
                <Route path="/partners" element={<ProtectedRoute><MainLayout><Partners /></MainLayout></ProtectedRoute>} />
                <Route path="/mobility" element={<ProtectedRoute><MainLayout><Mobility /></MainLayout></ProtectedRoute>} />
                <Route path="/mou" element={<ProtectedRoute><MainLayout><MOUManagement /></MainLayout></ProtectedRoute>} />
                <Route path="/partnerships" element={<ProtectedRoute><MainLayout><PartnershipManagement /></MainLayout></ProtectedRoute>} />
                <Route path="/recruitment" element={<ProtectedRoute><MainLayout><Recruitment /></MainLayout></ProtectedRoute>} />
                <Route path="/intelligence" element={<ProtectedRoute><MainLayout><MarketIntelligence /></MainLayout></ProtectedRoute>} />
                <Route path="/partner-analytics" element={<ProtectedRoute><MainLayout><PartnerAnalytics /></MainLayout></ProtectedRoute>} />
                <Route path="/documentation" element={<ProtectedRoute><MainLayout><Documentation /></MainLayout></ProtectedRoute>} />
                <Route path="/diagnostics" element={<ProtectedRoute><MainLayout><Diagnostics /></MainLayout></ProtectedRoute>} />
                <Route path="/library" element={<ProtectedRoute><MainLayout><DataLibrary /></MainLayout></ProtectedRoute>} />
                <Route path="/add-university" element={<ProtectedRoute><MainLayout><AddUniversity /></MainLayout></ProtectedRoute>} />
                <Route path="/settings" element={<ProtectedRoute><MainLayout><Settings /></MainLayout></ProtectedRoute>} />
                <Route path="/download" element={<ProtectedRoute><MainLayout><DownloadApp /></MainLayout></ProtectedRoute>} />
                <Route path="*" element={<NotFound />} />
              </Routes>
              <GuidedTour />
              <ExplainerHost />
            </UniversityProvider>
          </AuthProvider>
        </BrowserRouter>
      </LanguageProvider>
    </TooltipProvider>
  </QueryClientProvider>
  </ThemeProvider>
);

export default App;
