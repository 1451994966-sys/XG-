
import React, { useState, useEffect, useRef } from 'react';
import { Send, Calculator, ShieldCheck, Zap, Brain, BarChart3, Rocket, Timer, Database, CheckCircle2, Search, Link2, Target, Globe, AlertCircle, ChevronRight, Info } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { ChatMessage } from './types';
import { getFootballAdvice, AnalysisMode } from './services/geminiService';

const App: React.FC = () => {
  const [analysisMode, setAnalysisMode] = useState<AnalysisMode>('fast');
  const [nextUpdateIn, setNextUpdateIn] = useState<number>(1800);
  
  const [messages, setMessages] = useState<ChatMessage[]>([
    { 
      role: 'assistant', 
      content: "ScoutMaster v6.9 **Turbo Gap Logic**：\n\n- **精算公式已锁定**：\n  - 📉 **真实赢面** = 目标队总xG / 双方总xG (取近 3 场)。\n  - 🏛️ **机构赢面** = (1 / WH 初赔) * 返还率。\n  - 🎯 **判定结论**：真实赢面 > 机构赢面 = 存在投资价值。\n\n- **数据源协议**：\n  - 优先通过搜索抓取 WhoScored (xG) 与 William Hill (初赔)。\n  - *若提示配额耗尽，请立即使用左侧看板手动输入数据计算。*" 
    }
  ]);
  
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  
  const [targetTeam, setTargetTeam] = useState<'home' | 'away'>('home');
  const [homeXG, setHomeXG] = useState<string>('');
  const [awayXG, setAwayXG] = useState<string>('');
  const [odds, setOdds] = useState<string>('');
  const [payout, setPayout] = useState<string>('90.00');

  const [hasQuotaError, setHasQuotaError] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);

  const loadingMessagesMap = {
    fast: ["⚡ 正在核对 William Hill 官方初赔...", "📊 WhoScored xG 提取中...", "🚀 正在计算核心赢面差值 Gap..."],
    deep: ["🏛️ 物理核对 WH 初盘索引...", "🧠 正在对齐 xG 与博弈水位...", "📝 正在生成深度精算报告..."],
    lottery: ["🔍 审计 Sporttery.cn...", "🛡️ 锁死变动记录第一行...", "🧠 检索同奖数据分布..."]
  };

  useEffect(() => {
    let interval: number;
    if (isLoading) {
      const currentLoadingMsgs = loadingMessagesMap[analysisMode];
      interval = window.setInterval(() => {
        setLoadingStep(prev => (prev + 1) % currentLoadingMsgs.length);
      }, analysisMode === 'fast' ? 600 : 2500);
    }
    return () => clearInterval(interval);
  }, [isLoading, analysisMode]);

  const realWinProb = calcRealProb();
  const bookieWinProb = calcBookieProb();
  const evGap = realWinProb - bookieWinProb;
  const isHighValue = evGap >= 10;

  function calcRealProb() {
    const h = parseFloat(homeXG) || 0;
    const a = parseFloat(awayXG) || 0;
    if (h + a === 0) return 0;
    return (targetTeam === 'home' ? h : a) / (h + a) * 100;
  }

  function calcBookieProb() {
    const o = parseFloat(odds) || 0;
    const p = parseFloat(payout) || 100;
    if (o <= 0) return 0;
    return (1 / o) * (p / 100) * 100;
  }

  useEffect(() => {
    const timer = setInterval(() => {
      setNextUpdateIn(prev => (prev <= 1 ? 1800 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading, analysisMode]);

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const userMessage = input.trim();
    if (!userMessage || isLoading) return;

    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage, mode: analysisMode }]);
    setIsLoading(true);
    setLoadingStep(0);

    const aiResponse = await getFootballAdvice(userMessage, analysisMode);
    
    // 识别配额错误状态，不仅依赖文本匹配，也引导 UI 反馈
    if (aiResponse.text.includes("配额已耗尽") || aiResponse.text.includes("Error 429")) {
      setHasQuotaError(true);
    } else {
      setHasQuotaError(false);
    }

    setMessages(prev => [...prev, { 
      role: 'assistant', 
      content: aiResponse.text,
      mode: analysisMode,
      sources: aiResponse.sources
    }]);
    setIsLoading(false);
  };

  const filteredMessages = messages.filter(msg => !msg.mode || msg.mode === analysisMode);

  return (
    <div className="min-h-screen flex flex-col bg-[#050505] text-zinc-100 font-sans selection:bg-emerald-500/30">
      <header className="sticky top-0 z-40 bg-black/60 backdrop-blur-2xl border-b border-zinc-800/40 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 bg-zinc-900 rounded-2xl flex items-center justify-center border border-zinc-700/50 shadow-2xl">
              <Database className="text-emerald-500 w-6 h-6" />
            </div>
            <div>
              <h1 className="heading-font font-black text-xl tracking-tight flex items-center gap-2">
                ScoutMaster <span className="text-emerald-500 italic">v6.9</span>
              </h1>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-zinc-500 uppercase tracking-[0.2em] font-bold">精算差值分析系统</span>
              </div>
            </div>
          </div>
          
          <div className="hidden sm:flex items-center gap-4">
            <div className={`flex items-center gap-2 px-4 py-2 rounded-xl border transition-all duration-500 ${hasQuotaError ? 'bg-amber-500/20 border-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.3)]' : isHighValue ? 'bg-emerald-500/20 border-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.3)]' : 'bg-zinc-900/80 border-zinc-800'}`}>
              <Info className={`w-3 h-3 ${isHighValue || hasQuotaError ? 'animate-pulse' : 'text-zinc-500'} ${hasQuotaError ? 'text-amber-400' : isHighValue ? 'text-emerald-400' : ''}`} />
              <span className={`text-[10px] font-black uppercase tracking-widest ${hasQuotaError ? 'text-amber-400' : isHighValue ? 'text-emerald-400' : 'text-zinc-500'}`}>
                {hasQuotaError ? '搜索配额已耗尽' : isHighValue ? '符合买入预警' : '精算引擎就绪'}
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          <div className={`glass-card rounded-[2rem] p-8 relative overflow-hidden transition-all duration-700 border-2 ${hasQuotaError ? 'border-amber-500/60 shadow-[0_0_50px_rgba(245,158,11,0.15)] scale-[1.01]' : isHighValue ? 'border-emerald-500/50 shadow-[0_0_40px_rgba(16,185,129,0.1)]' : 'border-zinc-800/30'}`}>
            <div className="absolute top-0 left-0 w-full h-1 bg-zinc-900/50">
              <div className={`h-full transition-all duration-1000 ${hasQuotaError ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${(nextUpdateIn / 1800) * 100}%` }}></div>
            </div>

            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-4">
                <div className={`p-3 rounded-2xl border transition-colors ${hasQuotaError ? 'bg-amber-500/10 border-amber-500/40' : 'bg-emerald-500/10 border-emerald-500/20'}`}>
                  <Calculator className={`w-6 h-6 ${hasQuotaError ? 'text-amber-500' : 'text-emerald-500'}`} />
                </div>
                <div>
                  <h2 className="text-2xl font-black heading-font tracking-tight text-white">赢面差值看板</h2>
                  <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold">{hasQuotaError ? 'System Degraded: Manual Mode' : 'Real Win vs Bookie Win'}</p>
                </div>
              </div>
              <div className="flex bg-zinc-900/80 p-1 rounded-2xl border border-zinc-800">
                <button onClick={() => setTargetTeam('home')} className={`px-6 py-2 rounded-xl text-xs font-black transition-all ${targetTeam === 'home' ? 'bg-emerald-600 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}>主队</button>
                <button onClick={() => setTargetTeam('away')} className={`px-6 py-2 rounded-xl text-xs font-black transition-all ${targetTeam === 'away' ? 'bg-emerald-600 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}>客队</button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
              <div className="space-y-4">
                <label className={`text-[11px] font-black uppercase tracking-widest flex items-center gap-2 ${hasQuotaError ? 'text-amber-400' : 'text-zinc-400'}`}>
                  <BarChart3 className={`w-4 h-4 ${hasQuotaError ? 'text-amber-500' : 'text-emerald-500'}`}/> WhoScored xG (近3场总和)
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <div className={`p-4 rounded-2xl border-2 transition-all ${hasQuotaError ? 'border-amber-500/40 ring-1 ring-amber-500/20' : ''} ${targetTeam === 'home' ? 'bg-emerald-500/5 border-emerald-500/40' : 'bg-black border-zinc-800'}`}>
                    <span className="text-[9px] text-zinc-500 uppercase block mb-1 font-black">主队总xG</span>
                    <input type="number" value={homeXG} onChange={e => setHomeXG(e.target.value)} className="w-full bg-transparent text-2xl font-black outline-none placeholder:text-zinc-800" placeholder="4.0"/>
                  </div>
                  <div className={`p-4 rounded-2xl border-2 transition-all ${hasQuotaError ? 'border-amber-500/40 ring-1 ring-amber-500/20' : ''} ${targetTeam === 'away' ? 'bg-emerald-500/5 border-emerald-500/40' : 'bg-black border-zinc-800'}`}>
                    <span className="text-[9px] text-zinc-500 uppercase block mb-1 font-black">客队总xG</span>
                    <input type="number" value={awayXG} onChange={e => setAwayXG(e.target.value)} className="w-full bg-transparent text-2xl font-black outline-none placeholder:text-zinc-800" placeholder="1.2"/>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <label className={`text-[11px] font-black uppercase tracking-widest flex items-center gap-2 ${hasQuotaError ? 'text-amber-400' : 'text-zinc-400'}`}>
                  <Database className={`w-4 h-4 ${hasQuotaError ? 'text-amber-500' : 'text-emerald-500'}`}/> WH 官方初盘精算
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <div className={`p-4 bg-black border-2 border-zinc-800 rounded-2xl focus-within:border-emerald-500/50 ${hasQuotaError ? 'border-amber-500/40 ring-1 ring-amber-500/20' : ''}`}>
                    <span className="text-[9px] text-zinc-500 uppercase block mb-1 font-black">WH 初始欧赔</span>
                    <input type="number" value={odds} onChange={e => setOdds(e.target.value)} className="w-full bg-transparent text-2xl font-black outline-none placeholder:text-zinc-800" placeholder="1.50"/>
                  </div>
                  <div className={`p-4 bg-black border-2 border-zinc-800 rounded-2xl focus-within:border-emerald-500/50 ${hasQuotaError ? 'border-amber-500/40 ring-1 ring-amber-500/20' : ''}`}>
                    <span className="text-[9px] text-zinc-500 uppercase block mb-1 font-black">返还率 %</span>
                    <input type="number" value={payout} onChange={e => setPayout(e.target.value)} className="w-full bg-transparent text-2xl font-black outline-none placeholder:text-zinc-800" placeholder="90"/>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-8 border-t border-zinc-800/50 grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
              <div className="p-6 rounded-[1.5rem] bg-zinc-900/40 border border-zinc-800">
                <p className="text-[10px] text-zinc-500 font-black uppercase mb-3">真实赢面 (xG占比)</p>
                <div className="text-4xl font-black text-emerald-500">{realWinProb.toFixed(1)}%</div>
              </div>
              <div className="p-6 rounded-[1.5rem] bg-zinc-900/40 border border-zinc-800">
                <p className="text-[10px] text-zinc-500 font-black uppercase mb-3">机构赢面 (WH初赔)</p>
                <div className="text-4xl font-black text-zinc-400">{bookieWinProb.toFixed(1)}%</div>
              </div>
              <div className={`p-6 rounded-[1.5rem] border-2 flex flex-col items-center justify-center transition-all ${evGap > 0 ? 'bg-emerald-500/10 border-emerald-500/50 shadow-2xl' : 'bg-zinc-900/50 border-zinc-800 opacity-40'}`}>
                <p className="text-[10px] text-zinc-500 font-black uppercase mb-3 font-mono">最终差值 (GAP)</p>
                <div className={`text-4xl font-black tracking-tighter ${evGap > 0 ? 'text-emerald-500' : 'text-zinc-600'}`}>
                  {evGap > 0 ? `+${evGap.toFixed(1)}%` : `${evGap.toFixed(1)}%`}
                </div>
              </div>
            </div>

            {hasQuotaError && (
              <div className="mt-8 p-5 rounded-2xl bg-amber-500 text-black flex items-center justify-between shadow-lg animate-in slide-in-from-top-4 duration-500">
                <div className="flex items-center gap-4">
                  <AlertCircle className="w-6 h-6 flex-shrink-0" />
                  <div>
                    <h4 className="text-sm font-black uppercase leading-tight">AI 搜索功能由于 API 配额已离线</h4>
                    <p className="text-[10px] font-bold opacity-80 uppercase">公式已为您激活：请填入上方数据获取精算差值</p>
                  </div>
                </div>
              </div>
            )}

            {isHighValue && !hasQuotaError && (
              <div className="mt-8 p-6 rounded-[1.5rem] bg-emerald-500 text-black flex items-center justify-between animate-in zoom-in-95 duration-500 shadow-[0_0_50px_rgba(16,185,129,0.4)]">
                <div className="flex items-center gap-4">
                  <Rocket className="w-8 h-8 animate-bounce" />
                  <div>
                    <h4 className="text-base font-black uppercase tracking-tighter">发现投资价值：差值 {evGap.toFixed(1)}%</h4>
                    <p className="text-[11px] font-bold opacity-80 uppercase">真实赢面显著大于机构赢面，建议进行深度审计</p>
                  </div>
                </div>
                <button 
                  onClick={() => setAnalysisMode('deep')}
                  className="flex items-center gap-2 bg-black text-white px-6 py-3 rounded-xl font-black text-[11px] uppercase tracking-widest hover:scale-105 transition-transform"
                >
                  深度推演模式 <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className={`p-6 rounded-[1.5rem] border-2 transition-all cursor-pointer ${analysisMode === 'fast' ? 'bg-emerald-500/10 border-emerald-500/50 shadow-xl' : 'bg-zinc-900/30 border-zinc-800 opacity-50'}`} onClick={() => setAnalysisMode('fast')}>
              <div className="flex items-center gap-3 mb-3">
                <Zap className={`w-5 h-5 ${analysisMode === 'fast' ? 'text-emerald-500' : 'text-zinc-500'}`} />
                <h3 className="font-black text-sm uppercase">极速精算</h3>
              </div>
              <p className="text-[11px] text-zinc-500 italic leading-relaxed">秒级核对 WhoScored xG 与 WH 官网初赔差值。</p>
            </div>
            
            <div className={`p-6 rounded-[1.5rem] border-2 transition-all cursor-pointer ${analysisMode === 'deep' ? 'bg-blue-500/10 border-blue-500/50 shadow-xl' : 'bg-zinc-900/30 border-zinc-800 opacity-50'}`} onClick={() => setAnalysisMode('deep')}>
              <div className="flex items-center gap-3 mb-3">
                <Brain className={`w-5 h-5 ${analysisMode === 'deep' ? 'text-blue-500' : 'text-zinc-500'}`} />
                <h3 className="font-black text-sm uppercase">深度推演</h3>
              </div>
              <p className="text-[11px] text-zinc-500 italic leading-relaxed">以精算模型为核心，对齐 WH 官方初盘博弈逻辑。</p>
            </div>

            <div className={`p-6 rounded-[1.5rem] border-2 transition-all cursor-pointer ${analysisMode === 'lottery' ? 'bg-amber-500/10 border-amber-500/50 shadow-xl' : 'bg-zinc-900/30 border-zinc-800 opacity-50'}`} onClick={() => setAnalysisMode('lottery')}>
              <div className="flex items-center gap-3 mb-3">
                <ShieldCheck className={`w-5 h-5 ${analysisMode === 'lottery' ? 'text-amber-500' : 'text-zinc-500'}`} />
                <h3 className="font-black text-sm uppercase">竞彩审计</h3>
              </div>
              <p className="text-[11px] text-zinc-500 italic leading-relaxed">Sporttery 官网审计：锁死变动记录第一行数据。</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col h-[calc(100vh-160px)] sticky top-28">
          <div className={`glass-card flex-1 rounded-[2.5rem] flex flex-col overflow-hidden border-zinc-800/40 shadow-4xl transition-all duration-700 ${analysisMode === 'lottery' ? 'border-amber-500/30' : analysisMode === 'deep' ? 'border-blue-500/30' : 'border-emerald-500/30'}`}>
            <div className="p-6 border-b border-zinc-800/60 bg-zinc-900/30 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center transition-all duration-500 ${analysisMode === 'lottery' ? 'bg-amber-500' : analysisMode === 'deep' ? 'bg-blue-600' : 'bg-emerald-600'}`}>
                  {analysisMode === 'lottery' ? <Search className="w-5 h-5 text-black" /> : analysisMode === 'deep' ? <Brain className="w-5 h-5 text-white" /> : <Zap className="w-5 h-5 text-white" />}
                </div>
                <div>
                  <h3 className="font-black text-[11px] uppercase tracking-[0.2em] text-zinc-100">
                    {analysisMode === 'lottery' ? 'SPORTTERY AUDIT' : analysisMode === 'deep' ? 'DEEP AUDIT MODEL' : 'TURBO FORMULA SYNC'}
                  </h3>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${hasQuotaError ? 'bg-amber-500' : 'bg-emerald-500'}`}></span>
                    <p className="text-[9px] text-zinc-500 font-black uppercase tracking-widest">{hasQuotaError ? 'Status: Quota Limit' : 'Formula: xG Gap Orientation'}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar bg-zinc-950/40">
              {filteredMessages.map((msg, idx) => (
                <div key={idx} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} animate-in fade-in slide-in-from-bottom-4 duration-500`}>
                  <div className={`max-w-[95%] p-5 rounded-[1.5rem] text-[13px] font-medium leading-relaxed transition-all shadow-xl ${
                    msg.role === 'user' 
                      ? 'bg-zinc-800 text-white rounded-tr-none border border-zinc-700' 
                      : 'bg-zinc-900 border-l-4 border-l-emerald-500 text-zinc-100'
                  } ${msg.mode === 'lottery' ? 'border-l-amber-500' : msg.mode === 'deep' ? 'border-l-blue-500' : ''} ${msg.content.includes("配额已耗尽") || msg.content.includes("Error 429") ? 'border-l-amber-500 bg-amber-500/5' : ''}`}>
                    {msg.role === 'assistant' ? (
                      <div className="prose prose-invert prose-sm max-w-none prose-strong:text-emerald-500 prose-strong:font-black prose-table:my-4 prose-td:py-2">
                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                      </div>
                    ) : msg.content}
                  </div>
                </div>
              ))}
              
              {isLoading && (
                <div className="flex flex-col items-center justify-center h-56 space-y-6">
                  <div className="relative">
                    <div className={`w-16 h-16 border-4 rounded-[1.25rem] ${analysisMode === 'lottery' ? 'border-amber-500/10' : analysisMode === 'deep' ? 'border-blue-500/10' : 'border-emerald-500/10'}`}></div>
                    <div className={`absolute top-0 left-0 w-16 h-16 border-4 border-t-transparent rounded-[1.25rem] animate-spin ${analysisMode === 'lottery' ? 'border-amber-500' : analysisMode === 'deep' ? 'border-blue-500' : 'border-emerald-500'}`}></div>
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                      <Rocket className={`w-5 h-5 animate-pulse ${analysisMode === 'lottery' ? 'text-amber-500' : analysisMode === 'deep' ? 'text-blue-500' : 'text-emerald-500'}`} />
                    </div>
                  </div>
                  <div className="text-center px-8">
                    <p className={`text-[11px] font-black uppercase tracking-[0.2em] animate-pulse mb-2 ${analysisMode === 'lottery' ? 'text-amber-500' : analysisMode === 'deep' ? 'text-blue-500' : 'text-emerald-500'}`}>
                      {loadingMessagesMap[analysisMode][loadingStep]}
                    </p>
                    <p className="text-[9px] text-zinc-600 font-mono italic uppercase tracking-widest">Auditing Data Precision...</p>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <form onSubmit={handleSendMessage} className="p-6 bg-zinc-900/60 border-t border-zinc-800/50 backdrop-blur-3xl">
              <div className="relative">
                <input 
                  type="text" 
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={analysisMode === 'lottery' ? "对阵+时间 (Sporttery)" : "输入对阵 (核心公式精算模式)..."}
                  className={`w-full bg-black border-2 border-zinc-800/80 rounded-[1.5rem] px-6 py-5 pr-14 text-sm font-bold focus:outline-none transition-all placeholder:text-zinc-700 ${analysisMode === 'lottery' ? 'focus:border-amber-500/40' : analysisMode === 'deep' ? 'focus:border-blue-500/40' : 'focus:border-emerald-500/40'}`}
                />
                <button 
                  type="submit"
                  disabled={isLoading}
                  className={`absolute right-3 top-1/2 -translate-y-1/2 w-12 h-12 rounded-2xl flex items-center justify-center text-black transition-all shadow-2xl ${analysisMode === 'lottery' ? 'bg-amber-500' : analysisMode === 'deep' ? 'bg-blue-600' : 'bg-emerald-600'}`}
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </form>
          </div>
        </div>
      </main>

      <footer className="py-12 text-center border-t border-zinc-900/40 bg-[#030303] mt-16">
        <div className="flex items-center justify-center gap-6 mb-4 opacity-30 grayscale pointer-events-none">
          <span className="text-[10px] font-black uppercase tracking-widest italic font-mono underline decoration-emerald-500/50">WhoScored xG Analysis Engine</span>
          <span className="text-[10px] font-black uppercase tracking-widest italic font-mono underline decoration-emerald-500/50">WH Official Alignment v6.9</span>
        </div>
        <p className="text-zinc-800 text-[10px] uppercase tracking-[0.5em] font-black italic">ScoutMaster - Formula-Driven Precision Model</p>
      </footer>
    </div>
  );
};

export default App;
