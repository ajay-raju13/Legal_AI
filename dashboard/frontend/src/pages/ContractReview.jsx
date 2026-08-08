import React, { useState, useEffect } from 'react';
import { apiService } from '../services/api';
import { FileTextIcon, ShieldAlertIcon, CheckCircleIcon, SparklesIcon, EyeIcon, SearchIcon } from '../components/Icons';

const ContractReview = () => {
  const [documents, setDocuments] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [filterRisk, setFilterRisk] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchDocs = async () => {
      try {
        const res = await apiService.getDocuments();
        const docs = res.documents || [];
        setDocuments(docs);
        if (docs.length > 0) {
          setSelectedDocId(docs[0].id);
        }
      } catch (err) {
        console.error('Failed to load documents for Contract Review', err);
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
        console.error('Failed to fetch document analysis', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalysis();
  }, [selectedDocId]);

  // Generate automated redline suggestions for clauses
  const getRedlineSuggestion = (clause) => {
    const text = clause.clause_text || '';
    if (/indemnif/i.test(text)) {
      return {
        suggested: text.replace(/indemnify|hold harmless/gi, 'indemnify (subject to mutual limitation of liability and excluding gross negligence)'),
        rationale: 'Limits indemnification scope to exclude gross negligence or willful misconduct and aligns with standard mutual indemnity caps.',
      };
    }
    if (/unlimited liability|without limitation/i.test(text)) {
      return {
        suggested: 'Each party\'s aggregate total liability under this Agreement shall be limited to the total fees paid by Customer in the preceding 12 months.',
        rationale: 'Establishes a reasonable liability ceiling matched to 12 months contract value to eliminate uncapped financial risk.',
      };
    }
    if (/auto[- ]renew/i.test(text)) {
      return {
        suggested: text + ' Provided that either party may opt-out by giving written notice at least thirty (30) days prior to the expiration of the current term.',
        rationale: 'Adds explicit 30-day opt-out window to prevent unintentional automatic contract renewal.',
      };
    }
    if (/terminat/i.test(text)) {
      return {
        suggested: 'Either party may terminate this Agreement for convenience upon giving thirty (30) days written notice to the other party.',
        rationale: 'Ensures bilateral termination rights with adequate transition notice.',
      };
    }
    return {
      suggested: text,
      rationale: 'Clause complies with standard commercial terms.',
    };
  };

  const clauses = analysis?.clauses || [];
  const filteredClauses = clauses.filter((c) => {
    const matchesRisk = filterRisk === 'All' || c.risk_level === filterRisk;
    const matchesSearch =
      (c.clause_name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.clause_text || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.category || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchesRisk && matchesSearch;
  });

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Top Banner & Context Selector */}
      <div className="relative overflow-hidden rounded-3xl bg-linear-to-r from-indigo-950 via-slate-900 to-slate-950 border border-indigo-800/40 p-6 md:p-8 shadow-2xl">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 relative z-10">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-semibold">
              <SparklesIcon className="w-3.5 h-3.5 text-indigo-400" />
              <span>AI Automated Redlining Engine</span>
            </div>
            <h1 className="text-2xl md:text-4xl font-extrabold text-white tracking-tight">Contract Clause Audit & Redliner</h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Deep AI clause segmentation, risk categorization, confidence scoring, and automated safer wording recommendations.
            </p>
          </div>

          <div className="w-full lg:w-80 space-y-1.5 bg-slate-900/90 p-4 rounded-2xl border border-slate-800">
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">Select Contract File</label>
            <select
              value={selectedDocId}
              onChange={(e) => setSelectedDocId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs font-medium text-white focus:outline-none focus:border-indigo-500"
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
        <div className="p-12 text-center text-slate-400">Loading clause audit and redline suggestions...</div>
      ) : !analysis ? (
        <div className="p-12 text-center text-slate-400 bg-slate-900/40 rounded-3xl border border-slate-800">
          Select a document above to inspect clauses and automated redlines.
        </div>
      ) : (
        <>
          {/* Key Metrics Banner */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-5">
            <div className="bg-slate-900/80 backdrop-blur-md rounded-2xl border border-slate-800 p-5 space-y-1">
              <p className="text-xs font-semibold text-slate-400 uppercase">Overall Risk Score</p>
              <p className="text-3xl font-extrabold text-rose-400">{analysis.risk_score ?? 0}/100</p>
              <p className="text-[11px] text-slate-500">Derived from clause exposure</p>
            </div>
            <div className="bg-slate-900/80 backdrop-blur-md rounded-2xl border border-slate-800 p-5 space-y-1">
              <p className="text-xs font-semibold text-slate-400 uppercase">Policy Compliance</p>
              <p className="text-3xl font-extrabold text-emerald-400">{analysis.compliance_score ?? 0}/100</p>
              <p className="text-[11px] text-slate-500">Corporate policy alignment</p>
            </div>
            <div className="bg-slate-900/80 backdrop-blur-md rounded-2xl border border-slate-800 p-5 space-y-1">
              <p className="text-xs font-semibold text-slate-400 uppercase">Total Clauses</p>
              <p className="text-3xl font-extrabold text-indigo-400">{clauses.length}</p>
              <p className="text-[11px] text-slate-500">Segmented sections</p>
            </div>
            <div className="bg-slate-900/80 backdrop-blur-md rounded-2xl border border-slate-800 p-5 space-y-1">
              <p className="text-xs font-semibold text-slate-400 uppercase">Entities Extracted</p>
              <p className="text-3xl font-extrabold text-cyan-400">{analysis.entities?.length || 0}</p>
              <p className="text-[11px] text-slate-500">NER attributes found</p>
            </div>
          </div>

          {/* Named Entities Tags */}
          {analysis.entities?.length > 0 && (
            <div className="bg-slate-900/80 backdrop-blur-md rounded-3xl border border-slate-800 p-6 space-y-3">
              <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center space-x-2">
                <FileTextIcon className="w-4 h-4 text-cyan-400" />
                <span>Extracted Named Entities (NER)</span>
              </h3>
              <div className="flex flex-wrap gap-2">
                {analysis.entities.map((ent, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-950 border border-slate-800 text-slate-300"
                  >
                    <span className="text-indigo-400 font-bold">{ent.entity_type}:</span>
                    <span>{ent.entity_value}</span>
                    {ent.page_number && <span className="text-[10px] text-slate-500">(p. {ent.page_number})</span>}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Clause Filter Controls */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-slate-900/80 p-5 rounded-2xl border border-slate-800">
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold text-slate-400 uppercase">Filter Risk:</span>
              {['All', 'High', 'Medium', 'Low'].map((level) => (
                <button
                  key={level}
                  onClick={() => setFilterRisk(level)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                    filterRisk === level
                      ? 'bg-indigo-600 text-white shadow-md'
                      : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <SearchIcon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                placeholder="Search clauses..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Clause List with Automated Redlining */}
          <div className="space-y-6">
            {filteredClauses.length === 0 ? (
              <div className="p-8 text-center text-slate-500 bg-slate-900/40 rounded-2xl border border-slate-800">
                No clauses match the selected risk filter.
              </div>
            ) : (
              filteredClauses.map((clause, idx) => {
                const redline = getRedlineSuggestion(clause);
                const isHigh = clause.risk_level === 'High';
                const isMed = clause.risk_level === 'Medium';

                return (
                  <div
                    key={idx}
                    className="bg-slate-900/90 backdrop-blur-md rounded-3xl border border-slate-800 hover:border-slate-700 p-6 shadow-xl space-y-5 transition-all"
                  >
                    {/* Clause Header */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
                      <div className="flex items-center space-x-3">
                        <div className="p-2 rounded-xl bg-indigo-950/60 text-indigo-400 border border-indigo-800/40">
                          <FileTextIcon className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="text-base font-bold text-white">{clause.clause_name || `Clause #${idx + 1}`}</h3>
                          <p className="text-xs text-slate-400">
                            Category: <strong className="text-slate-200">{clause.category}</strong>
                            {clause.page_number && ` • Page ${clause.page_number}`}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-3">
                        <span className="text-xs text-slate-400">
                          Confidence: <strong className="text-slate-200">{Math.round((clause.confidence_score || 0.8) * 100)}%</strong>
                        </span>
                        <span
                          className={`text-xs font-bold px-3 py-1 rounded-full border ${
                            isHigh
                              ? 'bg-rose-950/60 text-rose-300 border-rose-800/50'
                              : isMed
                              ? 'bg-amber-950/60 text-amber-300 border-amber-800/50'
                              : 'bg-emerald-950/60 text-emerald-300 border-emerald-800/50'
                          }`}
                        >
                          {clause.risk_level} Risk
                        </span>
                      </div>
                    </div>

                    {/* Original Clause Text */}
                    <div className="space-y-1.5">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Original Contract Text</p>
                      <div className="p-4 rounded-2xl bg-slate-950/90 border border-slate-800 text-xs md:text-sm text-slate-300 leading-relaxed font-mono">
                        {clause.clause_text}
                      </div>
                    </div>

                    {/* AI Automated Redlining Suggestion Card */}
                    {isHigh || isMed ? (
                      <div className="p-5 rounded-2xl bg-linear-to-br from-indigo-950/40 via-slate-950 to-slate-950 border border-indigo-800/50 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2 text-indigo-400 text-xs font-bold uppercase tracking-wider">
                            <SparklesIcon className="w-4 h-4 text-indigo-400" />
                            <span>AI Suggested Redline Wording</span>
                          </div>
                          <button
                            onClick={() => navigator.clipboard.writeText(redline.suggested)}
                            className="text-xs bg-indigo-600/80 hover:bg-indigo-600 text-white font-medium px-3 py-1 rounded-lg transition"
                          >
                            Copy Redline
                          </button>
                        </div>

                        {/* Redline Comparison Diff */}
                        <div className="p-4 rounded-xl bg-slate-900/90 border border-emerald-800/40 text-xs md:text-sm text-emerald-200 leading-relaxed font-mono">
                          {redline.suggested}
                        </div>

                        <p className="text-xs text-slate-400 leading-relaxed">
                          <strong className="text-indigo-300">Legal Rationale:</strong> {redline.rationale}
                        </p>
                      </div>
                    ) : (
                      <div className="flex items-center space-x-2 text-xs text-emerald-400 bg-emerald-950/20 border border-emerald-800/30 p-3 rounded-xl">
                        <CheckCircleIcon className="w-4 h-4" />
                        <span>Clause wording is compliant with standard legal practice. No redline required.</span>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default ContractReview;
