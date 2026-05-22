import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, 
  FileText, 
  ShieldAlert, 
  CheckCircle2, 
  AlertTriangle, 
  UploadCloud, 
  Fingerprint, 
  MapPin, 
  Map, 
  History, 
  BookOpen, 
  ArrowRight, 
  CornerDownRight, 
  Sparkles, 
  Plus, 
  RefreshCw, 
  Scale, 
  Layers,
  HelpCircle,
  FileCheck
} from 'lucide-react';
import { LandTransaction, DocumentUpload, RiskReport, AuditItem } from './types';

export default function App() {
  // Navigation & Workspace State
  const [activeTab, setActiveTab] = useState<'sandbox' | 'scanner'>('sandbox');
  const [selectedCaseId, setSelectedCaseId] = useState<string>('runda-double-deed');
  const [sandboxCases, setSandboxCases] = useState<Record<string, any>>({});
  
  // Custom Scanner Form State
  const [customParcel, setCustomParcel] = useState('');
  const [customSeller, setCustomSeller] = useState('');
  const [customBuyer, setCustomBuyer] = useState('');
  const [customPrice, setCustomPrice] = useState('');
  const [uploadedDocs, setUploadedDocs] = useState<DocumentUpload[]>([
    { type: 'title_deed', name: 'Title Deed (Certificate of Title)', status: 'pending' },
    { type: 'search_cert', name: 'Certificate of Search (Form RL 26)', status: 'pending' },
    { type: 'rates_clearance', name: 'Rates Clearance Certificate (City Hall)', status: 'pending' }
  ]);
  
  // Active Scanning State
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [customReport, setCustomReport] = useState<RiskReport | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  // UI Tabs & Filters
  const [selectedReportTab, setSelectedReportTab] = useState<'audit' | 'custody' | 'map'>('audit');
  const [auditFilter, setAuditFilter] = useState<'all' | 'critical' | 'warning' | 'safe'>('all');
  
  // Drag and drop reference
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch preloaded sandbox cases on mount
  useEffect(() => {
    fetch('/api/sandboxes')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load sandbox cases');
        return res.json();
      })
      .then((data) => {
        setSandboxCases(data);
      })
      .catch((err) => {
        console.error(err);
        setErrorMessage('Could not load transaction sandbox cases.');
      });
  }, []);

  // Handler to load Sandbox cases immediately
  const handleCaseSelect = (caseId: string) => {
    setSelectedCaseId(caseId);
    setErrorMessage(null);
  };

  // Convert uploaded file to base64
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const base64String = reader.result as string;
      const updated = [...uploadedDocs];
      updated[index] = {
        ...updated[index],
        name: file.name,
        base64: base64String,
        status: 'extracted'
      };
      setUploadedDocs(updated);
    };
    reader.readAsDataURL(file);
  };

  // Trigger file input click
  const triggerFileInput = (index: number) => {
    if (fileInputRef.current) {
      // Temporarily save selected index tag in dataset
      fileInputRef.current.dataset.index = index.toString();
      fileInputRef.current.click();
    }
  };

  const handleGlobalFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const indexStr = e.target.dataset.index;
    if (indexStr === undefined) return;
    const index = parseInt(indexStr);
    handleFileChange(e, index);
  };

  // Stress-test submission
  const runForensicStressTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAnalyzing(true);
    setCustomReport(null);
    setErrorMessage(null);

    // Validate if at least one document photo has been uploaded
    const hasPhoto = uploadedDocs.some(d => d.base64);
    if (!hasPhoto) {
      // Simulate/mock behavior or offer default warning if API key is not ready
      setErrorMessage("Please upload at least one transaction document photo (e.g. Title Deed) to run the live computer vision stress test.");
      setIsAnalyzing(false);
      return;
    }

    try {
      const payload = {
        parcelNumber: customParcel,
        sellerName: customSeller,
        buyerName: customBuyer,
        purchasePrice: customPrice,
        documents: uploadedDocs.filter(d => d.base64).map(d => ({
          type: d.type,
          name: d.name,
          base64: d.base64
        }))
      };

      const res = await fetch('/api/verify-documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) throw new Error('Verification network failure');
      const data = await res.json();

      if (data.error && data.fallback) {
        // Fallback warning because API key is missing
        setErrorMessage(data.error);
        // Load clean karen plot as playground representation
        setCustomReport(sandboxCases['runda-double-deed']);
      } else {
        setCustomReport(data);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'The forensic AI scanner experienced a server issue. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Get current active report depending on whether sandbox or custom tab is open
  const activeReport: RiskReport | null = activeTab === 'sandbox' 
    ? (sandboxCases[selectedCaseId] || null)
    : customReport;

  // Filtered Audits
  const displayedAudits = activeReport?.audits.filter(audit => {
    if (auditFilter === 'all') return true;
    return audit.status === auditFilter;
  }) || [];

  // Helper styles for Risk Level Badges
  const getRiskStyles = (score: number, rating: string) => {
    if (score >= 80) return { bg: 'bg-rose-950/40 border-rose-800 text-rose-400', progress: 'bg-rose-500', text: 'text-rose-500', glow: 'shadow-rose-900/50' };
    if (score >= 50) return { bg: 'bg-amber-950/40 border-amber-850 text-amber-400', progress: 'bg-amber-500', text: 'text-amber-500', glow: 'shadow-amber-900/50' };
    return { bg: 'bg-emerald-950/40 border-emerald-800 text-emerald-400', progress: 'bg-emerald-500', text: 'text-emerald-500', glow: 'shadow-emerald-900/30' };
  };

  const activeStyles = activeReport ? getRiskStyles(activeReport.overallScore, activeReport.riskRating) : null;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-emerald-800 selection:text-white" id="main_root">
      
      {/* Hidden File Input for reuse */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleGlobalFileInputChange} 
        className="hidden" 
        accept="image/*"
      />

      {/* Header bar */}
      <header className="border-b border-slate-900 bg-slate-950/80 backdrop-blur-md sticky top-0 z-50 px-6 py-4" id="app_header">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-500/10 border border-emerald-500/20 p-2.5 rounded-xl text-emerald-400 shadow-lg shadow-emerald-950/30">
              <Fingerprint className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display font-bold text-xl tracking-tight bg-gradient-to-r from-emerald-400 via-emerald-200 to-amber-300 bg-clip-text text-transparent">
                  MRADI WA ARDHI
                </span>
                <span className="text-[10px] uppercase tracking-widest font-mono text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                  VERIFIER v2.5
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono tracking-tight">Kenya's Strategic Land Transaction Stress-Tester & Document Audit Agent</p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto bg-slate-900/60 p-1 rounded-xl border border-slate-800/80">
            <button 
              id="tab_select_sandbox"
              onClick={() => { setActiveTab('sandbox'); setSelectedReportTab('audit'); }}
              className={`px-4 py-2 text-xs font-medium rounded-lg transition-all duration-200 flex items-center gap-2 ${activeTab === 'sandbox' ? 'bg-emerald-550 text-white shadow-md shadow-emerald-950/50' : 'text-slate-400 hover:text-slate-200'}`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Scam Case Sandbox
            </button>
            <button 
              id="tab_select_scanner"
              onClick={() => { setActiveTab('scanner'); setSelectedReportTab('audit'); }}
              className={`px-4 py-2 text-xs font-medium rounded-lg transition-all duration-200 flex items-center gap-2 ${activeTab === 'scanner' ? 'bg-emerald-550 text-white shadow-md shadow-emerald-950/50' : 'text-slate-400 hover:text-slate-200'}`}
            >
              <FileCheck className="w-3.5 h-3.5" />
              Stress Test Custom Deed
            </button>
          </div>
        </div>
      </header>

      {/* Hero context banner */}
      <div className="bg-gradient-to-b from-slate-900 to-slate-950/20 px-6 py-8 border-b border-slate-900" id="hero_section">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start justify-between gap-6">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2 text-amber-500 font-mono text-xs mb-3">
              <ShieldAlert className="w-4 h-4 animate-pulse" />
              <span>FORENSIC ADVISORY ALERT</span>
            </div>
            <h1 className="font-display font-semibold text-2xl md:text-3xl text-white tracking-tight leading-tight">
              Land Forgery is Kenya's Most Sophisticated White-Collar Crime.
            </h1>
            <p className="text-slate-300 text-sm mt-3 leading-relaxed">
              Before signing land transfers, brokers will provide Title Deeds, Land Search clearances (Form RL 26), and Rates Receipts. Almost <span className="text-amber-400 font-medium">85% of fraudulent transactions</span> utilize forged seals, backdated timestamps, or fabricated names. 
              Mradi wa Ardhi applies advanced computer vision to inspect structural fonts, audits chronological timelines, and scans historical <span className="text-emerald-400 font-medium">Kenya Gazette archives</span> for compulsory acquisitions.
            </p>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 p-4.5 rounded-xl text-slate-300 text-xs font-mono max-w-sm space-y-2.5 shadow-xl">
            <span className="text-emerald-400 font-medium uppercase tracking-wider block">Kenyan Legal Standards Audited:</span>
            <div className="flex items-center gap-2 text-slate-400">
              <CornerDownRight className="w-3 h-3 text-emerald-500" />
              <span>Land Registration Act No. 6 of 2012</span>
            </div>
            <div className="flex items-center gap-2 text-slate-400">
              <CornerDownRight className="w-3 h-3 text-emerald-500" />
              <span>Civil Service Stamp Chronology Matcher</span>
            </div>
            <div className="flex items-center gap-2 text-slate-400">
              <CornerDownRight className="w-3 h-3 text-emerald-500" />
              <span>Kenya Gazette National Gazette Indexes</span>
            </div>
          </div>
        </div>
      </div>

      {/* Error container banner */}
      {errorMessage && (
        <div className="bg-amber-950/60 border-y border-amber-800 text-amber-207 px-6 py-4" id="global_error">
          <div className="max-w-7xl mx-auto flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 flex-shrink-0 text-amber-400" />
            <div className="text-sm">
              <strong className="font-semibold">Notice:</strong> {errorMessage}
            </div>
          </div>
        </div>
      )}

      {/* Main Workspace layout */}
      <main className="max-w-7xl mx-auto px-6 py-8 flex-grow w-full grid grid-cols-1 lg:grid-cols-12 gap-8" id="workspace_container">
        
        {/* Left Side: Controls / Selection */}
        <section className="lg:col-span-4 space-y-6">
          
          {activeTab === 'sandbox' ? (
            <div className="bg-slate-900/40 p-5 rounded-2xl border border-slate-900 space-y-5" id="case_study_menu">
              <div className="flex items-center gap-2 justify-between">
                <span className="text-white text-sm font-semibold uppercase tracking-wider">Scam Sandbox Profiles</span>
                <span className="font-mono text-[10px] text-slate-500">SELECT TO TEST</span>
              </div>
              
              <p className="text-slate-400 text-xs">
                To test the forensic engine immediately without providing your own personal records, select one of Kenya's infamous land crime archetypes below:
              </p>

              <div className="space-y-3.5">
                {[
                  {
                    id: "runda-double-deed",
                    title: "Runda Double-Deed Scheme",
                    subtitle: "LR No. 1870/IV/249",
                    badge: "Critical 96%",
                    badgeColor: "bg-rose-500/10 text-rose-400 border-rose-500/20",
                    isTarget: selectedCaseId === "runda-double-deed",
                    desc: "Classic typo forgery utilizing modern computer fonts on an alleged 1988 physical paper grant."
                  },
                  {
                    id: "kajiado-riparian",
                    title: "Kajiado Environmental Conflict",
                    subtitle: "Kajiado/North/12980",
                    badge: "High 78%",
                    badgeColor: "bg-amber-500/10 text-amber-400 border-amber-500/20",
                    isTarget: selectedCaseId === "kajiado-riparian",
                    desc: "Illegal subdivision of cooperative group-ranch blocks inside gazetted wildlife and river corridors."
                  },
                  {
                    id: "deceased-heritage-syokimau",
                    title: "Deceased Succession Fraud",
                    subtitle: "Mavoko/Town/4522",
                    badge: "High 85%",
                    badgeColor: "bg-amber-500/10 text-amber-400 border-amber-500/20",
                    isTarget: selectedCaseId === "deceased-heritage-syokimau",
                    desc: "Selling heritage plots using forged deceased signatures to bypass family court succession brawls."
                  },
                  {
                    id: "clean-karen-plot",
                    title: "Legitimate Karen Acquisition",
                    subtitle: "LR No. 11984/102",
                    badge: "Safe 12%",
                    badgeColor: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
                    isTarget: selectedCaseId === "clean-karen-plot",
                    desc: "Fully verified pristine deed with legitimate clearances and clear historical title lineage."
                  }
                ].map((item) => (
                  <button
                    key={item.id}
                    id={`case_btn_${item.id}`}
                    onClick={() => handleCaseSelect(item.id)}
                    className={`w-full text-left p-4 rounded-xl border transition-all duration-200 cursor-pointer block group ${item.isTarget ? 'bg-slate-900 border-emerald-555 ring-1 ring-emerald-500/40 shadow-lg' : 'bg-slate-950/40 border-slate-950 hover:bg-slate-900 hover:border-slate-800'}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs font-semibold tracking-tight transition-colors ${item.isTarget ? 'text-emerald-400' : 'text-slate-200 group-hover:text-emerald-400'}`}>
                        {item.title}
                      </span>
                      <span className={`text-[10px] uppercase font-mono px-2 py-0.5 border rounded ${item.badgeColor}`}>
                        {item.badge}
                      </span>
                    </div>
                    <div className="font-mono text-[10px] text-slate-500 mt-1">{item.subtitle}</div>
                    <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
                      {item.desc}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-slate-900/40 p-5 rounded-2xl border border-slate-900 space-y-5" id="custom_uploader_form">
              <div className="flex items-center justify-between">
                <span className="text-white text-sm font-semibold uppercase tracking-wider">Stress-Test Custom Transaction</span>
                <span className="font-mono text-[10px] text-slate-500">VISION ENGINE</span>
              </div>

              <form onSubmit={runForensicStressTest} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5 font-mono">Land Parcel Number *</label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. LR No. 1870/IV/50 or Block 12/2"
                    value={customParcel}
                    onChange={(e) => setCustomParcel(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-900 hover:border-slate-850 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30 text-white rounded-lg px-3 py-2 text-xs transition-colors"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1.5 font-mono">Seller Name</label>
                    <input 
                      type="text" 
                      placeholder="e.g. Joseph Mwenda"
                      value={customSeller}
                      onChange={(e) => setCustomSeller(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-900 hover:border-slate-850-to focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30 text-white rounded-lg px-3 py-2 text-xs transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1.5 font-mono">Buyer Name</label>
                    <input 
                      type="text" 
                      placeholder="e.g. John Doe"
                      value={customBuyer}
                      onChange={(e) => setCustomBuyer(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-900 hover:border-slate-850 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30 text-white rounded-lg px-3 py-2 text-xs transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5 font-mono">Purchase Price (KES)</label>
                  <input 
                    type="text" 
                    placeholder="e.g. 15,000,000"
                    value={customPrice}
                    onChange={(e) => setCustomPrice(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-900 hover:border-slate-850 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30 text-white rounded-lg px-3 py-2 text-xs transition-colors"
                  />
                </div>

                {/* Upload Section */}
                <div className="space-y-2.5 pt-2">
                  <span className="block text-xs font-semibold text-slate-300 font-mono">UPLOAD DOCUMENT PHOTOS:</span>
                  
                  {uploadedDocs.map((doc, idx) => (
                    <div 
                      key={doc.type} 
                      className={`flex items-center justify-between p-2.5 rounded-lg border text-xs ${doc.base64 ? 'bg-slate-900/60 border-emerald-500/20 text-slate-200' : 'bg-slate-950/60 border-slate-900 text-slate-400 hover:border-slate-800'}`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <FileText className={`w-3.5 h-3.5 ${doc.base64 ? 'text-emerald-400' : 'text-slate-500'}`} />
                        <span className="truncate">{doc.name}</span>
                      </div>
                      
                      {doc.base64 ? (
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-emerald-400 font-mono bg-emerald-400/10 px-2 py-0.5 rounded">READY</span>
                          <button 
                            type="button" 
                            onClick={() => {
                              const updated = [...uploadedDocs];
                              updated[idx].base64 = undefined;
                              updated[idx].name = idx === 0 ? 'Title Deed (Certificate of Title)' : idx === 1 ? 'Certificate of Search (Form RL 26)' : 'Rates Clearance Certificate (City Hall)';
                              setUploadedDocs(updated);
                            }}
                            className="text-[10px] text-slate-500 hover:text-slate-300 underline"
                          >
                            Remove
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => triggerFileInput(idx)}
                          className="px-2.5 py-1 rounded bg-slate-900 border border-slate-800 hover:text-white hover:border-slate-705 text-[10px] flex items-center gap-1 cursor-pointer"
                        >
                          <UploadCloud className="w-2.5 h-2.5" />
                          Upload
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={isAnalyzing}
                  className="w-full cursor-pointer bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-555 hover:to-emerald-455 text-white py-3 px-4 rounded-xl text-xs font-semibold tracking-wide shadow-lg shadow-emerald-950/40 border border-emerald-500/20 transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isAnalyzing ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Scanning physical layouts...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      Run Forensic Stress-Test
                    </>
                  )}
                </button>
              </form>
            </div>
          )}

          {/* Education panel */}
          <div className="bg-slate-900/20 border border-slate-900 rounded-2xl p-5 space-y-4" id="education_section">
            <div className="flex items-center gap-2 text-slate-350">
              <BookOpen className="w-4 h-4 text-emerald-500" />
              <span className="text-xs font-semibold tracking-wider uppercase">Forensic Audit Checkpoints</span>
            </div>

            <div className="space-y-3.5 text-xs text-slate-400 leading-relaxed">
              <div className="space-y-1">
                <span className="text-white font-medium block">1. Font & Layout Validation</span>
                <p className="text-[11px]">Old deeds were produced by government typewriters. Standard modern serif or sans-serif fonts in deeds dated before 2000 are a 100% indicator of digital forgery.</p>
              </div>
              <div className="space-y-1">
                <span className="text-white font-medium block">2. Deceased Heritage Succession</span>
                <p className="text-[11px]">Conmen coordinate with relatives to sell deceased citizens' land bypassing succession courts. Always audit for Probate Grants of Administration first.</p>
              </div>
              <div className="space-y-1">
                <span className="text-white font-medium block">3. Ecological & Riparian Protection</span>
                <p className="text-[11px]">Kajiado and Rift Valley blocks are subdivided near rivers or corridors. Buying without gazette checking risks total loss to NEMA demolitions.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Right Side: Active Stress Test Results and detailed reports */}
        <section className="lg:col-span-8 space-y-6">
          {isAnalyzing ? (
            <div className="bg-slate-900/25 border border-slate-900/60 rounded-3xl p-12 flex flex-col items-center justify-center space-y-6 min-h-[450px]" id="scanner_loader">
              <div className="relative">
                <div className="w-20 h-20 rounded-full border-2 border-emerald-500/20 border-t-emerald-500 animate-spin flex items-center justify-center">
                  <Fingerprint className="w-8 h-8 text-emerald-400 animate-pulse" />
                </div>
                <div className="absolute top-0 left-0 w-20 h-20 rounded-full border-r-2 border-b-2 border-transparent border-r-amber-400 animate-reverse-spin"></div>
              </div>
              
              <div className="text-center space-y-2">
                <p className="font-display font-medium text-lg text-white">Forensic Intelligence Agent is processing...</p>
                <div className="flex flex-col items-center space-y-1 max-w-md mx-auto">
                  <p className="text-slate-400 text-xs font-mono">Running OCR layouts and signature comparisons...</p>
                  <p className="text-slate-500 text-[10px] font-mono">Searching historic Kenya Gazettes for encumbrances & court cases...</p>
                </div>
              </div>

              {/* Progress scanner list */}
              <div className="w-full max-w-xs space-y-2 text-[10px] font-mono border border-slate-900 p-4 rounded-xl bg-slate-950/60 text-slate-500">
                <div className="flex justify-between items-center text-emerald-400">
                  <span>► VISION SCANNING DEED STAMPS</span>
                  <span className="animate-pulse">RUNNING</span>
                </div>
                <div className="flex justify-between items-center text-slate-400">
                  <span>► INDEXING KENYA GAZETTE DIRECTORIES</span>
                  <span className="animate-pulse">INDEXING</span>
                </div>
                <div className="flex justify-between items-center">
                  <span>► CALCULATING CHRONOLOGY ALIGNMENTS</span>
                  <span>PENDING</span>
                </div>
              </div>
            </div>
          ) : activeReport ? (
            <div className="space-y-6" id="forensic_report_card">
              
              {/* Report Header block */}
              <div className={`p-6 rounded-3xl border ${activeStyles?.bg} transition-all duration-300 relative overflow-hidden`} id="report_header_banner">
                {/* Background ambient shade */}
                <div className="absolute right-0 bottom-0 top-0 w-1/3 bg-radial-gradient from-transparent to-slate-950/10 pointer-events-none"></div>

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-[10px] font-mono tracking-widest uppercase bg-slate-950/60 border border-white/10 px-2.5 py-1 rounded-full text-white">
                        Transaction Forensic Report
                      </span>
                      {activeReport.overallScore > 30 ? (
                        <span className="text-[10px] font-mono tracking-widest uppercase bg-rose-500/10 border border-rose-500/30 px-2.5 py-1 rounded-full text-rose-400 flex items-center gap-1.5">
                          <AlertTriangle className="w-3 h-3" /> Fraud Flags Raised
                        </span>
                      ) : (
                        <span className="text-[10px] font-mono tracking-widest uppercase bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded-full text-emerald-400 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3 h-3" /> Audit Clear
                        </span>
                      )}
                    </div>
                    
                    <h2 className="font-display font-bold text-2xl text-white tracking-tight">
                      Parcel: <span className="text-emerald-350">{activeReport.extractedDetails.parcelNumber}</span>
                    </h2>
                    <p className="text-xs font-mono text-slate-300 mt-1">Verified Registry Owner: {activeReport.extractedDetails.registeredOwner}</p>
                  </div>

                  {/* Gigantic Score badge */}
                  <div className="flex items-center gap-4 bg-slate-950/60 p-4 rounded-2xl border border-white/5 min-w-[180px] justify-between">
                    <div>
                      <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Risk Threat Level</span>
                      <span className={`text-sm font-semibold tracking-tight ${activeStyles?.text}`}>{activeReport.riskRating}</span>
                    </div>
                    <div className="relative flex items-center justify-center">
                      <div className="text-right">
                        <span className="text-3xl font-display font-bold text-white leading-none">{activeReport.overallScore}</span>
                        <span className="text-[10px] text-slate-400 font-mono block">/ 100 risk</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Horizontal Threat meter bar */}
                <div className="mt-6 space-y-1.5">
                  <div className="flex justify-between text-[10px] font-mono text-slate-400 uppercase tracking-widest">
                    <span>Safe Benchmark</span>
                    <span>Caution Boundary</span>
                    <span>Terminal Forgery Threat</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-950/80 rounded-full overflow-hidden p-0.5 border border-white/5">
                    <div 
                      className={`h-full rounded-full transition-all duration-500 ${activeStyles?.progress} ${activeStyles?.glow} shadow-lg`} 
                      style={{ width: `${activeReport.overallScore}%` }}
                    ></div>
                  </div>
                </div>
              </div>

              {/* Agent Voice Blockquote */}
              <div className="bg-slate-900 border border-slate-900 rounded-2xl p-5 relative overflow-hidden" id="agent_commentary_box">
                <div className="absolute top-0 right-0 p-3 text-slate-500/10 pointer-events-none">
                  <Scale className="w-24 h-24 stroke-1" />
                </div>
                <div className="flex items-start gap-3 relative z-10">
                  <div className="bg-emerald-500/10 border border-emerald-500/20 p-2 rounded-lg text-emerald-400">
                    <Fingerprint className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-emerald-400 font-mono font-semibold block mb-1">Mradi wa Ardhi Balozi Commentary:</span>
                    <p className="text-xs text-slate-200 leading-relaxed italic">
                      "{activeReport.agentCommentary}"
                    </p>
                  </div>
                </div>
              </div>

              {/* Tab Navigation for detailed subsections */}
              <div className="border-b border-slate-900 flex items-center justify-between" id="report-sub_nav">
                <div className="flex items-center gap-1.5">
                  {[
                    { id: 'audit', label: 'Forensic Audit Log', icon: ShieldAlert },
                    { id: 'custody', label: 'Chain of Title', icon: History },
                    { id: 'map', label: 'Boundary & Environmental Warnings', icon: Map }
                  ].map((tab) => {
                    const TabIcon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        id={`tab_sub_${tab.id}`}
                        onClick={() => setSelectedReportTab(tab.id as any)}
                        className={`px-4.5 py-3 text-xs font-semibold tracking-tight transition-all duration-200 border-b-2 flex items-center gap-2 ${selectedReportTab === tab.id ? 'border-emerald-500 text-emerald-400 font-medium' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
                      >
                        <TabIcon className="w-3.5 h-3.5" />
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* SUB TAB: AUDIT LOGS */}
              {selectedReportTab === 'audit' && (
                <div className="space-y-4" id="report_tab_audit">
                  
                  {/* Category Filter buttons */}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-slate-500 font-mono">Filter Audit:</span>
                    {[
                      { id: 'all', label: 'All Indicators' },
                      { id: 'critical', label: 'Critical Breaches' },
                      { id: 'warning', label: 'Warnings' },
                      { id: 'safe', label: 'Valid Checkpoints' }
                    ].map((filt) => (
                      <button
                        key={filt.id}
                        onClick={() => setAuditFilter(filt.id as any)}
                        className={`px-3 py-1 rounded-full border text-[11px] transition-all duration-200 ${auditFilter === filt.id ? 'bg-slate-900 border-slate-700 text-white font-medium' : 'bg-slate-950/20 border-slate-950 text-slate-400 hover:text-slate-200'}`}
                      >
                        {filt.label}
                      </button>
                    ))}
                  </div>

                  {/* Audit lists container */}
                  <div className="space-y-3.5">
                    {displayedAudits.length > 0 ? (
                      displayedAudits.map((item) => (
                        <div key={item.id} className="bg-slate-900/40 border border-slate-900 rounded-xl p-5 space-y-3.5">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex items-center gap-2.5">
                              {item.status === 'critical' ? (
                                <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-1.5 rounded-lg flex-shrink-0">
                                  <ShieldAlert className="w-4 h-4" />
                                </div>
                              ) : item.status === 'warning' ? (
                                <div className="bg-amber-500/10 border border-amber-500/20 text-amber-400 p-1.5 rounded-lg flex-shrink-0">
                                  <AlertTriangle className="w-4 h-4" />
                                </div>
                              ) : (
                                <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-1.5 rounded-lg flex-shrink-0">
                                  <CheckCircle2 className="w-4 h-4" />
                                </div>
                              )}
                              <div>
                                <span className="text-[10px] font-mono text-slate-500 block uppercase tracking-wider">{item.category}</span>
                                <h4 className="text-xs font-semibold text-white tracking-tight">{item.title}</h4>
                              </div>
                            </div>

                            <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded border ${
                              item.status === 'critical' ? 'bg-rose-950/40 border-rose-800 text-rose-400' :
                              item.status === 'warning' ? 'bg-amber-950/40 border-amber-800 text-amber-400' :
                              'bg-emerald-950/50 border-emerald-800 text-emerald-450'
                            }`}>
                              {item.status}
                            </span>
                          </div>

                          <div className="text-xs space-y-2 leading-relaxed">
                            <p className="text-slate-300">
                              <strong className="text-slate-400 uppercase font-mono text-[9px] block mb-1">Evidence Discovered:</strong>
                              {item.evidence}
                            </p>
                            <p className="text-slate-300 bg-slate-950/40 p-3 rounded-lg border border-slate-900/60">
                              <strong className="text-emerald-400 uppercase font-mono text-[9px] block mb-1">Mandatory Buyer Precaution:</strong>
                              {item.mitigation}
                            </p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-slate-500 font-mono text-center py-6">No audits matching this severity filter.</p>
                    )}
                  </div>

                  {/* Kenya Gazette Matches Block */}
                  {activeReport.gazetteMatches.length > 0 && (
                    <div className="border border-amber-500/25 bg-amber-950/10 rounded-2xl p-5 space-y-4">
                      <div className="flex items-center gap-2">
                        <Scale className="w-4 h-4 text-amber-500" />
                        <span className="text-xs font-semibold tracking-wider uppercase text-amber-400 font-mono">Matched Kenya Gazette Bulletins</span>
                      </div>
                      
                      <div className="space-y-4">
                        {activeReport.gazetteMatches.map((gaz, idx) => (
                          <div key={idx} className="border-l-2 border-amber-500/40 pl-4.5 space-y-1.5">
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-xs font-semibold text-white">{gaz.title}</span>
                              <span className="text-[10px] font-mono text-slate-400">{gaz.date} · {gaz.noticeNumber}</span>
                            </div>
                            <p className="text-[11px] text-slate-300 leading-relaxed">{gaz.details}</p>
                            <p className="text-[11px] text-amber-400/90 font-mono leading-relaxed">
                              <span className="font-semibold">Context Match: </span>{gaz.relevance}
                            </p>
                            {gaz.link && (
                              <a 
                                href={gaz.link} 
                                target="_blank" 
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-[10px] text-emerald-400 hover:text-emerald-300 mt-1 cursor-pointer"
                              >
                                View gazette catalog source <ArrowRight className="w-2.5 h-2.5" />
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* SUB TAB: CHAIN OF TITLE */}
              {selectedReportTab === 'custody' && (
                <div className="space-y-5 bg-slate-905/40 border border-slate-900 rounded-2xl p-6" id="report_tab_custody">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <h4 className="text-xs font-semibold text-white tracking-tight">Certified Chain of Land Custody</h4>
                      <p className="text-[11px] text-slate-400 font-mono mt-0.5">Chronological transfer tracing from root government grant</p>
                    </div>
                    <History className="w-4 h-4 text-emerald-500" />
                  </div>

                  <div className="relative border-l border-slate-900 ml-4.5 pl-6.5 space-y-6">
                    {activeReport.chainOfCustody.map((step, idx) => (
                      <div key={idx} className="relative">
                        {/* Timeline node */}
                        <span className={`absolute -left-10 top-0.5 w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-semibold z-10 ${
                          step.status === 'verified' ? 'bg-slate-950 border-emerald-500 text-emerald-400' :
                          step.status === 'suspicious' ? 'bg-slate-950 border-rose-500 text-rose-400' :
                          'bg-slate-950 border-slate-700 text-slate-500'
                        }`}>
                          {idx + 1}
                        </span>

                        <div className="space-y-1.5">
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-1.5">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-white">{step.step}</span>
                              <span className="px-2 py-0.5 bg-slate-900 border border-slate-800 rounded font-mono text-[9px] text-slate-400">{step.year}</span>
                            </div>
                            <span className={`text-[9px] font-mono uppercase px-2 py-0.5 rounded border self-start md:self-auto ${
                              step.status === 'verified' ? 'bg-emerald-950/20 border-emerald-900/60 text-emerald-400' :
                              step.status === 'suspicious' ? 'bg-rose-950/20 border-rose-900/60 text-rose-400' :
                              'bg-slate-900 border-slate-800 text-slate-500'
                            }`}>
                              {step.status}
                            </span>
                          </div>

                          <div className="text-[11px] space-y-1">
                            <div><span className="text-slate-500 font-mono">Assigned To:</span> <span className="text-slate-300 font-medium">{step.owner}</span></div>
                            <div><span className="text-slate-500 font-mono">Legal Instrument:</span> <span className="text-slate-400">{step.instrument}</span></div>
                            <p className="text-slate-400 italic bg-slate-950/80 p-2.5 rounded-lg border border-slate-900 mt-1">{step.auditNote}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* SUB TAB: COORDINATE/SURVEY LIMITS */}
              {selectedReportTab === 'map' && (
                <div className="bg-slate-905/40 border border-slate-900 rounded-2xl p-6 space-y-5" id="report_tab_map">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-semibold text-white tracking-tight">Geographic Boundary & Reservation Simulation</h4>
                      <p className="text-[11px] text-slate-400 font-mono mt-0.5">Mock NEMA / Central Survey coordinates overlap model</p>
                    </div>
                    <Map className="w-4 h-4 text-emerald-500" />
                  </div>

                  {/* Interactive mock blueprint survey grid */}
                  <div className="bg-slate-950 border border-slate-900 rounded-xl relative p-4 h-64 overflow-hidden flex flex-col items-center justify-center shadow-inner">
                    
                    {/* SVG Blueprint grid simulation */}
                    <svg className="absolute inset-0 w-full h-full text-slate-900 pointers-none opacity-30" xmlns="http://www.w3.org/2000/svg">
                      <defs>
                        <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
                          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="currentColor" strokeWidth="1"/>
                        </pattern>
                      </defs>
                      <rect width="100%" height="100%" fill="url(#grid)" />
                    </svg>

                    {/* Plot polygons and boundary draw representation */}
                    <div className="relative w-64 h-48 border border-white/5 rounded-lg bg-slate-900/40 p-4 flex items-center justify-center">
                      
                      {/* Riparian Danger overlay banner */}
                      {selectedCaseId === 'kajiado-riparian' && (
                        <div className="absolute inset-0 overflow-hidden rounded-lg pointer-events-none">
                          <div className="absolute top-1/2 -translate-y-1/2 left-0 right-0 h-10 bg-sky-500/10 border-y border-sky-500/20 flex items-center justify-center font-mono text-[9px] text-sky-400 tracking-widest uppercase rotate-12">
                            Riparian Reserve Corridor Range
                          </div>
                        </div>
                      )}

                      {/* Powerline easement warning */}
                      {selectedCaseId === 'runda-double-deed' && (
                        <div className="absolute inset-0 overflow-hidden rounded-lg pointer-events-none">
                          <div className="absolute top-10 bottom-10 left-12 right-12 border-2 border-dashed border-rose-500/30 flex items-center justify-center font-mono text-[8px] text-rose-450 tracking-wide uppercase">
                            Overlap Registry Mismatch Alert
                          </div>
                        </div>
                      )}

                      {/* Clean Karen boundaries */}
                      {selectedCaseId === 'clean-karen-plot' && (
                        <div className="absolute top-8 bottom-8 left-8 right-8 border border-emerald-550 bg-emerald-500/5 rounded flex items-center justify-center font-mono text-[9px] text-emerald-400 tracking-wider uppercase">
                          Clean Perimeter Verification ✓
                        </div>
                      )}

                      {/* Land Boundary Box outline drawing */}
                      {selectedCaseId !== 'clean-karen-plot' && (
                        <div className={`w-32 h-24 border-2 rounded ${
                          selectedCaseId === 'kajiado-riparian' ? 'border-amber-500 bg-amber-500/5' :
                          selectedCaseId === 'runda-double-deed' ? 'border-rose-500 bg-rose-500/5' :
                          'border-slate-600 bg-slate-900/10'
                        } flex flex-col items-center justify-center text-center p-2 z-10`}>
                          <span className="font-mono text-[9px] text-white font-bold">{activeReport.extractedDetails.parcelNumber}</span>
                          <span className="font-mono text-[8px] text-slate-400 mt-1">{activeReport.extractedDetails.sizeHectares}</span>
                        </div>
                      )}
                    </div>

                    {/* Visual Coordinate Legend */}
                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-[9px] font-mono text-slate-500">
                      <span>UTM zone 37S</span>
                      <div className="flex items-center gap-3">
                        <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span> Survey Base</span>
                        {selectedCaseId === 'kajiado-riparian' && <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 bg-sky-500 rounded-full"></span> Buffer Overlap</span>}
                        {selectedCaseId === 'runda-double-deed' && <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 bg-rose-500 rounded-full"></span> Boundary Conflict</span>}
                      </div>
                    </div>
                  </div>

                  <div className="text-xs space-y-2 text-slate-400 leading-relaxed">
                    <span className="text-white font-medium block">Geographic Stress-Tester:</span>
                    <p>
                      Our verification system maps the coordinates from Registry maps against NEMA Environmental and KPLC infrastructure catalogs. Overlapping with protected public areas or adjoining private parcels creates an immediate land boundary dispute block.
                    </p>
                  </div>
                </div>
              )}

              {/* Extracted Details vs Metadata validation grid */}
              <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-5 space-y-4" id="metadata_verification_table">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold tracking-wider text-slate-200 font-mono uppercase">Document Extraction Registry</span>
                  <span className="font-mono text-[9px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 rounded-full py-0.5">Vision OCR Extract</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4.5">
                  <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-900 space-y-1">
                    <span className="text-[10px] font-mono text-slate-500 block uppercase">Registration Date</span>
                    <span className="text-xs font-semibold text-white">{activeReport.extractedDetails.registrationDate}</span>
                  </div>
                  <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-900 space-y-1">
                    <span className="text-[10px] font-mono text-slate-500 block uppercase">Acreage size</span>
                    <span className="text-xs font-semibold text-white">{activeReport.extractedDetails.sizeHectares}</span>
                  </div>
                  <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-900 space-y-1">
                    <span className="text-[10px] font-mono text-slate-500 block uppercase">Document Issuer</span>
                    <span className="text-xs font-semibold text-white">{activeReport.extractedDetails.documentIssuer}</span>
                  </div>
                </div>
              </div>

            </div>
          ) : (
            <div className="bg-slate-900/25 border border-slate-900/60 rounded-3xl p-12 flex flex-col items-center justify-center space-y-4 min-h-[450px]" id="no_report_view">
              <div className="bg-slate-900 p-4 rounded-full border border-slate-800 text-slate-500">
                <FileText className="w-10 h-10" />
              </div>
              <div className="text-center space-y-1.5 max-w-sm">
                <p className="font-display font-medium text-slate-300 text-sm">No Active Forensic Analysis Report</p>
                <p className="text-xs text-slate-500">Select an educational scam sandbox profile from the left menu or upload custom title deed photos to load the analytical stresses.</p>
              </div>
            </div>
          )}
        </section>

      </main>

      {/* Footer disclaimer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-8 px-6 mt-12 text-xs text-slate-500" id="app_footer">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="font-semibold text-slate-400">Mradi wa Ardhi — Independent Conveyancing Advisory Agent</p>
            <p className="leading-relaxed text-[11px]">
              Disclaimer: The diagnostic stress-tests compiled by this agent utilize advanced computer vision heuristics, historic Kenya Gazette indexes, and common forgery indicators to estimate risks. They are highly indicative of systematic document issues, but do not replace structured, physical Lands Registry search audits or official physical conveyancing advocates.
            </p>
          </div>
          <div className="flex items-center gap-1 font-mono text-[10px] text-slate-400">
            <span>Powered by</span>
            <span className="text-emerald-400 bg-emerald-500/10 px-2 py-0.5 border border-emerald-500/20 rounded-full font-bold">GEMINI 3.5 FLASH</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
