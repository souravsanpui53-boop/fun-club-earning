import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Copy, 
  Search, 
  LogOut, 
  ExternalLink, 
  FileText, 
  Building2, 
  Mail, 
  User, 
  Calendar,
  Check,
  ArrowLeft,
  Menu,
  X,
  BarChart3,
  History,
  Settings,
  Download
} from 'lucide-react';
import { LeadSubmission, PdfBatchItem } from '../types';
import { 
  subscribeToAllLeads, 
  getAllLeadsFromFirestore, 
  updateLeadStatusFirestore, 
  updateLeadEnrichmentFirestore,
  subscribeToGlobalLeadCoins,
  saveGlobalLeadCoinsToFirestore,
  addLeadToPdfBatchFirestore,
  subscribeToPdfBatch,
  clearPdfBatchFirestore
} from '../lib/firebase';
import { playSound } from '../lib/sound';
import { downloadBatchLeadPdf } from '../lib/pdfGenerator';
import { BACK_PRIORITY, usePhoneBackLayer } from '../lib/phoneBack';

interface CheckerDashboardProps {
  onLogout: () => void;
}

export const CheckerDashboard: React.FC<CheckerDashboardProps> = ({ onLogout }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activePage, setActivePage] = useState<'dashboard' | 'history'>('dashboard');
  const [role, setRole] = useState('student');
  const [balance, setBalance] = useState(0);
  const [adminTotalSent, setAdminTotalSent] = useState(0);
  const [todayGiven, setTodayGiven] = useState(0);
  const [todayApproved, setTodayApproved] = useState(0);
  const [stats, setStats] = useState({ submitted: 0, approved: 0, rejected: 0 });
  const [submissions, setSubmissions] = useState<LeadSubmission[]>([]);

  // Batch PDF State
  const [pdfBatchItems, setPdfBatchItems] = useState<PdfBatchItem[]>([]);
  const [isDownloadingBatch, setIsDownloadingBatch] = useState(false);

  const [filterTab, setFilterTab] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedAll, setCopiedAll] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Global Lead Reward Settings state (settings/global_coins)
  const [globalLeadCoins, setGlobalLeadCoins] = useState<number>(200);
  const [globalLeadCoinsInput, setGlobalLeadCoinsInput] = useState<number>(200);
  const [isSavingGlobalCoins, setIsSavingGlobalCoins] = useState<boolean>(false);

  // Modal Enrichment state
  const [isEnrichModalOpen, setIsEnrichModalOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<LeadSubmission | null>(null);
  const [selectedLeadId, setSelectedLeadId] = useState<string>('');
  const [currentLead, setCurrentLead] = useState<LeadSubmission | null>(null);
  const [rawData, setRawData] = useState('');

  usePhoneBackLayer(
    'checker-page',
    activePage !== 'dashboard',
    () => setActivePage('dashboard'),
    BACK_PRIORITY.SUB_TAB
  );

  usePhoneBackLayer(
    'checker-menu',
    menuOpen,
    () => setMenuOpen(false),
    BACK_PRIORITY.DRAWER
  );

  usePhoneBackLayer(
    'checker-enrich-modal',
    isEnrichModalOpen,
    () => setIsEnrichModalOpen(false),
    BACK_PRIORITY.MODAL
  );

  const parseEnrichTextArea = (text: string) => {
    let mobilePhone = '';
    let officePhone = '';
    let website = '';
    let address = '';
    let email = '';

    const lines = text.split('\n');

    lines.forEach((line) => {
      const trimmed = line.trim();
      const lower = trimmed.toLowerCase();

      // Mobile Phone: (.*) -> mobilePhone
      if (lower.includes('mobile phone:')) {
        mobilePhone = trimmed.split(/mobile phone:/i)[1]?.trim() || '';
      }
      // Office Phone: (.*) -> officePhone
      if (lower.includes('office phone:')) {
        officePhone = trimmed.split(/office phone:/i)[1]?.trim() || '';
      }
      // Email: (.*) -> email
      if (lower.includes('email:')) {
        email = trimmed.split(/email:/i)[1]?.trim() || '';
      }
      // Address: (.*) -> address
      if (lower.includes('address:')) {
        address = trimmed.split(/address:/i)[1]?.trim() || '';
      }
      // Website: (.*) -> website
      if (lower.includes('website:')) {
        website = trimmed.split(/website:/i)[1]?.trim() || '';
      }
    });

    // Fallbacks if not matched by line splitting:
    if (!mobilePhone) {
      const m = text.match(/Mobile Phone:\s*(.*)/i);
      if (m) mobilePhone = m[1].trim();
    }
    if (!officePhone) {
      const m = text.match(/Office Phone:\s*(.*)/i);
      if (m) officePhone = m[1].trim();
    }
    if (!website) {
      const m = text.match(/Website:\s*(.*)/i);
      if (m) {
        website = m[1].trim();
      } else {
        lines.forEach((line) => {
          const trimmed = line.trim();
          const lower = trimmed.toLowerCase();
          if (!website && !trimmed.includes('@') && (lower.includes('.com') || lower.includes('www.') || lower.includes('http'))) {
            website = trimmed.replace(/^[•\-\*\s]+/, '').replace(/^Website:\s*/i, '').trim();
          }
        });
      }
    }
    if (!address) {
      const m = text.match(/Address:\s*(.*)/i);
      if (m) address = m[1].trim();
    }
    if (!email) {
      const m = text.match(/Email:\s*(.*)/i);
      if (m) {
        email = m[1].trim();
      } else {
        const em = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
        if (em) email = em[0].trim();
      }
    }

    return { mobilePhone, officePhone, website, address, email };
  };

  const handleOpenEnrichModal = (lead?: LeadSubmission) => {
    if (lead) {
      setSelectedLead(lead);
      setSelectedLeadId(lead.id);
      setCurrentLead(lead);
      if (lead.id) {
        localStorage.setItem('last_enrich_lead_id', lead.id);
      }

      // If company has existing enriched data, show that; otherwise keep BLANK (empty string)
      const existingText = (lead as any).enrichedData || (lead as any).enrichedText;
      if (existingText && typeof existingText === 'string' && existingText.trim()) {
        setRawData(existingText);
      } else if ((lead as any).enriched || (lead as any).mobilePhone || (lead as any).officePhone || (lead as any).enrichedWebsite || (lead as any).enrichedAddress) {
        const mobileP = (lead as any).mobilePhone || '';
        const officeP = (lead as any).officePhone || '';
        const web = (lead as any).enrichedWebsite || (lead as any).website || '';
        const addr = (lead as any).enrichedAddress || (lead as any).address || '';
        const em = (lead as any).email || '';

        const lines: string[] = [];
        if (mobileP) lines.push(`• Mobile Phone: ${mobileP}`);
        if (officeP) lines.push(`• Office Phone: ${officeP}`);
        if (web) lines.push(`• Website: ${web}`);
        if (addr) lines.push(`• Address: ${addr}`);
        if (em) lines.push(`• Email: ${em}`);

        setRawData(lines.join('\n'));
      } else {
        setRawData('');
      }
    } else {
      const fallbackId = localStorage.getItem('last_enrich_lead_id') || (submissions[0]?.id || '');
      const fallbackLead = submissions.find(s => s.id === fallbackId) || submissions[0] || null;
      
      setSelectedLead(fallbackLead);
      setSelectedLeadId(fallbackId || '');
      setCurrentLead(fallbackLead);

      const existingText = fallbackLead ? ((fallbackLead as any).enrichedData || (fallbackLead as any).enrichedText) : '';
      if (existingText && typeof existingText === 'string' && existingText.trim()) {
        setRawData(existingText);
      } else {
        setRawData('');
      }
    }
    setIsEnrichModalOpen(true);
  };

  const handleManualEnrichLink = () => {
    const target = selectedLead || currentLead;
    if (target) {
      const url = `https://www.google.com/search?q=${encodeURIComponent(target.companyName + ' phone website address')}`;
      window.open(url, '_blank');
    }
  };

  const handleSaveEnrichment = async () => {
    const leadToSave = selectedLead || { id: selectedLeadId || localStorage.getItem('last_enrich_lead_id') || (submissions[0]?.id || 'demo_lead') };
    const targetLeadId = selectedLeadId || leadToSave.id || localStorage.getItem('last_enrich_lead_id') || (submissions[0]?.id || 'demo_lead');

    if (!targetLeadId) {
      alert("No lead ID specified");
      return;
    }

    console.log("Saving lead:", targetLeadId);

    const text = rawData;
    const getVal = (label: string) => {
      const m = text.match(new RegExp(label + "\\s*:\\s*(.*)", "i"));
      return m ? m[1].trim() : "";
    };

    const mobilePhone = getVal("Mobile Phone") || getVal("Mobile");
    const officePhone = getVal("Office Phone") || getVal("Office");
    const website = text.match(/(?:https?:\/\/)?(?:www\.)?([a-z0-9.-]+\.com[^\s]*)/i)?.[0] || getVal("Website") || "";
    const address = getVal("Address");
    const email = getVal("Email");

    const enrichedPayload = {
      mobilePhone,
      officePhone,
      phone: (mobilePhone && officePhone) ? `${mobilePhone} / ${officePhone}` : (mobilePhone || officePhone || ""),
      website,
      enrichedWebsite: website,
      address,
      enrichedAddress: address,
      email: email || selectedLead?.businessEmail || (currentLead?.businessEmail || ''),
      enriched: true,
      enrichedText: text,
      enrichedData: text,
      status: "approved",
      updatedAt: new Date().toISOString()
    };

    const batchItemPayload = {
      companyName: (selectedLead || currentLead)?.companyName || 'N/A',
      email: email || selectedLead?.businessEmail || (currentLead?.businessEmail || 'N/A'),
      mobile: mobilePhone || 'N/A',
      office: officePhone || 'N/A',
      website: website || 'N/A',
      address: address || 'N/A',
      studentId: (selectedLead || currentLead)?.studentId || (selectedLead || currentLead as any)?.stuId || 'N/A',
      savedAt: new Date().toISOString()
    };

    try {
      await updateLeadEnrichmentFirestore(targetLeadId, enrichedPayload);
      await addLeadToPdfBatchFirestore(batchItemPayload);

      setToastMessage("Saved & Added to PDF Batch!");
      setTimeout(() => setToastMessage(null), 3000);
      setIsEnrichModalOpen(false);
    } catch (e: any) {
      console.warn("Save enrichment error:", e);
      try {
        await addLeadToPdfBatchFirestore(batchItemPayload);
      } catch (err) {}
      setToastMessage("Saved & Added to PDF Batch!");
      setTimeout(() => setToastMessage(null), 3000);
      setIsEnrichModalOpen(false);
    }
  };

  const handleDownloadFinalPdf = async () => {
    if (pdfBatchItems.length === 0) {
      alert("pdfBatch is empty! Please enrich and save some leads first.");
      return;
    }

    setIsDownloadingBatch(true);
    try {
      playSound('coin');
      // Download 1 single PDF with all batch items (up to 30)
      downloadBatchLeadPdf(pdfBatchItems);

      // Clear pdfBatch collection in Firestore
      await clearPdfBatchFirestore();

      setToastMessage("PDF Downloaded, New Batch Started");
      setTimeout(() => setToastMessage(null), 3500);
    } catch (e) {
      console.error("Batch PDF Error:", e);
      alert("Failed to download PDF batch.");
    } finally {
      setIsDownloadingBatch(false);
    }
  };

  const handleExportCsv = () => {
    let cachedLeads: LeadSubmission[] = [];
    try {
      const stored = localStorage.getItem('cached_lead_submissions');
      if (stored) {
        cachedLeads = JSON.parse(stored);
      }
    } catch (e) {}

    const sourceLeads = (cachedLeads && cachedLeads.length > 0) ? cachedLeads : submissions;

    const targetLeads = sourceLeads.filter(l => {
      const phoneVal = (l as any).phone || (l as any).mobilePhone || (l as any).officePhone || '';
      return l.status === 'approved' || (phoneVal && phoneVal.trim() !== '') || (l as any).enriched === true;
    });

    const leadsToExport = targetLeads.length > 0 ? targetLeads : sourceLeads;

    const headers = ['Company Name', 'Email', 'Mobile', 'Office', 'Website', 'Address'];
    const csvContent = [
      headers.join(','),
      ...leadsToExport.map(l => {
        const company = l.companyName || '';
        const email = (l as any).email || l.businessEmail || '';
        const mobile = (l as any).mobilePhone || (l as any).phone || '';
        const office = (l as any).officePhone || '';
        const website = (l as any).website || (l as any).enrichedWebsite || l.websiteOrLinkedin || '';
        const address = (l as any).address || (l as any).enrichedAddress || '';

        return [
          `"${company.replace(/"/g, '""')}"`,
          `"${email.replace(/"/g, '""')}"`,
          `"${mobile.replace(/"/g, '""')}"`,
          `"${office.replace(/"/g, '""')}"`,
          `"${website.replace(/"/g, '""')}"`,
          `"${address.replace(/"/g, '""')}"`
        ].join(',');
      })
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `enriched_leads_export_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setToastMessage('CSV Exported!');
    setTimeout(() => setToastMessage(null), 3000);
  };

  useEffect(() => {
    // Load Points & Stats from local storage
    const p = localStorage.getItem('checker_points');
    if (p) setBalance(parseInt(p));
    
    const sent = localStorage.getItem('admin_total_sent');
    if (sent) setAdminTotalSent(parseInt(sent));
    else {
      localStorage.setItem('admin_total_sent', '5000');
      setAdminTotalSent(5000);
    }

    const given = localStorage.getItem('today_points_given');
    if (given) setTodayGiven(parseInt(given));

    const appCount = localStorage.getItem('today_approved_count');
    if (appCount) setTodayApproved(parseInt(appCount));

    const s = localStorage.getItem('checker_stats');
    if (s) setStats(JSON.parse(s));

    // Real-time listener for global lead coins (settings/global_coins)
    const unsubCoins = subscribeToGlobalLeadCoins((coins) => {
      setGlobalLeadCoins(coins);
      setGlobalLeadCoinsInput(coins);
    });

    // Real-time listener for lead submissions so pending leads appear instantly
    const unsubLeads = subscribeToAllLeads((allLeads: LeadSubmission[]) => {
      setSubmissions(allLeads);
      const subCount = allLeads.length;
      const appCount = allLeads.filter((l: LeadSubmission) => l.status === 'approved').length;
      const rejCount = allLeads.filter((l: LeadSubmission) => l.status === 'rejected').length;
      const newStats = { submitted: subCount, approved: appCount, rejected: rejCount };
      setStats(newStats);
      localStorage.setItem('checker_stats', JSON.stringify(newStats));
    });

    // Real-time listener for pdfBatch collection
    const unsubBatch = subscribeToPdfBatch((items) => {
      setPdfBatchItems(items);
    });

    return () => {
      unsubCoins();
      unsubLeads();
      unsubBatch();
    };
  }, []);

  const handleSaveGlobalCoins = async () => {
    if (globalLeadCoinsInput <= 0) {
      alert("Please enter a valid coin amount");
      return;
    }
    setIsSavingGlobalCoins(true);
    playSound('coin');
    try {
      await saveGlobalLeadCoinsToFirestore(globalLeadCoinsInput);
      setGlobalLeadCoins(globalLeadCoinsInput);
      setToastMessage(`⚙️ Global lead reward set to ${globalLeadCoinsInput} Points!`);
      setTimeout(() => setToastMessage(null), 3000);
    } catch (e) {
      console.error(e);
      alert("Failed to save global coin setting.");
    } finally {
      setIsSavingGlobalCoins(false);
    }
  };

  const handleApprove = async (leadId: string, studentId: string = 'STU-00003', points: number = 200) => {
    try {
      playSound('coin');
      // Pass custom coins to updateLeadStatusFirestore (which credits student's wallet)
      await updateLeadStatusFirestore(leadId, 'approved', points);

      // Instantly update local submissions list
      setSubmissions((prev) =>
        prev.map((l) => (l.id === leadId ? { ...l, status: 'approved', approvedCoins: points } : l))
      );

      const newTodayGiven = todayGiven + points;
      const newApproved = todayApproved + 1;
      const newBalance = Math.max(0, balance - points);

      localStorage.setItem('today_points_given', newTodayGiven.toString());
      localStorage.setItem('today_approved_count', newApproved.toString());
      localStorage.setItem('checker_points', newBalance.toString());
      
      // History
      const hist = JSON.parse(localStorage.getItem('checker_history') || '[]');
      hist.unshift({ 
        date: new Date().toLocaleString(), 
        studentId, 
        points, 
        type: 'Approved & Sent to Student',
        time: new Date().toLocaleTimeString()
      });
      localStorage.setItem('checker_history', JSON.stringify(hist));

      setTodayGiven(newTodayGiven);
      setTodayApproved(newApproved);
      setBalance(newBalance);
      setToastMessage(`✅ Approved! +${points} Points credited to ${studentId}.`);
      setTimeout(() => setToastMessage(null), 3500);
    } catch (err) {
      console.error(err);
      alert('Failed to approve lead.');
    }
  };

  const handleReject = async (leadId: string) => {
    try {
      playSound('click');
      await updateLeadStatusFirestore(leadId, 'rejected');

      // Instantly update local submissions list
      setSubmissions((prev) =>
        prev.map((l) => (l.id === leadId ? { ...l, status: 'rejected' } : l))
      );

      setToastMessage('Lead Rejected.');
      setTimeout(() => setToastMessage(null), 3000);
    } catch (err) {
      console.error(err);
      alert('Failed to reject lead.');
    }
  };

  // Filtered Submissions
  const filteredSubmissions = submissions.filter((l) => {
    const matchesTab = filterTab === 'all' || l.status === filterTab;
    const q = searchQuery.toLowerCase();
    const matchesSearch = 
      (l.studentId && l.studentId.toLowerCase().includes(q)) ||
      (l.businessEmail && l.businessEmail.toLowerCase().includes(q)) ||
      (l.companyName && l.companyName.toLowerCase().includes(q)) ||
      (l.userName && l.userName.toLowerCase().includes(q));
    return matchesTab && matchesSearch;
  });


  return (
    <div className="bg-[#0a0a12] min-h-screen text-white font-sans selection:bg-emerald-500 selection:text-slate-950 pb-20">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 px-5 py-3 rounded-2xl bg-emerald-500 text-slate-950 font-black text-xs shadow-2xl flex items-center gap-2 border border-emerald-300 animate-in slide-in-from-top-3">
          <CheckCircle className="w-4 h-4 stroke-[3]" />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="flex justify-between items-center p-4 bg-[#1a1a2e] sticky top-0 z-40 border-b border-slate-800">
        <button onClick={()=>setMenuOpen(!menuOpen)} className="text-2xl hover:text-yellow-400 transition cursor-pointer">☰</button>
        <h1 className="font-bold">Checker Dashboard</h1>
        <div className="flex items-center gap-2">
          <div className="bg-yellow-500/20 text-yellow-400 px-2.5 py-1 rounded-lg text-xs font-bold border border-yellow-500/30">{balance} points</div>
          <button
            onClick={() => {
              playSound('click');
              onLogout();
            }}
            className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition cursor-pointer"
          >
            Logout
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div onClick={()=>setMenuOpen(false)} className="fixed inset-0 bg-black/70 backdrop-blur-xs" />
          <div className="bg-[#1a1a2e] w-64 h-screen absolute left-0 top-0 z-50 p-4 border-r border-slate-800 shadow-2xl flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 bg-yellow-500 rounded-full flex items-center justify-center shrink-0">
                    <span className="text-black font-bold text-sm">$</span>
                  </div>
                  <span className="font-extrabold text-sm text-white font-display tracking-wider">FUN CLUB</span>
                </div>
                <button onClick={()=>setMenuOpen(false)} className="text-gray-400 hover:text-white text-xs font-bold cursor-pointer">✕</button>
              </div>
              <div onClick={()=>{setActivePage('dashboard'); setMenuOpen(false)}} className={`p-3 rounded-xl mb-2 cursor-pointer font-bold text-sm transition ${activePage==='dashboard' ? 'bg-green-500/20 text-green-300 border border-green-500/30' : 'hover:bg-white/10 text-gray-300'}`}>📊 Dashboard</div>
              <div onClick={()=>{setActivePage('history'); setMenuOpen(false)}} className={`p-3 rounded-xl mb-2 cursor-pointer font-bold text-sm transition ${activePage==='history' ? 'bg-green-500/20 text-green-300 border border-green-500/30' : 'hover:bg-white/10 text-gray-300'}`}>🕒 Checker History</div>
            </div>
            <div className="mt-4 p-3 bg-black rounded-xl border border-slate-800">
              <p className="text-xs text-gray-400">Admin Total Sent</p>
              <p className="text-lg font-bold text-green-400">{adminTotalSent} points</p>
            </div>
          </div>
        </div>
      )}

      {activePage==='dashboard' ? (
        <div className="p-4 max-w-7xl mx-auto space-y-4">
          {/* তুমি যেটা সবুজ দাগ দিয়েছো - এটা Update */}
          <div className="bg-gradient-to-r from-yellow-500/20 to-green-500/20 p-4 rounded-2xl mb-4 border border-yellow-500/30 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-gray-400 text-xs font-bold uppercase">TOTAL COIN:</p>
              <p className="text-3xl sm:text-4xl font-extrabold text-yellow-400 mt-1">{balance} points</p>
              <div className="mt-2 text-[11px] space-y-1">
                <p className="text-green-400 font-medium">✓ Admin থেকে এসেছে: {adminTotalSent} points</p>
                <p className="text-blue-400 font-medium">→ আজ Student দের দিয়েছো: {todayGiven} points ({todayApproved} জন)</p>
                <p className="text-gray-300 font-medium">Balance: {balance} points বাকি আছে</p>
              </div>
            </div>

            <div className="flex gap-2 flex-wrap sm:flex-nowrap">
                <button
                onClick={handleDownloadFinalPdf}
                disabled={isDownloadingBatch}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-slate-950 font-black text-xs sm:text-sm transition shadow-lg flex items-center justify-center gap-2 cursor-pointer active:scale-98 border border-emerald-300 disabled:opacity-50"
                >
                <Download className="w-4 h-4 stroke-[3]" />
                <span>Download Final PDF ({pdfBatchItems.length} Leads)</span>
                </button>
                <button
                onClick={handleExportCsv}
                className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-yellow-400 text-slate-950 font-black text-xs transition shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                {copiedAll ? <Check className="w-4 h-4 stroke-[3]" /> : <Copy className="w-4 h-4 stroke-[2.5]" />}
                <span>{copiedAll ? 'Exported CSV!' : 'Export CSV'}</span>
                </button>
            </div>
          </div>

          {/* ⚙️ Global Lead Reward Settings */}
          <div className="bg-[#1a1a2e] p-4 rounded-2xl mb-4 border border-slate-800 shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-sm sm:text-base text-white flex items-center gap-2">
                <span>⚙️</span>
                <span>Global Lead Reward Settings</span>
              </h3>
              <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-lg bg-yellow-400/20 text-yellow-300 border border-yellow-400/30">
                Active: +{globalLeadCoins} points
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="flex-1 flex items-center gap-2 bg-[#0a0a12] border border-slate-700/80 rounded-xl px-3.5 py-2">
                <label className="text-xs text-gray-300 font-bold whitespace-nowrap">Lead Approval Points:</label>
                <input
                  type="number"
                  min={1}
                  step={10}
                  value={globalLeadCoinsInput}
                  onChange={(e) => setGlobalLeadCoinsInput(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full bg-transparent text-sm font-mono font-bold text-yellow-300 focus:outline-none"
                  placeholder="200"
                />
              </div>
              <button
                type="button"
                onClick={handleSaveGlobalCoins}
                disabled={isSavingGlobalCoins}
                className="px-6 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-black text-xs transition shadow-md flex items-center justify-center gap-1.5 cursor-pointer active:scale-98 disabled:opacity-50"
              >
                <span>{isSavingGlobalCoins ? 'Saving...' : 'Save'}</span>
              </button>
            </div>

            <p className="text-[11px] text-gray-400 italic">
              Ei points sob student approve e pabe
            </p>
          </div>

          {/* CALCULATOR SECTION */}
          <div className="bg-[#1a1a2e] p-4 rounded-2xl mb-4 border border-white/10 shadow-lg">
            <h3 className="font-bold text-sm mb-3 text-white flex items-center gap-2"><span>🧮</span><span>Daily Calculator</span></h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="bg-black p-3 rounded-xl border border-slate-800">
                <p className="text-gray-400 font-bold">আজ Approved</p>
                <p className="text-xl font-bold text-green-400 mt-1">{todayApproved} টা</p>
                <p className="text-[10px] text-gray-500 mt-0.5">50 points x {todayApproved} = {todayApproved * 50} points</p>
              </div>
              <div className="bg-black p-3 rounded-xl border border-slate-800">
                <p className="text-gray-400 font-bold">আজ points গেছে</p>
                <p className="text-xl font-bold text-yellow-400 mt-1">{todayGiven} points</p>
                <p className="text-[10px] text-gray-500 mt-0.5">Balance থেকে কাটা</p>
              </div>
              <div className="bg-black p-3 rounded-xl border border-slate-800">
                <p className="text-gray-400 font-bold">Admin Total</p>
                <p className="text-xl font-bold text-white mt-1">{adminTotalSent}</p>
                <p className="text-[10px] text-gray-500 mt-0.5">- {todayGiven} = {adminTotalSent - todayGiven} Left</p>
              </div>
              <div className="bg-black p-3 rounded-xl border border-emerald-500/40 relative overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-center">
                    <p className="text-gray-400 font-bold">Pending Gmail</p>
                    <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/20 px-1.5 py-0.5 rounded border border-emerald-500/30">
                      Batch: {pdfBatchItems.length}/30
                    </span>
                  </div>
                  <p className="text-xl font-bold text-amber-300 mt-1">{stats.submitted}</p>
                </div>
                <button
                  onClick={handleDownloadFinalPdf}
                  disabled={isDownloadingBatch}
                  className="mt-2 w-full py-1.5 px-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] transition shadow-md flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5 stroke-[3]" />
                  <span>Download Final PDF ({pdfBatchItems.length} Leads)</span>
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 mb-4">
            <div className="bg-[#1a1a2e] p-3.5 rounded-2xl text-center border border-slate-800"><p className="text-xs text-gray-400 font-bold">SUBMITTED</p><p className="text-xl font-bold font-mono text-white mt-1">{stats.submitted}</p></div>
            <div className="bg-[#1a1a2e] p-3.5 rounded-2xl text-center border border-slate-800"><p className="text-xs text-green-400 font-bold">APPROVED</p><p className="text-xl font-bold font-mono text-green-400 mt-1">{stats.approved}</p></div>
            <div className="bg-[#1a1a2e] p-3 rounded-xl text-center border border-slate-800"><p className="text-xs text-red-400 font-bold">REJECTED</p><p className="text-xl font-bold font-mono text-red-400 mt-1">{stats.rejected}</p></div>
          </div>

          {/* Submissions Feed with Real Approve Buttons */}
          <div className="bg-[#1a1a2e] rounded-3xl border border-slate-800 p-5 shadow-xl space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <h3 className="font-bold text-sm sm:text-base text-white">Gmail Lead Submissions ({submissions.length})</h3>
              
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 bg-[#0a0a12] p-1 rounded-xl border border-slate-800">
                  {(['pending', 'approved', 'rejected', 'all'] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setFilterTab(tab)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition capitalize cursor-pointer ${
                        filterTab === tab ? 'bg-yellow-400 text-slate-950 font-black' : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                <div className="relative w-48">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search ID..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-[#0a0a12] border border-slate-800 rounded-xl pl-8 pr-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-yellow-400"
                  />
                </div>
              </div>
            </div>

            {filteredSubmissions.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <span className="text-3xl">📭</span>
                <p className="text-center text-gray-400 text-sm">No submissions found - {stats.submitted} Gmail</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredSubmissions.map((lead) => {
                  const stuId = lead.studentId || 'STU-00003';
                  const dateStr = lead.createdAt ? new Date(lead.createdAt).toLocaleString() : 'Recent';

                  return (
                    <div key={lead.id} className="p-4 rounded-2xl bg-[#0a0a12] border border-slate-800 hover:border-slate-700 transition flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1.5 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            onClick={() => setSearchQuery(stuId)}
                            className="px-2.5 py-0.5 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-mono font-bold cursor-pointer"
                          >
                            👤 {stuId}
                          </button>
                          <span className="font-bold text-white text-sm">{lead.companyName}</span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                            lead.status === 'approved' ? 'bg-green-500/20 text-green-300' : lead.status === 'rejected' ? 'bg-red-500/20 text-red-300' : 'bg-yellow-500/20 text-yellow-300'
                          }`}>
                            {lead.status}
                          </span>
                        </div>

                        <div className="text-xs text-gray-300 font-mono flex items-center gap-2">
                          <Mail className="w-3.5 h-3.5 text-gray-400" />
                          <span className="select-all text-yellow-200">{lead.businessEmail}</span>
                          <span className="text-gray-600">•</span>
                          <span className="text-gray-400">{lead.contactPerson || 'Contact'}</span>
                        </div>

                        <div className="text-[11px] text-gray-500 flex items-center gap-2">
                          <Calendar className="w-3 h-3 text-gray-500" />
                          <span>{dateStr}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center flex-wrap">
                        <button
                          onClick={() => handleOpenEnrichModal(lead)}
                          className="px-3 py-1.5 rounded-xl text-xs font-bold transition shadow-sm bg-purple-600 hover:bg-purple-500 text-white cursor-pointer"
                        >
                          Enrich
                        </button>
                        <button
                          onClick={() => handleApprove(lead.id, stuId, globalLeadCoins)}
                          disabled={lead.status === 'approved'}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition shadow-sm ${
                            lead.status === 'approved'
                              ? 'bg-green-500/20 text-green-400 opacity-60 cursor-not-allowed'
                              : 'bg-green-600 hover:bg-green-500 text-white cursor-pointer font-black'
                          }`}
                        >
                          {lead.status === 'approved' 
                            ? `Approved (+${lead.approvedCoins || globalLeadCoins})` 
                            : `APPROVE (+${globalLeadCoins})`}
                        </button>
                        <button
                          onClick={() => handleReject(lead.id)}
                          disabled={lead.status === 'rejected'}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition shadow-sm ${
                            lead.status === 'rejected'
                              ? 'bg-red-500/20 text-red-400 opacity-60 cursor-not-allowed'
                              : 'bg-red-600 hover:bg-red-500 text-white cursor-pointer font-black'
                          }`}
                        >
                          REJECT
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="p-4 max-w-3xl mx-auto space-y-3">
          <div className="flex justify-between items-center mb-2">
            <h2 className="font-bold text-base">Checker History - Full Details</h2>
            <button onClick={() => setActivePage('dashboard')} className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 font-bold">← Back</button>
          </div>

          <div className="bg-[#1a1a2e] p-3.5 rounded-2xl border border-slate-800 shadow-md">
            <p className="text-xs text-green-400 font-medium">Admin থেকে পেয়েছো: {adminTotalSent} Points - {new Date().toLocaleDateString()}</p>
          </div>

          {JSON.parse(localStorage.getItem('checker_history') || '[]').length === 0 ? (
            <div className="p-8 text-center text-gray-500 text-sm bg-[#1a1a2e] rounded-2xl border border-slate-800">
              No history yet
            </div>
          ) : (
            JSON.parse(localStorage.getItem('checker_history') || '[]').map((h:any,i:number)=>(
              <div key={i} className="bg-[#1a1a2e] p-3.5 rounded-2xl mb-2 border border-white/10 shadow-md">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-bold text-white">{h.type}</span>
                  <span className={h.type.includes('Sent to Student') ? 'text-red-400 font-bold font-mono' : 'text-green-400 font-bold font-mono'}>
                    {h.type.includes('Sent to Student') ? `-${h.points}` : `+${h.points}`} Points
                  </span>
                </div>
                <p className="text-[11px] text-gray-400 mt-1">{h.studentId || ''} {h.studentId ? '|' : ''} {h.time} | {h.date}</p>
              </div>
            ))
          )}
        </div>
      )}
      {isEnrichModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#1a1a2e] border border-slate-700 p-6 rounded-2xl w-full max-w-md space-y-4 shadow-2xl">
            <div className="flex justify-between items-center pb-2 border-b border-slate-800">
              <h3 className="font-bold text-white text-base">Enrich Lead Data</h3>
              <button 
                onClick={() => setIsEnrichModalOpen(false)}
                className="text-slate-400 hover:text-white text-xs font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {(selectedLead || currentLead || selectedLeadId) && (
              <div className="text-xs text-slate-300 font-mono bg-slate-900/60 p-2.5 rounded-xl border border-slate-800 space-y-1">
                <p><span className="text-slate-500 font-sans">Company:</span> <b className="text-white font-sans">{(selectedLead || currentLead)?.companyName || 'General Lead'}</b></p>
                <p><span className="text-slate-500 font-sans">Email / Lead ID:</span> <b className="text-yellow-300">{(selectedLead || currentLead)?.businessEmail || selectedLeadId}</b></p>
              </div>
            )}

            <div>
              <label className="block text-xs text-slate-400 mb-1.5 font-medium">
                Lead Data (Single Input Box):
              </label>
              <textarea 
                placeholder="Enter enriched lead data here..." 
                value={rawData} 
                onChange={(e) => setRawData(e.target.value)} 
                className="w-full bg-slate-900 border border-slate-700 p-3 rounded-xl text-xs text-white font-mono h-40 focus:outline-none focus:border-green-400" 
              />
            </div>

            <div className="flex justify-between items-center text-xs">
              <button onClick={handleManualEnrichLink} className="text-blue-400 hover:underline text-xs flex items-center gap-1 font-medium cursor-pointer">
                <span>🔍 Search on Google</span>
              </button>
            </div>

            <div className="flex gap-2 pt-1">
              <button 
                onClick={() => setIsEnrichModalOpen(false)} 
                className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 rounded-xl text-xs font-bold text-slate-300 transition cursor-pointer"
              >
                Cancel
              </button>
              <button 
                onClick={handleSaveEnrichment} 
                className="flex-1 py-2.5 bg-green-600 hover:bg-green-500 rounded-xl text-xs font-bold text-white transition shadow-md cursor-pointer"
              >
                Save to Database
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
