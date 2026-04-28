import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { 
  User, 
  MapPin, 
  Clock, 
  CheckCircle2, 
  ArrowRight, 
  ChevronRight,
  ClipboardList,
  Target,
  Users,
  LayoutDashboard,
  Sparkles,
  Phone
} from 'lucide-react';

const VOLUNTEER_TOUR = [
  { icon: '📋', title: 'Browse Tasks', desc: 'See all available tasks in your area and claim ones that match your skills.' },
  { icon: '📍', title: 'Check In', desc: 'When you arrive on site, tap Check In so coordinators know you\'re there.' },
  { icon: '✅', title: 'Mark Complete', desc: 'Add a completion note and close the task when done.' },
  { icon: '👤', title: 'Your Profile', desc: 'Keep your skills and availability updated so the right tasks find you.' },
];

const COORDINATOR_TOUR = [
  { icon: '🗺️', title: 'Community Needs', desc: 'Upload CSV reports or add needs manually. Triage by priority.' },
  { icon: '🤖', title: 'Smart Matching', desc: 'Run auto-match or manually assign volunteers to specific tasks.' },
  { icon: '👥', title: 'Approve Volunteers', desc: 'Review pending applications and approve qualified volunteers.' },
  { icon: '📊', title: 'AI Reports', desc: 'Get Gemini-powered briefings on coordination gaps and priorities.' },
];

const SKILLS_OPTIONS = [
  'Medical', 'Logistics', 'Food Prep', 'Transport', 'Data Entry', 'First Aid', 'Teaching', 'Cleanup'
];

const AREAS_OPTIONS = [
  'Dharavi', 'Kurla', 'Ghatkopar', 'Bandra', 'Matunga', 'Mankhurd', 'Govandi'
];

