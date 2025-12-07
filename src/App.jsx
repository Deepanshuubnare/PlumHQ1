import React, { useState, useEffect, useCallback } from 'react';
import { 
  RefreshCw, 
  BookOpen, 
  Settings, 
  Sparkles, 
  ArrowLeft, 
  CheckCircle2, 
  AlertCircle,
  Moon,
  Sun
} from 'lucide-react';

/**
 * MOCK DATA
 */
const RAW_ARTICLES = [
  {
    id: 1,
    title: "Impact of Circadian Misalignment on Metabolic Markers",
    category: "Sleep Science",
    date: "2 hrs ago",
    content: "Recent longitudinal studies suggest that chronic disruption of circadian rhythms, specifically through social jetlag and shift work, correlates significantly with insulin resistance. The suprachiasmatic nucleus (SCN) regulation fails to synchronize peripheral clocks in the liver and pancreas, leading to postprandial hyperglycemic excursions. Researchers observed a 15% increase in HbA1c levels among subjects with irregular sleep-wake cycles over a 5-year period, independent of dietary intake."
  },
  {
    id: 2,
    title: "Phytochemicals in Brassicaceae: A Chemopreventive Analysis",
    category: "Nutrition",
    date: "5 hrs ago",
    content: "Cruciferous vegetables belonging to the Brassicaceae family contain high levels of glucosinolates. Upon enzymatic hydrolysis by myrosinase, these convert into indoles and isothiocyanates (ITCs). Specifically, Sulforaphane has been shown to induce Phase II detoxification enzymes via the Nrf2-ARE pathway. Clinical trials indicate that regular consumption modulates oxidative stress biomarkers, potentially offering cytoprotective effects against cellular mutations."
  },
  {
    id: 3,
    title: "High-Intensity Interval Training vs. Steady State in Cortisol Regulation",
    category: "Fitness",
    date: "1 day ago",
    content: "While High-Intensity Interval Training (HIIT) offers superior VO2 max improvements, concerns regarding hypothalamic-pituitary-adrenal (HPA) axis overactivation remain. Data indicates that excessive HIIT without adequate recovery leads to chronically elevated basal cortisol. Contrastingly, Low-Intensity Steady State (LISS) promotes parasympathetic dominance. A balanced protocol integrating 80% LISS and 20% HIIT appears optimal for long-term homeostatic regulation and injury prevention."
  },
  {
    id: 4,
    title: "Blue Light Phototoxicity and Retinal Ganglion Cell Viability",
    category: "Eye Health",
    date: "1 day ago",
    content: "Short-wavelength visible light (415–455 nm) poses a risk for photochemical damage to the retina. Prolonged exposure leads to the accumulation of lipofuscin in the retinal pigment epithelium (RPE). This oxidative stress triggers apoptosis in photoreceptors. With screen time averaging 7+ hours daily, ophthalmologists emphasize the necessity of blue-light filtering mechanisms and the 20-20-20 rule to mitigate digital eye strain and potential macular degeneration risks."
  }
];

/**
 * AI SERVICE LAYER (Gemini 2.5 Flash)
 */
