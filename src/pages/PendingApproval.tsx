import React from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Clock, Mail, LogOut, ArrowRight, ArrowLeft } from 'lucide-react';
import { signOut } from '../firebase/auth';
import { useNavigate } from 'react-router-dom';

export default function PendingApproval() {
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[var(--color-background-secondary)] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-white rounded-[2.5rem] shadow-2xl p-10 text-center flat-border"
      >
        <div className="w-20 h-20 bg-amber-50 rounded-3xl flex items-center justify-center mx-auto mb-8">
          <Clock className="w-10 h-10 text-amber-600" />
        </div>

        <h1 className="text-3xl font-display font-bold tracking-tight text-[var(--color-text-primary)] mb-4">Application Pending</h1>
        <p className="text-[var(--color-text-secondary)] font-medium leading-relaxed mb-8">
          Your profile is currently being reviewed by our coordination team. We'll verify your skills and areas of operation to ensure the best matches.
        </p>

        <div className="grid grid-cols-1 gap-4 mb-10">
          <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-2xl text-left">
            <div className="w-10 h-10 rounded-xl bg-white flat-border flex items-center justify-center text-emerald-600 flex-shrink-0">
               <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
               <p className="text-xs font-bold">Verification Process</p>
               <p className="text-[10px] text-gray-500 font-medium">Expected timeline: 24-48 hours</p>
            </div>
          </div>
          <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-2xl text-left">
            <div className="w-10 h-10 rounded-xl bg-white flat-border flex items-center justify-center text-blue-600 flex-shrink-0">
               <Mail className="w-5 h-5" />
            </div>
            <div>
               <p className="text-xs font-bold">Email Notification</p>
               <p className="text-[10px] text-gray-500 font-medium truncate">We'll reach out once a decision is made.</p>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <button 
            onClick={() => navigate('/')}
            className="w-full btn-primary h-12 rounded-xl flex items-center justify-center gap-2 group"
          >
            Refresh Status
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
          
          <button 
            onClick={handleSignOut}
            className="w-full flex items-center justify-center gap-2 text-sm font-bold text-rose-600 py-3 hover:bg-rose-50 rounded-xl transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>

        <p className="mt-8 text-[10px] font-black uppercase tracking-widest text-gray-300">
          NGO Operations Network v2.4
        </p>
      </motion.div>
    </div>
  );
}
