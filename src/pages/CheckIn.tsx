import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { db } from '../firebase/config';
import { doc, onSnapshot } from 'firebase/firestore';
import { startTask, completeTask } from '../firebase/tasks';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MapPin, 
  Navigation, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  Wifi, 
  WifiOff,
  ChevronLeft,
  FileText,
  Loader2,
  Sparkles
} from 'lucide-react';

export default function CheckIn() {
  const { taskId } = useParams();
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [task, setTask] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);
  const [note, setNote] = useState('');
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleStatus = () => setIsOnline(navigator.onLine);
    window.addEventListener('online', handleStatus);
    window.addEventListener('offline', handleStatus);
    return () => {
      window.removeEventListener('online', handleStatus);
      window.removeEventListener('offline', handleStatus);
    };
  }, []);

  useEffect(() => {
    if (!taskId) return;
    const unsub = onSnapshot(doc(db, 'tasks', taskId), (snap) => {
      if (snap.exists()) {
        setTask({ id: snap.id, ...snap.data() });
      }
      setLoading(false);
    });
    return unsub;
  }, [taskId]);

  const handleStart = async () => {
    if (!taskId) return;
    try {
      await startTask(taskId, user, profile);
    } catch (err) {
      console.error(err);
    }
  };

  const handleComplete = async () => {
    if (!taskId || !user) return;
    setCompleting(true);
    try {
      await completeTask(taskId, note, user.uid, user, profile);
    } catch (err) {
      console.error(err);
    } finally {
      setCompleting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-8 h-8 animate-spin text-[var(--color-accent)]" />
      </div>
    );
  }

  if (!task) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6 text-center">
        <div>
          <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Assignment Not Found</h2>
          <p className="text-sm text-gray-500 mb-6">This task may have been reassigned or deleted.</p>
          <button onClick={() => navigate('/')} className="btn-primary w-full">Return Home</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col max-w-lg mx-auto">
      {/* Connectivity Banner */}
      {!isOnline && (
        <div className="bg-amber-500 text-white px-4 py-2 text-[10px] font-black uppercase tracking-widest flex items-center gap-2 sticky top-0 z-50">
          <WifiOff className="w-3 h-3" />
          Offline Mode · Actions will sync when connected
        </div>
      )}

      {/* Header */}
      <header className="bg-white p-4 flex items-center gap-4 flat-border-b">
         <button onClick={() => navigate(-1)} className="p-2 -ml-2">
           <ChevronLeft className="w-5 h-5" />
         </button>
         <div>
            <h1 className="text-sm font-bold truncate">{task.title}</h1>
            <div className="flex items-center gap-2">
               <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded ${
                 task.priority === 'critical' ? 'bg-rose-100 text-rose-600' : 'bg-blue-100 text-blue-600'
               }`}>
                 {task.priority}
               </span>
               <span className="text-[9px] font-bold text-gray-400 uppercase">{task.skillRequired}</span>
            </div>
         </div>
      </header>

      <main className="flex-1 p-4 space-y-6 overflow-y-auto">
         {/* Task Description */}
         <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
            <h3 className="text-xs font-black uppercase tracking-widest text-gray-400 mb-4 flex items-center justify-between">
              <span>Objective</span>
              {task.points && <span className="text-[10px] font-bold text-amber-500 font-mono">+{task.points} Pot. Pts</span>}
            </h3>
            <p className="text-sm font-medium text-gray-700 leading-relaxed mb-6">
              {task.description || "No detailed description provided for this assignment."}
            </p>
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--color-accent)]">
               <MapPin className="w-4 h-4" />
               {task.area}
            </div>
         </div>

         {/* Team Section */}
         <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
            <h3 className="text-xs font-black uppercase tracking-widest text-gray-400 mb-4">Task Team</h3>
            <div className="space-y-3">
              {task.volunteers && task.volunteers.length > 0 ? (
                task.volunteers.map((v: any, idx: number) => (
                  <div key={idx} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold ${
                        v.uid === user?.uid ? 'bg-[var(--color-accent)] text-white' : 'bg-gray-100 text-gray-400'
                      }`}>
                        {v.name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-gray-800">{v.name} {v.uid === user?.uid && "(You)"}</p>
                        <p className="text-[9px] text-gray-400 font-bold uppercase">{v.status}</p>
                      </div>
                    </div>
                    {v.isLeader && (
                      <div className="px-2 py-0.5 rounded bg-amber-100 text-amber-700 text-[9px] font-black uppercase tracking-tighter shadow-sm flex items-center gap-1">
                        <Sparkles className="w-2.5 h-2.5" /> Leader
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-xs text-gray-400 italic">No team members assigned yet.</p>
              )}
            </div>
         </div>

         {/* Location / Navigation */}
         <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
            <h3 className="text-xs font-black uppercase tracking-widest text-gray-400 mb-4">Target Location</h3>
            <div className="flex items-center justify-between">
               <div>
                  <p className="text-sm font-bold">{task.area} Operations Hub</p>
                  <p className="text-[10px] text-gray-400 font-medium mt-1">Ward {task.ward || 'B-West'}</p>
               </div>
               <a 
                 href={`https://maps.google.com/?q=${task.lat || 19.0760},${task.lng || 72.8777}`}
                 target="_blank"
                 rel="noopener noreferrer"
                 className="w-12 h-12 rounded-2xl bg-rose-50 flex items-center justify-center text-rose-600 shadow-sm shadow-rose-100 active:scale-95 transition-all"
               >
                 <Navigation className="w-5 h-5 fill-current" />
               </a>
            </div>
         </div>

         {/* Completion Note (Visible when in progress) */}
         {task.status === 'in_progress' && (
           <motion.div 
             initial={{ opacity: 0, y: 10 }}
             animate={{ opacity: 1, y: 0 }}
             className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100"
           >
              <h3 className="text-xs font-black uppercase tracking-widest text-gray-400 mb-4 flex items-center gap-2">
                <FileText className="w-3 h-3" /> Completion Note
              </h3>
              <textarea 
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Briefly describe what was accomplished..."
                rows={3}
                className="w-full bg-gray-50 border-none rounded-2xl p-4 text-sm font-medium focus:ring-2 focus:ring-[var(--color-accent)] resize-none"
              />
           </motion.div>
         )}

          {/* Success State */}
          {task.status === 'completed' && (
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-emerald-50 rounded-3xl p-8 border border-emerald-100 text-center relative overflow-hidden"
            >
               <div className="w-20 h-20 bg-white rounded-[2rem] flex items-center justify-center mx-auto mb-6 shadow-sm relative z-10 ring-4 ring-emerald-100">
                  <CheckCircle2 className="w-10 h-10 text-emerald-500" />
               </div>
               <h3 className="text-xl font-bold text-emerald-900 mb-2">Impact Secured!</h3>
               <p className="text-xs font-medium text-emerald-700/70 mb-6 leading-relaxed">
                 You've completed your dispatch. Your experience points have been updated and your team's impact has been recorded.
               </p>
               
               <div className="inline-flex flex-col items-center gap-2 px-6 py-3 bg-white rounded-2xl shadow-sm border border-emerald-100">
                  <span className="text-[10px] font-black uppercase text-amber-600 tracking-[0.2em]">Exp Gained</span>
                  <p className="text-3xl font-display font-black text-amber-500">+{task.points || 10}</p>
               </div>
               
               <div className="absolute -top-10 -right-10 w-32 h-32 bg-emerald-400/5 rounded-full blur-2xl" />
               <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-amber-400/5 rounded-full blur-2xl" />
            </motion.div>
          )}
      </main>

      {/* Footer Actions */}
      <footer className="p-4 bg-white flat-border-t pb-8">
         {task.status === 'claimed' && (
           <button 
             onClick={handleStart}
             className="w-full h-16 rounded-2xl bg-[var(--color-accent)] text-white text-lg font-bold shadow-lg shadow-emerald-100 flex items-center justify-center gap-3 active:scale-[0.98] transition-all"
           >
             <Clock className="w-6 h-6" />
             I've Arrived & Started
           </button>
         )}

         {task.status === 'in_progress' && (
           <button 
             onClick={handleComplete}
             disabled={completing}
             className="w-full h-16 rounded-2xl bg-emerald-600 text-white text-lg font-bold shadow-lg shadow-emerald-100 flex items-center justify-center gap-3 active:scale-[0.98] transition-all disabled:opacity-50"
           >
             {completing ? (
               <Loader2 className="w-6 h-6 animate-spin" />
             ) : (
               <>
                 <CheckCircle2 className="w-6 h-6" />
                 Mark as Completed
               </>
             )}
           </button>
         )}

         {(task.status === 'completed' || task.status === 'rejected') && (
           <button 
             onClick={() => navigate('/')}
             className="w-full h-14 rounded-2xl bg-gray-100 text-gray-500 text-sm font-bold flex items-center justify-center gap-2"
           >
             Return to Tasks
           </button>
         )}
      </footer>
    </div>
  );
}
