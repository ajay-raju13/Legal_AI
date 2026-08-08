import React, { useState, useEffect, useRef } from 'react';
import { apiService } from '../services/api';
import { SparklesIcon, FileTextIcon, SearchIcon, ScaleIcon, ArrowUpRightIcon } from '../components/Icons';

const SUGGESTED_PROMPTS = [
  "What are the termination terms and notice periods across our contracts?",
  "Are there any auto-renewal clauses in our NDAs?",
  "Summarize the limitation of liability and caps.",
  "What payment obligations and fee schedules are specified?",
  "Check for data protection and GDPR compliance clauses."
];

const Search = () => {
  const [documents, setDocuments] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState('');
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([
    {
      sender: 'ai',
      text: "Hello! I am LexiAI, your Agentic Legal Assistant. I can analyze, cross-reference, and answer questions based directly on your uploaded contract vault. What would you like to inquire about today?",
      sources: [],
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    const fetchDocs = async () => {
      try {
        const res = await apiService.getDocuments();
        setDocuments(res.documents || []);
      } catch (err) {
        console.error("Failed to load documents for chat context selector", err);
      }
    };
    fetchDocs();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSend = async (queryText = question) => {
    const query = (queryText || '').trim();
    if (!query || isLoading) return;

    const userMsg = {
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, userMsg]);
    setQuestion('');
    setIsLoading(true);

    try {
      const response = await apiService.chatWithDocuments(query, selectedDocId || null);
      const aiMsg = {
        sender: 'ai',
        text: response.answer || "No response generated.",
        sources: response.sources || [],
        matchedCount: response.matched_documents || 0,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: `⚠️ Error querying legal documents: ${err.message || 'Unable to reach backend API.'}`,
          sources: [],
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-linear-to-r from-indigo-950/80 via-slate-900 to-slate-950 border border-indigo-800/40 p-6 rounded-3xl shadow-xl">
        <div className="space-y-1">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-semibold">
            <SparklesIcon className="w-3.5 h-3.5 text-indigo-400" />
            <span>Agentic RAG Neural Search</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white">LexiAI Legal Chatbot</h1>
          <p className="text-slate-400 text-xs md:text-sm">
            Ask complex legal questions & get instant answers with clause references from your uploaded documents.
          </p>
        </div>

        {/* Document Context Selector */}
        <div className="w-full md:w-72 space-y-1">
          <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
            Target Contract Context
          </label>
          <select
            value={selectedDocId}
            onChange={(e) => setSelectedDocId(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="">All Uploaded Documents ({documents.length})</option>
            {documents.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.title || doc.name} ({doc.document_type})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Suggested Prompt Chips */}
      <div className="space-y-2">
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Suggested Legal Inquiries</p>
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_PROMPTS.map((promptText, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(promptText)}
              className="text-xs bg-slate-900/80 hover:bg-indigo-900/50 text-slate-300 hover:text-indigo-200 border border-slate-800 hover:border-indigo-600/60 px-3.5 py-2 rounded-xl transition-all text-left flex items-center space-x-1.5"
            >
              <SearchIcon className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
              <span>{promptText}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Chat Messages Container */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-2xl flex flex-col h-[520px]">
        <div className="flex-1 overflow-y-auto space-y-4 pr-2">
          {messages.map((msg, index) => (
            <div
              key={index}
              className={`flex items-start space-x-3 ${msg.sender === 'user' ? 'flex-row-reverse space-x-reverse' : ''}`}
            >
              {/* Avatar */}
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${
                  msg.sender === 'user'
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                    : 'bg-gradient-to-tr from-indigo-900 via-slate-800 to-cyan-500 text-indigo-300 border border-indigo-500/40'
                }`}
              >
                {msg.sender === 'user' ? 'YOU' : <ScaleIcon className="w-5 h-5 text-indigo-300" />}
              </div>

              {/* Message Content Bubble */}
              <div
                className={`max-w-2xl space-y-2 rounded-2xl p-4 text-xs md:text-sm leading-relaxed ${
                  msg.sender === 'user'
                    ? 'bg-indigo-600 text-white font-medium rounded-tr-none'
                    : 'bg-slate-950/80 text-slate-200 border border-slate-800 rounded-tl-none'
                }`}
              >
                <div className="flex items-center justify-between gap-4 mb-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">
                    {msg.sender === 'user' ? 'You' : 'LexiAI Legal Copilot'}
                  </span>
                  <span className="text-[10px] opacity-60">{msg.timestamp}</span>
                </div>

                <div className="whitespace-pre-wrap">{msg.text}</div>

                {/* Sources & Citation Section */}
                {msg.sources && msg.sources.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-slate-800/80 space-y-2">
                    <p className="text-[11px] font-bold text-indigo-400 flex items-center space-x-1">
                      <FileTextIcon className="w-3.5 h-3.5" />
                      <span>Referenced Document Sources ({msg.sources.length}):</span>
                    </p>
                    <div className="space-y-2">
                      {msg.sources.map((src, sIdx) => (
                        <div key={sIdx} className="bg-slate-900/90 p-3 rounded-xl border border-slate-800 space-y-1">
                          <div className="flex items-center justify-between text-xs font-semibold text-white">
                            <span className="flex items-center space-x-1 text-indigo-300">
                              <span>📄 {src.title}</span>
                            </span>
                            <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                              Match Score: {src.score}
                            </span>
                          </div>
                          {src.snippet && (
                            <p className="text-[11px] text-slate-400 bg-slate-950/60 p-2 rounded border border-slate-800/50 italic">
                              "{src.snippet}"
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center">
                <SparklesIcon className="w-5 h-5 text-indigo-400 animate-spin" />
              </div>
              <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 text-xs text-slate-400 flex items-center space-x-2">
                <div className="w-2 h-2 rounded-full bg-indigo-500 animate-ping" />
                <span>LexiAI is analyzing contract text & retrieving clause references...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="mt-4 pt-3 border-t border-slate-800 flex items-center gap-3">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask LexiAI a legal question about your uploaded documents..."
            className="flex-1 bg-slate-950 border border-slate-800 rounded-2xl px-4 py-3 text-xs md:text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
          <button
            onClick={() => handleSend()}
            disabled={isLoading || !question.trim()}
            className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-xs md:text-sm px-6 py-3 rounded-2xl transition-all flex items-center space-x-2"
          >
            <span>Ask LexiAI</span>
            <ArrowUpRightIcon className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Search;