export default function Onboarding() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    skills: [] as string[],
    areas: [] as string[],
    hours: 5,
    availability: 'available' as 'available' | 'busy' | 'on_leave'
  });

  useEffect(() => {
    if (profile) {
      setFormData({
        name: profile.name || '',
        phone: profile.phone || '',
        skills: profile.skills || [],
        areas: profile.areas || [],
        hours: profile.hoursPerWeek || 5,
        availability: profile.availability || 'available'
      });
    }
  }, [profile]);

  if (!user || !profile) return null;

  const handleSkipStep1 = async () => {
    setLoading(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        onboardingComplete: true,
        onboardingCompletedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setCurrentStep(3);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleStep1Submit = async () => {
    setLoading(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        name: formData.name,
        phone: formData.phone,
        skills: formData.skills,
        areas: formData.areas,
        hoursPerWeek: formData.hours,
        availability: formData.availability,
        profileComplete: true,
        updatedAt: serverTimestamp(),
      });
      setCurrentStep(2);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleFinishOnboarding = async (targetPath: string) => {
    setLoading(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        onboardingComplete: true,
        onboardingCompletedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      navigate(targetPath);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const toggleSelection = (list: string[], item: string, field: 'skills' | 'areas') => {
    const updated = list.includes(item) 
      ? list.filter(i => i !== item)
      : [...list, item];
    setFormData({ ...formData, [field]: updated });
  };

  const roleTour = profile.role === 'volunteer' ? VOLUNTEER_TOUR : COORDINATOR_TOUR;

  return (
    <div className="fixed inset-0 bg-white z-[200] flex flex-col">
      {/* Header / Steps */}
      <div className="p-6 flex items-center justify-between border-b border-gray-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-[var(--color-accent)] flex items-center justify-center text-white font-black italic">MK</div>
          <span className="text-xs font-bold uppercase tracking-widest text-gray-400">Onboarding</span>
        </div>
        <div className="flex gap-2">
          {[1, 2, 3].map(step => (
            <div 
              key={step}
              className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${
                currentStep === step ? 'bg-[var(--color-accent)] w-6' : 'bg-gray-200'
              }`}
            />
          ))}
        </div>
        <button 
          onClick={handleSkipStep1}
          className="px-4 py-2 rounded-xl text-[10px] font-black uppercase text-gray-500 hover:text-gray-900 hover:bg-gray-50 transition-all border border-gray-100 shadow-sm"
        >
          Skip for now
        </button>
      </div>

      <div className="flex-1 overflow-y-auto overflow-x-hidden relative">
        <AnimatePresence mode="wait">
          {currentStep === 1 && (
            <motion.div 
              key="step1"
              initial={{ x: 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -20, opacity: 0 }}
              className="max-w-xl mx-auto p-8 pt-12"
            >
              <div className="mb-8">
                <h1 className="text-3xl font-bold tracking-tight mb-2">Complete your profile</h1>
                <p className="text-sm text-gray-500">Let's set up your basics so coordinators can find the right tasks for you.</p>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="text-[10px] font-black uppercase text-gray-400 block mb-2">Display Name</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input 
                      type="text"
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                      className="w-full pl-12 pr-4 py-3 rounded-2xl bg-gray-50 border-none ring-1 ring-gray-100 focus:ring-2 focus:ring-[var(--color-accent)] transition-all outline-none text-sm font-medium"
                      placeholder="Your full name"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase text-gray-400 block mb-2">Contact Phone</label>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input 
                      type="text"
                      value={formData.phone}
                      onChange={e => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full pl-12 pr-4 py-3 rounded-2xl bg-gray-50 border-none ring-1 ring-gray-100 focus:ring-2 focus:ring-[var(--color-accent)] transition-all outline-none text-sm font-medium"
                      placeholder="+91 00000 00000"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase text-gray-400 block mb-2">Skills & Expertise</label>
                  <div className="flex flex-wrap gap-2">
                    {SKILLS_OPTIONS.map(skill => (
                      <button 
                        key={skill}
                        onClick={() => toggleSelection(formData.skills, skill, 'skills')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                          formData.skills.includes(skill) 
                            ? 'bg-[var(--color-accent)] text-white' 
                            : 'bg-white ring-1 ring-gray-100 text-gray-500 hover:bg-gray-50'
                        }`}
                      >
                        {skill}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase text-gray-400 block mb-2">Preferred Areas</label>
                  <div className="flex flex-wrap gap-2">
                    {AREAS_OPTIONS.map(area => (
                      <button 
                        key={area}
                        onClick={() => toggleSelection(formData.areas, area, 'areas')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                          formData.areas.includes(area) 
                            ? 'bg-blue-600 text-white' 
                            : 'bg-white ring-1 ring-gray-100 text-gray-500 hover:bg-gray-50'
                        }`}
                      >
                        {area}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-end mb-2">
                    <label className="text-[10px] font-black uppercase text-gray-400 block">Hours per week</label>
                    <span className="text-xs font-black text-gray-900">{formData.hours} hrs</span>
                  </div>
                  <input 
                    type="range"
                    min="1"
                    max="40"
                    value={formData.hours}
                    onChange={e => setFormData({ ...formData, hours: parseInt(e.target.value) })}
                    className="w-full accent-[var(--color-accent)]"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase text-gray-400 block mb-2">Current Status</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['available', 'busy', 'on_leave'] as const).map(status => (
                      <button 
                        key={status}
                        onClick={() => setFormData({ ...formData, availability: status })}
                        className={`p-3 rounded-2xl text-[10px] font-black uppercase transition-all ${
                          formData.availability === status
                            ? 'bg-emerald-50 ring-1 ring-emerald-200 text-emerald-700'
                            : 'bg-white ring-1 ring-gray-100 text-gray-400 hover:bg-gray-50'
                        }`}
                      >
                        {status.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2 flex flex-col gap-3">
                  <button 
                    onClick={handleStep1Submit}
                    disabled={loading}
                    className="w-full py-4 bg-gray-900 text-white rounded-2xl font-bold uppercase tracking-widest text-xs hover:bg-black transition-all flex items-center justify-center gap-2 group"
                  >
                    Save & Continue
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </button>

                  <button 
                    onClick={handleSkipStep1}
                    disabled={loading}
                    className="w-full py-4 bg-white ring-1 ring-gray-100 text-gray-400 rounded-2xl font-bold uppercase tracking-widest text-xs hover:bg-gray-50 transition-all flex items-center justify-center gap-2"
                  >
                    Skip & Browse Dashboard
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {currentStep === 2 && (
            <motion.div 
              key="step2"
              initial={{ x: 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -20, opacity: 0 }}
              className="max-w-4xl mx-auto p-8 pt-12"
            >
              <div className="text-center mb-12">
                <h1 className="text-3xl font-bold tracking-tight mb-2">Platform Walkthrough</h1>
                <p className="text-sm text-gray-500">Quickly learn how to use Mumbai Karuna to coordinate impact.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
                {roleTour.map((card, idx) => (
                  <motion.div 
                    key={idx}
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: idx * 0.1 }}
                    className="p-6 rounded-[2rem] bg-gray-50 ring-1 ring-gray-100 flex flex-col items-center text-center"
                  >
                    <div className="text-3xl mb-4">{card.icon}</div>
                    <h3 className="text-sm font-bold mb-2">{card.title}</h3>
                    <p className="text-[11px] text-gray-500 leading-relaxed">{card.desc}</p>
                  </motion.div>
                ))}
              </div>

              <div className="flex justify-center">
                <button 
                  onClick={() => setCurrentStep(3)}
                  className="px-12 py-4 bg-blue-600 text-white rounded-2xl font-bold uppercase tracking-widest text-xs hover:bg-blue-700 transition-all flex items-center gap-2"
                >
                  Got it, next
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}

          {currentStep === 3 && (
            <motion.div 
              key="step3"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="max-w-xl mx-auto p-8 pt-12 flex flex-col items-center text-center"
            >
              <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 mb-8">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <h1 className="text-3xl font-bold tracking-tight mb-2">
                {profile.role === 'volunteer' ? "You're ready to make an impact" : "Dashboard ready"}
              </h1>
              <p className="text-sm text-gray-500 mb-12">
                {profile.role === 'volunteer' 
                  ? "Your coordination hub is fully set up. Ready to start your first mission?" 
                  : "Start by reviewing pending volunteers or uploading new community needs."}
              </p>

              <div className="w-full space-y-3">
                {profile.role === 'volunteer' ? (
                  <button 
                    onClick={() => handleFinishOnboarding('/tasks')}
                    className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-bold uppercase tracking-widest text-xs hover:bg-emerald-700 transition-all flex items-center justify-center gap-2"
                  >
                    <ClipboardList className="w-4 h-4" />
                    Browse Available Tasks
                  </button>
                ) : (
                  <>
                    <button 
                      onClick={() => handleFinishOnboarding('/volunteers')}
                      className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold uppercase tracking-widest text-xs hover:bg-blue-700 transition-all flex items-center justify-center gap-2"
                    >
                      <Users className="w-4 h-4" />
                      Review Volunteers
                    </button>
                    <button 
                      onClick={() => handleFinishOnboarding('/needs')}
                      className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-bold uppercase tracking-widest text-xs hover:bg-emerald-700 transition-all flex items-center justify-center gap-2"
                    >
                      <Target className="w-4 h-4" />
                      Upload Needs
                    </button>
                  </>
                )}
                
                <button 
                  onClick={() => handleFinishOnboarding('/')}
                  className="w-full py-4 bg-white ring-1 ring-gray-100 text-gray-900 rounded-2xl font-bold uppercase tracking-widest text-xs hover:bg-gray-50 transition-all flex items-center justify-center gap-2"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  Go to Overview
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
