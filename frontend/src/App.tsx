import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { Navigation, TabKey } from './components/Navigation';
import { OverviewView } from './views/OverviewView';
import { AttackReplayLabView } from './views/AttackReplayLabView';
import { RequestMonitorView } from './views/RequestMonitorView';
import { InvestigationView } from './views/InvestigationView';
import { IntentGraphView } from './views/IntentGraphView';
import { PolicyConfigView } from './views/PolicyConfigView';
import { api } from './api/client';
import { User, AuditEvent, MetricsSummary, PolicyConfig, ReplayScenarioInfo } from './types';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [demoUsers, setDemoUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [metrics, setMetrics] = useState<MetricsSummary | null>(null);
  const [recentEvents, setRecentEvents] = useState<AuditEvent[]>([]);
  const [policy, setPolicy] = useState<PolicyConfig | null>(null);
  const [scenarios, setScenarios] = useState<ReplayScenarioInfo[]>([]);
  const [investigationEvent, setInvestigationEvent] = useState<AuditEvent | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const loadInitialData = async () => {
    setLoading(true);
    try {
      const [users, mets, evts, pol, scens] = await Promise.all([
        api.getDemoUsers(),
        api.getAuditMetrics(),
        api.getAuditEvents({ limit: 100 }),
        api.getPolicy(),
        api.getReplayScenarios()
      ]);

      setDemoUsers(users);
      if (users.length > 0 && !currentUser) {
        // Default to Alice Vance
        const alice = users.find((u) => u.username === 'alice') || users[0];
        setCurrentUser(alice);
      }
      setMetrics(mets);
      setRecentEvents(evts);
      setPolicy(pol);
      setScenarios(scens);
    } catch (err) {
      console.error('Failed to load initial application state', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  const handleRefresh = async () => {
    setLoading(true);
    try {
      const [mets, evts, pol] = await Promise.all([
        api.getAuditMetrics(),
        api.getAuditEvents({ limit: 100 }),
        api.getPolicy()
      ]);
      setMetrics(mets);
      setRecentEvents(evts);
      setPolicy(pol);
    } catch (err) {
      console.error('Refresh failed', err);
    } finally {
      setLoading(false);
    }
  };

  const handleResetDemo = async () => {
    setLoading(true);
    try {
      await api.resetDemoState();
      await handleRefresh();
    } catch (err) {
      console.error('Reset failed', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectEventForInvestigation = (event: AuditEvent) => {
    setInvestigationEvent(event);
    setActiveTab('investigation');
  };

  return (
    <div className="min-h-screen bg-[#090a0f] text-zinc-200 flex flex-col font-sans selection:bg-teal-500/20 selection:text-teal-200">
      {/* Top Header */}
      <Header
        currentUser={currentUser}
        demoUsers={demoUsers}
        onSelectUser={(u) => setCurrentUser(u)}
        policy={policy}
        onRefresh={handleRefresh}
        onResetDemo={handleResetDemo}
        loading={loading}
      />

      {/* Navigation Sub-header */}
      <Navigation activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Main View Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6">
        {activeTab === 'overview' && (
          <OverviewView
            metrics={metrics}
            recentEvents={recentEvents}
            currentUser={currentUser}
            onRefreshData={handleRefresh}
            onNavigate={setActiveTab}
            onSelectEventForInvestigation={handleSelectEventForInvestigation}
          />
        )}

        {activeTab === 'replay' && (
          <AttackReplayLabView
            scenarios={scenarios}
            onRefreshData={handleRefresh}
          />
        )}

        {activeTab === 'monitor' && (
          <RequestMonitorView
            events={recentEvents}
            onRefresh={handleRefresh}
            onSelectEventForInvestigation={handleSelectEventForInvestigation}
          />
        )}

        {activeTab === 'investigation' && (
          <InvestigationView
            events={recentEvents}
            initialEvent={investigationEvent}
          />
        )}

        {activeTab === 'graph' && <IntentGraphView />}

        {activeTab === 'policy' && (
          <PolicyConfigView
            policy={policy}
            currentUser={currentUser}
            onPolicyUpdated={(p) => setPolicy(p)}
          />
        )}
      </main>

      {/* Enterprise Minimal Footer */}
      <footer className="border-t border-white/[0.06] bg-[#07080c] py-4 px-6 text-xs text-zinc-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-medium text-zinc-400">APISec Weave</span>
            <span className="text-zinc-700">•</span>
            <span>CyberShield 2026 Track 2 Solution</span>
            <span className="text-zinc-700">•</span>
            <span className="italic text-zinc-400">“Connect the access. Catch the abuse.”</span>
          </div>
          <div className="text-[11px] text-zinc-500 font-mono">
            Synthetic Banking Data • Local Execution Environment
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
