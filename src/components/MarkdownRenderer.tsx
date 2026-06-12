/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface MarkdownRendererProps {
  content: string;
}

export default function MarkdownRenderer({ content }: MarkdownRendererProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyCode = (codeText: string, id: string) => {
    navigator.clipboard.writeText(codeText);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Safe and clean parser for common markdown elements
  const parseContent = (text: string) => {
    // Split block code (```lang ... ```)
    const codeBlockRegex = /```(\w*)\n([\s\S]*?)```/g;
    const parts = [];
    let lastIndex = 0;
    let match;
    let index = 0;

    while ((match = codeBlockRegex.exec(text)) !== null) {
      // Push preceding text part
      if (match.index > lastIndex) {
        parts.push({
          type: 'text',
          content: text.substring(lastIndex, match.index),
          id: `t-${index++}`
        });
      }

      // Push code part
      parts.push({
        type: 'code',
        language: match[1] || 'text',
        content: match[2].trim(),
        id: `c-${index++}`
      });

      lastIndex = codeBlockRegex.lastIndex;
    }

    if (lastIndex < text.length) {
      parts.push({
        type: 'text',
        content: text.substring(lastIndex),
        id: `t-${index++}`
      });
    }

    return parts;
  };

  const renderTextWithInlineStyling = (textBlock: string) => {
    // Split into lines to parse paragraphs, headers, and bullet points
    const lines = textBlock.split('\n');
    return lines.map((line, lineIdx) => {
      let trimmed = line.trim();
      
      // Determine line type
      if (trimmed.startsWith('###')) {
        return (
          <h4 key={lineIdx} className="text-base font-semibold text-slate-800 dark:text-slate-100 mt-3 mb-1 tracking-tight">
            {formatInline(trimmed.replace(/^###\s*/, ''))}
          </h4>
        );
      }
      if (trimmed.startsWith('##')) {
        return (
          <h3 key={lineIdx} className="text-lg font-bold text-slate-900 dark:text-slate-50 mt-4 mb-2 tracking-tight border-b border-slate-100 pb-1">
            {formatInline(trimmed.replace(/^##\s*/, ''))}
          </h3>
        );
      }
      if (trimmed.startsWith('#')) {
        return (
          <h2 key={lineIdx} className="text-xl font-black text-slate-900 dark:text-slate-50 mt-5 mb-3 tracking-tight">
            {formatInline(trimmed.replace(/^#\s*/, ''))}
          </h2>
        );
      }

      // Blockquote
      if (trimmed.startsWith('>')) {
        return (
          <blockquote key={lineIdx} className="border-l-4 border-indigo-400 bg-slate-50 dark:bg-slate-800/40 px-3 py-2 my-2 rounded-r-md text-sm text-slate-600 dark:text-slate-300 italic">
            {formatInline(trimmed.replace(/^>\s*/, ''))}
          </blockquote>
        );
      }

      // Bullet items
      if (trimmed.startsWith('-') || trimmed.startsWith('*')) {
        return (
          <ul key={lineIdx} className="list-disc pl-5 my-1 space-y-1">
            <li className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {formatInline(trimmed.replace(/^[-*]\s*/, ''))}
            </li>
          </ul>
        );
      }

      // Numbered items
      const numMatch = trimmed.match(/^(\d+)\.\s(.*)/);
      if (numMatch) {
        return (
          <ol key={lineIdx} className="list-decimal pl-5 my-1 space-y-1">
            <li className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {formatInline(numMatch[2])}
            </li>
          </ol>
        );
      }

      // Empty line
      if (trimmed === '') {
        return <div key={lineIdx} className="h-2" />;
      }

      // Normal paragraph
      return (
        <p key={lineIdx} className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed my-1">
          {formatInline(line)}
        </p>
      );
    });
  };

  const formatInline = (text: string) => {
    // Parse bold (**text**) and inline code (`code`)
    const boldRegex = /\*\*([\s\S]*?)\*\*/g;
    const codeRegex = /`([^`]+)`/g;

    let parts: React.ReactNode[] = [text];

    // Helper to process formatting in string pieces
    const processPiece = (arr: React.ReactNode[], regex: RegExp, wrapper: (txt: string) => React.ReactNode) => {
      const result: React.ReactNode[] = [];
      for (const piece of arr) {
        if (typeof piece === 'string') {
          let lastIdx = 0;
          let match;
          while ((match = regex.exec(piece)) !== null) {
            if (match.index > lastIdx) {
              result.push(piece.substring(lastIdx, match.index));
            }
            result.push(wrapper(match[1]));
            lastIdx = regex.lastIndex;
          }
          if (lastIdx < piece.length) {
            result.push(piece.substring(lastIdx));
          }
        } else {
          result.push(piece);
        }
      }
      return result;
    };

    // Parse Bold
    parts = processPiece(parts, boldRegex, (txt) => <strong key={txt} className="font-semibold text-slate-900 dark:text-slate-50">{txt}</strong>);
    
    // Parse Inline Code
    parts = processPiece(parts, codeRegex, (txt) => (
      <code key={txt} className="bg-slate-100 dark:bg-slate-800 text-pink-600 dark:text-pink-400 font-mono text-xs px-1 py-0.5 rounded border border-slate-200/50 dark:border-slate-700/50">
        {txt}
      </code>
    ));

    return <>{parts}</>;
  };

  const docParts = parseContent(content);

  return (
    <div className="space-y-3 prose prose-slate max-w-none text-left">
      {docParts.map((part) => {
        if (part.type === 'code') {
          const isCopied = copiedId === part.id;
          return (
            <div key={part.id} className="my-3 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-900 text-slate-200 shadow-sm">
              <div className="flex items-center justify-between bg-slate-800/80 px-4 py-2 text-xs font-mono text-slate-400 select-none border-b border-slate-700/50">
                <span>{part.language || 'code'}</span>
                <button
                  onClick={() => handleCopyCode(part.content || '', part.id)}
                  className="flex items-center gap-1.5 hover:text-slate-100 transition-colors"
                  title="Salin Kode"
                >
                  {isCopied ? (
                    <>
                      <Check size={13} className="text-emerald-400 animate-scale" />
                      <span className="text-emerald-400">Tersalin!</span>
                    </>
                  ) : (
                    <>
                      <Copy size={13} />
                      <span>Salin</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="overflow-x-auto p-4 text-xs font-mono text-left scrollbar-thin scrollbar-thumb-slate-700">
                <code>{part.content}</code>
              </pre>
            </div>
          );
        } else {
          return <div key={part.id}>{renderTextWithInlineStyling(part.content || '')}</div>;
        }
      })}
    </div>
  );
}
