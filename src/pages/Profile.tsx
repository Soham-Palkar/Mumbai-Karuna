import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { updateVolunteer } from '../firebase/volunteers';
import { db } from '../firebase/config';
import { collection, query, where, orderBy, limit, onSnapshot, getDocs } from 'firebase/firestore';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  User, 
  Phone, 
  BrainCircuit, 
  MapPin, 
  Clock, 
  FileText,
  Save,
  CheckCircle2,
  Calendar,
  Zap,
  Target,
  History,
  Activity
} from 'lucide-react';

const SKILLS = ['Medical', 'Teaching', 'Logistics', 'Construction', 'Counselling', 'Administration'];
const AREAS = ['Dharavi', 'Kurla', 'Andheri', 'Bandra', 'Borivali', 'Govandi', 'Malad', 'Chembur', 'Mankhurd'];

export default function Profile() {
  const { user, profile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [activeTasksCount, setActiveTasksCount] = useState(0);
  const [recentTasks, setRecentTasks] = useState<any[]>([]);

  const [formData, setFormData] = useState({
    name: profile?.name || '',
    phone: profile?.phone || '',
    bio: profile?.bio || '',
    skills: profile?.skills || [],
    areas: profile?.areas || [],
    hoursPerWeek: profile?.hoursPerWeek || 10,
    availability: profile?.availability || 'available'
  });

  useEffect(() => {
    if (profile) {
      setFormData({
        name: profile.name,
        phone: profile.phone || '',
        bio: profile.bio || '',
        skills: profile.skills || [],
        areas: profile.areas || [],
        hoursPerWeek: profile.hoursPerWeek || 10,
        availability: profile.availability || 'available'
      });
    }
  }, [profile]);

  useEffect(() => {
    if (!user) return;

    // Fetch active task count
    const qActive = query(
      collection(db, 'tasks'),
      where('claimedBy', '==', user.uid),
      where('status', 'in', ['claimed', 'in_progress'])
    );
    
    // Fetch recent task history
    const qRecent = query(
      collection(db, 'tasks'),
      where('claimedBy', '==', user.uid),
      where('status', '==', 'completed'),
      orderBy('completedAt', 'desc'),
      limit(5)
    );

    const unsubActive = onSnapshot(qActive, (snap) => setActiveTasksCount(snap.size));
    const unsubRecent = onSnapshot(qRecent, (snap) => {
      setRecentTasks(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    return () => {
      unsubActive();
      unsubRecent();
    };
  }, [user]);

  const toggleSkill = (skill: string) => {
    setFormData(prev => ({
      ...prev,
      skills: prev.skills.includes(skill) 
        ? prev.skills.filter(s => s !== skill)
        : [...prev.skills, skill]
    }));
  };

  const toggleArea = (area: string) => {
    setFormData(prev => ({
      ...prev,
      areas: prev.areas.includes(area)
        ? prev.areas.filter(a => a !== area)
        : [...prev.areas, area]
    }));
  };

  const handleSave = async () => {
    if (!user) return;
    setLoading(true);
    try {
      await updateVolunteer(user.uid, formData);
      setToast('Profile synchronization complete.');
      setTimeout(() => setToast(null), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Identity & Resources</h1>
          <p className="text-[var(--color-text-secondary)] text-sm">Manage your operational profile and track your community impact.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Edit Profile */}
        <div className="lg:col-span-2 space-y-6">
          <div className="card p-8 md:p-10">
            <div className="flex items-center gap-6 mb-10 pb-8 border-b border-gray-50">
               <div className="w-20 h-20 rounded-3xl bg-[var(--color-accent-light)] flex items-center justify-center text-[var(--color-accent)] font-display font-bold text-3xl">
                 {profile?.name?.[0] || 'U'}
               </div>
               <div>
                  <h3 className="text-xl font-bold">{profile?.name}</h3>
                  <p className="text-sm text-[var(--color-text-secondary)] font-medium uppercase tracking-widest">{profile?.role}</p>
                  <div className="flex items-center gap-2 mt-2">
                     <select 
                        value={formData.availability}
                        onChange={(e) => setFormData(p => ({ ...p, availability: e.target.value as any }))}
                        className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border-none ring-1 transition-all cursor-pointer ${
                          formData.availability === 'available' ? 'bg-emerald-50 text-emerald-600 ring-emerald-200' :
                          formData.availability === 'busy' ? 'bg-amber-50 text-amber-600 ring-amber-200' : 'bg-gray-50 text-gray-600 ring-gray-200'
                        }`}
                     >
                       <option value="available">Available</option>
                       <option value="busy">Busy</option>
                       <option value="offline">Offline</option>
                     </select>
                  </div>
               </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
               <div className="space-y-6">
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2 block">Phone Number</label>
                    <div className="relative">
                      <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        value={formData.phone}
                        onChange={(e) => setFormData(p => ({ ...p, phone: e.target.value }))}
                        className="w-full bg-gray-50 border-none rounded-2xl py-3 pl-12 pr-4 text-sm font-bold focus:ring-2 focus:ring-[var(--color-accent)] transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2 block">Personal Bio</label>
                    <div className="relative">
                      <FileText className="absolute left-4 top-3 w-4 h-4 text-gray-400" />
                      <textarea
                        value={formData.bio}
                        onChange={(e) => setFormData(p => ({ ...p, bio: e.target.value }))}
                        rows={4}
                        className="w-full bg-gray-50 border-none rounded-2xl py-3 pl-12 pr-4 text-sm font-bold focus:ring-2 focus:ring-[var(--color-accent)] transition-all resize-none"
                      />
                    </div>
                  </div>
               </div>

               <div className="space-y-6">
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2 block flex justify-between">
                      Weekly Commitment <span>{formData.hoursPerWeek} hrs</span>
                    </label>
                    <div className="pt-4">
                      <input
                        type="range"
                        min="1"
                        max="40"
                        value={formData.hoursPerWeek}
                        onChange={(e) => setFormData(p => ({ ...p, hoursPerWeek: parseInt(e.target.value) }))}
                        className="w-full h-2 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-[var(--color-accent)]"
                      />
                      <div className="flex justify-between mt-2">
                        <span className="text-[9px] font-black text-gray-300">PART TIME</span>
                        <span className="text-[9px] font-black text-gray-300">FULL TIME</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Core Skillsets</label>
                    <div className="flex flex-wrap gap-2">
                      {SKILLS.map(skill => (
                        <button
                          key={skill}
                          onClick={() => toggleSkill(skill)}
                          className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${
                            formData.skills.includes(skill)
                            ? 'bg-[var(--color-accent)] text-white shadow-lg shadow-emerald-100'
                            : 'bg-gray-50 text-gray-400'
                          }`}
                        >
                          {skill}
                        </button>
                      ))}
                    </div>
                  </div>
               </div>
            </div>

            <div className="mt-10 space-y-3">
               <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Operational Areas</label>
               <div className="flex flex-wrap gap-2">
                {AREAS.map(area => (
                  <button
                    key={area}
                    onClick={() => toggleArea(area)}
                    className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${
                      formData.areas.includes(area)
                      ? 'bg-rose-500 text-white shadow-lg shadow-rose-100'
                      : 'bg-gray-50 text-gray-400'
                    }`}
                  >
                    {area}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-12 flex justify-end">
               <button 
                onClick={handleSave}
                disabled={loading}
                className="btn-primary px-8 py-4 rounded-2xl flex items-center gap-3 shadow-xl hover:scale-[1.02] transition-all disabled:opacity-50"
               >
                 {loading ? <Clock className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                 <span className="font-bold">Sync Profile</span>
               </button>
            </div>
          </div>
        </div>

        {/* Right Column: Stats & History */}
        <div className="space-y-6">
          <div className="card p-6 bg-emerald-900 border-none text-white relative overflow-hidden">
             <div className="relative z-10">
               <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center border border-white/10 shadow-inner">
                       <Target className="w-7 h-7 text-emerald-400" />
                    </div>
                    <div>
                       <p className="text-[10px] font-black uppercase tracking-widest text-emerald-400/80">Current Rank</p>
                       <h4 className="text-xl font-bold italic tracking-tight">
                         {(profile?.points || 0) < 100 ? 'Rookie Responder' : 
                          (profile?.points || 0) < 300 ? 'Community Helper' :
                          (profile?.points || 0) < 600 ? 'Compassion Hero' : 'Mumbai Legend'}
                       </h4>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-black uppercase tracking-widest text-emerald-400/80">Level</p>
                    <p className="text-4xl font-display font-black leading-none">{Math.floor((profile?.points || 0) / 100) + 1}</p>
                  </div>
               </div>

               <div className="space-y-2 mb-8">
                  <div className="flex justify-between text-[10px] font-black uppercase tracking-[0.2em]">
                    <span className="text-emerald-300">Experience</span>
                    <span>{profile?.points || 0} Total XP</span>
                  </div>
                  <div className="h-3 w-full bg-black/20 rounded-full overflow-hidden p-0.5 border border-white/10">
                    <div 
                      className="h-full bg-gradient-to-r from-emerald-400 to-amber-400 rounded-full transition-all duration-1000 shadow-[0_0_10px_rgba(52,211,153,0.5)]"
                      style={{ width: `${(profile?.points || 0) % 100}%` }}
                    />
                  </div>
                  <p className="text-[9px] text-emerald-300/60 font-bold uppercase text-center tracking-widest">
                    {(profile?.points || 0) % 100} XP until Level {Math.floor((profile?.points || 0) / 100) + 2}
                  </p>
               </div>

               <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                     <p className="text-[9px] font-black uppercase tracking-widest text-emerald-300/50 mb-1 leading-none">Fulfilled</p>
                     <p className="text-2xl font-display font-bold leading-none">{profile?.tasksCompleted || 0}</p>
                  </div>
                  <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                     <p className="text-[9px] font-black uppercase tracking-widest text-emerald-300/50 mb-1 leading-none">Active</p>
                     <p className="text-2xl font-display font-bold leading-none">{activeTasksCount}</p>
                  </div>
               </div>
             </div>
             
             {/* Decorative Background Elements */}
             <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-400/10 rounded-full -mr-16 -mt-16 blur-2xl" />
             <div className="absolute bottom-0 left-0 w-24 h-24 bg-amber-400/5 rounded-full -ml-12 -mb-12 blur-2xl" />
          </div>

          <div className="card p-6">
             <div className="flex items-center gap-2 mb-6">
                <History className="w-4 h-4 text-blue-500" />
                <h4 className="text-xs font-black uppercase tracking-widest">Recent Activity</h4>
             </div>
             <div className="space-y-4">
                {recentTasks.length === 0 ? (
                  <p className="text-xs text-gray-400 italic py-4">No recent completions recorded.</p>
                ) : recentTasks.map(task => (
                  <div key={task.id} className="flex gap-4 group">
                     <div className="flex-shrink-0 w-1 bg-emerald-100 rounded-full group-hover:bg-emerald-400 transition-colors" />
                     <div>
                        <p className="text-xs font-bold leading-tight">{task.title}</p>
                        <div className="flex items-center gap-2 mt-1">
                           <span className="text-[9px] font-black uppercase text-gray-400 tracking-tighter">Completed</span>
                           <span className="text-[9px] font-bold text-gray-300">{new Date(task.completedAt?.toDate()).toLocaleDateString()}</span>
                        </div>
                     </div>
                  </div>
                ))}
             </div>
          </div>

          <div className="card p-6 border-dashed border-2">
             <div className="flex items-center gap-2 mb-4">
                <Calendar className="w-4 h-4 text-purple-500" />
                <h4 className="text-xs font-black uppercase tracking-widest text-gray-500">Member Status</h4>
             </div>
             <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-gray-400">Joined</p>
                <p className="text-xs font-bold">{profile?.createdAt ? new Date(profile.createdAt.toDate()).toLocaleDateString() : 'N/A'}</p>
             </div>
          </div>
        </div>
      </div>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 30 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[100] bg-emerald-950 text-white rounded-2xl px-6 py-3 shadow-2xl flex items-center gap-3"
          >
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            <span className="text-sm font-medium">{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
