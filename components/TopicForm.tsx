
import React, { useState } from 'react';

interface TopicFormProps {
  onGenerate: (topic: string) => void;
}

const TopicForm: React.FC<TopicFormProps> = ({ onGenerate }) => {
  const [topic, setTopic] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onGenerate(topic);
  };

  return (
    <div className="w-full max-w-2xl text-center">
        <h1 className="text-5xl md:text-6xl font-extrabold text-white tracking-tight mb-4">
            AI <span className="text-sky-400">Slide Generator</span>
        </h1>
        <p className="text-slate-400 text-lg md:text-xl mb-10">
            Turn any topic into a presentation in seconds. Just enter your idea below to get started.
        </p>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <textarea
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Describe your topic, add notes, or paste content. Use Cmd/Ctrl+Enter to generate."
          rows={8}
          className="w-full px-5 py-4 bg-slate-800 border border-slate-700 rounded-lg text-white focus:ring-2 focus:ring-sky-500 focus:outline-none transition-shadow duration-300 resize-y"
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
              e.preventDefault();
              onGenerate(topic);
            }
          }}
        />
        <div className="flex items-center justify-between">
          <span className="text-sm text-slate-400">Supports multi-line input. Press Cmd/Ctrl+Enter to generate.</span>
          <button
            type="submit"
            className="bg-sky-500 text-white font-bold py-3 px-6 rounded-lg hover:bg-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 focus:ring-offset-slate-900 transition-colors duration-300 shadow-lg"
          >
            Generate
          </button>
        </div>
      </form>
    </div>
  );
};

export default TopicForm;
