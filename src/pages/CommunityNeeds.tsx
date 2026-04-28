import React, { useState } from 'react';
import { useNeeds } from '../hooks/useNeeds';
import { addNeed, updateNeed } from '../firebase/needs';
import { addTask } from '../firebase/tasks';
import { uploadAndParseCSV } from '../utils/csvParser';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, 
  FileUp, 
  Search, 
  Filter, 
  X, 
  CheckCircle2, 
  AlertCircle,
  MapPin,
  Clock,
  MoreVertical,
  ChevronDown,
  ClipboardList,
  Sparkles,
  ArrowRight
} from 'lucide-react';

const PRIORITY_STYLES = {
  critical: 'bg-rose-100 text-rose-700 border-rose-200',
  high: 'bg-amber-100 text-amber-700 border-amber-200',
  medium: 'bg-blue-100 text-blue-700 border-blue-200',
  low: 'bg-emerald-100 text-emerald-700 border-emerald-200',
};

const CATEGORIES = [
  { id: 'food', label: 'Food & Nutrition' },
  { id: 'medical', label: 'Medical Aid' },
  { id: 'education', label: 'Education' },
  { id: 'shelter', label: 'Shelter Repairs' },
  { id: 'mental_health', label: 'Mental Health' },
];

const PROGRAMS = [
  { id: 'swachh_bharat', label: 'Swachh Bharat initiative' },
  { id: 'nutrition_mission', label: 'Poshan Abhiyaan (Nutrition Mission)' },
  { id: 'skill_india', label: 'Skill India' },
  { id: 'local_ngo', label: 'Local NGO Outreach' },
  { id: 'community_survey', label: 'Field Paper Survey' },
];

const STATUS_CONFIG_NEEDS = {
  pending_verification: { label: 'Pending Verification', color: 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.4)]' },
  verified: { label: 'Verified', color: 'bg-blue-500' },
  active: { label: 'Active Task', color: 'bg-emerald-500' },
  matched: { label: 'Matched', color: 'bg-indigo-500' },
  completed: { label: 'Completed', color: 'bg-gray-500' },
  new: { label: 'New', color: 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.4)]' },
};

