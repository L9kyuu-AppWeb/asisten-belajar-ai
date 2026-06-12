/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  GraduationCap, BookOpen, User, Sparkles, Send, RotateCcw, 
  FileText, ClipboardList, Check, Copy, Plus, Trash2, HelpCircle, 
  Menu, ChevronRight, Info, Settings, Book, Lightbulb, ClipboardCheck, 
  Save, X, Star, Flame, Award, LightbulbIcon, Sparkle, AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ChatMessage, StudyConfig, StudyNote, QuizItem, TutorPersona } from './types';
import MarkdownRenderer from './components/MarkdownRenderer';
import QuizSection from './components/QuizSection';

// Initial Greetings based on Config
const getInitialGreeting = (config: StudyConfig): string => {
  const { persona, gradeLevel, subject } = config;
  const targetText = `tingkat ${gradeLevel} untuk pelajaran ${subject}`;
  
  if (persona === 'friendly') {
    return `Halo! Selamat berjumpaa di kelas bersama **Guru Rara** 🌸\n\nDi sini kita akan belajar santai, bertahap, dan Guru akan bantu jelaskan materi tersulit sekalipun sampai kamu benar-benar paham materi *${targetText}*.\n\nKira-kira topik menarik apa yang ingin kamu ulas hari ini? Jangan sungkan bertanya ya! 😊`;
  } else if (persona === 'academic') {
    return `Selamat datang di Sesi Pembelajaran Akademis komprehensif bersama **Profesor Hardi**.\n\nKita akan mengaji konsep-konsep fundamental secara ilmiah, analitis, dan sistematis untuk tingkat *${gradeLevel}* dengan spesifikasi subjek *${subject}*.\n\nHarap ajukan rumusan masalah atau bab telaah yang ingin Anda analisis hari ini.`;
  } else {
    return `Woyy, halo! **Kak Jody** di sini! 😎\n\nSiap nemenin kamu ngebahas materi-materi berat di kelas *${gradeLevel}* (${subject}) biar jadi enteng kayak kerupuk! Nggak usah tegang atau kaku sama asisten belajarmu ini. \n\nTanyain apa aja yang pengen kamu bongkar hari ini, kuy!`;
  }
};

const SUBJECT_SUGGESTIONS: Record<string, string[]> = {
  'Sains & Matematika': ['Persamaan Kuadrat', 'Hukum Newton II', 'Siklus Fotosintesis', 'Teori Relativitas Khusus'],
  'Sejarah & IPS': ['Latar Belakang Perang Dunia I', 'Runtuhnya Kerajaan Majapahit', 'Konsep Permintaan & Penawaran', 'Penyebab Revolusi Prancis'],
  'Bahasa & Sastra': ['Gaya Bahasa / Majas Sindiran', 'Cara Membuat Sinopsis Novel', 'Struktur Teks Prosedur', 'Perbedaan Kalimat Aktif & Pasif'],
  'Pemrograman & IT': ['Cara Kerja API & JSON', 'Algoritma Binary Search', 'Konsep OOP (Encapsulation)', 'Dasar Query SQL SELECT'],
  'Umum': ['Tips Manajemen Waktu Belajar', 'Cara Menghilangkan Rasa Malas', 'Teknik Membaca Cepat (Skimming)', 'Cara Membuat Peta Konsep']
};

