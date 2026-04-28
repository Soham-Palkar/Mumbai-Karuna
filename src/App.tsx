import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/layout/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import PendingApproval from './pages/PendingApproval';
import Overview from './pages/Overview';
import CommunityNeeds from './pages/CommunityNeeds';
import Volunteers from './pages/Volunteers';
import TaskMatching from './pages/TaskMatching';
import Reports from './pages/Reports';
import Profile from './pages/Profile';
import CheckIn from './pages/CheckIn';
import Onboarding from './pages/Onboarding';
import AuditLog from './pages/AuditLog';
import NotificationBell from './components/layout/NotificationBell';
import { LogOut, Menu, X, LayoutDashboard, HeartHandshake, Users, ClipboardList, BarChart3, UserCircle, History } from 'lucide-react';
import { signOut } from './firebase/auth';
import { useAuth } from './context/AuthContext';
import { requestNotificationPermission } from './firebase/messaging';

function MainLayout({ children }: { children: React.ReactNode }) {
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const { user, profile, role } = useAuth();

  useEffect(() => {
    if (user && profile?.onboardingComplete && !profile?.fcmToken) {
      requestNotificationPermission(user.uid);
    }
  }, [user, profile]);

  const navItems = [
    { name: 'Overview', path: '/', icon: LayoutDashboard, roles: ['admin', 'coordinator', 'volunteer'] },
    { name: 'Community Needs', path: '/needs', icon: HeartHandshake, roles: ['admin', 'coordinator', 'volunteer'] },
    { name: 'Volunteers', path: '/volunteers', icon: Users, roles: ['admin', 'coordinator'] },
    { name: 'Task Matching', path: '/tasks', icon: ClipboardList, roles: ['admin', 'coordinator', 'volunteer'] },
    { name: 'Reports', path: '/reports', icon: BarChart3, roles: ['admin', 'coordinator'] },
    { name: 'Audit Log', path: '/admin/audit', icon: History, roles: ['admin'] },
    { name: 'Profile', path: '/profile', icon: UserCircle, roles: ['admin', 'coordinator', 'volunteer'] },
  ];

  const filteredNavItems = navItems.filter(item => 
    item.roles.includes(role || 'volunteer')
  );

  return (
    <div className="min-h-screen bg-[var(--color-background-secondary)] flex">
      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-white flat-border-r transform transition-transform duration-300 lg:relative lg:translate-x-0
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="h-full flex flex-col">
          <div className="p-6 flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold tracking-tight">Mumbai Karuna</h1>
              <p className="text-[10px] font-bold text-[var(--color-accent)] uppercase tracking-widest leading-none mt-1">NGO Coordination</p>
            </div>
            <button onClick={() => setSidebarOpen(false)} className="lg:hidden p-1 text-[var(--color-text-secondary)]">
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="flex-1 px-4 space-y-1 mt-4">
            {filteredNavItems.map((item) => (
              <a
                key={item.name}
                href={item.path}
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-background-tertiary)] hover:text-[var(--color-text-primary)] transition-all"
                onClick={(e) => {
                  e.preventDefault();
                  window.history.pushState({}, '', item.path);
                  const navEvent = new PopStateEvent('popstate');
                  window.dispatchEvent(navEvent);
                  setSidebarOpen(false);
                }}
              >
                <item.icon className="w-5 h-5" />
                {item.name}
              </a>
            ))}
          </nav>

          <div className="p-4 border-t border-[var(--color-border-tertiary)]">
            <div className="px-4 py-4 bg-[var(--color-background-secondary)] rounded-2xl mb-4 space-y-3">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="w-10 h-10 rounded-xl bg-[var(--color-accent)] flex items-center justify-center text-white font-bold text-sm shadow-sm ring-2 ring-white">
                    {profile?.name?.[0] || 'U'}
                  </div>
                  <div className="absolute -bottom-1 -right-1 bg-amber-500 text-white text-[8px] font-black w-4 h-4 rounded-full flex items-center justify-center border-2 border-white shadow-sm">
                    {Math.floor((profile?.points || 0) / 100) + 1}
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold truncate leading-tight">{profile?.name || 'User'}</p>
                  <p className="text-[9px] text-[var(--color-text-secondary)] uppercase font-bold tracking-wider">{profile?.role || 'Volunteer'}</p>
                </div>
              </div>
              
              <div className="space-y-1">
                <div className="flex justify-between items-center text-[8px] font-black uppercase tracking-widest text-gray-400">
                  <span>Level {Math.floor((profile?.points || 0) / 100) + 1}</span>
                  <span>{profile?.points || 0} / {((Math.floor((profile?.points || 0) / 100) + 1) * 100)} Total Pts</span>
                </div>
                <div className="h-1.5 w-full bg-gray-200 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-amber-500 rounded-full transition-all duration-1000"
                    style={{ width: `${(profile?.points || 0) % 100}%` }}
                  />
                </div>
                <p className="text-[7px] text-gray-400 font-bold uppercase text-right">{(profile?.points || 0) % 100}% to next level</p>
              </div>
            </div>
            <button 
              onClick={() => signOut()}
              className="flex items-center gap-3 px-4 py-3 w-full rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50 transition-all"
            >
              <LogOut className="w-5 h-5" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white flat-border-b flex items-center justify-between px-6 sticky top-0 z-30">
          <button onClick={() => setSidebarOpen(true)} className="p-2 -ml-2 text-[var(--color-text-secondary)] lg:hidden">
            <Menu className="w-6 h-6" />
          </button>
          
          <div className="flex items-center lg:hidden gap-2">
            <div className="w-8 h-8 rounded-xl bg-[var(--color-accent)] flex items-center justify-center text-white font-black italic shadow-sm">MK</div>
            <h1 className="text-sm font-bold tracking-tight">Mumbai Karuna</h1>
          </div>

          <div className="flex-1" />
          
          <div className="flex items-center gap-4">
            <NotificationBell />
            <div className="hidden lg:flex w-10 h-10 rounded-2xl bg-gray-50 items-center justify-center ring-1 ring-gray-100">
               <UserCircle className="w-6 h-6 text-gray-400" />
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