export default function CommunityNeeds() {
  const { user, profile } = useAuth();
  const isAdmin = profile?.role === 'admin' || profile?.role === 'coordinator';
  const [filters, setFilters] = useState({ area: 'All Areas', priority: 'All' });
  const { needs, loading } = useNeeds(filters);
  const [showAddModal, setShowAddModal] = useState(false);
  const [convertingNeed, setConvertingNeed] = useState<any | null>(null);
  const [csvLoading, setCsvLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const handleCreateTaskFromNeed = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!convertingNeed || !user) return;

    const formData = new FormData(e.currentTarget);
    const taskData = {
      title: formData.get('title'),
      description: `Task derived from community need: ${convertingNeed.title}. Program: ${convertingNeed.program || 'N/A'}`,
      needId: convertingNeed.id,
      area: convertingNeed.area,
      priority: convertingNeed.priority,
      skillRequired: formData.get('skillRequired'),
      points: parseInt(formData.get('points') as string) || 10,
      volunteersRequired: parseInt(formData.get('volunteersRequired') as string) || 1,
      status: 'new',
      createdBy: user.uid,
      createdByName: profile?.name || 'Admin',
    };

    try {
      await addTask(taskData, user, profile);
      await updateNeed(convertingNeed.id, { 
        status: 'active',
        lastModifiedBy: user.uid,
        lastModifiedByName: profile?.name || 'Admin',
        lastModifiedByRole: profile?.role || 'admin'
      }, user, profile);
      setToast('Mission task deployed successfully!');
      setConvertingNeed(null);
    } catch (err) {
      console.error(err);
      setToast('Error deploying task.');
    } finally {
      setTimeout(() => setToast(null), 3000);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    setCsvLoading(true);
    console.log("File selected:", file.name);
    try {
      const count = await uploadAndParseCSV(file, user.uid);
      setToast(`Successfully imported ${count} records from CSV.`);
      setTimeout(() => setToast(null), 3000);
      // Reset input
      e.target.value = '';
    } catch (err: any) {
      console.error("Upload handler caught error:", err);
      setToast(`Error: ${err.message || 'CSV Import Failed'}`);
      setTimeout(() => setToast(null), 5000);
    } finally {
      setCsvLoading(false);
    }
  };

    const handleVerifyNeed = async (needId: string) => {
    if (!isAdmin || !user) return;
    try {
      await updateNeed(needId, { 
        status: 'verified',
        lastModifiedBy: user.uid,
        lastModifiedByName: profile?.name || 'Admin',
        lastModifiedByRole: profile?.role || 'admin'
      }, user, profile);
      setToast('Need verified and ready for deployment.');
    } catch (err) {
      console.error(err);
      setToast('Error verifying need.');
    } finally {
      setTimeout(() => setToast(null), 3000);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Community Needs</h1>
          <p className="text-[var(--color-text-secondary)] text-sm">Collect and manage scattered community data.</p>
        </div>
        
        <div className="flex items-center gap-3">
          <label className="btn-primary flex items-center justify-center gap-2 cursor-pointer bg-white text-[var(--color-text-primary)] flat-border hover:bg-gray-50">
            {csvLoading ? (
              <div className="w-4 h-4 border-2 border-gray-300 border-t-[var(--color-accent)] rounded-full animate-spin" />
            ) : (
              <FileUp className="w-4 h-4" />
            )}
            <span>Bulk Import</span>
            <input type="file" accept=".csv" onChange={handleFileUpload} className="hidden" disabled={csvLoading} />
          </label>
          <button 
            onClick={() => setShowAddModal(true)}
            className="btn-primary flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Record Need</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="card py-3 px-4 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2 text-[var(--color-text-secondary)] lg:border-r lg:pr-4">
          <Filter className="w-4 h-4" />
          <span className="text-xs font-bold uppercase tracking-wider">Filters</span>
        </div>
        <select 
          value={filters.area}
          onChange={(e) => setFilters(prev => ({ ...prev, area: e.target.value }))}
          className="bg-transparent text-sm font-medium focus:outline-none"
        >
          <option>All Areas</option>
          <option>Dharavi</option>
          <option>Kurla</option>
          <option>Andheri</option>
          <option>Bandra</option>
          <option>Borivali</option>
          <option>Govandi</option>
        </select>
        <select 
          value={filters.priority}
          onChange={(e) => setFilters(prev => ({ ...prev, priority: e.target.value }))}
          className="bg-transparent text-sm font-medium focus:outline-none"
        >
          <option>All</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        
        <div className="ml-auto w-full md:w-64 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-secondary)]" />
          <input 
            type="text" 
            placeholder="Search reports..." 
            className="w-full bg-[var(--color-background-secondary)] rounded-full pl-9 pr-4 py-1.5 text-xs focus:outline-none flat-border"
          />
        </div>
      </div>

      {/* Needs Table */}
      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-[var(--color-background-tertiary)] border-b border-[var(--color-border-tertiary)]">
                <th className="px-6 py-4 text-[10px] font-bold text-[var(--color-text-secondary)] uppercase tracking-wider">Case Title</th>
                <th className="px-6 py-4 text-[10px] font-bold text-[var(--color-text-secondary)] uppercase tracking-wider">Category</th>
                <th className="px-6 py-4 text-[10px] font-bold text-[var(--color-text-secondary)] uppercase tracking-wider">Location</th>
                <th className="px-6 py-4 text-[10px] font-bold text-[var(--color-text-secondary)] uppercase tracking-wider">Priority</th>
                <th className="px-6 py-4 text-[10px] font-bold text-[var(--color-text-secondary)] uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-[10px] font-bold text-[var(--color-text-secondary)] uppercase tracking-wider text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-tertiary)]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-20 text-center text-[var(--color-text-secondary)] text-sm">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-8 h-8 border-2 border-[var(--color-accent)] border-t-transparent rounded-full animate-spin" />
                      Loading reports...
                    </div>
                  </td>
                </tr>
              ) : needs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-20 text-center text-[var(--color-text-secondary)] text-sm">
                    No needs found matching the selected filters.
                  </td>
                </tr>
              ) : (
                needs.map((need) => (
                  <tr key={need.id} className="group hover:bg-[var(--color-background-secondary)] transition-colors">
                    <td className="px-6 py-4">
                      <p className="text-sm font-bold truncate max-w-[240px]">{need.title}</p>
                      <div className="flex items-center gap-2 mt-1 text-[var(--color-text-secondary)] text-[10px]">
                        <Clock className="w-3 h-3" />
                        <span>{need.createdAt?.toDate().toLocaleDateString() || 'Recently'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-[10px] font-bold uppercase py-1 px-2 bg-gray-100 rounded text-gray-600">
                        {need.category?.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5 text-xs text-[var(--color-text-secondary)] font-medium">
                        <MapPin className="w-3 h-3 text-rose-400" />
                        {need.area}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`text-[10px] font-bold uppercase py-1 px-2 rounded-full border ${PRIORITY_STYLES[need.priority as keyof typeof PRIORITY_STYLES] || ''}`}>
                        {need.priority}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className={`w-1.5 h-1.5 rounded-full ${(STATUS_CONFIG_NEEDS[need.status as keyof typeof STATUS_CONFIG_NEEDS] || STATUS_CONFIG_NEEDS.new).color}`} />
                        <span className="text-xs font-bold capitalize">{(STATUS_CONFIG_NEEDS[need.status as keyof typeof STATUS_CONFIG_NEEDS] || { label: need.status }).label}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        {isAdmin && need.status === 'pending_verification' && (
                          <button 
                            onClick={() => handleVerifyNeed(need.id)}
                            className="px-3 py-1.5 rounded-xl bg-blue-600 text-white text-[10px] font-black uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-sm"
                          >
                            Verify
                          </button>
                        )}
                        {isAdmin && (need.status === 'new' || need.status === 'verified') ? (
                          <button 
                            onClick={() => setConvertingNeed(need)}
                            className="px-3 py-1.5 rounded-xl bg-[var(--color-accent)] text-white text-[10px] font-black uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-sm flex items-center gap-1.5"
                          >
                            <ClipboardList className="w-3 h-3" />
                            Plan Task
                          </button>
                        ) : (
                          <button className="p-2 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-gray-600 transition-all">
                            <MoreVertical className="w-4 h-4" />
                          </button>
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

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className={`fixed bottom-8 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-2xl flex items-center gap-3 shadow-2xl ${
              toast.startsWith('Error') ? 'bg-rose-900' : 'bg-emerald-900'
            } text-white`}
          >
            {toast.startsWith('Error') ? (
              <AlertCircle className="w-5 h-5 text-rose-400" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            )}
            <span className="text-sm font-medium">{toast}</span>
          </motion.div>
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
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden overflow-y-auto max-h-[90vh]"
            >
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <h3 className="text-lg font-bold">Record Community Need</h3>
                <button onClick={() => setShowAddModal(false)} className="p-2 hover:bg-gray-100 rounded-full">
                  <X className="w-5 h-5 text-gray-400" />
                </button>
              </div>

                <form className="p-6 space-y-4" onSubmit={async (e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const isVolunteer = profile?.role === 'volunteer';
                const data = {
                  title: formData.get('title'),
                  category: formData.get('category'),
                  program: formData.get('program'),
                  area: formData.get('area'),
                  priority: formData.get('priority'),
                  lat: parseFloat(formData.get('lat') as string) || 19.076,
                  lng: parseFloat(formData.get('lng') as string) || 72.877,
                  attachmentURL: formData.get('attachmentURL'),
                  status: isVolunteer ? 'pending_verification' : 'verified',
                  reportedBy: user?.uid,
                  reportedByName: profile?.name || 'Anonymous'
                };
                await addNeed(data, user, profile);
                setShowAddModal(false);
                setToast(isVolunteer ? 'Report submitted for admin review.' : 'Field report recorded successfully.');
                setTimeout(() => setToast(null), 3000);
              }}>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-500 uppercase">Case Title</label>
                  <input name="title" required placeholder="e.g. Broken water pipe in Sector 4" className="w-full bg-gray-50 rounded-xl px-4 py-2.5 text-sm flat-border focus:outline-none" />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-500 uppercase">Program / Initiative</label>
                  <select name="program" className="w-full bg-gray-50 rounded-xl px-4 py-2.5 text-sm flat-border focus:outline-none appearance-none">
                    {PROGRAMS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
                  </select>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-500 uppercase">Category</label>
                    <select name="category" className="w-full bg-gray-50 rounded-xl px-4 py-2.5 text-sm flat-border focus:outline-none appearance-none">
                      {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-500 uppercase">Priority</label>
                    <select name="priority" className="w-full bg-gray-50 rounded-xl px-4 py-2.5 text-sm flat-border focus:outline-none">
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="critical">Critical</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-500 uppercase">Area / Ward</label>
                  <select name="area" className="w-full bg-gray-50 rounded-xl px-4 py-2.5 text-sm flat-border focus:outline-none">
                    <option>Dharavi</option>
                    <option>Kurla</option>
                    <option>Andheri</option>
                    <option>Bandra</option>
                    <option>Borivali</option>
                    <option>Govandi</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-500 uppercase">Document/Reference URL</label>
                  <input name="attachmentURL" placeholder="Link to survey report or photo evidence" className="w-full bg-gray-50 rounded-xl px-4 py-2.5 text-sm flat-border focus:outline-none" />
                </div>

                <div className="grid grid-cols-2 gap-4 pt-2 border-t border-gray-50">
                   <div className="space-y-1.5">
                      <label className="text-xs font-bold text-gray-500 uppercase">Latitude</label>
                      <input name="lat" type="number" step="0.000001" defaultValue="19.076" className="w-full bg-gray-50 rounded-xl px-4 py-2 text-sm flat-border focus:outline-none" />
                   </div>
                   <div className="space-y-1.5">
                      <label className="text-xs font-bold text-gray-500 uppercase">Longitude</label>
                      <input name="lng" type="number" step="0.000001" defaultValue="72.877" className="w-full bg-gray-50 rounded-xl px-4 py-2 text-sm flat-border focus:outline-none" />
                   </div>
                </div>

                <button type="submit" className="btn-primary w-full py-3 mt-4 text-sm font-bold uppercase tracking-widest">
                  Deploy Record
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Convert to Task Modal */}
      <AnimatePresence>
        {convertingNeed && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setConvertingNeed(null)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-[2rem] shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-gray-100 bg-emerald-50/50 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-600 flex items-center justify-center text-white">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold">Deploy Mission</h3>
                    <p className="text-[10px] text-gray-500 font-medium tracking-tight">Convert need to actionable task</p>
                  </div>
                </div>
                <button onClick={() => setConvertingNeed(null)} className="w-8 h-8 rounded-full bg-white flex items-center justify-center hover:bg-gray-100 shadow-sm">
                  <X className="w-4 h-4 text-gray-400" />
                </button>
              </div>

              <form className="p-6 space-y-4" onSubmit={handleCreateTaskFromNeed}>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Task Title</label>
                  <input 
                    name="title" 
                    required 
                    defaultValue={`Dispatch: ${convertingNeed.title}`}
                    className="w-full bg-gray-50 rounded-2xl px-4 py-3 text-sm font-bold flat-border focus:outline-none focus:ring-1 focus:ring-emerald-500" 
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Required Skill</label>
                    <select name="skillRequired" className="w-full bg-gray-50 rounded-2xl px-4 py-3 text-sm font-bold flat-border focus:outline-none appearance-none">
                      <option value="General">General Assistance</option>
                      <option value="Medical">Medical Support</option>
                      <option value="Teaching">Teaching / Education</option>
                      <option value="Logistics">Logistics / Delivery</option>
                      <option value="Construction">Construction / Repair</option>
                      <option value="First Aid">First Aid</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Team Size Required</label>
                    <input 
                      name="volunteersRequired" 
                      type="number" 
                      min="1" 
                      defaultValue="1"
                      className="w-full bg-gray-50 rounded-2xl px-4 py-3 text-sm font-bold flat-border focus:outline-none focus:ring-1 focus:ring-emerald-500" 
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Points Value</label>
                    <input 
                      name="points" 
                      type="number" 
                      min="0" 
                      defaultValue="10"
                      className="w-full bg-gray-50 rounded-2xl px-4 py-3 text-sm font-bold flat-border focus:outline-none focus:ring-1 focus:ring-amber-500" 
                    />
                  </div>
                </div>

                <div className="bg-gray-50/50 p-4 rounded-3xl border border-gray-100 mb-2">
                  <div className="flex items-center gap-2 mb-1">
                    <MapPin className="w-3 h-3 text-rose-500" />
                    <span className="text-[10px] font-bold text-gray-500">Location: {convertingNeed.area}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-3 h-3 text-amber-500" />
                    <span className="text-[10px] font-bold text-gray-500">Priority: {convertingNeed.priority}</span>
                  </div>
                </div>

                <button type="submit" className="w-full btn-primary h-14 rounded-2xl flex items-center justify-center gap-2 group">
                  <span className="font-black tracking-widest uppercase text-xs">Deploy Task</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