const AIService = {
  mockSummarize: async (articleId) => {
    await new Promise(resolve => setTimeout(resolve, 1000));
    const mocks = {
      1: { tldr: "Irregular sleep patterns confuse your body's internal clock, potentially leading to blood sugar issues.", takeaways: ["Sleep timing matters as much as duration.", "Shift work increases insulin resistance.", "Consistent wake-up times help regulate metabolism."] },
      2: { tldr: "Vegetables like broccoli contain compounds that help your body fight off harmful toxins.", takeaways: ["Cruciferous veggies trigger detox enzymes.", "Sulforaphane is a key protective compound.", "Regular intake lowers oxidative stress."] },
      3: { tldr: "Too much intense cardio might stress your body out; mixing in slower exercise is better.", takeaways: ["HIIT spikes cortisol if done too often.", "Low-intensity cardio aids recovery.", "An 80/20 split of easy/hard cardio is ideal."] },
      4: { tldr: "Blue light from screens can damage eye cells over time. Taking breaks is crucial.", takeaways: ["Blue light causes oxidative stress in eyes.", "Lipofuscin buildup damages retinas.", "Follow the 20-20-20 rule to reduce strain."] }
    };
    return mocks[articleId] || { tldr: "Summary unavailable.", takeaways: [] };
  },

  mockRewrite: async (articleId) => {
    await new Promise(resolve => setTimeout(resolve, 1500));
    return "**Demo Mode:**\n\n* **Social Jetlag:** This is when you stay up late on weekends.\n* **Irregular Sleep:** When you don't have a regular bedtime.\n\n(Please add a valid API key to see real AI results!)";
  },

  generateWithGemini: async (prompt, apiKey) => {
    if (!apiKey) throw new Error("API Key is missing. Please check settings.");

    // Using Gemini 2.5 Flash
    const MODEL_NAME = "gemini-2.5-flash";
    const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent?key=${apiKey}`;

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        })
      });

      const data = await response.json();

      if (data.error) {
        console.error("Gemini API Error:", data.error);
        const status = data.error.code || data.error.status || "UNKNOWN";
        const msg = data.error.message || "An error occurred.";
        throw new Error(`[${status}] ${msg}`);
      }

      if (!data.candidates || data.candidates.length === 0) {
        throw new Error("AI returned no content.");
      }

      return data.candidates[0].content.parts[0].text;
    } catch (error) {
      console.error("Network Error:", error);
      throw error;
    }
  }
};

/**
 * COMPONENT: Skeleton Loader
 */
const Skeleton = ({ className }) => (
  <div className={`animate-pulse bg-gray-200 dark:bg-gray-700 rounded ${className}`} />
);

/**
 * COMPONENT: Article Card
 * Fix: Uses 'index' to stagger requests (0s, 3.5s, 7s...) to prevent Rate Limit errors.
 */
const ArticleCard = ({ article, onClick, apiKey, isMockMode, index }) => {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);

  useEffect(() => {
    let mounted = true;
    let timer;

    const fetchSummary = async () => {
      try {
        if (mounted) {
           setLoading(true);
           setErrorMsg(null);
        }
        
        let result;
        if (isMockMode) {
          result = await AIService.mockSummarize(article.id);
        } else {
          const prompt = `You are a medical journalist. Summarize the following text into a raw JSON object with exactly two keys: "tldr" (max 2 sentences) and "takeaways" (array of 3 short strings). Do not use Markdown formatting. Text: "${article.content}"`;
          
          const rawText = await AIService.generateWithGemini(prompt, apiKey);
          const cleanedText = rawText.replace(/```json|```/g, '').trim();
          try {
             result = JSON.parse(cleanedText);
          } catch(e) {
             throw new Error("AI returned invalid JSON.");
          }
        }

        if (mounted) {
          setSummary(result);
          setLoading(false);
        }
      } catch (err) {
        if (mounted) {
          setErrorMsg(err.message);
          setLoading(false);
        }
      }
    };

    // STAGGER LOGIC: Wait 3.5 seconds * index position
    const delay = index * 3500; 

    if (!summary && !errorMsg) {
      timer = setTimeout(() => {
        fetchSummary();
      }, delay);
    }

    return () => { 
      mounted = false; 
      clearTimeout(timer); 
    };
  }, [article.id, apiKey, isMockMode, index, article.content]); // Dependencies

  return (
    <div 
      onClick={() => onClick(article)}
      className="bg-white dark:bg-gray-800 p-5 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 mb-4 active:scale-[0.98] transition-all cursor-pointer hover:shadow-md group relative"
    >
      <div className="flex justify-between items-start mb-2">
        <span className="text-emerald-600 dark:text-emerald-400 text-xs font-bold uppercase tracking-wider bg-emerald-50 dark:bg-emerald-900/30 px-2 py-1 rounded">
          {article.category}
        </span>
        <span className="text-gray-400 dark:text-gray-500 text-xs">{article.date}</span>
      </div>
      
      <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 leading-tight mb-3">
        {article.title}
      </h3>

      {/* ERROR MESSAGE */}
      {errorMsg && (
        <div className="mb-3 bg-red-50 dark:bg-red-900/20 p-2 rounded border border-red-100 dark:border-red-800/50 flex items-start gap-2">
          <AlertCircle size={14} className="text-red-600 mt-0.5 shrink-0" />
          <p className="text-xs text-red-500 dark:text-red-300 font-mono leading-tight break-words">
            {errorMsg.includes('429') ? "Rate limited. Will retry shortly..." : errorMsg}
          </p>
        </div>
      )}

      {/* LOADING STATE */}
      {loading ? (
        <div className="space-y-2 animate-pulse mt-4">
          <div className="flex items-center gap-2 mb-2">
             <Sparkles size={12} className="text-emerald-500 animate-spin" />
             <span className="text-xs text-gray-400 font-medium">AI is reading... {index > 0 ? "(queued)" : ""}</span>
          </div>
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-full"></div>
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
        </div>
      ) : summary && (
        <div className="animate-in fade-in duration-500 mt-2">
          <p className="text-gray-600 dark:text-gray-300 text-sm mb-4 border-l-4 border-emerald-400 pl-3 italic">
            "{summary.tldr}"
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {summary.takeaways.map((point, idx) => (
              <div key={idx} className="bg-gray-50 dark:bg-gray-700/50 p-2 rounded text-xs text-gray-700 dark:text-gray-300 font-medium flex items-start gap-1">
                <CheckCircle2 size={12} className="text-emerald-500 mt-0.5 shrink-0" />
                {point}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * COMPONENT: Article Detail
 * Fixes: Helper function to render **bold** text correctly.
 */
const ArticleDetail = ({ article, onBack, apiKey, isMockMode }) => {
  const [simplified, setSimplified] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isSimplifiedView, setIsSimplifiedView] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  const handleSimplify = async () => {
    if (simplified) {
      setIsSimplifiedView(true);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      let result;
      if (isMockMode) {
        result = await AIService.mockRewrite(article.id);
      } else {
        const prompt = `Rewrite this health text for a 6th grader. Use a friendly tone, clear headers (using ##), and bullet points. Text: "${article.content}"`;
        result = await AIService.generateWithGemini(prompt, apiKey);
      }
      setSimplified(result);
      setIsSimplifiedView(true);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  /**
   * ROBUST TEXT RENDERER
   * Splits text by "**" markers to render bold elements.
   */
  const renderStyledText = (text, keyPrefix) => {
    const parts = text.split('**');
    return (
      <span key={keyPrefix}>
        {parts.map((part, i) => {
          if (i % 2 === 1) { // Odd indices are inside ** markers
            return <strong key={i} className="font-bold text-gray-900 dark:text-white">{part}</strong>;
          }
          return <span key={i}>{part}</span>;
        })}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-white dark:bg-gray-900 pb-20 transition-colors duration-300">
      <div className="sticky top-0 bg-white/95 dark:bg-gray-900/95 backdrop-blur border-b dark:border-gray-800 z-10 px-4 py-3 flex items-center gap-4">
        <button onClick={onBack} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors">
          <ArrowLeft size={24} className="text-gray-700 dark:text-gray-200" />
        </button>
        <span className="font-semibold text-gray-800 dark:text-gray-100">Article View</span>
      </div>

      <div className="p-5 max-w-2xl mx-auto">
        <span className="text-emerald-600 dark:text-emerald-400 font-bold tracking-wide text-sm">
          {article.category}
        </span>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mt-2 mb-6 leading-tight">
          {article.title}
        </h1>

        <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-lg mb-8 relative">
          <button 
            onClick={() => setIsSimplifiedView(false)}
            className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${!isSimplifiedView ? 'bg-white dark:bg-gray-700 shadow text-gray-800 dark:text-gray-100' : 'text-gray-500 dark:text-gray-400'}`}
          >
            Original
          </button>
          <button 
            onClick={handleSimplify}
            className={`flex-1 py-2 text-sm font-medium rounded-md transition-all flex items-center justify-center gap-2 ${isSimplifiedView ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300 shadow' : 'text-gray-500 dark:text-gray-400'}`}
          >
            {loading ? 'Rewriting...' : (
              <>
                <Sparkles size={14} /> Simplified
              </>
            )}
          </button>
        </div>

        {errorMsg && (
           <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg mb-6 border border-red-100 dark:border-red-800">
              <h4 className="text-red-700 dark:text-red-300 font-bold flex items-center gap-2 mb-1">
                <AlertCircle size={18} /> Optimization Failed
              </h4>
              <p className="text-sm text-red-600 dark:text-red-400 font-mono">{errorMsg}</p>
           </div>
        )}

        <div className="prose prose-lg dark:prose-invert text-gray-700 dark:text-gray-300 leading-relaxed">
          {loading ? (
             <div className="space-y-4">
               <Skeleton className="h-4 w-full" />
               <Skeleton className="h-4 w-full" />
               <Skeleton className="h-32 w-full rounded-xl mt-6" />
             </div>
          ) : isSimplifiedView && simplified ? (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 bg-emerald-50/50 dark:bg-emerald-900/20 p-6 rounded-2xl border border-emerald-100 dark:border-emerald-800/30">
               {simplified.split('\n').map((line, i) => {
                 const trimmed = line.trim();
                 
                 // Handle Headers
                 if (trimmed.startsWith('##')) return <h3 key={i} className="font-bold text-xl text-emerald-900 dark:text-emerald-300 mt-6 mb-3 border-b border-emerald-200 dark:border-emerald-800 pb-1">{trimmed.replace(/#/g, '').trim()}</h3>;
                 if (trimmed.startsWith('#')) return <h2 key={i} className="font-bold text-2xl text-emerald-900 dark:text-emerald-300 mt-6 mb-3">{trimmed.replace(/#/g, '').trim()}</h2>;
                 
                 // Handle Lists
                 if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
                    const content = trimmed.replace(/^[\*\-] /, '');
                    return <li key={i} className="ml-4 mb-2 text-gray-800 dark:text-gray-200 list-disc pl-1">{renderStyledText(content, i)}</li>;
                 }
                 if (trimmed === '') return <br key={i} />;
                 
                 // Standard Text
                 return <p key={i} className="mb-2 text-gray-800 dark:text-gray-200">{renderStyledText(line, i)}</p>;
               })}
            </div>
          ) : (
            <p className="text-lg">{article.content}</p>
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * MAIN APP
 */
export default function HealthNewsApp() {
  const [view, setView] = useState('feed'); 
  const [articles, setArticles] = useState([]);
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [loadingFeed, setLoadingFeed] = useState(true);
  
  const [showSettings, setShowSettings] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [isMockMode, setIsMockMode] = useState(true);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  const loadFeed = useCallback(async () => {
    setLoadingFeed(true);
    await new Promise(r => setTimeout(r, 1200));
    setArticles(RAW_ARTICLES);
    setLoadingFeed(false);
  }, []);

  useEffect(() => { loadFeed(); }, [loadFeed]);

  const handleSaveSettings = (key) => {
    setApiKey(key);
    setIsMockMode(!key); 
    setShowSettings(false);
    loadFeed();
  };

  if (view === 'detail' && selectedArticle) {
    return <ArticleDetail article={selectedArticle} onBack={() => {setSelectedArticle(null); setView('feed');}} apiKey={apiKey} isMockMode={isMockMode} />;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 font-sans text-gray-900 dark:text-white transition-colors duration-300">
      
      <header className="bg-white dark:bg-gray-800 border-b dark:border-gray-700 sticky top-0 z-20 px-4 py-3 shadow-sm transition-colors">
        <div className="max-w-2xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
            <BookOpen size={24} strokeWidth={2.5} />
            <h1 className="text-xl font-bold tracking-tight text-gray-900 dark:text-white">HealthCurator<span className="text-emerald-500">.ai</span></h1>
          </div>
          <button onClick={() => setShowSettings(true)} className="p-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors">
            <Settings size={20} />
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto p-4">
        <div className="flex justify-center mb-4">
           <button onClick={loadFeed} disabled={loadingFeed} className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-300 bg-white dark:bg-gray-800 px-4 py-2 rounded-full shadow-sm border dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all active:scale-95 disabled:opacity-50">
             <RefreshCw size={14} className={loadingFeed ? "animate-spin" : ""} />
             {loadingFeed ? "Curating Feed..." : "Refresh Feed"}
           </button>
        </div>

        {isMockMode && !loadingFeed && (
           <div className="bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-300 text-xs text-center p-2 rounded mb-4 border border-blue-100 dark:border-blue-800">
             Running in <strong>Demo Mode</strong>. Add API Key in settings to enable Live AI.
           </div>
        )}

        {loadingFeed && articles.length === 0 ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-white dark:bg-gray-800 p-5 rounded-xl border dark:border-gray-700 h-48"><Skeleton className="h-6 w-3/4 mb-4" /><Skeleton className="h-4 w-full mb-2" /><Skeleton className="h-4 w-full mb-2" /></div>
            ))}
          </div>
        ) : (
          <div className="animate-in slide-in-from-bottom-4 duration-700">
            {articles.map((article, index) => (
              <ArticleCard 
                key={article.id} 
                index={index}
                article={article} 
                onClick={(a) => {setSelectedArticle(a); setView('detail');}} 
                apiKey={apiKey} 
                isMockMode={isMockMode} 
              />
            ))}
          </div>
        )}
      </main>

      {showSettings && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-sm p-6 shadow-xl transition-colors">
            <h2 className="text-lg font-bold mb-4 dark:text-white">Settings</h2>
            
            <div className="mb-6 flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <div className="flex items-center gap-3">
                 {isDark ? <Moon size={18} className="text-indigo-400"/> : <Sun size={18} className="text-orange-400"/>}
                 <span className="text-sm font-medium dark:text-gray-200">Dark Mode</span>
              </div>
              <button onClick={() => setIsDark(!isDark)} className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${isDark ? 'bg-indigo-500' : 'bg-gray-300'}`}>
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${isDark ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Gemini API Key</label>
              <input 
                type="text" 
                placeholder="Paste key starting with AIza..."
                className="w-full border dark:border-gray-600 rounded-lg p-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none dark:bg-gray-900 dark:text-white font-mono"
                defaultValue={apiKey}
                id="apiKeyInput"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                Get a free key at <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="text-emerald-600 underline">aistudio.google.com</a>
              </p>
            </div>

            <div className="flex gap-3 justify-end mt-6">
              <button onClick={() => setShowSettings(false)} className="px-4 py-2 text-gray-600 dark:text-gray-300 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">Cancel</button>
              <button onClick={() => handleSaveSettings(document.getElementById('apiKeyInput').value)} className="px-4 py-2 bg-emerald-600 text-white text-sm font-medium rounded-lg hover:bg-emerald-700">Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}