export default function App() {
  // State definitions
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [config, setConfig] = useState<StudyConfig>({
    gradeLevel: 'SMA',
    subject: 'Umum',
    persona: 'friendly'
  });
  
  const [savedNotes, setSavedNotes] = useState<StudyNote[]>([]);
  const [activeTab, setActiveTab] = useState<'notes' | 'history'>('notes');
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [noteToSave, setNoteToSave] = useState<{ title: string; content: string }>({ title: '', content: '' });
  
  // Quiz variables
  const [quizTopic, setQuizTopic] = useState('');
  const [currentQuiz, setCurrentQuiz] = useState<QuizItem[] | null>(null);
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [quizScoreHistory, setQuizScoreHistory] = useState<{ topic: string; score: number; total: number; date: string }[]>([]);

  // UI state
  const [isLeftSidebarOpen, setIsLeftSidebarOpen] = useState(false);
  const [isRightSidebarOpen, setIsRightSidebarOpen] = useState(false);
  const [isLoadingChat, setIsLoadingChat] = useState(false);
  const [hasNewNoteSaved, setHasNewNoteSaved] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);

  // Initialize App State from LocalStorage
  useEffect(() => {
    const localConfig = localStorage.getItem('tanyaguru_config');
    if (localConfig) {
      try {
        setConfig(JSON.parse(localConfig));
      } catch (e) {
        console.error(e);
      }
    }

    const localNotes = localStorage.getItem('tanyaguru_notes');
    if (localNotes) {
      try {
        setSavedNotes(JSON.parse(localNotes));
      } catch (e) {
        console.error(e);
      }
    }

    const localQuizHistory = localStorage.getItem('tanyaguru_quiz_history');
    if (localQuizHistory) {
      try {
        setQuizScoreHistory(JSON.parse(localQuizHistory));
      } catch (e) {
        console.error(e);
      }
    }

    const localMessages = localStorage.getItem('tanyaguru_messages');
    if (localMessages) {
      try {
        const parsed = JSON.parse(localMessages);
        if (parsed.length > 0) {
          setMessages(parsed);
          return;
        }
      } catch (e) {
        console.error(e);
      }
    }

    // Set fallback initial greeting
    const initialGreeting: ChatMessage = {
      id: 'greeting-init',
      role: 'model',
      content: getInitialGreeting({
        gradeLevel: 'SMA',
        subject: 'Umum',
        persona: 'friendly'
      }),
      timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    };
    setMessages([initialGreeting]);
  }, []);

  // Sync to LocalStorage
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem('tanyaguru_messages', JSON.stringify(messages));
    }
  }, [messages]);

  useEffect(() => {
    localStorage.setItem('tanyaguru_config', JSON.stringify(config));
  }, [config]);

  useEffect(() => {
    localStorage.setItem('tanyaguru_notes', JSON.stringify(savedNotes));
  }, [savedNotes]);

  useEffect(() => {
    localStorage.setItem('tanyaguru_quiz_history', JSON.stringify(quizScoreHistory));
  }, [quizScoreHistory]);

  // Scroll to bottom helper
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoadingChat]);

  // Handle Tutor/Subject/Level Config Change
  const handleConfigChange = (updatedFields: Partial<StudyConfig>) => {
    const newConfig = { ...config, ...updatedFields };
    setConfig(newConfig);

    // Prompt user to greet or generate a beautiful intro message from the newly selected teacher
    const newGreeting: ChatMessage = {
      id: `change-greet-${Date.now()}`,
      role: 'model',
      content: getInitialGreeting(newConfig),
      timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    };
    setMessages([newGreeting]);
    setErrorMessage(null); // Clear errors on change
  };

  const handleResetChat = () => {
    if (confirm('Ulang sesi dan hapus riwayat obrolan saat ini?')) {
      const initialGreeting: ChatMessage = {
        id: `greeting-reset-${Date.now()}`,
        role: 'model',
        content: getInitialGreeting(config),
        timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
      };
      setMessages([initialGreeting]);
      setErrorMessage(null);
    }
  };

  // Submit Prompt to Gemini Express API
  const handleSendMessage = async (promptText = '') => {
    const textToSubmit = (promptText || input).trim();
    if (!textToSubmit) return;

    if (!promptText) {
      setInput('');
    }

    setErrorMessage(null);

    // Append user message
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: textToSubmit,
      timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    };
    
    setMessages((prev) => [...prev, userMsg]);
    setIsLoadingChat(true);

    try {
      // Prepare chat history to only send necessary text content for Gemini context
      const historyToSend = messages
        .filter(m => !m.isQuiz)
        .map(m => ({ role: m.role, content: m.content }));

      const response = await fetch('/api/study/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSubmit,
          history: historyToSend,
          config
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Error status ${response.status}`);
      }

      const data = await response.json();
      
      const modelMsg: ChatMessage = {
        id: `m-${Date.now()}`,
        role: 'model',
        content: data.reply,
        timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
      };
      
      setMessages((prev) => [...prev, modelMsg]);
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'Koneksi terputus. Pastikan server dev aktif dan kunci API valid.');
    } finally {
      setIsLoadingChat(false);
    }
  };

  // Submit a Quiz Request
  const handleGenerateQuiz = async (topicString = '') => {
    const activeTopic = (topicString || quizTopic).trim();
    if (!activeTopic) return;

    setIsGeneratingQuiz(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/study/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: activeTopic,
          config
        })
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Quiz generation failed with status ${res.status}`);
      }

      const data = await res.json();
      if (!Array.isArray(data.quiz) || data.quiz.length === 0) {
        throw new Error('Skema kuis yang dikembalikan tidak valid.');
      }

      // Open Quiz Mode
      setCurrentQuiz(data.quiz);
      setQuizTopic(activeTopic);
      setIsLeftSidebarOpen(false); // Close drawer
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'Gagal merancang kuis. Coba persingkat judul topik.');
    } finally {
      setIsGeneratingQuiz(false);
    }
  };

  // Quiz items option choice handler
  const handleSelectQuizOption = (questionIdx: number, optionIdx: number) => {
    if (!currentQuiz) return;
    
    const updatedQuiz = [...currentQuiz];
    updatedQuiz[questionIdx].userAnswer = optionIdx;
    setCurrentQuiz(updatedQuiz);
  };

  // Close and record Quiz Score
  const handleCloseQuiz = () => {
    if (!currentQuiz) return;

    // Check if answered
    const answeredCount = currentQuiz.filter(item => item.userAnswer !== undefined).length;
    if (answeredCount === currentQuiz.length) {
      const correct = currentQuiz.filter(item => item.userAnswer === item.answerIndex).length;
      
      // Save report
      const newReport = {
        topic: quizTopic,
        score: correct,
        total: currentQuiz.length,
        date: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
      };
      setQuizScoreHistory(prev => [newReport, ...prev]);
    }

    setCurrentQuiz(null);
    setQuizTopic('');
  };

  // Open Save Note Modal Dialog
  const openSavedNoteSetup = (textMarkup: string) => {
    // Generate simple automatic title based on content text snippet
    const snippet = textMarkup
      .replace(/[#\*`]/g, '')
      .split('\n')[0]
      .substring(0, 30)
      .trim() || 'Rangkuman Belajar';

    setNoteToSave({
      title: snippet.endsWith('...') ? snippet : `${snippet}...`,
      content: textMarkup
    });
    setIsNoteModalOpen(true);
  };

  // Save Note to Workspace Sidepanel
  const handleSaveNote = () => {
    if (!noteToSave.title.trim()) return;

    const newNote: StudyNote = {
      id: `note-${Date.now()}`,
      title: noteToSave.title,
      content: noteToSave.content,
      subject: config.subject,
      date: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
    };

    setSavedNotes(prev => [newNote, ...prev]);
    setIsNoteModalOpen(false);
    setHasNewNoteSaved(true);
    setTimeout(() => setHasNewNoteSaved(false), 3000);
  };

  // Copy element text helper
  const handleCopyText = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('Catatan berhasil disalin ke papan klip!');
  };

  // Delete saved note
  const handleDeleteNote = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Hapus rangkuman catatan ini?')) {
      setSavedNotes(prev => prev.filter(n => n.id !== id));
    }
  };

  return (
    <div className="min-h-screen bg-[#F3F4F6] text-[#111827] flex flex-col font-sans transition-colors duration-200">
      
      {/* Banner Error Notification */}
      {errorMessage && (
        <div className="bg-white border-b border-red-200 text-red-600 text-xs py-2 px-4 flex items-center justify-between sticky top-0 z-[100] md:relative">
          <div className="flex items-center gap-2 max-w-[90%] font-medium">
            <AlertCircle size={14} className="shrink-0 text-red-500" />
            <span>Koneksi Masalah: {errorMessage}</span>
          </div>
          <button onClick={() => setErrorMessage(null)} className="hover:bg-gray-100 p-1 rounded">
            <X size={12} className="text-gray-700" />
          </button>
        </div>
      )}

      {/* Global Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between sticky top-0 z-40 shadow-xs">
        <div className="flex items-center gap-2.5">
          <button 
            onClick={() => setIsLeftSidebarOpen(true)}
            className="md:hidden text-gray-600 hover:bg-gray-100 p-1.5 rounded-lg"
          >
            <Menu size={20} />
          </button>
          
          <div className="h-9 w-9 rounded-lg bg-black flex items-center justify-center text-white">
            <GraduationCap size={18} />
          </div>
          <div>
            <span className="text-sm font-bold block text-gray-900 leading-none">TanyaGuru AI</span>
            <span className="text-[9px] text-gray-400 font-bold tracking-widest uppercase mt-0.5 block">Asisten Belajar</span>
          </div>
        </div>

        {/* Global Stats or Banner highlights */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-1.5 bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-xs font-semibold border border-gray-200">
            <Flame size={12} className="fill-black stroke-black" />
            <span>Kreativitas Tinggi</span>
          </div>

          <button
            onClick={() => setIsRightSidebarOpen(true)}
            className="flex items-center gap-1.5 text-xs font-bold text-gray-800 hover:bg-gray-100 px-4 py-2 rounded-xl border border-gray-200 transition-all relative cursor-pointer"
          >
            <ClipboardList size={14} className="text-black" />
            <span className="hidden sm:inline">Workspace Saya</span>
            {savedNotes.length > 0 && (
              <span className="absolute -top-1.5 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-black text-[8px] font-bold text-white leading-none">
                {savedNotes.length}
              </span>
            )}
            {hasNewNoteSaved && (
              <span className="absolute -bottom-1 left-1.5 text-[9px] bg-black text-white px-1 leading-normal rounded shadow">Tersimpan!</span>
            )}
          </button>
        </div>
      </header>

      {/* Main Grid Workspace */}
      <div className="flex-1 flex overflow-hidden relative">

        {/* Left Drawer Settings (Tablet / Mobile) */}
        <AnimatePresence>
          {isLeftSidebarOpen && (
            <>
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.3 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsLeftSidebarOpen(false)}
                className="fixed inset-0 bg-black z-40 md:hidden"
              />
              <motion.div 
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="fixed top-0 bottom-0 left-0 w-80 bg-white z-50 p-8 overflow-y-auto shadow-xl flex flex-col md:hidden"
              >
                <div className="flex items-center justify-between border-b border-gray-100 pb-5 mb-6">
                  <h3 className="text-sm font-bold uppercase tracking-widest text-gray-900 flex items-center gap-2">
                    <Settings size={16} /> Pengaturan Belajar
                  </h3>
                  <button onClick={() => setIsLeftSidebarOpen(false)} className="p-1 text-gray-400 hover:text-black">
                    <X size={18} />
                  </button>
                </div>
                <SidebarContent 
                  config={config} 
                  handleConfigChange={handleConfigChange} 
                  quizTopic={quizTopic}
                  setQuizTopic={setQuizTopic}
                  isGeneratingQuiz={isGeneratingQuiz}
                  handleGenerateQuiz={handleGenerateQuiz}
                  onCloseSidebars={() => setIsLeftSidebarOpen(false)}
                />
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Permanent Left Sidebar (Desktop Only) */}
        <aside className="hidden md:flex w-[320px] bg-white border-r border-gray-200 flex-col p-8 overflow-y-auto shrink-0 select-none">
          <div className="mb-8">
            <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400 block">Pengaturan Belajar</label>
          </div>
          <SidebarContent 
            config={config} 
            handleConfigChange={handleConfigChange} 
            quizTopic={quizTopic}
            setQuizTopic={setQuizTopic}
            isGeneratingQuiz={isGeneratingQuiz}
            handleGenerateQuiz={handleGenerateQuiz}
            onCloseSidebars={() => {}}
          />
        </aside>

        {/* Center Canvas Pane */}
        <main className="flex-1 flex flex-col overflow-y-auto bg-[#F3F4F6] relative">
          
          <AnimatePresence mode="wait">
            {currentQuiz ? (
              // Quiz active view
              <motion.div 
                key="quiz-mode"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="flex-1 p-6 md:p-10 max-w-2xl mx-auto w-full flex items-center justify-center"
              >
                <QuizSection 
                  quizItems={currentQuiz} 
                  topic={quizTopic} 
                  onSelectOption={handleSelectQuizOption} 
                  onClose={handleCloseQuiz} 
                />
              </motion.div>
            ) : (
              // Conversational workspace
              <motion.div 
                key="chat-mode"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex-1 flex flex-col overflow-hidden h-full"
              >
                
                {/* Active Teacher Profile Banner */}
                <div className="h-20 bg-white border-b border-gray-200 flex items-center justify-between px-8 sm:px-10 shrink-0">
                  <div className="flex items-center gap-3.5">
                    <div className="w-8 h-8 rounded-lg bg-black flex items-center justify-center text-white text-[10px] font-bold">
                      {config.persona === 'friendly' ? 'GR' : config.persona === 'academic' ? 'PH' : 'KJ'}
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-gray-900 leading-none">
                        {config.persona === 'friendly' ? 'Guru Rara' : config.persona === 'academic' ? 'Prof. Hardi' : 'Kak Jody'}
                      </h2>
                      <p className="text-[10px] text-gray-400 uppercase tracking-widest font-mono mt-1 font-bold">
                        {config.subject} • {config.gradeLevel}
                      </p>
                    </div>
                  </div>

                  <button 
                    onClick={handleResetChat}
                    className="flex items-center gap-1.5 bg-white hover:bg-gray-50 text-[10px] font-bold text-gray-400 hover:text-black border border-gray-200 px-3 py-2 rounded-xl transition-all cursor-pointer uppercase tracking-wider font-mono"
                    title="Ulangi Sesi Percakapan"
                  >
                    <RotateCcw size={12} />
                    <span>Reset</span>
                  </button>
                </div>

                {/* Chat Log View */}
                <div className="flex-1 overflow-y-auto px-6 md:px-10 py-8 space-y-8">
                  {messages.map((message) => {
                    const isUser = message.role === 'user';
                    return (
                      <div 
                        key={message.id} 
                        className={`flex gap-4 max-w-3xl ${isUser ? 'ml-auto justify-end' : 'mr-auto'}`}
                      >
                        {/* Avatar */}
                        {!isUser && (
                          <div className="h-8 w-8 rounded-lg shrink-0 flex items-center justify-center font-bold text-[11px] text-gray-900 bg-gray-200">
                            {config.persona === 'friendly' ? 'R' : config.persona === 'academic' ? 'H' : 'J'}
                          </div>
                        )}

                        <div className="flex flex-col space-y-1.5 max-w-[85%] md:max-w-[78%]">
                          {/* Name & Timestamp */}
                          <div className={`flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider ${isUser ? 'justify-end text-gray-400' : 'text-gray-400'}`}>
                            <span>{isUser ? 'Pelajar' : (config.persona === 'friendly' ? 'Guru Rara' : config.persona === 'academic' ? 'Prof. Hardi' : 'Kak Jody')}</span>
                            <span className="font-normal opacity-75 font-mono">• {message.timestamp}</span>
                          </div>

                          {/* Message Body Block */}
                          <div className={`p-6 rounded-2xl text-sm transition-all shadow-xs leading-relaxed ${
                            isUser 
                              ? 'bg-black text-white rounded-tr-none border border-black font-light' 
                              : 'bg-white text-gray-800 border border-gray-100 rounded-tl-none font-normal'
                          }`}>
                            {isUser ? (
                              <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
                            ) : (
                              <div>
                                <MarkdownRenderer content={message.content} />
                                
                                {/* Bot Message Utilities: Copy & Save */}
                                <div className="border-t border-gray-100 mt-4 pt-3 flex items-center justify-end gap-2 text-[10px] font-bold select-none text-gray-400">
                                  <button
                                    onClick={() => handleCopyText(message.content)}
                                    className="flex items-center gap-1 hover:text-black py-1 px-2 rounded-lg border border-gray-200 bg-white transition-colors cursor-pointer"
                                    title="Salin semua teks respon"
                                  >
                                    <Copy size={11} className="text-black" />
                                    <span>Salin</span>
                                  </button>
                                  <button
                                    onClick={() => openSavedNoteSetup(message.content)}
                                    className="flex items-center gap-1 hover:text-black py-1 px-2 rounded-lg border border-gray-200 bg-white text-black transition-colors cursor-pointer"
                                    title="Simpan rangkuman di Workspace"
                                  >
                                    <Save size={11} className="text-black" />
                                    <span>Simpan ke Catatan</span>
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Loading Response state */}
                  {isLoadingChat && (
                    <div className="flex gap-4 mr-auto max-w-xs items-start">
                      <div className="h-8 w-8 rounded-lg bg-gray-200 shrink-0 flex items-center justify-center animate-pulse">
                        <Sparkles size={14} className="text-gray-900" />
                      </div>
                      <div className="space-y-1.5 flex-1 animate-pulse">
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest leading-none block">Guru sedang menulis...</span>
                        <div className="bg-white border border-gray-100 p-5 rounded-2xl rounded-tl-none shadow-xs flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-black animate-bounce" style={{ animationDelay: '0ms' }} />
                          <span className="h-2 w-2 rounded-full bg-black animate-bounce" style={{ animationDelay: '150ms' }} />
                          <span className="h-2 w-2 rounded-full bg-black animate-bounce" style={{ animationDelay: '300ms' }} />
                        </div>
                      </div>
                    </div>
                  )}

                  <div ref={chatEndRef} />
                </div>

                {/* Dynamic Prompt Suggestion Board (Scroll horizontally) */}
                <div className="px-6 sm:px-10 pt-1 select-none flex items-center gap-2 shrink-0 overflow-x-auto no-scrollbar pb-1">
                  <span className="text-[9px] font-bold uppercase text-gray-400 bg-gray-200 px-2 py-0.5 rounded shrink-0 tracking-widest font-mono">Inspirasi:</span>
                  {(SUBJECT_SUGGESTIONS[config.subject] || SUBJECT_SUGGESTIONS['Umum']).map((topic, i) => (
                    <button
                      key={i}
                      onClick={() => handleSendMessage(`Jelaskan materi tentang "${topic}"`)}
                      className="text-[11px] font-bold bg-white border border-gray-200 hover:border-black text-gray-600 hover:text-black px-4 py-2 rounded-full transition-all shrink-0 cursor-pointer"
                    >
                      💡 {topic}
                    </button>
                  ))}
                </div>

                {/* Bottom Chat Action Form */}
                <div className="p-6 sm:p-10 bg-transparent shrink-0">
                  <form 
                    onSubmit={(e) => { e.preventDefault(); handleSendMessage(); }}
                    className="relative bg-white border border-gray-200 rounded-[24px] shadow-sm p-2 focus-within:ring-2 focus-within:ring-black focus-within:border-transparent transition-all"
                  >
                    <input
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder={`Tanyakan apa saja kepada ${
                        config.persona === 'friendly' ? 'Guru Rara' : config.persona === 'academic' ? 'Prof. Hardi' : 'Kak Jody'
                      }...`}
                      disabled={isLoadingChat}
                      className="w-full bg-transparent px-4 py-4 text-sm focus:outline-none placeholder-gray-400 text-gray-900"
                    />

                    <div className="flex items-center justify-between px-4 pb-2 border-t border-gray-50 pt-3 shrink-0">
                      <div className="flex items-center gap-2 text-gray-400">
                        <span className="font-mono text-[9px] bg-gray-100 text-gray-500 uppercase tracking-widest px-2-5 py-0.5 rounded font-bold">
                          {config.subject}
                        </span>
                      </div>
                      <button 
                        type="submit"
                        disabled={isLoadingChat || !input.trim()}
                        className="bg-black text-white hover:bg-gray-800 disabled:opacity-35 px-6 py-2.5 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all cursor-pointer"
                      >
                        Kirim
                      </button>
                    </div>
                  </form>
                  <p className="text-center text-[9px] text-gray-400 mt-4 uppercase tracking-[0.2em] font-bold">
                    TanyaGuru uses Gemini Pro. Powered by Clean Minimalism Interface.
                  </p>
                </div>

              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Collapsible Workspace Sidebar (Notes & History) */}
        <AnimatePresence>
          {isRightSidebarOpen && (
            <>
              {/* Backing Shade */}
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.3 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsRightSidebarOpen(false)}
                className="fixed inset-0 bg-black z-40"
              />
              {/* Note Drawer */}
              <motion.div 
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="fixed top-0 bottom-0 right-0 w-84 bg-white z-50 p-6 overflow-y-auto shadow-2xl flex flex-col"
              >
                <div className="flex items-center justify-between border-b border-gray-100 pb-4 mb-5">
                  <div className="flex gap-4">
                    <button
                      onClick={() => setActiveTab('notes')}
                      className={`text-[10px] font-bold uppercase tracking-widest pb-1 transition-all cursor-pointer ${
                        activeTab === 'notes' 
                          ? 'text-black border-b-2 border-black' 
                          : 'text-gray-400 hover:text-gray-600'
                      }`}
                    >
                      Catatan Belajar
                    </button>
                    <button
                      onClick={() => setActiveTab('history')}
                      className={`text-[10px] font-bold uppercase tracking-widest pb-1 transition-all cursor-pointer ${
                        activeTab === 'history' 
                          ? 'text-black border-b-2 border-black' 
                          : 'text-gray-400 hover:text-gray-600'
                      }`}
                    >
                      Kuis ({quizScoreHistory.length})
                    </button>
                  </div>
                  <button onClick={() => setIsRightSidebarOpen(false)} className="p-1 text-gray-400 hover:text-black">
                    <X size={16} />
                  </button>
                </div>

                {/* Notes Deck View */}
                {activeTab === 'notes' ? (
                  <div className="space-y-3.5 flex-1 overflow-y-auto">
                    {savedNotes.length === 0 ? (
                      <div className="text-center py-16 px-6 flex flex-col items-center">
                        <FileText size={32} className="text-gray-300 mb-3" />
                        <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Belum ada rangkuman</p>
                        <p className="text-[10px] text-gray-400 mt-2 max-w-[180px] leading-relaxed">Simpan materi penting respon Guru lewat tombol simpan catatan.</p>
                      </div>
                    ) : (
                      savedNotes.map((note) => (
                        <div 
                          key={note.id}
                          className="bg-white border border-gray-200 p-4 rounded-xl space-y-3 hover:border-black transition-all"
                        >
                          <div className="flex items-start justify-between">
                            <span className="text-[9px] bg-gray-100 text-gray-800 px-2 py-0.5 rounded font-black tracking-wider uppercase font-mono">
                              {note.subject}
                            </span>
                            <span className="text-[9px] text-gray-400 font-mono">{note.date}</span>
                          </div>
                          <h4 className="text-xs font-bold text-gray-900 line-clamp-1">{note.title}</h4>
                          <p className="text-[11px] text-gray-500 line-clamp-3 leading-relaxed whitespace-pre-line font-light">{note.content}</p>
                          
                          <div className="flex items-center justify-end gap-2.5 pt-2.5 border-t border-gray-100">
                            <button
                              onClick={() => handleCopyText(note.content)}
                              className="text-[10px] font-bold text-gray-800 hover:underline cursor-pointer"
                            >
                              Salin
                            </button>
                            <button
                              onClick={(e) => handleDeleteNote(note.id, e)}
                              className="text-[10px] font-bold text-red-500 hover:underline flex items-center gap-0.5 cursor-pointer"
                            >
                              <Trash2 size={10} /> Hapus
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                ) : (
                  // Quiz History View
                  <div className="space-y-3 flex-1 overflow-y-auto">
                    {quizScoreHistory.length === 0 ? (
                      <div className="text-center py-16 px-6 flex flex-col items-center">
                        <Award size={32} className="text-gray-300 mb-3" />
                        <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Belum ada riwayat</p>
                        <p className="text-[10px] text-gray-400 mt-2 max-w-[180px] leading-relaxed font-light">Coba buat Kuis Kilat untuk memverifikasi pemahaman belajarmu.</p>
                      </div>
                    ) : (
                      quizScoreHistory.map((hist, i) => (
                        <div 
                          key={i}
                          className="bg-white border border-gray-200 p-4 rounded-xl flex items-center justify-between hover:border-black transition-all"
                        >
                          <div className="space-y-1">
                            <h4 className="text-xs font-bold text-gray-900 truncate max-w-[160px]">{hist.topic}</h4>
                            <span className="text-[9px] text-gray-400 block font-mono">{hist.date}</span>
                          </div>
                          <div className="flex flex-col items-end shrink-0 pl-2">
                            <span className="text-sm font-black text-gray-900">
                              {hist.score} <span className="text-xs text-gray-400 font-medium">/ {hist.total}</span>
                            </span>
                            <span className="text-[8px] font-bold tracking-wider text-black uppercase">Selesai</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </motion.div>
            </>
          )}
        </AnimatePresence>

      </div>

      {/* Note Save Dialog Pop-up */}
      <AnimatePresence>
        {isNoteModalOpen && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border border-gray-200 rounded-2xl p-6 w-full max-w-md shadow-2xl"
            >
              <div className="flex items-center justify-between mb-5 border-b border-gray-100 pb-3">
                <h3 className="font-bold text-sm text-gray-900 flex items-center gap-2">
                  <Save size={15} className="text-black" /> Simpan Catatan Rangkuman
                </h3>
                <button onClick={() => setIsNoteModalOpen(false)} className="text-gray-400 hover:text-black">
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-[9px] font-bold text-gray-400 uppercase tracking-widest block mb-1">Judul Catatan</label>
                  <input
                    type="text"
                    value={noteToSave.title}
                    onChange={(e) => setNoteToSave({ ...noteToSave, title: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none text-gray-900 focus:border-black transition-all"
                    placeholder="Masukkan judul catatan..."
                  />
                </div>

                <div>
                  <label className="text-[9px] font-bold text-gray-400 uppercase tracking-widest block mb-1">Pratinjau Isi</label>
                  <textarea
                    readOnly
                    value={noteToSave.content}
                    rows={4}
                    className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono text-gray-500 outline-none resize-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 mt-6 border-t border-gray-100 pt-4">
                <button
                  onClick={() => setIsNoteModalOpen(false)}
                  className="px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-gray-400 hover:text-black transition-colors"
                >
                  Batal
                </button>
                <button
                  onClick={handleSaveNote}
                  className="px-5 py-2.5 bg-black hover:bg-gray-800 text-white rounded-xl text-xs font-bold uppercase tracking-widest transition-all cursor-pointer shadow-xs"
                >
                  Simpan Catatan
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

interface SidebarContentProps {
  config: StudyConfig;
  handleConfigChange: (updatedFields: Partial<StudyConfig>) => void;
  quizTopic: string;
  setQuizTopic: (val: string) => void;
  isGeneratingQuiz: boolean;
  handleGenerateQuiz: (topic: string) => void;
  onCloseSidebars: () => void;
}

function SidebarContent({ 
  config, 
  handleConfigChange, 
  quizTopic, 
  setQuizTopic, 
  isGeneratingQuiz, 
  handleGenerateQuiz,
  onCloseSidebars
}: SidebarContentProps) {
  return (
    <div className="space-y-6 flex flex-col h-full bg-white">

      {/* Grade Level Selector */}
      <div className="space-y-2">
        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block font-mono">Jenjang Sekolah</label>
        <div className="grid grid-cols-2 gap-1.5">
          {(['SD', 'SMP', 'SMA', 'Kuliah / Umum'] as const).map((level) => {
            const isSelected = config.gradeLevel === level;
            return (
              <button
                key={level}
                onClick={() => handleConfigChange({ gradeLevel: level })}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold text-center border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-black text-white border-black shadow-xs'
                    : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                {level}
              </button>
            );
          })}
        </div>
      </div>

      {/* Subject Domain Selector */}
      <div className="space-y-2">
        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block font-mono">Subjek Pelajaran</label>
        <div className="space-y-1.5">
          {(['Umum', 'Sains & Matematika', 'Sejarah & IPS', 'Bahasa & Sastra', 'Pemrograman & IT'] as const).map((subject) => {
            const isSelected = config.subject === subject;
            return (
              <button
                key={subject}
                onClick={() => handleConfigChange({ subject })}
                className={`w-full text-left py-2.5 px-4 rounded-xl text-xs font-medium border flex items-center justify-between transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-gray-100 text-black border-gray-200 font-bold'
                    : 'bg-white border-gray-100 text-gray-650 hover:bg-gray-50'
                }`}
              >
                <span>{subject}</span>
                <ChevronRight size={13} className={isSelected ? 'text-black font-bold' : 'text-gray-300'} />
              </button>
            );
          })}
        </div>
      </div>

      {/* Tutor Persona Profile selector */}
      <div className="space-y-2">
        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block font-mono">Tutor Pilihan</label>
        <div className="space-y-2.5">
          
          {/* Guru Rara */}
          <button
            onClick={() => handleConfigChange({ persona: 'friendly' })}
            className={`w-full text-left p-3.5 rounded-xl border flex items-start gap-3 transition-all cursor-pointer ${
              config.persona === 'friendly'
                ? 'border-black bg-black text-white shadow-xs'
                : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
            }`}
          >
            <div className={`h-8 w-8 rounded-lg font-bold text-xs flex items-center justify-center shrink-0 ${
              config.persona === 'friendly' ? 'bg-white text-black' : 'bg-gray-100 text-gray-900'
            }`}>
              GR
            </div>
            <div>
              <h4 className={`text-xs font-bold flex items-center gap-1 ${config.persona === 'friendly' ? 'text-white' : 'text-gray-800'}`}>Guru Rara 🌸</h4>
              <p className="text-[9px] uppercase tracking-widest font-mono font-bold text-gray-400 mt-0.5 mb-1">Membimbing</p>
              <p className={`text-[10px] leading-relaxed ${config.persona === 'friendly' ? 'text-gray-300' : 'text-gray-500'}`}>Mengajar langkah-langkah detail secara sabar dan hangat.</p>
            </div>
          </button>

          {/* Profesor Hardi */}
          <button
            onClick={() => handleConfigChange({ persona: 'academic' })}
            className={`w-full text-left p-3.5 rounded-xl border flex items-start gap-3 transition-all cursor-pointer ${
              config.persona === 'academic'
                ? 'border-black bg-black text-white shadow-xs'
                : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
            }`}
          >
            <div className={`h-8 w-8 rounded-lg font-bold text-xs flex items-center justify-center shrink-0 ${
              config.persona === 'academic' ? 'bg-white text-black' : 'bg-gray-100 text-gray-900'
            }`}>
              PH
            </div>
            <div>
              <h4 className={`text-xs font-bold flex items-center gap-1 ${config.persona === 'academic' ? 'text-white' : 'text-gray-800'}`}>Profesor Hardi 🔬</h4>
              <p className="text-[9px] uppercase tracking-widest font-mono font-bold text-gray-400 mt-0.5 mb-1">Akademis</p>
              <p className={`text-[10px] leading-relaxed ${config.persona === 'academic' ? 'text-gray-300' : 'text-gray-500'}`}>Penjelasan formal ilmiah berbasis data teoretis tepercaya.</p>
            </div>
          </button>

          {/* Kak Jody */}
          <button
            onClick={() => handleConfigChange({ persona: 'casual' })}
            className={`w-full text-left p-3.5 rounded-xl border flex items-start gap-3 transition-all cursor-pointer ${
              config.persona === 'casual'
                ? 'border-black bg-black text-white shadow-xs'
                : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
            }`}
          >
            <div className={`h-8 w-8 rounded-lg font-bold text-xs flex items-center justify-center shrink-0 ${
              config.persona === 'casual' ? 'bg-white text-black' : 'bg-gray-100 text-gray-900'
            }`}>
              KJ
            </div>
            <div>
              <h4 className={`text-xs font-bold flex items-center gap-1 ${config.persona === 'casual' ? 'text-white' : 'text-gray-800'}`}>Kak Jody 😎</h4>
              <p className="text-[9px] uppercase tracking-widest font-mono font-bold text-gray-400 mt-0.5 mb-1">Casual</p>
              <p className={`text-[10px] leading-relaxed ${config.persona === 'casual' ? 'text-gray-300' : 'text-gray-500'}`}>Gaya bahasa asyik, gaul, menyederhanakan materi berat.</p>
            </div>
          </button>

        </div>
      </div>

      {/* Quiz Interactive Generator Widget */}
      <div className="bg-gray-50 p-5 rounded-2xl border border-gray-250/60 mt-auto space-y-4">
        <h4 className="text-[10px] font-bold text-gray-900 flex items-center gap-1 uppercase tracking-widest font-mono">
          <Award size={14} className="text-black" /> Kuis Kilat Instan
        </h4>
        <p className="text-[10px] text-gray-500 leading-relaxed font-light">
          Uji pemahamanmu secara kritis lewat 3 soal evaluasi kustom hasil rancangan AI.
        </p>
        
        <div className="space-y-2">
          <input
            type="text"
            value={quizTopic}
            onChange={(e) => setQuizTopic(e.target.value)}
            placeholder="Ketik topik kuis..."
            disabled={isGeneratingQuiz}
            className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl text-xs outline-none text-gray-900 focus:border-black"
          />
          <button
            onClick={() => { handleGenerateQuiz(quizTopic); onCloseSidebars(); }}
            disabled={isGeneratingQuiz || !quizTopic.trim()}
            className="w-full py-2.5 bg-black hover:bg-gray-800 text-white rounded-xl text-xs font-bold uppercase tracking-widest transition-all flex items-center justify-center gap-1.5 disabled:opacity-35 cursor-pointer"
          >
            {isGeneratingQuiz ? (
              <>
                <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                <span>Generasikan...</span>
              </>
            ) : (
              <>
                <ClipboardCheck size={13} />
                <span>Mulai Kuis</span>
              </>
            )}
          </button>
        </div>
      </div>

    </div>
  );
}
