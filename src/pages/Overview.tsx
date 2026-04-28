import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useNeeds } from '../hooks/useNeeds';
import { db } from '../firebase/config';
import { fetchDashboardStats } from '../utils/dashboardStats';
import KPICard from '../components/ui/KPICard';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { TrendingUp, AlertCircle, MapPin, Users, Target, Loader2 } from 'lucide-react';

const priorityColor: Record<string, string> = {
  critical: '#a32d2d',
  high: '#ba7517',
  medium: '#185fa5',
  low: '#1a6b4a'
};

function NeedsMap({ needs }: { needs: any[] }) {
  // Default center for Mumbai area
  const center: [number, number] = [19.0760, 72.8777];

  return (
    <div className="card p-0 overflow-hidden relative" style={{ height: '400px', zIndex: 10 }}>
      {/* MapContainer often has issues with height if not explicitly set */}
      <MapContainer center={center} zoom={11} style={{ height: '100%', width: '100%' }}>
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {needs.map(n => (
          n.lat && n.lng ? (
            <CircleMarker 
              key={n.id} 
              center={[n.lat, n.lng]}
              radius={n.priority === 'critical' ? 12 : 8} 
              color={priorityColor[n.priority] || '#4b5563'} 
              fillOpacity={0.8}
            >
              <Popup>
                <div className="p-1">
                  <h4 className="font-bold text-sm mb-1">{n.title}</h4>
                  <p className="text-xs text-gray-600 mb-2">{n.area} · <span className="uppercase font-bold" style={{ color: priorityColor[n.priority] }}>{n.priority}</span></p>
                  <div className="flex gap-1">
                    <span className="badge text-[10px] bg-gray-100">{n.category}</span>
                  </div>
                </div>
              </Popup>
            </CircleMarker>
          ) : null
        ))}
      </MapContainer>
    </div>
  );
}

export default function Overview() {
  const { user, profile } = useAuth();
  const { needs, loading: needsLoading } = useNeeds();
  const [stats, setStats] = useState<any>(null);
  const [loadingStats, setLoadingStats] = useState(true);

  const isAdmin = profile?.role === 'admin' || profile?.role === 'coordinator';

  const loadStats = async () => {
    try {
      const data = await fetchDashboardStats(db);
      setStats(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingStats(false);
    }
  };

  useEffect(() => {
    loadStats();
    const interval = setInterval(loadStats, 60000);
    return () => clearInterval(interval);
  }, []);

  const areaUrgencies = [
    { name: 'Dharavi', needs: needs.filter(n => n.area === 'Dharavi').length, urgency: 'critical' },
    { name: 'Kurla', needs: needs.filter(n => n.area === 'Kurla').length, urgency: 'high' },
    { name: 'Andheri', needs: needs.filter(n => n.area === 'Andheri').length, urgency: 'high' },
    { name: 'Bandra', needs: needs.filter(n => n.area === 'Bandra').length, urgency: 'medium' },
    { name: 'Borivali', needs: needs.filter(n => n.area === 'Borivali').length, urgency: 'low' },
  ];

  if (loadingStats && !stats) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[var(--color-accent)]" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {isAdmin ? 'Executive Dashboard' : 'Community Impact'}
          </h1>
          <p className="text-[var(--color-text-secondary)] text-sm">
            {isAdmin 
              ? 'Real-time oversight of community needs and coordination metrics.'
              : 'Our collective progress across Mumbai. See where the greatest needs are.'
            }
          </p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1 bg-white flat-border rounded-full shadow-sm">
           <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
           <span className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Live Sync</span>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard label="Total Needs" value={stats?.totalNeeds || 0} subtitle={`${stats?.criticalNeeds || 0} critical priority`} colorClass="bg-rose-500" />
        <KPICard label="Active Volunteers" value={stats?.activeVolunteers || 0} subtitle="Ready for allocation" colorClass="bg-emerald-500" />
        <KPICard label="Tasks in Progress" value={stats?.matchedTasks || 0} subtitle="Assigned & Active" colorClass="bg-blue-500" />
        <KPICard label="Impact Completion" value={`${stats?.fulfillmentRate || 0}%`} subtitle="Efficiency score" colorClass="bg-amber-500" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Map Section */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold flex items-center gap-2">
              <MapPin className="w-5 h-5 text-rose-500" />
              Live Needs Map
            </h3>
            <span className="text-[10px] font-bold text-[var(--color-text-secondary)] uppercase tracking-wider">Syncing with Firestore</span>
          </div>
          <NeedsMap needs={needs} />
        </div>

        {/* Coverage Areas */}
        <div className="space-y-6">
          <h3 className="text-lg font-bold flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-amber-500" />
            Urgency by Area
          </h3>
          <div className="space-y-3">
            {areaUrgencies.map((area) => (
              <div 
                key={area.name}
                className={`p-4 rounded-xl flex items-center justify-between border transition-all hover:translate-x-1 ${
                  area.urgency === 'critical' ? 'bg-[#fcebeb] border-rose-100 text-[#a32d2d]' :
                  area.urgency === 'high' ? 'bg-[#faeeda] border-amber-100 text-[#ba7517]' :
                  area.urgency === 'medium' ? 'bg-[#e1f5ee] border-emerald-100 text-[#1a6b4a]' :
                  'bg-[#f3f4f6] border-gray-100 text-[#4b5563]'
                }`}
              >
                <div>
                  <p className="font-bold uppercase tracking-tight">{area.name}</p>
                  <p className="text-[10px] font-black uppercase opacity-60">Urgency: {area.urgency}</p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-display font-bold leading-none">{area.needs}</p>
                  <p className="text-[10px] font-bold opacity-60">Open Cases</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Activity Mini-Feed */}
      <div className="card">
        <h3 className="text-lg font-bold mb-6">System Health & Flow</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
           <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xl font-display font-bold">{stats?.activeVolunteers || 0}</p>
                <p className="text-xs text-[var(--color-text-secondary)] font-medium">Volunteers Engaged</p>
              </div>
           </div>
           <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600">
                <Target className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xl font-display font-bold">{stats?.matchedTasks || 0}</p>
                <p className="text-xs text-[var(--color-text-secondary)] font-medium">Total Resource Actions</p>
              </div>
           </div>
           <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 flex items-center justify-center text-rose-600">
                <TrendingUp className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xl font-display font-bold">94%</p>
                <p className="text-xs text-[var(--color-text-secondary)] font-medium">Verification Integrity</p>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}
