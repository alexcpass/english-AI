
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Settings as SettingsIcon, 
  Mic, 
  MicOff, 
  Send, 
  Download, 
  Plus, 
  Layers, 
  Globe, 
  Sparkles,
  History,
  Info,
  ChevronRight,
  FileText,
  Loader2,
  MessageSquare,
  Upload
} from 'lucide-react';
import { GeminiService } from './services/gemini';
import { SpeechService } from './services/speech';
import { LanguageLevel, Accent, ConversationTopic, ChatMessage, SessionConfig } from './types';
import { TOPIC_ICONS, LEVEL_DESCRIPTION } from './constants';

const gemini = new GeminiService();
const speech = new SpeechService();

const App: React.FC = () => {
  // Session State
  const [config, setConfig] = useState<SessionConfig>({
    level: LanguageLevel.INTERMEDIATE,
    accent: Accent.AMERICAN,
    topic: ConversationTopic.CASUAL
  });

  // Chat State
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isHandsFree, setIsHandsFree] = useState(false);
  const [currentTranscript, setCurrentTranscript] = useState('');
  
  // UI State
  const [showSummary, setShowSummary] = useState(false);
  const [summaryContent, setSummaryContent] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  
  const chatEndRef = useRef<HTMLDivElement>(null);
  // Fixed error: Cannot find namespace 'NodeJS'. Using ReturnType<typeof setTimeout> for environment-agnostic typing.
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, currentTranscript]);

  const addMessage = (role: 'user' | 'model', text: string) => {
    setMessages(prev => [...prev, {
      id: Math.random().toString(36).substr(2, 9),
      role,
      text,
      timestamp: new Date()
    }]);
  };

  const handleGeminiResponse = async (userText: string) => {
    setIsProcessing(true);
    try {
      const response = await gemini.generateResponse(userText, messages, config);
      addMessage('model', response);
      speech.speak(response, config.accent, () => {
        if (isHandsFree) {
          startListeningLoop();
        }
      });
    } catch (error) {
      console.error("Gemini Error:", error);
      addMessage('model', "Sorry, I had trouble processing that. Can we try again?");
    } finally {
      setIsProcessing(false);
    }
  };

  const processUserSpeech = (text: string) => {
    if (!text.trim()) return;
    addMessage('user', text);
    setCurrentTranscript('');
    handleGeminiResponse(text);
  };

  const startListeningLoop = useCallback(() => {
    speech.startListening(
      (text, isFinal) => {
        setCurrentTranscript(text);
        if (isFinal) {
          if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
          silenceTimerRef.current = setTimeout(() => {
            processUserSpeech(text);
          }, 1500);
        }
      },
      () => {
        // Recognition ended
      }
    );
  }, [isHandsFree, config.accent]);

  const toggleHandsFree = () => {
    if (isHandsFree) {
      setIsHandsFree(false);
      speech.stopListening();
    } else {
      setIsHandsFree(true);
      startListeningLoop();
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setConfig(prev => ({ ...prev, contextFileText: text }));
      alert(`Context loaded from ${file.name}. The tutor will now use this for the lesson.`);
    };
    reader.readAsText(file);
  };

  const downloadSummary = async () => {
    setIsProcessing(true);
    const summary = await gemini.generateLessonSummary(messages);
    setSummaryContent(summary);
    setShowSummary(true);
    setIsProcessing(false);

    // Trigger download
    const blob = new Blob([summary], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lesson_summary_${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="flex h-screen bg-[#020617] text-slate-200 overflow-hidden font-sans">
      {/* Sidebar - Controls & Config */}
      <aside className={`${sidebarOpen ? 'w-80' : 'w-0'} transition-all duration-300 glass border-r border-slate-800 flex flex-col`}>
        <div className="p-6 flex-1 overflow-y-auto space-y-8">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 bg-cyan-500 rounded-2xl flex items-center justify-center shadow-lg cyan-glow">
              <Sparkles className="text-white" size={24} />
            </div>
            <h1 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-white to-cyan-400 bg-clip-text text-transparent">
              Tutor AI
            </h1>
          </div>

          {/* Level Selection */}
          <section>
            <div className="flex items-center gap-2 mb-4 text-slate-400 font-semibold text-xs uppercase tracking-wider">
              <Layers size={14} /> <span>Language Level</span>
            </div>
            <div className="grid grid-cols-1 gap-2">
              {Object.values(LanguageLevel).map(level => (
                <button
                  key={level}
                  onClick={() => setConfig(p => ({ ...p, level }))}
                  className={`px-4 py-3 rounded-xl text-left transition-all ${
                    config.level === level 
                    ? 'bg-cyan-500/20 border border-cyan-500/50 text-cyan-400' 
                    : 'bg-slate-900/50 border border-transparent hover:border-slate-700'
                  }`}
                >
                  <div className="font-semibold">{level}</div>
                  <div className="text-[10px] opacity-70 mt-1">{LEVEL_DESCRIPTION[level]}</div>
                </button>
              ))}
            </div>
          </section>

          {/* Accent Selection */}
          <section>
            <div className="flex items-center gap-2 mb-4 text-slate-400 font-semibold text-xs uppercase tracking-wider">
              <Globe size={14} /> <span>Voice Variant</span>
            </div>
            <div className="flex bg-slate-900/50 p-1 rounded-xl border border-slate-800">
              {Object.values(Accent).map(accent => (
                <button
                  key={accent}
                  onClick={() => setConfig(p => ({ ...p, accent }))}
                  className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                    config.accent === accent 
                    ? 'bg-cyan-500 text-white shadow-lg' 
                    : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {accent.split(' ')[0]}
                </button>
              ))}
            </div>
          </section>

          {/* Topic Selection */}
          <section>
            <div className="flex items-center gap-2 mb-4 text-slate-400 font-semibold text-xs uppercase tracking-wider">
              <MessageSquare size={14} /> <span>Scenario</span>
            </div>
            <div className="space-y-2">
              {Object.values(ConversationTopic).map(topic => (
                <button
                  key={topic}
                  onClick={() => setConfig(p => ({ ...p, topic }))}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                    config.topic === topic 
                    ? 'bg-cyan-500/10 border border-cyan-500/30 text-cyan-400' 
                    : 'bg-slate-900/50 border border-transparent hover:bg-slate-800/50'
                  }`}
                >
                  {TOPIC_ICONS[topic]}
                  <span className="font-medium">{topic}</span>
                </button>
              ))}
            </div>
          </section>

          {/* Context Upload */}
          <section>
            <div className="flex items-center gap-2 mb-4 text-slate-400 font-semibold text-xs uppercase tracking-wider">
              <FileText size={14} /> <span>Custom Context</span>
            </div>
            <label className="block w-full cursor-pointer group">
              <div className="bg-slate-900/50 border-2 border-dashed border-slate-800 rounded-xl p-6 transition-all group-hover:border-cyan-500/30 group-hover:bg-cyan-500/5 flex flex-col items-center justify-center gap-2">
                <Upload size={24} className="text-slate-500 group-hover:text-cyan-400 transition-colors" />
                <span className="text-xs text-slate-500 group-hover:text-slate-300 font-medium">Upload PDF / TXT</span>
              </div>
              <input type="file" className="hidden" accept=".txt,.pdf" onChange={handleFileUpload} />
            </label>
            {config.contextFileText && (
              <div className="mt-2 text-[10px] text-cyan-400 flex items-center gap-1">
                <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse"></div>
                Custom context active
              </div>
            )}
          </section>
        </div>

        <div className="p-6 border-t border-slate-800">
          <button 
            onClick={downloadSummary}
            className="w-full bg-white text-slate-950 font-bold py-3 rounded-xl flex items-center justify-center gap-2 hover:bg-cyan-400 transition-colors shadow-xl"
          >
            <Download size={18} />
            Download Summary
          </button>
        </div>
      </aside>

      {/* Main Content - Conversation Area */}
      <main className="flex-1 flex flex-col relative">
        {/* Toggle Sidebar Button */}
        <button 
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="absolute left-4 top-4 z-20 w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
        >
          <ChevronRight size={18} className={sidebarOpen ? 'rotate-180 transition-transform' : 'transition-transform'} />
        </button>

        {/* Header Overlay */}
        <header className="px-8 py-6 glass sticky top-0 z-10 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="px-3 py-1 bg-cyan-500/10 border border-cyan-500/30 rounded-full text-cyan-400 text-xs font-bold uppercase tracking-widest">
              Live Session
            </div>
            <div className="text-sm font-medium text-slate-400">
              {config.topic} • {config.level}
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border ${isHandsFree ? 'border-cyan-500/50 bg-cyan-500/10 text-cyan-400' : 'border-slate-800 text-slate-500'}`}>
              <div className={`w-2 h-2 rounded-full ${isHandsFree ? 'bg-cyan-400 animate-ping' : 'bg-slate-700'}`}></div>
              <span className="text-xs font-bold uppercase tracking-wider">Hands-Free</span>
            </div>
          </div>
        </header>

        {/* Chat Feed */}
        <div className="flex-1 overflow-y-auto px-8 py-12 space-y-8">
          {messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-6">
              <div className="w-24 h-24 bg-slate-900 rounded-full flex items-center justify-center border border-slate-800 shadow-2xl">
                <Sparkles className="text-cyan-400" size={48} />
              </div>
              <div>
                <h2 className="text-2xl font-bold mb-2">Ready to practice?</h2>
                <p className="text-slate-400 text-sm">
                  Switch on Hands-Free mode or start typing to begin your immersive English lesson.
                </p>
              </div>
              <button 
                onClick={toggleHandsFree}
                className="bg-cyan-500 text-white px-8 py-4 rounded-2xl font-bold shadow-lg shadow-cyan-500/20 hover:scale-105 transition-all flex items-center gap-3"
              >
                <Mic size={20} /> Start Talking
              </button>
            </div>
          )}

          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] p-5 rounded-3xl ${
                msg.role === 'user' 
                ? 'bg-cyan-500 text-white rounded-br-none shadow-lg' 
                : 'bg-slate-900 border border-slate-800 rounded-bl-none shadow-xl'
              }`}>
                <p className="text-sm md:text-base leading-relaxed">{msg.text}</p>
                <div className={`mt-2 text-[10px] ${msg.role === 'user' ? 'text-cyan-100' : 'text-slate-500'}`}>
                  {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          ))}

          {currentTranscript && (
            <div className="flex justify-end opacity-70 italic">
              <div className="max-w-[70%] p-4 bg-slate-800 rounded-3xl rounded-br-none text-sm text-slate-300 flex items-center gap-3">
                <Mic size={14} className="animate-pulse text-cyan-400" />
                {currentTranscript}...
              </div>
            </div>
          )}

          {isProcessing && (
            <div className="flex justify-start">
              <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl rounded-bl-none shadow-xl flex items-center gap-3">
                <div className="flex gap-1">
                  <div className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                  <div className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
                <span className="text-xs text-slate-500 font-medium">Tutor is thinking</span>
              </div>
            </div>
          )}
          
          <div ref={chatEndRef} />
        </div>

        {/* Input Bar */}
        <div className="p-8 glass-dark border-t border-slate-800/50 backdrop-blur-xl">
          <div className="max-w-4xl mx-auto flex gap-4 items-center">
            <button 
              onClick={toggleHandsFree}
              className={`p-4 rounded-2xl flex items-center justify-center transition-all ${
                isHandsFree 
                ? 'bg-red-500 text-white shadow-lg shadow-red-500/20' 
                : 'bg-slate-900 text-slate-400 hover:text-cyan-400 border border-slate-800 hover:border-cyan-500/30'
              }`}
              title={isHandsFree ? "Stop Hands-Free" : "Start Hands-Free"}
            >
              {isHandsFree ? <MicOff size={24} /> : <Mic size={24} />}
            </button>
            
            <div className="flex-1 relative">
              <input 
                type="text" 
                placeholder={isHandsFree ? "Listening continuously..." : "Type your message here..."}
                disabled={isHandsFree || isProcessing}
                className="w-full bg-slate-950/50 border border-slate-800 rounded-2xl py-4 px-6 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all text-slate-200 placeholder-slate-600 disabled:opacity-50"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && e.currentTarget.value.trim()) {
                    const val = e.currentTarget.value;
                    e.currentTarget.value = '';
                    processUserSpeech(val);
                  }
                }}
              />
              <button className="absolute right-3 top-3 p-2 text-cyan-500 hover:text-cyan-400 transition-colors">
                <Send size={20} />
              </button>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-center gap-8 text-[10px] text-slate-500 font-bold uppercase tracking-widest">
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div>
              <span>STT Engine Ready</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
              <span>Gemini Flash 3.0</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-purple-500"></div>
              <span>Neural Voice Active</span>
            </div>
          </div>
        </div>

        {/* Lesson Summary Modal */}
        {showSummary && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
            <div className="bg-slate-900 border border-slate-800 w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
              <div className="p-8 border-b border-slate-800 flex justify-between items-center bg-slate-950/50">
                <div>
                  <h3 className="text-xl font-bold text-white">Lesson Summary</h3>
                  <p className="text-sm text-slate-500">Practice session review & key insights</p>
                </div>
                <button 
                  onClick={() => setShowSummary(false)}
                  className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-400 hover:text-white"
                >
                  <Plus className="rotate-45" size={24} />
                </button>
              </div>
              <div className="p-8 max-h-[60vh] overflow-y-auto whitespace-pre-wrap text-slate-300 leading-relaxed font-mono text-sm">
                {summaryContent || <div className="flex items-center gap-2"><Loader2 className="animate-spin" /> Generating analysis...</div>}
              </div>
              <div className="p-8 border-t border-slate-800 bg-slate-950/50 flex justify-end gap-4">
                 <button 
                  onClick={() => setShowSummary(false)}
                  className="px-6 py-2 rounded-xl text-slate-400 font-bold hover:text-white transition-colors"
                >
                  Close
                </button>
                <button 
                  onClick={downloadSummary}
                  className="bg-cyan-500 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-cyan-400 transition-all"
                >
                  <Download size={18} /> Download
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
