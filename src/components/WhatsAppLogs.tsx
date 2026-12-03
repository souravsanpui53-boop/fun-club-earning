import React, { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  limit 
} from 'firebase/firestore';
import { db, safeFormatDate } from '../lib/firebase';
import { WhatsAppLog } from '../types';
import { 
  MessageSquare, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  ExternalLink, 
  RefreshCw,
  Search,
  User,
  Phone
} from 'lucide-react';
import { playSound } from '../lib/sound';

export const WhatsAppLogs: React.FC = () => {
  const [logs, setLogs] = useState<WhatsAppLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const q = query(
      collection(db, 'whatsapp_logs'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const logsData: WhatsAppLog[] = [];
      snapshot.forEach((doc) => {
        logsData.push({ id: doc.id, ...doc.data() } as WhatsAppLog);
      });
      setLogs(logsData);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching WhatsApp logs:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const filteredLogs = logs.filter(log => 
    log.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    log.studentId.toLowerCase().includes(searchQuery.toLowerCase()) ||
    log.to.includes(searchQuery)
  );

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'sent':
        return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-rose-400" />;
      case 'pending':
      default:
        return <Clock className="w-4 h-4 text-amber-400" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'sent':
        return <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold uppercase">Sent</span>;
      case 'failed':
        return <span className="px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[10px] font-bold uppercase">Failed</span>;
      case 'pending':
      default:
        return <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px] font-bold uppercase">Pending</span>;
    }
  };

  const openManualLink = (log: WhatsAppLog) => {
    playSound('click');
    const cleanPhone = log.to.replace(/\D/g, '');
    const fullPhone = cleanPhone.startsWith('91') ? cleanPhone : `91${cleanPhone}`;
    const url = `https://wa.me/${fullPhone}?text=${encodeURIComponent(log.message)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="space-y-6">
      {/* Header & Stats */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-white flex items-center gap-2">
            <MessageSquare className="w-6 h-6 text-amber-400" />
            WhatsApp Welcome Logs
          </h2>
          <p className="text-slate-400 text-sm mt-1">Monitor automated signup messages and manual resends</p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-2xl bg-slate-900 border border-slate-800 shadow-sm flex items-center gap-3">
            <div className="text-center">
              <p className="text-[10px] text-slate-500 font-bold uppercase">Total</p>
              <p className="text-lg font-black text-white">{logs.length}</p>
            </div>
            <div className="w-px h-8 bg-slate-800" />
            <div className="text-center">
              <p className="text-[10px] text-emerald-500 font-bold uppercase">Sent</p>
              <p className="text-lg font-black text-emerald-400">{logs.filter(l => l.status === 'sent').length}</p>
            </div>
            <div className="w-px h-8 bg-slate-800" />
            <div className="text-center">
              <p className="text-[10px] text-rose-500 font-bold uppercase">Failed</p>
              <p className="text-lg font-black text-rose-400">{logs.filter(l => l.status === 'failed').length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-5 h-5 text-slate-500 absolute left-4 top-3.5" />
        <input
          type="text"
          placeholder="Search by name, student ID, or phone number..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-slate-900 border border-slate-800 text-white focus:border-amber-400 focus:outline-none transition-all shadow-inner"
        />
      </div>

      {/* Logs Table */}
      <div className="bg-slate-900 rounded-3xl border border-slate-800 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-950/50 border-b border-slate-800">
                <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-wider">Student</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-wider">Phone</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-wider">Date</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <RefreshCw className="w-8 h-8 text-amber-400 animate-spin mx-auto mb-3" />
                    <p className="text-slate-400 font-medium">Loading logs...</p>
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <MessageSquare className="w-10 h-10 text-slate-700 mx-auto mb-3" />
                    <p className="text-slate-500 font-bold">No WhatsApp logs found</p>
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/30 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-amber-400/10 flex items-center justify-center text-amber-400">
                          <User className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-white group-hover:text-amber-300 transition-colors">{log.name}</p>
                          <p className="text-[10px] text-slate-500 font-mono">{log.studentId}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-slate-300 font-mono text-xs">
                        <Phone className="w-3 h-3 text-slate-500" />
                        {log.to}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(log.status)}
                        {getStatusBadge(log.status)}
                      </div>
                      {log.error && (
                        <p className="text-[9px] text-rose-400 mt-1 max-w-[150px] truncate" title={log.error}>
                          {log.error}
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-xs text-slate-400">
                        {safeFormatDate(log.createdAt)}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => openManualLink(log)}
                        className="p-2 rounded-xl bg-slate-800 hover:bg-emerald-600/20 text-slate-400 hover:text-emerald-400 border border-slate-700 hover:border-emerald-500/30 transition-all flex items-center gap-2 group/btn"
                        title="Resend Manual via wa.me"
                      >
                        <RefreshCw className="w-3.5 h-3.5 group-hover/btn:rotate-180 transition-transform duration-500" />
                        <span className="text-[10px] font-black uppercase tracking-tight">Manual Send</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="p-6 rounded-3xl bg-amber-400/5 border border-amber-400/20">
        <h3 className="text-sm font-black text-amber-400 flex items-center gap-2 mb-2">
          <Clock className="w-4 h-4" />
          How it works
        </h3>
        <p className="text-xs text-slate-400 leading-relaxed">
          The system automatically attempts to send a WhatsApp welcome message to every new student upon signup. 
          If <strong>VITE_WA_TOKEN</strong> and <strong>VITE_WA_PHONE_ID</strong> are configured in the environment, 
          the message is sent via the official WhatsApp Cloud API. If not configured, messages are logged as "Pending" 
          and you can manually send them using the <strong>Manual Send</strong> button above.
        </p>
      </div>
    </div>
  );
};
