import React, { useState } from 'react';
import { apiService } from '../services/api';

const ResultSection = ({ title, children }) => (
  <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
    <h3 className="text-sm font-semibold text-white mb-3">{title}</h3>
    {children}
  </div>
);

const UploadDocuments = () => {
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [analysis, setAnalysis] = useState(null);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!file) {
      setMessage('Please choose a PDF or DOCX file first.');
      return;
    }

    setIsUploading(true);
    setMessage('');
    setAnalysis(null);

    try {
      const result = await apiService.uploadDocument(file);
      setMessage(`Uploaded and analyzed: ${result.filename}`);
      setAnalysis(result);
      setFile(null);
      event.target.reset();
    } catch (error) {
      setMessage(error.message || 'Upload failed. Make sure the backend is running on port 8001.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteUploadedDoc = async () => {
    if (!analysis?.document_id) return;
    const confirmed = window.confirm(`Delete "${analysis.filename || 'this document'}" from the system?`);
    if (!confirmed) return;

    try {
      await apiService.deleteDocument(analysis.document_id);
      setMessage(`Deleted document: ${analysis.filename}`);
      setAnalysis(null);
    } catch (error) {
      setMessage(error.message || 'Failed to delete document.');
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold text-white">Upload Documents</h1>
        <p className="text-slate-400 mt-1">
          Upload a contract to extract clauses, entities, risks, obligations, and compliance checks.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
        <input
          type="file"
          accept=".pdf,.docx"
          onChange={(event) => setFile(event.target.files?.[0] || null)}
          className="block w-full text-sm text-slate-300 file:mr-4 file:rounded-xl file:border-0 file:bg-indigo-600 file:px-4 file:py-2 file:text-white hover:file:bg-indigo-500"
        />

        <button
          type="submit"
          disabled={isUploading}
          className="rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isUploading ? 'Uploading & Extracting...' : 'Upload & Analyze'}
        </button>
      </form>

      {message && (
        <div className={`rounded-xl border p-4 text-sm ${analysis ? 'border-emerald-800 bg-emerald-950/30 text-emerald-200' : 'border-rose-800 bg-rose-950/30 text-rose-200'}`}>
          {message}
        </div>
      )}

      {analysis && (
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-2xl border border-slate-800 bg-slate-900/70">
            <div>
              <h2 className="text-base font-semibold text-white">{analysis.filename}</h2>
              <p className="text-xs text-slate-400">Document ID: {analysis.document_id}</p>
            </div>
            <button
              type="button"
              onClick={handleDeleteUploadedDoc}
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
            >
              Delete Document
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
              <p className="text-xs text-slate-400 uppercase">Risk Score</p>
              <p className="text-2xl font-bold text-rose-300">{analysis.risk_score ?? 0}/100</p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
              <p className="text-xs text-slate-400 uppercase">Compliance Score</p>
              <p className="text-2xl font-bold text-emerald-300">{analysis.compliance_score ?? 0}/100</p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
              <p className="text-xs text-slate-400 uppercase">Pages</p>
              <p className="text-2xl font-bold text-indigo-300">{analysis.page_count ?? 'N/A'}</p>
            </div>
          </div>

          {analysis.summary && (
            <ResultSection title="Executive Summary">
              <p className="text-slate-300 text-sm leading-relaxed">{analysis.summary}</p>
            </ResultSection>
          )}

          {analysis.clauses?.length > 0 && (
            <ResultSection title={`Extracted Clauses (${analysis.clauses.length})`}>
              <div className="space-y-3 max-h-72 overflow-y-auto">
                {analysis.clauses.map((clause, index) => (
                  <div key={index} className="p-3 bg-slate-950/40 rounded-xl border border-slate-800/60">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className="text-xs font-semibold text-indigo-300">{clause.category || 'General'}</span>
                      {clause.risk_level && (
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                          {clause.risk_level} risk
                        </span>
                      )}
                      {clause.page_number && (
                        <span className="text-[11px] text-slate-500">Page {clause.page_number}</span>
                      )}
                    </div>
                    <p className="text-slate-200 text-sm">{clause.clause_text}</p>
                  </div>
                ))}
              </div>
            </ResultSection>
          )}

          {analysis.risks?.length > 0 && (
            <ResultSection title={`Identified Risks (${analysis.risks.length})`}>
              <div className="space-y-3">
                {analysis.risks.map((risk, index) => (
                  <div key={index} className="p-3 rounded-xl border border-rose-900/40 bg-rose-950/20">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <p className="font-semibold text-rose-200 text-sm">{risk.risk_title}</p>
                      <span className="text-xs text-rose-300">{risk.severity}</span>
                    </div>
                    <p className="text-slate-300 text-xs mb-2">{risk.description}</p>
                    <p className="text-indigo-300 text-xs">Suggestion: {risk.recommendation}</p>
                  </div>
                ))}
              </div>
            </ResultSection>
          )}

          {analysis.obligations?.length > 0 && (
            <ResultSection title={`Obligations (${analysis.obligations.length})`}>
              <div className="space-y-2">
                {analysis.obligations.map((obligation, index) => (
                  <div key={index} className="p-3 rounded-xl bg-slate-950/40 border border-slate-800/60">
                    <p className="text-xs text-indigo-300 mb-1">{obligation.party} • {obligation.priority}</p>
                    <p className="text-slate-200 text-sm">{obligation.action}</p>
                  </div>
                ))}
              </div>
            </ResultSection>
          )}

          {analysis.compliance_checks?.length > 0 && (
            <ResultSection title="Compliance Checks">
              <div className="grid gap-2">
                {analysis.compliance_checks.map((check, index) => (
                  <div key={index} className="flex items-start justify-between gap-4 p-3 rounded-xl bg-slate-950/40 border border-slate-800/60">
                    <div>
                      <p className="text-sm text-white font-medium">{check.rule_name}</p>
                      <p className="text-xs text-slate-400 mt-1">{check.reason}</p>
                    </div>
                    <span className={`text-xs font-semibold px-2 py-1 rounded-full ${check.status === 'Pass' ? 'bg-emerald-500/10 text-emerald-300' : 'bg-rose-500/10 text-rose-300'}`}>
                      {check.status}
                    </span>
                  </div>
                ))}
              </div>
            </ResultSection>
          )}

          {analysis.entities?.length > 0 && (
            <ResultSection title={`Named Entities (${analysis.entities.length})`}>
              <div className="flex flex-wrap gap-2">
                {analysis.entities.map((entity, index) => (
                  <span key={index} className="text-xs px-3 py-1.5 rounded-full bg-slate-800 text-slate-200 border border-slate-700">
                    {entity.entity_type}: {entity.entity_value}
                  </span>
                ))}
              </div>
            </ResultSection>
          )}
        </div>
      )}
    </div>
  );
};

export default UploadDocuments;
