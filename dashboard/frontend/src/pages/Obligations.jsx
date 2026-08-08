import React, { useState, useEffect } from 'react';
import { apiService } from '../services/api';
import { ClockIcon, CheckCircleIcon, SparklesIcon, FileTextIcon } from '../components/Icons';

const Obligations = () => {
  const [documents, setDocuments] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [filterParty, setFilterParty] = useState('All');

  useEffect(() => {
    const fetchDocs = async () => {
      try {
        const res = await apiService.getDocuments();
        const docs = res.documents || [];
        setDocuments(docs);
        if (docs.length > 0) setSelectedDocId(docs[0].id);
      } catch (err) {
        console.error('Failed to load docs for Obligations', err);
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

  const obligations = analysis?.obligations || [];
  const notifications = analysis?.notifications || [];

  const filteredObligations = obligations.filter((o) => filterParty === 'All' || o.party === filterParty);

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Top Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-linear-to-r from-amber-950 via-slate-900 to-slate-950 border border-amber-800/40 p-6 md:p-8 shadow-2xl">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 relative z-10">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-300 text-xs font-semibold">
              <ClockIcon className="w-3.5 h-3.5 text-amber-400" />
              <span>Contractual Obligations & Expiry Matrix</span>
            </div>
            <h1 className="text-2xl md:text-4xl font-extrabold text-white tracking-tight">Obligation & Renewal Tracker</h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Extracted party commitments, payment deadlines, audit requirements, and automated renewal alert schedules.
            </p>
          </div>

          <div className="w-full lg:w-80 space-y-1.5 bg-slate-900/90 p-4 rounded-2xl border border-slate-800">
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">Target Contract Context</label>
            <select
              value={selectedDocId}
              onChange={(e) => setSelectedDocId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs font-medium text-white focus:outline-none focus:border-amber-500"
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
        <div className="p-12 text-center text-slate-400">Extracting obligations and deadlines...</div>
      ) : !analysis ? (
        <div className="p-12 text-center text-slate-400 bg-slate-900/40 rounded-3xl border border-slate-800">
          Select a document to review extracted obligations.
        </div>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="bg-slate-900/80 backdrop-blur-md rounded-3xl border border-slate-800 p-6 space-y-2">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Extracted Obligations</p>
              <p className="text-4xl font-extrabold text-amber-400">{obligations.length}</p>
              <p className="text-xs text-slate-400">Contractual commitments</p>
            </div>
            <div className="bg-slate-900/80 backdrop-blur-md rounded-3xl border border-slate-800 p-6 space-y-2">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Provider Obligations</p>
              <p className="text-4xl font-extrabold text-indigo-300">
                {obligations.filter((o) => o.party === 'Provider').length}
              </p>
              <p className="text-xs text-slate-400">Vendor / Provider deliverables</p>
            </div>
            <div className="bg-slate-900/80 backdrop-blur-md rounded-3xl border border-slate-800 p-6 space-y-2">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Scheduled AI Alerts</p>
              <p className="text-4xl font-extrabold text-emerald-300">{notifications.length}</p>
              <p className="text-xs text-slate-400">Auto-renewal & expiry reminders</p>
            </div>
          </div>

          {/* Scheduled Renewal & Expiry Alerts Banner */}
          {notifications.length > 0 && (
            <div className="bg-slate-900/80 backdrop-blur-md rounded-3xl border border-amber-800/40 p-6 space-y-3">
              <h2 className="text-sm font-bold text-amber-400 uppercase tracking-wider flex items-center space-x-2">
                <ClockIcon className="w-4 h-4 text-amber-400" />
                <span>Scheduled Contract Notifications & Expiry Alerts</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {notifications.map((note, nIdx) => (
                  <div key={nIdx} className="bg-slate-950/80 p-4 rounded-2xl border border-slate-800 flex items-center justify-between">
                    <div>
                      <h3 className="text-xs font-bold text-white">{note.notification_type}</h3>
                      <p className="text-[11px] text-slate-400">Trigger Date: <strong className="text-amber-300">{note.trigger_date}</strong></p>
                    </div>
                    <span className="text-[10px] px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      {note.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Obligation Filter & Table */}
          <div className="bg-slate-900/80 backdrop-blur-md rounded-3xl border border-slate-800 p-6 shadow-xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-800">
              <h2 className="text-lg font-bold text-white flex items-center space-x-2">
                <FileTextIcon className="w-5 h-5 text-indigo-400" />
                <span>Obligation Matrix & Deliverables</span>
              </h2>

              <div className="flex items-center space-x-2">
                <span className="text-xs font-bold text-slate-400 uppercase">Party Filter:</span>
                {['All', 'Provider', 'Customer', 'Both Parties'].map((party) => (
                  <button
                    key={party}
                    onClick={() => setFilterParty(party)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                      filterParty === party
                        ? 'bg-amber-600 text-white font-semibold'
                        : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
                    }`}
                  >
                    {party}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {filteredObligations.length === 0 ? (
                <p className="text-slate-500 text-sm py-6 text-center">No obligations match the selected party filter.</p>
              ) : (
                filteredObligations.map((ob, idx) => (
                  <div key={idx} className="bg-slate-950/80 p-5 rounded-2xl border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                          {ob.party}
                        </span>
                        {ob.deadline && (
                          <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                            Deadline: {ob.deadline}
                          </span>
                        )}
                      </div>

                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          ob.priority === 'High'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {ob.priority} Priority
                      </span>
                    </div>

                    <p className="text-xs md:text-sm text-slate-200 leading-relaxed font-mono bg-slate-900/60 p-3 rounded-xl border border-slate-800/50">
                      {ob.action}
                    </p>

                    {ob.page_number && <p className="text-[10px] text-slate-500 font-mono">Referenced on Page {ob.page_number}</p>}
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Obligations;
