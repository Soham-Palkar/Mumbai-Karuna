import { useState } from 'react';
import { useTasks } from '../hooks/useTasks';
import { useVolunteers } from '../hooks/useVolunteers';
import { useAuth } from '../context/AuthContext';
import { assignTask, batchAssignTasks, claimTask } from '../firebase/tasks';
import { autoMatchAll, findBestMatch } from '../utils/matchingEngine';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  Sparkles, 
  MapPin, 
  User, 
  CheckCircle2, 
  AlertCircle,
  Search,
  Filter,
  Users,
  Target,
  ArrowRight,
  ShieldCheck,
  ChevronRight,
  HandMetal,
  ScanLine,
  Loader2
} from 'lucide-react';

const PRIORITY_BADGE: Record<string, string> = {
  critical: 'bg-rose-100 text-rose-700',
  high: 'bg-amber-100 text-amber-700',
  medium: 'bg-blue-100 text-blue-700',
  low: 'bg-emerald-100 text-emerald-700',
};

const STATUS_CONFIG: Record<string, { label: string, color: string }> = {
  new: { label: 'Pool', color: 'bg-rose-500' },
  claimed: { label: 'Claimed', color: 'bg-amber-500' },
  in_progress: { label: 'Active', color: 'bg-blue-500' },
  completed: { label: 'Done', color: 'bg-emerald-500' },
  rejected: { label: 'Re-Pool', color: 'bg-gray-500' },
};

