import React, { useState } from 'react';
import { SettingsIcon, CheckCircleIcon, SparklesIcon } from '../components/Icons';

const Settings = () => {
  const [apiUrl, setApiUrl] = useState('http://localhost:8001');
  const [model, setModel] = useState('LexiAI-Legal-v4.2 (Agentic RAG)');
  const [saved, setSaved] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto pb-12">
      <div className="relative overflow-hidden rounded-3xl bg-linear-to-r from-slate-900 via-slate-900 to-slate-950 border border-slate-800 p-6 md:p-8 shadow-2xl">
        <div className="space-y-2">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-slate-800 text-slate-300 text-xs font-semibold">
            <SettingsIcon className="w-3.5 h-3.5 text-indigo-400" />
            <span>Platform Configuration</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white">System & Model Settings</h1>
          <p className="text-sm text-slate-400">Configure AI model parameters, database connections, and extraction thresholds.</p>
        </div>
      </div>

      <form onSubmit={handleSave} className="bg-slate-900/80 backdrop-blur-md rounded-3xl border border-slate-800 p-8 shadow-2xl space-y-6">
        {saved && (
          <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-800 text-xs text-emerald-300 flex items-center space-x-2">
            <CheckCircleIcon className="w-4 h-4 text-emerald-400" />
            <span>Settings saved successfully!</span>
          </div>
        )}

        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">Backend API Endpoint URL</label>
          <input
            type="text"
            value={apiUrl}
            onChange={(e) => setApiUrl(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-4 py-3 text-xs md:text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">AI Model Engine</label>
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-4 py-3 text-xs md:text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="LexiAI-Legal-v4.2 (Agentic RAG)">LexiAI-Legal-v4.2 (Agentic RAG + Clause Extraction)</option>
            <option value="GPT-4o Legal Finetune">GPT-4o Legal Finetune</option>
            <option value="Claude 3.5 Sonnet Legal">Claude 3.5 Sonnet Legal</option>
          </select>
        </div>

        <div className="pt-4 border-t border-slate-800 flex justify-end">
          <button
            type="submit"
            className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs md:text-sm px-6 py-3 rounded-2xl shadow-lg transition"
          >
            Save Settings
          </button>
        </div>
      </form>
    </div>
  );
};

export default Settings;
