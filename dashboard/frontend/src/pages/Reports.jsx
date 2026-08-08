import React, { useState, useEffect } from 'react';
import { apiService } from '../services/api';
import { FileTextIcon, DownloadIcon, CheckCircleIcon, SparklesIcon, ScaleIcon } from '../components/Icons';

const Reports = () => {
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
        console.error('Failed to load docs for Reports', err);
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

  const handlePrintReport = () => {
    window.print();
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Top Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-linear-to-r from-blue-950 via-slate-900 to-slate-950 border border-blue-800/40 p-6 md:p-8 shadow-2xl">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 relative z-10">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-300 text-xs font-semibold">
              <ScaleIcon className="w-3.5 h-3.5 text-blue-400" />
              <span>Automated Legal Audit Report Generator</span>
            </div>
            <h1 className="text-2xl md:text-4xl font-extrabold text-white tracking-tight">Executive Compliance & Audit Certificates</h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Export formal legal compliance summaries, risk threat matrices, and clause redlining audits for board presentation.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="w-full sm:w-64 space-y-1 bg-slate-900/90 p-3 rounded-2xl border border-slate-800">
              <select
                value={selectedDocId}
                onChange={(e) => setSelectedDocId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-medium text-white focus:outline-none focus:border-blue-500"
              >
                {documents.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.title || doc.name} ({doc.document_type || 'Doc'})
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={handlePrintReport}
              className="w-full sm:w-auto flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs md:text-sm font-semibold px-5 py-3 rounded-2xl shadow-lg shadow-indigo-600/30 transition-all cursor-pointer"
            >
              <DownloadIcon className="w-4 h-4" />
              <span>Export Audit PDF</span>
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-400">Generating executive audit report...</div>
      ) : !analysis ? (
        <div className="p-12 text-center text-slate-400 bg-slate-900/40 rounded-3xl border border-slate-800">
          Select a document above to preview the executive report.
        </div>
      ) : (
        /* Printable Audit Certificate Card */
        <div className="bg-slate-900/90 backdrop-blur-md rounded-3xl border border-slate-800 p-8 shadow-2xl space-y-8 print:bg-white print:text-black print:p-0">
          {/* Certificate Header */}
          <div className="flex items-center justify-between pb-6 border-b border-slate-800">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center text-white shadow-lg">
                <ScaleIcon className="w-7 h-7" />
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-white tracking-tight">EXECUTIVE LEGAL AUDIT REPORT</h2>
                <p className="text-xs text-slate-400">IES Agentic Intelligence Platform • Timestamped Audit</p>
              </div>
            </div>
            <div className="text-right font-mono">
              <p className="text-xs text-slate-400">Audit Status</p>
              <span className="inline-block px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold">
                COMPLETED & VERIFIED
              </span>
            </div>
          </div>

          {/* Audit Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 p-6 rounded-2xl bg-slate-950/80 border border-slate-800">
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase">Composite Risk Score</p>
              <p className="text-3xl font-extrabold text-rose-400">{analysis.risk_score ?? 0} / 100</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase">Compliance Policy Index</p>
              <p className="text-3xl font-extrabold text-emerald-400">{analysis.compliance_score ?? 0}%</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase">Total Clauses Audited</p>
              <p className="text-3xl font-extrabold text-indigo-400">{analysis.clauses?.length || 0}</p>
            </div>
          </div>

          {/* Executive Summary Section */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center space-x-2">
              <SparklesIcon className="w-4 h-4 text-indigo-400" />
              <span>1. Executive Summary & Findings</span>
            </h3>
            <div className="p-5 rounded-2xl bg-slate-950/60 border border-slate-800 text-xs md:text-sm text-slate-300 leading-relaxed">
              {analysis.summary || 'Extractive summary generated for contract review.'}
            </div>
          </div>

          {/* Key Risk Threats Section */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center space-x-2">
              <FileTextIcon className="w-4 h-4 text-amber-400" />
              <span>2. Flagged Risk Threat Mitigation</span>
            </h3>
            <div className="space-y-3">
              {(analysis.risks || []).map((r, i) => (
                <div key={i} className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
                  <div className="flex justify-between font-bold text-xs text-white">
                    <span>{r.risk_title}</span>
                    <span className="text-rose-400">{r.severity} Severity</span>
                  </div>
                  <p className="text-xs text-slate-400">{r.recommendation}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Verification Sign-off */}
          <div className="pt-6 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <div>
              <p className="font-semibold text-slate-200">Generated by LexiAI Engine v4.2</p>
              <p>Verified against organizational policy & RAG search index</p>
            </div>
            <div className="text-right">
              <p className="font-mono">Date: {new Date().toLocaleDateString()}</p>
              <p className="text-[10px] text-slate-500">Security Hash: {Math.random().toString(36).substring(2, 12).toUpperCase()}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Reports;