function DashboardRedirect() {
  const { user, profile, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--color-accent)]"></div>
      </div>
    );
  }

  // Feature 1: Onboarding check
  // Only redirect if they haven't completed onboarding AND they haven't even finished the profile step
  // This avoids forcing existing users into onboarding if they already have some profile data
  const needsOnboarding = user && 
    profile?.status === 'approved' && 
    !profile?.onboardingComplete &&
    !profile?.name; // Check if name is missing as a proxy for "brand new user"

  if (needsOnboarding) {
    return <Navigate to="/onboarding" replace />;
  }
  
  return <Overview />;
}

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/pending-approval" element={<PendingApproval />} />
          <Route path="/onboarding" element={
            <ProtectedRoute>
              <Onboarding />
            </ProtectedRoute>
          } />
          
          <Route path="/" element={
            <ProtectedRoute>
              <MainLayout><DashboardRedirect /></MainLayout>
            </ProtectedRoute>
          } />
          
          <Route path="/needs" element={
            <ProtectedRoute>
              <MainLayout><CommunityNeeds /></MainLayout>
            </ProtectedRoute>
          } />
          
          <Route path="/volunteers" element={
            <ProtectedRoute requiredRole="coordinator">
              <MainLayout><Volunteers /></MainLayout>
            </ProtectedRoute>
          } />
          
          <Route path="/tasks" element={
            <ProtectedRoute>
              <MainLayout><TaskMatching /></MainLayout>
            </ProtectedRoute>
          } />
          
          <Route path="/reports" element={
            <ProtectedRoute requiredRole="coordinator">
              <MainLayout><Reports /></MainLayout>
            </ProtectedRoute>
          } />

          <Route path="/admin/audit" element={
            <ProtectedRoute requiredRole="admin">
              <MainLayout><AuditLog /></MainLayout>
            </ProtectedRoute>
          } />

          <Route path="/profile" element={
            <ProtectedRoute>
              <MainLayout><Profile /></MainLayout>
            </ProtectedRoute>
          } />

          <Route path="/checkin/:taskId" element={
            <ProtectedRoute>
              <CheckIn />
            </ProtectedRoute>
          } />

          <Route path="/unauthorized" element={
            <div className="min-h-screen flex items-center justify-center">
              <div className="text-center">
                <h1 className="text-4xl font-bold mb-4 font-display">Unauthorized</h1>
                <p className="text-[var(--color-text-secondary)] mb-8 max-w-sm mx-auto">You do not have permission to access this page. Please contact your coordinator.</p>
                <button 
                  onClick={() => window.location.href = '/'}
                  className="px-8 py-3 bg-[var(--color-accent)] text-white rounded-2xl font-bold uppercase tracking-widest text-xs"
                >
                  Return to Dashboard
                </button>
              </div>
            </div>
          } />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}
