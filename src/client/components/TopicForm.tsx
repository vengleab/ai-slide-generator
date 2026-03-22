import React, { useState } from 'react';

interface TopicFormProps {
  onGenerate: (topic: string, templateId: string) => void;
  compact?: boolean;
  initialTopic?: string;
  initialTemplateId?: string;
}

const TopicForm: React.FC<TopicFormProps> = ({ onGenerate, compact, initialTopic = '', initialTemplateId = '' }) => {
  const [topic, setTopic] = useState(initialTopic);
  const [templateId, setTemplateId] = useState(initialTemplateId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onGenerate(topic, templateId);
  };

  if (compact) {
    return (
      <div className="w-full h-full flex flex-col bg-slate-800/40 backdrop-blur-xl border-r border-slate-700/50 p-6 overflow-y-auto">
        <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 bg-sky-500 rounded-lg flex items-center justify-center shadow-lg shadow-sky-500/20">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight">AI Slides</h2>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <label htmlFor="templateId-compact" className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Template ID
            </label>
            <input
              id="templateId-compact"
              type="text"
              value={templateId}
              onChange={(e) => setTemplateId(e.target.value)}
              placeholder="Google Slides ID"
              className="w-full px-4 py-2.5 bg-slate-900/50 border border-slate-700 rounded-lg text-sm text-white focus:ring-2 focus:ring-sky-500 focus:outline-none transition-all placeholder:text-slate-600"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="topic-compact" className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Topic or Content
            </label>
            <textarea
              id="topic-compact"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Enter your idea..."
              rows={10}
              className="w-full px-4 py-3 bg-slate-900/50 border border-slate-700 rounded-lg text-sm text-white focus:ring-2 focus:ring-sky-500 focus:outline-none transition-all resize-none placeholder:text-slate-600"
            />
          </div>

          <button
            type="submit"
            className="mt-2 bg-sky-500 text-white font-bold py-3 px-4 rounded-xl hover:bg-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-500 transition-all shadow-lg shadow-sky-500/20 active:scale-[0.98]"
          >
            Regenerate
          </button>
        </form>
        
        <div className="mt-auto pt-6 text-[10px] text-slate-500 text-center border-t border-slate-700/30">
            Powered by Gemini 2.0 Pro
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl text-center px-4">
        <div className="inline-flex items-center justify-center p-2 mb-6 rounded-2xl bg-sky-500/10 border border-sky-500/20 text-sky-400 text-sm font-medium animate-pulse">
            <span className="relative flex h-2 w-2 mr-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-sky-500"></span>
            </span>
            New: Content-Aware Templates
        </div>
        <h1 className="text-5xl md:text-7xl font-extrabold text-white tracking-tight mb-6">
            AI <span className="bg-clip-text text-transparent bg-gradient-to-r from-sky-400 to-indigo-400">Slide Generator</span>
        </h1>
        <p className="text-slate-400 text-lg md:text-xl mb-12 max-w-xl mx-auto leading-relaxed">
            Transform your vision into high-impact presentations. Powered by advanced AI for instant storytelling.
        </p>
      <form onSubmit={handleSubmit} className="flex flex-col gap-6 text-left">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label htmlFor="templateId" className="text-sm font-semibold text-slate-300">
                  Slide Template ID
                </label>
                <div className="group relative">
                    <svg className="w-4 h-4 text-slate-500 cursor-help" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 bg-slate-800 text-[10px] text-slate-300 rounded shadow-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                        Copy the ID from your Google Slides URL (between /d/ and /edit)
                    </div>
                </div>
              </div>
              <input
                id="templateId"
                type="text"
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
                placeholder="e.g. 1A2B3C...H9I0J"
                className="w-full px-5 py-3.5 bg-slate-800/50 border border-slate-700/80 rounded-xl text-white focus:ring-2 focus:ring-sky-500 focus:outline-none transition-all shadow-inner placeholder:text-slate-600"
              />
            </div>
            
            <div className="flex flex-col gap-2">
              <label htmlFor="topic-input" className="text-sm font-semibold text-slate-300">
                Core Topic
              </label>
              <input
                id="topic-input"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="What is your presentation about?"
                className="w-full px-5 py-3.5 bg-slate-800/50 border border-slate-700/80 rounded-xl text-white focus:ring-2 focus:ring-sky-500 focus:outline-none transition-all shadow-inner placeholder:text-slate-600"
              />
            </div>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="topic-details" className="text-sm font-semibold text-slate-300">
            Additional Context & Details
          </label>
          <textarea
            id="topic-details"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Paste your notes, rough ideas, or specific points you want to cover..."
            rows={5}
            className="w-full px-5 py-4 bg-slate-800/50 border border-slate-700/80 rounded-xl text-white focus:ring-2 focus:ring-sky-500 focus:outline-none transition-all resize-y shadow-inner placeholder:text-slate-600"
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                e.preventDefault();
                onGenerate(topic, templateId);
              }
            }}
          />
        </div>

        <div className="flex items-center justify-between mt-4">
          <span className="text-sm text-slate-500 italic">Press <kbd className="font-sans px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700">⌘ + Enter</kbd> to generate</span>
          <button
            type="submit"
            className="bg-sky-500 text-white font-bold py-4 px-10 rounded-xl hover:bg-sky-400 hover:scale-[1.02] active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-sky-500 transition-all shadow-2xl shadow-sky-500/20"
          >
            Create Presentation
          </button>
        </div>
      </form>
    </div>
  );
};

export default TopicForm;
