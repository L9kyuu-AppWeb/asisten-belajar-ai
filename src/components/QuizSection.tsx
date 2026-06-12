/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { QuizItem } from '../types';
import { HelpCircle, CheckCircle2, XCircle, ChevronRight, Award, RefreshCw, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface QuizSectionProps {
  quizItems: QuizItem[];
  onSelectOption: (questionIdx: number, optionIdx: number) => void;
  onClose: () => void;
  topic: string;
}

export default function QuizSection({ quizItems, onSelectOption, onClose, topic }: QuizSectionProps) {
  const [submitted, setSubmitted] = useState(false);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);

  const calculateScore = () => {
    let correct = 0;
    quizItems.forEach((item) => {
      if (item.userAnswer === item.answerIndex) {
        correct++;
      }
    });
    return correct;
  };

  const isAllAnswered = quizItems.every((item) => item.userAnswer !== undefined);
  const score = calculateScore();

  const handleNext = () => {
    if (currentQuestionIdx < quizItems.length - 1) {
      setCurrentQuestionIdx((prev) => prev + 1);
    } else if (isAllAnswered) {
      setSubmitted(true);
    }
  };

  const handlePrev = () => {
    if (currentQuestionIdx > 0) {
      setCurrentQuestionIdx((prev) => prev - 1);
    }
  };

  if (quizItems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
        <HelpCircle size={48} className="text-slate-300 dark:text-slate-600 mb-3 animate-pulse" />
        <p className="text-slate-500 dark:text-slate-400 text-sm">Tidak ada pertanyaan yang tersedia untuk topik ini.</p>
      </div>
    );
  }

  const currentQuestion = quizItems[currentQuestionIdx];

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden self-start w-full transition-all">
      {/* Quiz Header */}
      <div className="bg-black px-8 py-5 text-white flex items-center justify-between">
        <div>
          <span className="text-[10px] font-bold tracking-widest uppercase text-gray-400">Kuis Interaktif</span>
          <h3 className="text-sm font-bold truncate max-w-[280px] sm:max-w-[400px] mt-0.5">{topic}</h3>
        </div>
        <button 
          onClick={onClose}
          className="text-gray-400 hover:text-white p-1.5 rounded-full transition-colors"
          title="Keluar dari Kuis"
        >
          <X size={18} />
        </button>
      </div>

      <AnimatePresence mode="wait">
        {!submitted ? (
          <motion.div 
            key="quiz-body"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-8"
          >
            {/* Progress indicators */}
            <div className="flex items-center justify-between mb-6">
              <span className="text-[10px] font-bold tracking-widest text-gray-400 font-mono uppercase">
                SOAL {currentQuestionIdx + 1} DARI {quizItems.length}
              </span>
              <div className="flex gap-1.5">
                {quizItems.map((_, idx) => (
                  <div
                    key={idx}
                    className={`h-1 w-6 rounded-full transition-all duration-300 ${
                      idx === currentQuestionIdx
                        ? 'bg-black w-10'
                        : quizItems[idx].userAnswer !== undefined
                        ? 'bg-gray-400'
                        : 'bg-gray-100'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Question Text */}
            <h4 className="text-base font-bold text-gray-900 mb-6 leading-relaxed">
              {currentQuestion.question}
            </h4>

            {/* Options List */}
            <div className="space-y-3 mb-6">
              {currentQuestion.options.map((option, optIdx) => {
                const isSelected = currentQuestion.userAnswer === optIdx;
                return (
                  <button
                    key={optIdx}
                    onClick={() => onSelectOption(currentQuestionIdx, optIdx)}
                    className={`w-full text-left p-4 rounded-xl border text-sm font-medium transition-all flex items-center justify-between group cursor-pointer ${
                      isSelected
                        ? 'border-black bg-gray-50 text-black font-semibold'
                        : 'border-gray-200 hover:border-gray-400 hover:bg-gray-50 text-gray-700'
                    }`}
                  >
                    <span className="flex-1 pr-3">{option}</span>
                    <div className={`h-6 w-6 rounded-full flex items-center justify-center shrink-0 border text-xs font-bold leading-none select-none ${
                      isSelected
                        ? 'bg-black text-white border-black'
                        : 'border-gray-300 text-gray-500 group-hover:border-gray-400'
                    }`}>
                      {String.fromCharCode(65 + optIdx)} {/* A, B, C, D */}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Nav Controllers */}
            <div className="flex items-center justify-between border-t border-gray-100 pt-6">
              <button
                onClick={handlePrev}
                disabled={currentQuestionIdx === 0}
                className="px-4 py-2 text-xs font-bold uppercase tracking-wider text-gray-400 disabled:opacity-30 disabled:cursor-not-allowed hover:text-black transition-colors"
              >
                Kembali
              </button>

              <button
                onClick={handleNext}
                disabled={currentQuestion.userAnswer === undefined}
                className="px-6 py-3 bg-black text-white rounded-xl text-xs font-bold uppercase tracking-widest hover:bg-gray-800 active:bg-black disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-2 shadow-sm"
              >
                {currentQuestionIdx === quizItems.length - 1 ? 'Selesaikan' : 'Lanjut'}
                <ChevronRight size={14} />
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div 
            key="quiz-results"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="p-8 text-center"
          >
            {/* Score Showcase */}
            <div className="inline-flex items-center justify-center p-4 bg-gray-50 rounded-full mb-4 border border-gray-200">
              <Award size={40} className="text-black" />
            </div>

            <h4 className="text-lg font-bold text-gray-900 mb-1">
              Hasil Kuis Selesai!
            </h4>
            <p className="text-gray-500 text-xs mb-6">
              Kamu berhasil menjawab <span className="font-bold text-black">{score} dari {quizItems.length}</span> soal dengan benar.
            </p>

            {/* Graphical Ring Score */}
            <div className="flex justify-center mb-8">
              <div className="relative h-28 w-28 flex items-center justify-center">
                <svg className="absolute inset-0 h-full w-full transform -rotate-90">
                  <circle
                    cx="56"
                    cy="56"
                    r="48"
                    className="stroke-gray-100 fill-none"
                    strokeWidth="6"
                  />
                  <circle
                    cx="56"
                    cy="56"
                    r="48"
                    className="stroke-black fill-none transition-all duration-1000"
                    strokeWidth="6"
                    strokeDasharray={2 * Math.PI * 48}
                    strokeDashoffset={2 * Math.PI * 48 * (1 - score / quizItems.length)}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="flex flex-col items-center">
                  <span className="text-2xl font-bold tracking-tight text-gray-900">
                    {Math.round((score / quizItems.length) * 100)}%
                  </span>
                  <span className="text-[9px] text-gray-400 uppercase font-bold tracking-widest">Akurasi</span>
                </div>
              </div>
            </div>

            {/* Review Section */}
            <div className="space-y-4 max-h-80 overflow-y-auto pr-2 text-left mb-6 border-b border-t border-gray-100 py-6 scrollbar-thin scrollbar-thumb-gray-200">
              <h5 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-4">Tinjauan Pertanyaan</h5>
              {quizItems.map((item, idx) => {
                const isCorrect = item.userAnswer === item.answerIndex;
                return (
                  <div key={idx} className="p-4 rounded-xl bg-gray-50 border border-gray-200/60">
                    <div className="flex items-center gap-2 mb-2">
                      <div className={`w-2 h-2 rounded-full ${isCorrect ? 'bg-green-500' : 'bg-red-500'}`}></div>
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest font-mono">Soal {idx + 1}</span>
                    </div>
                    <p className="text-xs font-bold text-gray-900 mb-2 leading-relaxed">{item.question}</p>
                    
                    <div className="text-xs space-y-1 my-3 text-gray-600">
                      <div>
                        <span className="font-semibold">Pilihan kamu: </span>
                        {item.options[item.userAnswer ?? 0]}
                      </div>
                      {!isCorrect && (
                        <div className="text-gray-900 font-medium">
                          <span className="font-semibold">Jawaban benar: </span>
                          {item.options[item.answerIndex]}
                        </div>
                      )}
                    </div>

                    <p className="text-xs text-gray-600 bg-white p-3 border border-gray-200 rounded mt-2 leading-relaxed font-light">
                      💡 <span className="font-bold text-gray-900">Pembahasan: </span>{item.explanation}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Action buttons */}
            <button
              onClick={onClose}
              className="w-full py-3.5 bg-black hover:bg-gray-800 text-white rounded-xl text-xs font-bold uppercase tracking-widest transition-colors shadow-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              Kembali Belajar di Chat
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
