import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useVolunteers } from '../hooks/useVolunteers';
import { useTasks } from '../hooks/useTasks';
import { addVolunteer, approveVolunteer, rejectVolunteer } from '../firebase/volunteers';
import { assignTask } from '../firebase/tasks';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, 
  Users, 
  Phone, 
  MapPin, 
  Clock, 
  Award,
  MoreVertical,
  CheckCircle2,
  X,
  UserCheck,
  UserX,
  Clock3,
  Search,
  Target,
  ArrowRight,
  ClipboardList,
  Sparkles,
  Loader2
} from 'lucide-react';

const SKILLS = ['Medical', 'Teaching', 'Logistics', 'Construction', 'Counselling', 'First Aid', 'Driver'];
const AREAS = ['Dharavi', 'Kurla', 'Andheri', 'Bandra', 'Borivali', 'Govandi', 'Malad', 'Chembur', 'Mankhurd'];

export default function Volunteers() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'approved' | 'pending' | 'rejected'>('approved');
  const { user, profile } = useAuth();
  const isAdmin = profile?.role === 'admin' || profile?.role === 'coordinator';
  const { volunteers, loading } = useVolunteers(activeTab, isAdmin);
  const { tasks, loading: tasksLoading } = useTasks({ status: 'new' });
  const [showAddModal, setShowAddModal] = useState(false);
  const [assigningTo, setAssigningTo] = useState<any | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [matching, setMatching] = useState(false);

  const handleApprove = async (id: string, name: string) => {
    await approveVolunteer(id, user, profile);
    setToast(`${name} has been approved and moved to active duty.`);
    setTimeout(() => setToast(null), 3000);
  };

  const handleReject = async (id: string, name: string) => {
    if (confirm(`Are you sure you want to reject ${name}'s application?`)) {
      await rejectVolunteer(id, user, profile);
      setToast(`${name}'s application has been rejected.`);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const handleAssignTask = async (taskId: string, taskTitle: string) => {
    if (!assigningTo) return;
    setMatching(true);
    try {
      await assignTask(taskId, assigningTo, user, profile);
      setToast(`Assigned ${assigningTo.name} to ${taskTitle}.`);
      setAssigningTo(null);
    } catch (err) {
      console.error(err);
    } finally {
      setMatching(false);
      setTimeout(() => setToast(null), 3000);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Resource Management</h1>
          <p className="text-[var(--color-text-secondary)] text-sm">Monitor volunteer availability and skill distribution.</p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="flex bg-gray-100 p-1 rounded-2xl">
            <button 
              onClick={() => setActiveTab('approved')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${activeTab === 'approved' ? 'bg-white shadow-sm text-emerald-600' : 'text-gray-500'}`}
            >
              Approved
            </button>
            <button 
              onClick={() => setActiveTab('pending')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${activeTab === 'pending' ? 'bg-white shadow-sm text-amber-600' : 'text-gray-500'}`}
            >
              Pending
              {activeTab !== 'pending' && <div className="w-1.5 h-1.5 rounded-full bg-amber-500" />}
            </button>
            <button 
              onClick={() => setActiveTab('rejected')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${activeTab === 'rejected' ? 'bg-white shadow-sm text-rose-600' : 'text-gray-500'}`}
            >
              Rejected
            </button>
          </div>
          <button 
            onClick={() => setShowAddModal(true)}
            className="btn-primary flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Onboard</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          Array(6).fill(0).map((_, i) => (
            <div key={i} className="card h-48 animate-pulse bg-gray-100" />
          ))
        ) : volunteers.length === 0 ? (
          <div className="col-span-full py-20 text-center card bg-gray-50 border-dashed">
            {activeTab === 'pending' ? <Clock3 className="w-12 h-12 text-gray-300 mx-auto mb-4" /> : <Users className="w-12 h-12 text-gray-300 mx-auto mb-4" />}
            <p className="text-sm text-gray-500 font-medium">No volunteers in this category.</p>
          </div>
        ) : (
          volunteers.map((v) => (
            <motion.div 
              layout
              key={v.id} 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="card group hover:border-[var(--color-accent)]/50 transition-all overflow-hidden p-0"
            >
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-[var(--color-accent-light)] flex items-center justify-center text-[var(--color-accent)] font-bold text-sm uppercase">
                      {v.name?.[0] || 'V'}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm">{v.name}</h4>
                      <div className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-600 uppercase">
                        <div className={`w-1.5 h-1.5 rounded-full ${
                          v.availability === 'available' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 
                          v.availability === 'busy' ? 'bg-amber-500' : 'bg-gray-400'
                        }`} />
                        {v.availability || 'Online'}
                      </div>
                    </div>
                  </div>
                  {activeTab === 'approved' && isAdmin && (
                    <button 
                      onClick={() => setAssigningTo(v)}
                      className="px-3 py-1.5 rounded-xl bg-[var(--color-accent)] text-white text-[10px] font-black uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-sm flex items-center gap-1.5"
                    >
                      <Target className="w-3 h-3" />
                      Assign
                    </button>
                  )}
                </div>

                <div className="space-y-2.5 mb-5">
                  <div className="flex items-center gap-2 text-xs text-gray-600">
                    <Phone className="w-3.5 h-3.5 opacity-60" />
                    <span>{v.phone || 'No phone'}</span>
                  </div>
                  <div className="flex items-start gap-2 text-xs text-gray-600">
                    <MapPin className="w-3.5 h-3.5 opacity-60 mt-0.5" />
                    <span className="truncate">{v.areas?.join(', ') || 'Mumbai Global'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-gray-600">
                    <Award className="w-3.5 h-3.5 opacity-60" />
                    <span className="truncate">{v.skills?.join(', ') || 'Community Support'}</span>
                  </div>
                  {v.bio && (
                    <p className="text-[10px] text-gray-400 line-clamp-2 mt-2 italic leading-relaxed">
                      "{v.bio}"
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-gray-50">
                  <div className="flex items-center gap-1">
                    <Clock className="w-3 h-3 text-gray-400" />
                    <span className="text-[10px] font-bold text-gray-500">{v.hoursPerWeek || 0}h / week</span>
                  </div>
                  <div className="text-right flex flex-col items-end">
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="text-[9px] font-black uppercase text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded shadow-sm border border-amber-100">
                        Level {Math.floor((v.points || 0) / 100) + 1}
                      </span>
                    </div>
                    <span className="text-[10px] font-bold text-[var(--color-text-secondary)] uppercase">
                      {v.points || 0} XP
                    </span>
                  </div>
                </div>
              </div>

              {activeTab === 'pending' && (
                <div className="flex border-t border-gray-100">
                  <button 
                    onClick={() => handleReject(v.id, v.name)}
                    className="flex-1 py-3 text-xs font-black uppercase text-rose-500 hover:bg-rose-50 transition-colors flex items-center justify-center gap-2"
                  >
                    <UserX className="w-4 h-4" />
                    Reject
                  </button>
                  <div className="w-px bg-gray-100" />
                  <button 
                    onClick={() => handleApprove(v.id, v.name)}
                    className="flex-1 py-3 text-xs font-black uppercase text-emerald-600 hover:bg-emerald-50 transition-colors flex items-center justify-center gap-2"
                  >
                    <UserCheck className="w-4 h-4" />
                    Approve
                  </button>
                </div>
              )}
            </motion.div>
          ))
        )}
      </div>

      {/* Task Assignment Modal */}
      <AnimatePresence>
        {assigningTo && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setAssigningTo(null)}
              className="absolute inset-0 bg-black/20 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-[2rem] shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-gray-50 flex items-center justify-between bg-emerald-50/50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-600 flex items-center justify-center text-white">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold">Assign Task</h3>
                    <p className="text-[10px] text-gray-500 font-medium tracking-tight">Deploying {assigningTo.name}</p>
                  </div>
                </div>
                <button 
                  onClick={() => setAssigningTo(null)}
                  className="w-8 h-8 rounded-full bg-white/80 flex items-center justify-center hover:bg-gray-100 transition-all text-gray-400 shadow-sm"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              
              <div className="max-h-[60vh] overflow-y-auto p-4 space-y-2">
                {tasksLoading ? (
                  <div className="p-12 text-center">
                    <Loader2 className="w-8 h-8 animate-spin text-emerald-600 mx-auto" />
                  </div>
                ) : tasks.length === 0 ? (
                  <div className="p-12 text-center">
                    <ClipboardList className="w-10 h-10 text-gray-200 mx-auto mb-4" />
                    <p className="text-xs text-gray-400 font-medium mb-4">No open tasks available for assignment.</p>
                    <button 
                      onClick={() => navigate('/needs')}
                      className="px-4 py-2 rounded-xl bg-gray-100 text-[10px] font-black uppercase tracking-widest hover:bg-gray-200 transition-all"
                    >
                      Plan New Mission
                    </button>
                  </div>
                ) : (
                  tasks.map((task) => (
                    <button 
                      key={task.id}
                      disabled={matching}
                      onClick={() => handleAssignTask(task.id, task.title)}
                      className="w-full flex items-center justify-between p-4 rounded-3xl bg-gray-50 hover:bg-emerald-50 transition-all group active:scale-[0.98] border border-gray-100/50"
                    >
                      <div className="text-left">
                        <p className="text-xs font-bold text-gray-900">{task.title}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[9px] font-black uppercase text-blue-600 px-1.5 py-0.5 bg-blue-50 rounded-lg">{task.priority}</span>
                          <div className="w-1 h-1 rounded-full bg-gray-300" />
                          <span className="text-[9px] font-bold text-gray-500">{task.area}</span>
                        </div>
                      </div>
                      <div className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-all shadow-md">
                        <ArrowRight className="w-4 h-4" />
                      </div>
                    </button>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddModal(false)}
              className="absolute inset-0 bg-emerald-950/20 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, y: 100 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 100 }}
              className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl overflow-hidden overflow-y-auto max-h-[90vh]"
            >
              <div className="bg-[var(--color-accent)] p-8 text-white relative">
                <button onClick={() => setShowAddModal(false)} className="absolute top-6 right-6 p-2 hover:bg-white/10 rounded-full">
                  <X className="w-6 h-6 text-white" />
                </button>
                <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center mb-4">
                   <Users className="w-6 h-6" />
                </div>
                <h3 className="text-2xl font-bold tracking-tight">Onboard New Resource</h3>
                <p className="text-white/70 text-sm mt-1">Initialize volunteer profile for coordination.</p>
              </div>

              <form className="p-8 space-y-6" onSubmit={async (e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const selectedSkills = formData.getAll('skills') as string[];
                const selectedAreas = formData.getAll('areas') as string[];
                
                const data = {
                  name: formData.get('name'),
                  phone: formData.get('phone'),
                  skills: selectedSkills,
                  areas: selectedAreas,
                  hoursPerWeek: parseInt(formData.get('hours') as string),
                  availability: 'available',
                  tasksCompleted: 0,
                  points: 0
                };
                
                await addVolunteer(data, user, profile);
                setShowAddModal(false);
                setToast(`${data.name} successfully onboarded.`);
                setTimeout(() => setToast(null), 3000);
              }}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Full Name</label>
                    <input name="name" required placeholder="Full Legal Name" className="w-full bg-gray-50 rounded-xl px-4 py-3 text-sm flat-border focus:outline-none" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Contact Phone</label>
                    <input name="phone" required placeholder="+91 XXXXX XXXXX" className="w-full bg-gray-50 rounded-xl px-4 py-3 text-sm flat-border focus:outline-none" />
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Core Skills</label>
                  <div className="flex flex-wrap gap-2">
                    {SKILLS.map(skill => (
                      <label key={skill} className="relative cursor-pointer group">
                        <input type="checkbox" name="skills" value={skill} className="peer sr-only" />
                        <div className="px-4 py-2 rounded-xl text-xs font-bold bg-gray-50 border border-gray-100 transition-all peer-checked:bg-[var(--color-accent)] peer-checked:text-white peer-checked:border-[var(--color-accent)] hover:bg-gray-100">
                          {skill}
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Operational Areas</label>
                  <div className="flex flex-wrap gap-2">
                    {AREAS.map(area => (
                      <label key={area} className="relative cursor-pointer group">
                        <input type="checkbox" name="areas" value={area} className="peer sr-only" />
                        <div className="px-4 py-2 rounded-xl text-xs font-bold bg-gray-50 border border-gray-100 transition-all peer-checked:bg-[var(--color-accent)] peer-checked:text-white peer-checked:border-[var(--color-accent)] hover:bg-gray-100">
                          {area}
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Hours Committed / Month</label>
                    <span className="text-xs font-bold text-[var(--color-accent)]">Max 40h</span>
                  </div>
                  <input name="hours" type="range" min="1" max="40" defaultValue="10" className="w-full h-1.5 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-[var(--color-accent)]" />
                </div>

                <button type="submit" className="btn-primary w-full py-4 text-sm font-bold uppercase tracking-widest mt-4 flex items-center justify-center gap-2">
                  <Award className="w-5 h-5" />
                  Certify & Onboard
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-10 left-1/2 -translate-x-1/2 z-[200] bg-[#111827] text-white px-8 py-4 rounded-3xl flex items-center gap-4 shadow-2xl border border-white/10"
          >
            <div className="bg-emerald-500 p-1.5 rounded-full">
              <CheckCircle2 className="w-4 h-4 text-white" />
            </div>
            <span className="text-sm font-bold pr-2">{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

