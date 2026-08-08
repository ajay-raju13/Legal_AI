import React, { useState, useEffect } from 'react';
import { apiService } from '../services/api';
import { ShieldAlertIcon, SparklesIcon, AlertTriangleIcon } from '../components/Icons';

const RiskAnalytics = () => {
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
        console.error('Failed to load docs for Risk Analytics', err);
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

  const risks = analysis?.risks || [];
  const highRisks = risks.filter((r) => r.severity === 'High');
  const medRisks = risks.filter((r) => r.severity === 'Medium');
  const lowRisks = risks.filter((r) => r.severity === 'Low');

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Top Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-linear-to-r from-rose-950 via-slate-900 to-slate-950 border border-rose-800/40 p-6 md:p-8 shadow-2xl">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 relative z-10">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-400/30 text-rose-300 text-xs font-semibold">
              <ShieldAlertIcon className="w-3.5 h-3.5 text-rose-400" />
              <span>Contractual Exposure & Risk Analytics</span>
            </div>
            <h1 className="text-2xl md:text-4xl font-extrabold text-white tracking-tight">Enterprise Legal Threat Matrix</h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Automated detection of uncapped liabilities, indemnification traps, non-compete locks, and renewal liabilities.
            </p>
          </div>

          <div className="w-full lg:w-80 space-y-1.5 bg-slate-900/90 p-4 rounded-2xl border border-slate-800">
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">Target Contract Context</label>
            <select
              value={selectedDocId}
              onChange={(e) => setSelectedDocId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs font-medium text-white focus:outline-none focus:border-rose-500"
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
        <div className="p-12 text-center text-slate-400">Analyzing threat matrix...</div>
      ) : !analysis ? (
        <div className="p-12 text-center text-slate-400 bg-slate-900/40 rounded-3xl border border-slate-800">
          Select a contract to review threat analytics.
        </div>
      ) : (
        <>
          {/* Risk Metrics Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-6">
            <div className="bg-slate-900/80 backdrop-blur-md rounded-3xl border border-slate-800 p-6 space-y-2">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Composite Risk Score</p>
              <p className="text-4xl font-extrabold text-rose-400">{analysis.risk_score ?? 0}/100</p>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden mt-2">
                <div className="bg-rose-500 h-full rounded-full" style={{ width: `${analysis.risk_score ?? 0}%` }} />
              </div>
            </div>
            <div className="bg-slate-900/80 backdrop-blur-md rounded-3xl border border-slate-800 p-6 space-y-2">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">High Risk Threats</p>
              <p className="text-4xl font-extrabold text-rose-300">{highRisks.length}</p>
              <p className="text-xs text-slate-400">Immediate remediation required</p>
            </div>
            <div className="bg-slate-900/80 backdrop-blur-md rounded-3xl border border-slate-800 p-6 space-y-2">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Medium Risk Flags</p>
              <p className="text-4xl font-extrabold text-amber-300">{medRisks.length}</p>
              <p className="text-xs text-slate-400">Review recommended</p>
            </div>
            <div className="bg-slate-900/80 backdrop-blur-md rounded-3xl border border-slate-800 p-6 space-y-2">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Low Exposure Items</p>
              <p className="text-4xl font-extrabold text-emerald-300">{lowRisks.length}</p>
              <p className="text-xs text-slate-400">Standard operational terms</p>
            </div>
          </div>

          {/* Identified Risk Items */}
          <div className="bg-slate-900/80 backdrop-blur-md rounded-3xl border border-slate-800 p-6 shadow-xl space-y-6">
            <h2 className="text-lg font-bold text-white flex items-center space-x-2 border-b border-slate-800 pb-4">
              <AlertTriangleIcon className="w-5 h-5 text-amber-400" />
              <span>Categorized Threat Findings & Playbooks ({risks.length})</span>
            </h2>

            {risks.length === 0 ? (
              <p className="text-slate-400 text-sm py-6 text-center">No high or medium legal risks flagged for this document.</p>
            ) : (
              <div className="space-y-4">
                {risks.map((risk, idx) => {
                  const isHigh = risk.severity === 'High';
                  const isMed = risk.severity === 'Medium';
                  return (
                    <div
                      key={idx}
                      className={`p-6 rounded-2xl border transition-all space-y-3 ${
                        isHigh
                          ? 'bg-rose-950/20 border-rose-800/40'
                          : isMed
                          ? 'bg-amber-950/20 border-amber-800/40'
                          : 'bg-slate-950/60 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="text-base font-bold text-white">{risk.risk_title}</h3>
                        <span
                          className={`text-xs font-bold px-3 py-1 rounded-full border ${
                            isHigh
                              ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                              : isMed
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                              : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                          }`}
                        >
                          {risk.severity} Severity
                        </span>
                      </div>

                      <p className="text-xs md:text-sm text-slate-300 leading-relaxed bg-slate-950/60 p-4 rounded-xl border border-slate-800/60 font-mono">
                        "{risk.description}"
                      </p>

                      {risk.recommendation && (
                        <div className="p-3 rounded-xl bg-indigo-950/40 border border-indigo-800/40 text-xs text-indigo-200 flex items-start space-x-2">
                          <SparklesIcon className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                          <div>
                            <strong className="text-white">AI Mitigation Recommendation:</strong> {risk.recommendation}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default RiskAnalytics;
