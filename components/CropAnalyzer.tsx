import React, { useState, useRef } from 'react';
import { Camera, Search, Sparkles, Loader2, ArrowRight, AlertCircle, Leaf } from 'lucide-react';
import { analyzeCropImage } from '../services/geminiService';
import { blobToBase64 } from '../services/audioUtils';

const CropAnalyzer: React.FC = () => {
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const base64 = await blobToBase64(file);
      setOriginalImage(base64);
      setAnalysis(null); // Reset analysis on new upload
      setPrompt(''); 
    }
  };

  const handleAnalyze = async () => {
    if (!originalImage) return;

    setLoading(true);
    try {
      const resultText = await analyzeCropImage(originalImage, prompt);
      setAnalysis(resultText);
    } catch (error) {
      alert("Failed to analyze image. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full max-w-2xl mx-auto p-4 space-y-6 overflow-y-auto pb-24">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-800">Crop Doctor</h2>
        <p className="text-gray-600 text-sm">Diagnose diseases and pests with AI</p>
      </div>

      {/* Upload Section */}
      {!originalImage ? (
        <div 
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-green-300 bg-green-50/50 rounded-2xl p-10 flex flex-col items-center justify-center cursor-pointer hover:bg-green-50 transition-colors h-64"
        >
          <Camera className="w-12 h-12 text-green-500 mb-4" />
          <p className="text-gray-700 font-medium text-lg">Take a photo of your crop</p>
          <p className="text-gray-500 text-sm mt-2">or upload from gallery</p>
          <input 
            type="file" 
            accept="image/*" 
            className="hidden" 
            ref={fileInputRef} 
            onChange={handleFileChange}
          />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Image Display */}
          <div className="relative rounded-xl overflow-hidden shadow-md border border-gray-200">
            <img 
              src={`data:image/jpeg;base64,${originalImage}`} 
              alt="Crop to analyze" 
              className="w-full max-h-80 object-cover"
            />
            <button 
              onClick={() => { setOriginalImage(null); setAnalysis(null); setPrompt(''); }}
              className="absolute top-3 right-3 bg-black/60 hover:bg-black/80 text-white text-xs px-3 py-1.5 rounded-full backdrop-blur-sm transition-colors"
            >
              Retake Photo
            </button>
          </div>

          {/* Analysis Result */}
          {analysis && (
            <div className="bg-white p-6 rounded-xl shadow-sm border border-green-100 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="flex items-center space-x-2 mb-4">
                <Leaf className="w-5 h-5 text-green-600" />
                <h3 className="font-semibold text-gray-900">Diagnosis & Advice</h3>
              </div>
              <div className="prose prose-green prose-sm max-w-none text-gray-700 whitespace-pre-wrap leading-relaxed">
                {analysis}
              </div>
            </div>
          )}

          {/* Controls */}
          <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Ask a question (Optional)
              </label>
              <div className="flex gap-2">
                <input 
                  type="text" 
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="e.g., 'Is this leaf rust?' or 'How do I treat this?'"
                  className="flex-1 p-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 outline-none transition-shadow"
                />
                <button 
                  onClick={handleAnalyze}
                  disabled={loading}
                  className="bg-green-600 text-white px-6 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center font-medium transition-colors shadow-sm"
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Analyze"}
                </button>
              </div>
            </div>
            
            {!analysis && !loading && (
              <div className="space-y-2">
                <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">Quick Actions</p>
                <div className="flex flex-wrap gap-2">
                  {[
                    'Identify this disease',
                    'Is this plant healthy?',
                    'Nutrient deficiency check',
                    'Pest control advice'
                  ].map((s) => (
                    <button 
                      key={s}
                      onClick={() => { setPrompt(s); }}
                      className="text-sm bg-gray-50 hover:bg-green-50 hover:text-green-700 text-gray-600 border border-gray-200 hover:border-green-200 px-3 py-2 rounded-lg transition-all"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
            
            {loading && !analysis && (
                <div className="text-center py-4">
                    <p className="text-sm text-gray-500 animate-pulse">Analyzing your crop...</p>
                </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CropAnalyzer;