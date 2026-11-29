import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminAuth } from '@/contexts';
import { adminAPI } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { PageLoader } from '@/components/ui/PageLoader';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Phone, FileText, UserPlus, Clock, CheckCircle2, RefreshCw } from 'lucide-react';
import ApplicationDetailSheet from '@/components/admin/ApplicationDetailSheet.jsx';
import { invalidateApiGetCache } from '@/lib/api/apiGetCache';

// Modular Telecaller Components
import AssignedApplicationsTable from '@/components/admin/telecaller/AssignedApplicationsTable';

export default function TelecallerDashboard() {
  const navigate = useNavigate();
  const { admin } = useAdminAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [assignedApps, setAssignedApps] = useState([]);
  const [loadingApps, setLoadingApps] = useState(false);
  
  // Sheet state
  const [selectedAppId, setSelectedAppId] = useState(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [fillError, setFillError] = useState('');

  const fetchAssignedApps = useCallback(async () => {
    try {
      setLoadingApps(true);
      if(admin?.id) {
         const appsResponse = await adminAPI.getApplications({
           assigned_to: admin.id,
           status: 'incomplete',
         });
         if(appsResponse.status === 1) {
             setAssignedApps(appsResponse.data.applications);
         }
      }
    } catch (error) {
      console.error('Failed to fetch/filter apps:', error);
    } finally {
      setLoadingApps(false);
    }
  }, [admin]);

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      const response = await adminAPI.getDashboard();
      if (response.status === 1) {
        setStats(response.data.telecaller);
        await fetchAssignedApps();
      }
    } catch (error) {
      console.error('Failed to fetch dashboard stats:', error);
    } finally {
      setLoading(false);
    }
  }, [fetchAssignedApps]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const openSheet = useCallback((appId) => {
    setSelectedAppId(appId);
    setIsSheetOpen(true);
  }, []);

  const handleFill = useCallback((app) => {
    setFillError('');
    const leadId = app?.lead_id;
    if (!leadId) {
      setFillError('This application has no lead id yet. Refresh and try Fill again.');
      return;
    }
    navigate(`/admin/applications/fill/${encodeURIComponent(leadId)}`);
  }, [navigate]);

  const dashboardStats = useMemo(() => ([
    { title: 'New Leads', value: stats?.newLeads || 0, subtitle: 'Last 24h Registration', icon: UserPlus, color: 'blue' },
    { title: 'Drafts', value: stats?.incomplete || 0, subtitle: 'Over 2h Idle', icon: FileText, color: 'amber' },
    { title: 'My Worklist', value: stats?.assigned || 0, subtitle: 'Pending Action', icon: CheckCircle2, color: 'indigo' },
    { title: 'In Review', value: stats?.pendingReview || 0, subtitle: 'Submitted Apps', icon: Clock, color: 'emerald' },
  ]), [stats]);

  if (loading && !stats) {
    return <PageLoader text="Loading Telecaller Dashboard..." minHeight="min-h-screen" />;
  }

  return (
    <div className="min-h-screen bg-gray-50/30 pb-20 p-4 sm:p-4 lg:p-5 space-y-5 animate-in fade-in duration-500">
      
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
              <h1 className="text-3xl tracking-tight text-gray-900 font-medium">Telecaller Workstation</h1>
              <p className="text-sm font-medium text-gray-600 font-medium mt-1">Manage your assigned leads and complete application flow.</p>
          </div>
          <div className="flex items-center gap-3">
              <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => { invalidateApiGetCache(); fetchDashboardData(); }}
                  className="bg-white border-gray-100 text-gray-600 hover:text-blue-600 rounded-lg px-4 font-medium"
              >
                  <RefreshCw className={`w-3.5 h-3.5 mr-2 ${loading ? 'animate-spin' : ''}`} />
                  Sync Worklist
              </Button>
          </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {dashboardStats.map((stat, idx) => (
              <StatCard key={idx} {...stat} />
          ))}
      </div>

      {fillError ? (
        <div className="rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700 font-medium">
          {fillError}
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="space-y-4">
        <Tabs defaultValue="assigned" className="space-y-4">
          <TabsList className="bg-white border border-gray-100 p-1.5 rounded-lg h-14 flex items-stretch shadow-sm w-fit">
            <TabsTrigger value="assigned" className="rounded-lg px-5 flex items-center gap-2 text-xs font-medium tracking-wide transition-all data-[state=active]:bg-gray-50 data-[state=active]:text-blue-600 data-[state=active]:shadow-none border-none">
              Assigned Worklist
            </TabsTrigger>
            <TabsTrigger value="leads" className="rounded-lg px-5 flex items-center gap-2 text-xs font-medium tracking-wide transition-all data-[state=active]:bg-gray-50 data-[state=active]:text-blue-600 data-[state=active]:shadow-none border-none">
              Market Leads
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="assigned" className="space-y-4 outline-none">
              <AssignedApplicationsTable 
                  loading={loadingApps}
                  applications={assignedApps}
                  openSheet={openSheet}
                  handleFill={handleFill}
              />
          </TabsContent>
          
          <TabsContent value="leads" className="outline-none">
              <div className="h-[400px] flex flex-col items-center justify-center rounded-lg border border-dashed border-gray-200 bg-gray-50/30 p-12 text-center">
                  <div className="h-16 w-16 rounded-lg bg-white shadow-sm flex items-center justify-center mb-4">
                     <UserPlus className="w-8 h-8 text-blue-500 opacity-20" />
                  </div>
                  <h3 className="text-sm text-gray-900 font-medium tracking-tight mb-2">Lead Stream Coming Soon</h3>
                  <p className="text-[11px] text-gray-500 leading-relaxed max-w-[240px] font-medium">
                    Integration with external lead sources is in progress. Please focus on your assigned worklist for now.
                  </p>
              </div>
          </TabsContent>
        </Tabs>
      </div>

      <ApplicationDetailSheet 
        isOpen={isSheetOpen}
        onClose={() => setIsSheetOpen(false)}
        applicationId={selectedAppId}
        onUpdate={fetchDashboardData}
      />
    </div>
  );
}

// Internal Helper Components
function StatCard({ title, value, subtitle, icon: Icon, color }) {
    const colorStyles = {
        emerald: "bg-emerald-50 text-emerald-600 border-emerald-100",
        amber: "bg-amber-50 text-amber-600 border-amber-100",
        blue: "bg-blue-50 text-blue-600 border-blue-100",
        indigo: "bg-indigo-50 text-indigo-600 border-indigo-100",
    };

    return (
        <Card className={`border shadow-sm rounded-lg transition-all hover:scale-[1.02] active:scale-[0.98] ${colorStyles[color]}`}>
            <CardContent className="p-4">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-[10px] uppercase tracking-[0.2em] opacity-70 mb-1 font-medium">{title}</p>
                        <h3 className="text-2xl tracking-tighter text-slate-900 font-medium">{value}</h3>
                        <p className="text-[11px] opacity-60 mt-1 font-medium">{subtitle}</p>
                    </div>
                    <div className="p-3.5 rounded-lg bg-white shadow-sm border border-inherit">
                        <Icon className="w-5 h-5" />
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
