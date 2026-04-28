import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { signUp } from '../firebase/auth';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  User, 
  Mail, 
  Lock, 
  Phone, 
  BrainCircuit, 
  MapPin, 
  Clock, 
  FileText,
  ChevronRight,
  Loader2,
  CheckCircle2,
  ArrowLeft
} from 'lucide-react';

const SKILLS = ['Medical', 'Teaching', 'Logistics', 'Construction', 'Counselling', 'Administration'];
const AREAS = ['Dharavi', 'Kurla', 'Andheri', 'Bandra', 'Borivali', 'Govandi', 'Malad', 'Chembur', 'Mankhurd'];

export default function Register() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '+91 ',
    skills: [] as string[],
    areas: [] as string[],
    hoursPerWeek: 10,
    bio: ''
  });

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Basic validation
    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters long');
      setLoading(false);
      return;
    }

    try {
      await signUp(formData.email, formData.password, formData.name, 'volunteer', {
        phone: formData.phone,
        skills: formData.skills,
        areas: formData.areas,
        hoursPerWeek: formData.hoursPerWeek,
        bio: formData.bio
      });
      navigate('/pending-approval');
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--color-background-secondary)] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto w-full">
        <Link to="/login" className="inline-flex items-center gap-2 text-sm font-bold text-[var(--color-text-secondary)] hover:text-[var(--color-accent)] mb-8 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          Back to Login
        </Link>

        <div className="bg-white rounded-[2rem] shadow-2xl p-8 md:p-12 flat-border overflow-hidden">
          <div className="mb-10">
            <h2 className="text-3xl font-display font-bold tracking-tight text-[var(--color-text-primary)]">Join the Network</h2>
            <p className="mt-2 text-[var(--color-text-secondary)] font-medium">Become a verified volunteer and help allocate resources where they're needed most.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8">
            {error && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 bg-rose-50 border border-rose-100 rounded-2xl text-rose-600 text-sm font-bold flex items-center gap-3"
              >
                <div className="w-6 h-6 rounded-lg bg-rose-100 flex items-center justify-center flex-shrink-0">
                  <Lock className="w-4 h-4" />
                </div>
                {error}
              </motion.div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Personal Info */}
              <div className="space-y-6">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2 block">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData(p => ({ ...p, name: e.target.value }))}
                      className="w-full bg-gray-50 border-none rounded-2xl py-3 pl-12 pr-4 text-sm font-bold focus:ring-2 focus:ring-[var(--color-accent)] transition-all"
                      placeholder="John Doe"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2 block">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData(p => ({ ...p, email: e.target.value }))}
                      className="w-full bg-gray-50 border-none rounded-2xl py-3 pl-12 pr-4 text-sm font-bold focus:ring-2 focus:ring-[var(--color-accent)] transition-all"
                      placeholder="john@example.com"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2 block">Create Password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="password"
                      required
                      value={formData.password}
                      onChange={(e) => setFormData(p => ({ ...p, password: e.target.value }))}
                      className="w-full bg-gray-50 border-none rounded-2xl py-3 pl-12 pr-4 text-sm font-bold focus:ring-2 focus:ring-[var(--color-accent)] transition-all"
                      placeholder="Min 8 characters"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2 block">Contact Phone</label>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      required
                      value={formData.phone}
                      onChange={(e) => setFormData(p => ({ ...p, phone: e.target.value }))}
                      className="w-full bg-gray-50 border-none rounded-2xl py-3 pl-12 pr-4 text-sm font-bold focus:ring-2 focus:ring-[var(--color-accent)] transition-all"
                      placeholder="+91 98765 43210"
                    />
                  </div>
                </div>
              </div>

              {/* Bio & Availability */}
              <div className="space-y-6">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2 block flex justify-between">
                    Commitment <span>{formData.hoursPerWeek} hrs / week</span>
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

                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2 block">Motivation Bio</label>
                  <div className="relative">
                    <FileText className="absolute left-4 top-3 w-4 h-4 text-gray-400" />
                    <textarea
                      value={formData.bio}
                      onChange={(e) => setFormData(p => ({ ...p, bio: e.target.value }))}
                      rows={4}
                      className="w-full bg-gray-50 border-none rounded-2xl py-3 pl-12 pr-4 text-sm font-bold focus:ring-2 focus:ring-[var(--color-accent)] transition-all resize-none"
                      placeholder="Why do you want to join us?"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Chips Sections */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4 border-t border-gray-100">
              <div className="space-y-3">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 flex items-center gap-2">
                  <BrainCircuit className="w-3 h-3 text-[var(--color-accent)]" /> Core Skillsets
                </label>
                <div className="flex flex-wrap gap-2">
                  {SKILLS.map(skill => (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => toggleSkill(skill)}
                      className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${
                        formData.skills.includes(skill)
                        ? 'bg-[var(--color-accent)] text-white shadow-lg shadow-emerald-200'
                        : 'bg-gray-50 text-gray-400 hover:bg-gray-100'
                      }`}
                    >
                      {skill}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 flex items-center gap-2">
                  <MapPin className="w-3 h-3 text-rose-400" /> Operation Areas
                </label>
                <div className="flex flex-wrap gap-2">
                  {AREAS.map(area => (
                    <button
                      key={area}
                      type="button"
                      onClick={() => toggleArea(area)}
                      className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${
                        formData.areas.includes(area)
                        ? 'bg-rose-500 text-white shadow-lg shadow-rose-200'
                        : 'bg-gray-50 text-gray-400 hover:bg-gray-100'
                      }`}
                    >
                      {area}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-6">
              <button
                type="submit"
                disabled={loading}
                className="w-full btn-primary h-14 rounded-2xl flex items-center justify-center gap-3 text-base shadow-xl disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    Submit Application
                    <ChevronRight className="w-5 h-5" />
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