export default function TaskMatching() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [filters, setFilters] = useState({ area: 'All Areas', status: 'All' });
  const { tasks, loading: tasksLoading } = useTasks(filters);
  const isAdmin = profile?.role === 'admin' || profile?.role === 'coordinator';
  const { volunteers, loading: volLoading } = useVolunteers('approved', isAdmin);
  const [matching, setMatching] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [assigningTaskId, setAssigningTaskId] = useState<string | null>(null);
  const [assigningTask, setAssigningTask] = useState<any>(null);

  const handleAutoMatch = async () => {
    setMatching(true);
    const avVolunteers = volunteers.filter(v => v.availability === 'available');
    const matches = autoMatchAll(tasks, avVolunteers);
    
    if (matches.length > 0) {
      await batchAssignTasks(matches.map(m => ({ 
        taskId: m.taskId, 
        volunteer: m.match 
      })), user, profile);
      setToast(`Matched ${matches.length} tasks.`);
    } else {
      setToast("No optimal matches found.");
    }
    
    setMatching(false);
    setTimeout(() => setToast(null), 3000);
  };

  const handleManualAssign = async (volunteer: any) => {
    if (!assigningTaskId || !assigningTask) return;
    setMatching(true);
    try {
      await assignTask(assigningTaskId, volunteer, user, profile);
      setToast(`Assigned ${volunteer.name} to ${assigningTask.title}.`);
      setAssigningTaskId(null);
      setAssigningTask(null);
    } catch (err) {
      console.error(err);
    } finally {
      setMatching(false);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const handleClaim = async (taskId: string) => {
    if (!user || !profile) return;
    try {
      await claimTask(taskId, user, profile);
      setToast("Task claimed successfully. Proceed to check-in.");
      setTimeout(() => setToast(null), 3000);
    } catch (err: any) {
      console.error(err);
      setToast(err.message || "Failed to claim task.");
      setTimeout(() => setToast(null), 5000);
    }
  };

  const unassignedCount = tasks.filter(t => t.status === 'new').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {isAdmin ? 'Resource Matching' : 'Mission Control'}
          </h1>
          <p className="text-[var(--color-text-secondary)] text-sm">
            {isAdmin ? 'Smart allocation and volunteer orchestration.' : 'Active assignments and open task pool.'}
          </p>
        </div>
        
        {isAdmin && (
          <button 
            onClick={handleAutoMatch}
            disabled={matching || tasksLoading || volLoading || unassignedCount === 0}
            className="btn-primary flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-700 border-none shadow-lg active:scale-95 transition-all disabled:opacity-50"
          >
            {matching ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : <Sparkles className="w-5 h-5" />}
            <span className="font-bold">Execute Auto-Match</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Stats & Filters */}
        <div className="lg:col-span-1 space-y-4">
           {isAdmin && (
             <>
               <div className="card p-6 border-l-4 border-l-amber-500 bg-amber-50/30">
                  <p className="text-[10px] font-black uppercase text-amber-700 tracking-widest mb-1">Queue</p>
                  <h3 className="text-4xl font-display font-bold leading-none">{unassignedCount}</h3>
               </div>
               <div className="card p-6 border-l-4 border-l-emerald-500">
                  <p className="text-[10px] font-black uppercase text-emerald-700 tracking-widest mb-1">Volunteers</p>
                  <h3 className="text-4xl font-display font-bold leading-none">{volunteers.filter(v => v.availability === 'available').length}</h3>
               </div>
             </>
           )}
           
           <div className="card p-5">
              <h4 className="text-xs font-bold uppercase text-gray-500 mb-4">Operations Filters</h4>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase">Target Area</label>
                  <select 
                    value={filters.area}
                    onChange={(e) => setFilters(p => ({ ...p, area: e.target.value }))}
                    className="w-full bg-gray-50 rounded-xl px-3 py-2 text-xs font-bold border-none focus:ring-1 focus:ring-[var(--color-accent)] outline-none"
                  >
                    <option>All Areas</option>
                    <option>Dharavi</option>
                    <option>Kurla</option>
                    <option>Andheri</option>
                    <option>Bandra</option>
                    <option>Borivali</option>
                    <option>Govandi</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase">Task Status</label>
                  <select 
                    value={filters.status}
                    onChange={(e) => setFilters(p => ({ ...p, status: e.target.value }))}
                    className="w-full bg-gray-50 rounded-xl px-3 py-2 text-xs font-bold border-none focus:ring-1 focus:ring-[var(--color-accent)] outline-none"
                  >
                    <option>All</option>
                    <option value="new">Unassigned</option>
                    <option value="claimed">Claimed</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>
           </div>
        </div>

        {/* Tasks View */}
        <div className="lg:col-span-3 card p-0 overflow-hidden min-h-[400px]">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Assignment</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest text-center">Reward</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest text-center">Priority</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Location</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Allocation</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {tasksLoading ? (
                  Array(5).fill(0).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td colSpan={5} className="px-6 py-6 h-20 bg-gray-50/50" />
                    </tr>
                  ))
                ) : tasks.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-20 text-center">
                      <Target className="w-12 h-12 text-gray-200 mx-auto mb-4" />
                      <p className="text-sm text-gray-400 font-medium tracking-tight">No tasks matching current criteria.</p>
                    </td>
                  </tr>
                ) : (
                  tasks.map((task) => (
                    <tr key={task.id} className="group hover:bg-emerald-50/30 transition-all font-inter">
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                           <div className={`w-1.5 h-1.5 rounded-full ${STATUS_CONFIG[task.status]?.color || 'bg-gray-300'}`} />
                           <div>
                              <p className="text-sm font-bold text-[var(--color-text-primary)]">{task.title}</p>
                              <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest leading-none mt-0.5">{task.skillRequired}</p>
                           </div>
                        </div>
                      </td>
                      <td className="px-6 py-5 text-center">
                        <div className="flex flex-col items-center">
                          <span className="text-[11px] font-mono font-bold text-amber-600">+{task.points || 10}</span>
                          <span className="text-[8px] font-black uppercase text-gray-400 tracking-tighter">Points</span>
                        </div>
                      </td>
                      <td className="px-6 py-5 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-tighter ${PRIORITY_BADGE[task.priority] || ''}`}>
                          {task.priority}
                        </span>
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-gray-500">
                          <MapPin className="w-3 h-3 text-rose-400" />
                          {task.area}
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-2">
                             <div className="w-6 h-6 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600">
                                <Users className="w-3 h-3" />
                             </div>
                             <span className="text-xs font-bold text-blue-700">
                               {(task.volunteers?.length || 0)} / {(task.volunteersRequired || 1)}
                             </span>
                          </div>
                          {task.volunteers && task.volunteers.length > 0 && (
                            <div className="flex -space-x-2 overflow-hidden">
                              {task.volunteers.map((v: any, idx: number) => (
                                <div 
                                  key={idx} 
                                  className={`inline-block h-5 w-5 rounded-full ring-2 ring-white ${v.isLeader ? 'bg-amber-100 text-amber-600 ring-amber-400' : 'bg-gray-200'} flex items-center justify-center text-[8px] font-bold`} 
                                  title={`${v.name}${v.isLeader ? ' (Leader)' : ''}`}
                                >
                                  {v.name.charAt(0)}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-5 text-right">
                        <div className="flex justify-end gap-2">
                           {(task.status === 'new' || (task.volunteers?.length || 0) < (task.volunteersRequired || 1)) && task.status !== 'completed' && (
                             <>
                               {isAdmin ? (
                                 <button 
                                   onClick={() => {
                                     setAssigningTaskId(task.id);
                                     setAssigningTask(task);
                                   }}
                                   className="px-4 py-1.5 rounded-xl text-[10px] font-black uppercase bg-white ring-1 ring-gray-100 hover:bg-[var(--color-accent)] hover:text-white transition-all"
                                 >
                                   Assign
                                 </button>
                               ) : (
                                 !task.volunteers?.some((v: any) => v.uid === user?.uid) ? (
                                   <button 
                                     onClick={() => handleClaim(task.id)}
                                     className="px-4 py-1.5 rounded-xl text-[10px] font-black uppercase bg-emerald-600 text-white shadow-sm flex items-center gap-1 active:scale-95 transition-all"
                                   >
                                     <HandMetal className="w-3 h-3" />
                                     Claim
                                   </button>
                                 ) : (
                                   <span className="px-4 py-1.5 rounded-xl text-[10px] font-black uppercase bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
                                     Joined
                                   </span>
                                 )
                               )}
                             </>
                           )}

                           {task.status !== 'completed' && (task.status === 'claimed' || task.status === 'in_progress' || task.volunteers?.some((v: any) => v.uid === user?.uid)) && (
                             <>
                               {(task.claimedBy === user?.uid || task.volunteers?.some((v: any) => v.uid === user?.uid)) ? (
                                 <button 
                                   onClick={() => navigate(`/checkin/${task.id}`)}
                                   className="px-4 py-1.5 rounded-xl text-[10px] font-black uppercase bg-rose-500 text-white shadow-sm flex items-center gap-1 active:scale-95 transition-all"
                                 >
                                   <ScanLine className="w-3 h-3" />
                                   Check-In
                                 </button>
                               ) : (
                                 <div className="flex items-center gap-1.5 text-blue-600">
                                   <ShieldCheck className="w-4 h-4" />
                                   <span className="text-[10px] font-black uppercase tracking-widest">Active</span>
                                 </div>
                               )}
                             </>
                           )}

                           {task.status === 'completed' && (
                             <div className="flex items-center gap-1.5 text-emerald-600">
                               <CheckCircle2 className="w-4 h-4" />
                               <span className="text-[10px] font-black uppercase tracking-widest">Fulfilled</span>
                             </div>
                           )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Assignment Modal */}
      <AnimatePresence>
        {assigningTaskId && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setAssigningTaskId(null);
                setAssigningTask(null);
              }}
              className="absolute inset-0 bg-black/20 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-[2rem] shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-gray-50 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold">Assign Volunteer</h3>
                  <p className="text-[10px] text-gray-400 font-medium tracking-tight">Mission: {assigningTask?.title}</p>
                </div>
                <button 
                  onClick={() => {
                    setAssigningTaskId(null);
                    setAssigningTask(null);
                  }}
                  className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center hover:bg-gray-100 transition-all text-gray-400"
                >
                  <Target className="w-4 h-4 rotate-45" />
                </button>
              </div>
              
              <div className="max-h-[60vh] overflow-y-auto p-2">
                {volunteers.filter(v => v.availability === 'available').length === 0 ? (
                  <div className="p-12 text-center">
                    <Users className="w-10 h-10 text-gray-200 mx-auto mb-4" />
                    <p className="text-xs text-gray-400 font-medium">No active volunteers ready for dispatch.</p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    {volunteers
                      .filter(v => v.availability === 'available')
                      .map((vol) => (
                        <button 
                          key={vol.id}
                          disabled={matching}
                          onClick={() => handleManualAssign(vol)}
                          className="w-full flex items-center justify-between p-4 rounded-3xl hover:bg-emerald-50 transition-all group active:scale-[0.98]"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600 font-bold text-xs ring-1 ring-blue-100">
                              {vol.name.charAt(0)}
                            </div>
                            <div className="text-left">
                              <p className="text-xs font-bold text-gray-900">{vol.name}</p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-[9px] font-black uppercase text-gray-400">{vol.areas?.[0] || 'Unassigned'}</span>
                                <div className="w-1 h-1 rounded-full bg-gray-200" />
                                <span className="text-[9px] font-bold text-amber-600 font-mono tracking-tighter">{vol.points || 0} pts</span>
                              </div>
                            </div>
                          </div>
                          <div className="w-8 h-8 rounded-full bg-white opacity-0 group-hover:opacity-100 flex items-center justify-center text-emerald-600 transition-all shadow-sm">
                            <ArrowRight className="w-4 h-4" />
                          </div>
                        </button>
                      ))
                    }
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 30 }}
            className="fixed bottom-8 right-8 z-[100] bg-white border border-emerald-100 rounded-3xl p-5 shadow-2xl flex items-center gap-4 max-w-sm"
          >
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600 flex-shrink-0">
               <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
               <p className="text-xs font-bold text-gray-900 leading-tight">Operation Log</p>
               <p className="text-[10px] text-gray-500 mt-1 font-medium">{toast}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
