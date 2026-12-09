import React from 'react';

interface LanguageSelectorProps {
  language: string;
  onChange: (lang: string) => void;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({ language, onChange }) => {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs font-semibold text-slate-400">Language:</span>
      <select
        value={language}
        onChange={(e) => onChange(e.target.value)}
        className="px-3 py-1.5 bg-slate-900 text-slate-200 border border-slate-700 rounded-lg text-xs font-mono focus:outline-none focus:border-brand-500"
      >
        <option value="python">Python 3.11 (NumPy)</option>
        <option value="javascript">JavaScript (ES6)</option>
        <option value="cpp">C++17 (G++)</option>
      </select>
    </div>
  );
};
