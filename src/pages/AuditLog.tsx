import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, limit, onSnapshot, where, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  History, 
  Search, 
  Filter, 
  Download, 
  User, 
  Clock, 
  Shield, 
  ChevronDown, 
  ChevronUp,
  FileJson,
  LayoutList,
  Sparkles
} from 'lucide-react';
import Papa from 'papaparse';

export default function AuditLog() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterCollection, setFilterCollection] = useState('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    let q = query(collection(db, 'audit'), orderBy('timestamp', 'desc'), limit(100));

    if (filterCollection !== 'all') {
      q = query(collection(db, 'audit'), where('collection', '==', filterCollection), orderBy('timestamp', 'desc'), limit(100));
    }

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setLogs(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });

    return () => unsubscribe();
  }, [filterCollection]);

  const handleExport = () => {
    const data = logs.map(l => ({
      Timestamp: l.timestamp?.toDate ? l.timestamp.toDate().toISOString() : 'N/A',
      Action: l.action,
      Summary: l.summary,
      ChangedBy: l.changedByName,
      Role: l.changedByRole,
      Collection: l.collection,
      DocId: l.docId
    }));

    const csv = Papa.unparse(data);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `audit_log_${new Date().toISOString()}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredLogs = logs.filter(log => 
    log.summary?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.changedByName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.docId?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">System Audit Log</h1>
          <p className="text-[var(--color-text-secondary)] text-sm">Verifiable record of all resource and identity transitions.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input 
              type="text"
              placeholder="Search logs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2 bg-white rounded-xl text-xs flat-border focus:outline-none w-48"
            />
          </div>
          <div className="flex items-center gap-1 p-1 bg-white rounded-xl flat-border">
            {['all', 'tasks', 'needs', 'users'].map(c => (
              <button 
                key={c}
                onClick={() => setFilterCollection(c)}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase transition-all ${
                  filterCollection === c ? 'bg-gray-900 text-white shadow-sm' : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          <button 
            onClick={handleExport}
            className="px-4 py-2 bg-white rounded-xl text-xs font-bold uppercase flat-border flex items-center gap-2 hover:bg-gray-50 transition-all"
          >
            <Download className="w-4 h-4" />
            CSV Export
          </button>
        </div>
      </div>

      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/50 border-b border-gray-100">
                <th className="p-4 text-[10px] font-black uppercase text-gray-400 tracking-widest pl-8">Timestamp</th>
                <th className="p-4 text-[10px] font-black uppercase text-gray-400 tracking-widest">Target</th>
                <th className="p-4 text-[10px] font-black uppercase text-gray-400 tracking-widest">Summary</th>
                <th className="p-4 text-[10px] font-black uppercase text-gray-400 tracking-widest">Actor</th>
                <th className="p-4 text-[10px] font-black uppercase text-gray-400 tracking-widest pr-8">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-12 text-center">
                    <div className="flex flex-col items-center gap-2">
                       <Clock className="w-8 h-8 text-gray-200 animate-pulse" />
                       <p className="text-xs text-gray-400 font-medium">Synchronizing immutable logs...</p>
                    </div>
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-12 text-center text-xs text-gray-400">
                    No matching audit entries found.
                  </td>
                </tr>
              ) : filteredLogs.map((log) => (
                <React.Fragment key={log.id}>
                  <tr className={`group hover:bg-gray-50/50 transition-all ${expandedId === log.id ? 'bg-gray-50/80 shadow-inner' : ''}`}>
                    <td className="p-4 pl-8">
                       <p className="text-xs font-bold text-gray-900 leading-none">
                         {log.timestamp?.toDate ? log.timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A'}
                       </p>
                       <p className="text-[9px] text-gray-400 font-bold mt-1">
                         {log.timestamp?.toDate ? log.timestamp.toDate().toLocaleDateString() : 'recently'}
                       </p>
                    </td>
                    <td className="p-4">
                      <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ring-1 ring-inset ${
                        log.collection === 'tasks' ? 'bg-blue-50 text-blue-700 ring-blue-100' :
                        log.collection === 'needs' ? 'bg-emerald-50 text-emerald-700 ring-emerald-100' :
                        'bg-amber-50 text-amber-700 ring-amber-100'
                      }`}>
                        {log.collection}
                      </span>
                    </td>
                    <td className="p-4">
                      <p className="text-xs font-medium text-gray-700">{log.summary}</p>
                    </td>
                    <td className="p-4">
                       <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-lg bg-gray-100 flex items-center justify-center text-[10px] font-bold text-gray-500">
                             {log.changedByName?.[0] || 'S'}
                          </div>
                          <div>
                             <p className="text-xs font-bold text-gray-900 leading-none">{log.changedByName || 'System'}</p>
                             <p className="text-[9px] text-gray-400 font-bold uppercase mt-0.5">{log.changedByRole || 'system'}</p>
                          </div>
                       </div>
                    </td>
                    <td className="p-4 pr-8">
                      <button 
                        onClick={() => setExpandedId(expandedId === log.id ? null : log.id)}
                        className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 transition-all"
                      >
                        {expandedId === log.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    </td>
                  </tr>
                  {expandedId === log.id && (
                    <tr>
                      <td colSpan={5} className="p-0">
                        <motion.div 
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          className="bg-gray-50/80 px-8 py-6 border-b border-gray-100 overflow-hidden"
                        >
                           <div className="grid grid-cols-2 gap-8">
                             <div>
                               <h4 className="text-[10px] font-black uppercase text-gray-400 mb-3 flex items-center gap-2">
                                 <LayoutList className="w-3 h-3" /> State Transition (Pre)
                               </h4>
                               <pre className="p-4 bg-white rounded-2xl ring-1 ring-gray-100 text-[10px] font-mono text-gray-600 overflow-x-auto max-h-48">
                                 {JSON.stringify(log.before || {}, null, 2)}
                               </pre>
                             </div>
                             <div>
                               <h4 className="text-[10px] font-black uppercase text-gray-400 mb-3 flex items-center gap-2">
                                 <Sparkles className="w-3 h-3 text-emerald-500" /> State Transition (Post)
                               </h4>
                               <pre className="p-4 bg-white rounded-2xl ring-1 ring-emerald-100 border-emerald-50 text-[10px] font-mono text-gray-600 overflow-x-auto max-h-48 shadow-lg shadow-emerald-500/5">
                                 {JSON.stringify(log.after || {}, null, 2)}
                               </pre>
                             </div>
                           </div>
                        </motion.div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
