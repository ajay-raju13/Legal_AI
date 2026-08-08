import React, { useState, useEffect } from 'react';
import { apiService } from '../services/api';
import { CheckCircleIcon, ShieldAlertIcon, SparklesIcon, FileTextIcon } from '../components/Icons';

const Compliance = () => {
  const [documents, setDocuments] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchDocs = async () => {
      try {
        const res = await apiService.getDocuments();
        const docs = res.documents || [];
        setDocuments(docs);
        if (docs.length > 0) setSelectedDocId(docs[0].id);
      } catch (err) {
        console.error('Failed to load documents for Compliance', err);
      }
    };
    fetchDocs();
  }, []);

  useEffect(() => {
    if (!selectedDocId) return;
    const fetchAnalysis = async () => {
      setLoading(true);
      try {
        const data = await apiService.getDocumentAnalysis(selectedDocId);
        setAnalysis(data.analysis || data);
      } catch (err) {
        console.error('Failed to fetch analysis', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalysis();
  }, [selectedDocId]);

  const checks = analysis?.compliance_checks || [];
  const passedChecks = checks.filter((c) => c.status === 'Pass');
  const failedChecks = checks.filter((c) => c.status === 'Fail');

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Top Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-linear-to-r from-emerald-950 via-slate-900 to-slate-950 border border-emerald-800/40 p-6 md:p-8 shadow-2xl">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 relative z-10">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-semibold">
              <CheckCircleIcon className="w-3.5 h-3.5 text-emerald-400" />
              <span>Automated Compliance Audit Engine</span>
            </div>
            <h1 className="text-2xl md:text-4xl font-extrabold text-white tracking-tight">Regulatory & Corporate Policy Compliance</h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Real-time validation against GDPR, liability thresholds, confidentiality mandates, and corporate governance rules.
            </p>
          </div>

          <div className="w-full lg:w-80 space-y-1.5 bg-slate-900/90 p-4 rounded-2xl border border-slate-800">
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">Target Contract Context</label>
            <select
              value={selectedDocId}
              onChange={(e) => setSelectedDocId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs font-medium text-white focus:outline-none focus:border-emerald-500"
            >
              {documents.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.title || doc.name} ({doc.document_type || 'Doc'})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-400">Evaluating compliance rules...</div>
      ) : !analysis ? (
        <div className="p-12 text-center text-slate-400 bg-slate-900/40 rounded-3xl border border-slate-800">
          Select a contract to review compliance scores.
        </div>
      ) : (
        <>
          {/* Summary Score Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="bg-slate-900/80 backdrop-blur-md rounded-3xl border border-slate-800 p-6 space-y-2">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Compliance Index Score</p>
              <p className="text-4xl font-extrabold text-emerald-400">{analysis.compliance_score ?? 0}%</p>
              <p className="text-xs text-slate-400">
                Passed {passedChecks.length} out of {checks.length} required checks.
              </p>
            </div>
            <div className="bg-slate-900/80 backdrop-blur-md rounded-3xl border border-slate-800 p-6 space-y-2">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Verified Policies (Pass)</p>
              <p className="text-4xl font-extrabold text-emerald-300">{passedChecks.length}</p>
              <p className="text-xs text-slate-400">Compliant clauses identified</p>
            </div>
            <div className="bg-slate-900/80 backdrop-blur-md rounded-3xl border border-slate-800 p-6 space-y-2">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Action Items (Fail)</p>
              <p className="text-4xl font-extrabold text-rose-400">{failedChecks.length}</p>
              <p className="text-xs text-slate-400">Missing policy coverage</p>
            </div>
          </div>

          {/* Compliance Check Matrix */}
          <div className="bg-slate-900/80 backdrop-blur-md rounded-3xl border border-slate-800 p-6 shadow-xl space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <h2 className="text-lg font-bold text-white flex items-center space-x-2">
                <CheckCircleIcon className="w-5 h-5 text-emerald-400" />
                <span>Regulatory Verification Matrix</span>
              </h2>
              <span className="text-xs text-slate-400 font-medium">Synced with Legal Knowledge Base</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {checks.map((check, idx) => {
                const isPass = check.status === 'Pass';
                return (
                  <div
                    key={idx}
                    className={`p-5 rounded-2xl border transition-all space-y-2 ${
                      isPass
                        ? 'bg-emerald-950/20 border-emerald-800/40 text-slate-200'
                        : 'bg-rose-950/20 border-rose-800/40 text-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-white">{check.rule_name}</h3>
                      <span
                        className={`text-xs font-bold px-3 py-1 rounded-full border ${
                          isPass
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                            : 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                        }`}
                      >
                        {check.status}
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">{check.reason}</p>
                    {check.page_number && (
                      <p className="text-[11px] text-slate-500 font-mono">Found on Page {check.page_number}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Compliance;
