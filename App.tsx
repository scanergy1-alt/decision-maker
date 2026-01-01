
import React, { useState, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Decision, WeightedItem, DecisionResult } from './types';
import { getDecisionRecommendation } from './geminiService';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'Standard' | 'Quick' | 'History'>('Standard');
  const [dilemma, setDilemma] = useState('');
  const [prosText, setProsText] = useState('');
  const [consText, setConsText] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DecisionResult | null>(null);
  const [history, setHistory] = useState<Decision[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('decision_helper_history');
    if (saved) setHistory(JSON.parse(saved));
  }, []);

  const saveToHistory = (newDecision: Decision) => {
    const updated = [newDecision, ...history].slice(0, 50);
    setHistory(updated);
    localStorage.setItem('decision_helper_history', JSON.stringify(updated));
  };

  const updateOutcome = (id: string, outcome: Decision['outcome']) => {
    const updated = history.map(d => d.id === id ? { ...d, outcome } : d);
    setHistory(updated);
    localStorage.setItem('decision_helper_history', JSON.stringify(updated));
  };

  const handleDecide = async () => {
    if (!dilemma.trim()) {
      setError("Please fill this out to continue.");
      return;
    }
    setError(null);
    setLoading(true);
    setResult(null);

    const pros: WeightedItem[] = prosText.split('\n').filter(l => l.trim()).map(l => ({ id: uuidv4(), text: l.trim(), weight: 5 }));
    const cons: WeightedItem[] = consText.split('\n').filter(l => l.trim()).map(l => ({ id: uuidv4(), text: l.trim(), weight: 5 }));

    try {
      const decisionData: Decision = {
        id: uuidv4(),
        dilemma,
        pros,
        cons,
        mode: activeTab === 'Quick' ? 'Quick' : 'Standard',
        createdAt: Date.now(),
        outcome: 'Pending'
      };

      const aiResponse = await getDecisionRecommendation(decisionData);
      setResult(aiResponse);
      saveToHistory({ 
        ...decisionData, 
        recommendation: aiResponse.recommendation, 
        explanation: aiResponse.explanation,
        confidence: aiResponse.confidence 
      });
    } catch (err: any) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setDilemma('');
    setProsText('');
    setConsText('');
    setResult(null);
    setError(null);
  };

  return (
    <div className="min-h-screen pb-20 selection:bg-indigo-100">
      {/* Navigation */}
      <nav className="bg-white/80 backdrop-blur-md sticky top-0 z-50 border-b border-slate-100">
        <div className="max-w-2xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🌱</span>
            <h1 className="text-xl font-extrabold text-indigo-600 tracking-tight">Decision Helper</h1>
          </div>
          <div className="flex bg-slate-100 p-1 rounded-2xl">
            {(['Standard', 'Quick', 'History'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => { setActiveTab(tab); setResult(null); setError(null); }}
                className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${activeTab === tab ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-800'}`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </nav>

      <main className="max-w-2xl mx-auto px-6 mt-12">
        {activeTab !== 'History' ? (
          <div className="space-y-10 animate-in fade-in duration-500">
            {/* Header section */}
            <header className="text-center space-y-4">
              <h2 className="text-4xl font-extrabold text-slate-800 tracking-tight">Need help deciding?</h2>
              <p className="text-lg text-slate-500 font-medium">
                {activeTab === 'Quick' 
                  ? "Describe your situation and get an instant friendly recommendation."
                  : "Write your dilemma, weigh the pros and cons, and get a clear recommendation."
                }
              </p>
            </header>

            <div className="bg-white p-8 md:p-10 rounded-[2.5rem] shadow-xl shadow-indigo-100/50 border border-indigo-50 space-y-8">
              {/* Dilemma Textarea */}
              <div className="space-y-3">
                <label className="block text-sm font-black text-slate-400 uppercase tracking-widest ml-1">Your Dilemma</label>
                <textarea
                  value={dilemma}
                  onChange={(e) => setDilemma(e.target.value)}
                  placeholder="What are you trying to decide right now?"
                  className={`w-full h-32 p-6 text-lg bg-pastel-indigo/40 border-2 border-transparent rounded-3xl focus:bg-white focus:border-indigo-400 focus:outline-none transition-all resize-none placeholder:text-slate-300 ${error && !dilemma.trim() ? 'border-rose-400' : ''}`}
                />
              </div>

              {activeTab === 'Standard' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-in slide-in-from-bottom-4">
                  {/* Advantages */}
                  <div className="space-y-3">
                    <label className="block text-sm font-black text-emerald-600 uppercase tracking-widest ml-1">Advantages</label>
                    <textarea
                      value={prosText}
                      onChange={(e) => setProsText(e.target.value)}
                      placeholder="List the advantages..."
                      className="w-full h-40 p-5 text-base bg-pastel-emerald border-2 border-transparent rounded-2xl focus:bg-white focus:border-emerald-300 focus:outline-none transition-all resize-none placeholder:text-emerald-200"
                    />
                  </div>
                  {/* Disadvantages */}
                  <div className="space-y-3">
                    <label className="block text-sm font-black text-rose-600 uppercase tracking-widest ml-1">Disadvantages</label>
                    <textarea
                      value={consText}
                      onChange={(e) => setConsText(e.target.value)}
                      placeholder="List the disadvantages"
                      className="w-full h-40 p-5 text-base bg-pastel-rose border-2 border-transparent rounded-2xl focus:bg-white focus:border-rose-300 focus:outline-none transition-all resize-none placeholder:text-rose-200"
                    />
                  </div>
                </div>
              )}

              {error && <p className="text-rose-500 text-center font-bold">{error}</p>}

              <div className="flex flex-col items-center gap-6">
                <button
                  onClick={handleDecide}
                  disabled={loading}
                  className="px-12 py-5 bg-gradient-to-r from-indigo-600 to-indigo-500 text-white rounded-[2rem] font-black text-xl shadow-2xl shadow-indigo-200 hover:shadow-indigo-300 active:scale-95 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <div className="flex items-center gap-3">
                      <svg className="animate-spin h-6 w-6 text-white" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Thinking...
                    </div>
                  ) : "Get Recommendation"}
                </button>
                <button onClick={resetForm} className="text-slate-400 text-sm font-bold hover:text-slate-600 transition-colors">Clear Form</button>
              </div>
            </div>

            {/* Results Card */}
            {result && (
              <div className="bg-white p-10 rounded-[3rem] shadow-2xl border border-indigo-50 animate-in fade-in slide-in-from-bottom-10 duration-700">
                <div className="space-y-8">
                  <div className="flex justify-between items-start">
                    <span className="px-4 py-1.5 bg-indigo-100 text-indigo-600 rounded-full text-xs font-black uppercase tracking-widest">Decision Suggestion</span>
                    <div className="text-right">
                      <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">Confidence</span>
                      <span className="text-xl font-black text-indigo-600">{result.confidence}%</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-3xl font-extrabold text-slate-800 leading-tight">
                      {result.recommendation}
                    </h3>
                  </div>
                  <div className="pt-8 border-t border-slate-50">
                    <p className="text-lg text-slate-600 leading-relaxed font-medium italic">
                      "{result.explanation}"
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-8 animate-in fade-in duration-500">
            <h2 className="text-3xl font-extrabold text-slate-800 tracking-tight">Your Past Decisions</h2>
            {history.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-[2.5rem] border border-slate-100">
                <p className="text-slate-400 font-medium">Your journey starts with the first decision.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {history.map(item => (
                  <div key={item.id} className="bg-white p-6 rounded-3xl border border-slate-50 shadow-sm space-y-4">
                    <div className="flex justify-between items-start">
                      <div className="space-y-1">
                        <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">{new Date(item.createdAt).toLocaleDateString()} &bull; {item.mode} Mode</span>
                        <h4 className="text-lg font-bold text-slate-800">{item.dilemma}</h4>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span className="text-[10px] font-black text-indigo-400 uppercase">Outcome</span>
                        <select 
                          value={item.outcome} 
                          onChange={(e) => updateOutcome(item.id, e.target.value as Decision['outcome'])}
                          className={`text-xs font-black px-3 py-1.5 rounded-xl border-none focus:ring-2 focus:ring-indigo-100 ${item.outcome === 'Followed' ? 'bg-emerald-50 text-emerald-600' : item.outcome === 'Ignored' ? 'bg-rose-50 text-rose-600' : 'bg-slate-100 text-slate-500'}`}
                        >
                          <option value="Pending">Pending</option>
                          <option value="Followed">Followed Recommendation</option>
                          <option value="Ignored">Made Own Choice</option>
                        </select>
                      </div>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-2xl">
                      <p className="text-sm font-bold text-slate-700">{item.recommendation}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="mt-20 text-center text-slate-300 font-medium text-sm">
        Helping you navigate life's path &bull; Decision Helper 2024
      </footer>
    </div>
  );
};

export default App;
