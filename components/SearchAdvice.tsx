import React, { useState } from 'react';
import { Search, Loader2, ExternalLink } from 'lucide-react';
import { getAgriculturalAdvice } from '../services/geminiService';
import { SearchResult } from '../types';

const SearchAdvice: React.FC = () => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SearchResult | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setResult(null);
    try {
      const data = await getAgriculturalAdvice(query);
      setResult(data);
    } catch (err) {
      console.error(err);
      // Basic error handling state could go here
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full max-w-2xl mx-auto p-4 space-y-6">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-gray-800">Expert Search</h2>
        <p className="text-gray-600 text-sm">Powered by Google Search & Gemini Flash</p>
      </div>

      <form onSubmit={handleSearch} className="relative">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ask about crops, prices, or weather..."
          className="w-full p-4 pr-12 rounded-xl border border-gray-300 shadow-sm focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
        />
        <button 
          type="submit" 
          disabled={loading}
          className="absolute right-3 top-3 p-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
        </button>
      </form>

      {result && (
        <div className="flex-1 overflow-y-auto space-y-4 pb-20">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <h3 className="font-semibold text-gray-900 mb-3">Advice:</h3>
            <div className="prose prose-green text-gray-700 whitespace-pre-wrap">
              {result.text}
            </div>
          </div>

          {result.groundingChunks && result.groundingChunks.length > 0 && (
            <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
              <h4 className="text-sm font-semibold text-blue-900 mb-2 flex items-center">
                <ExternalLink className="w-3 h-3 mr-2" />
                Sources
              </h4>
              <ul className="space-y-2">
                {result.groundingChunks.map((chunk, idx) => (
                  chunk.web && (
                    <li key={idx}>
                      <a 
                        href={chunk.web.uri} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-xs text-blue-700 hover:underline truncate block"
                      >
                        {chunk.web.title}
                      </a>
                    </li>
                  )
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchAdvice;