import React, { useEffect, useRef, useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Volume2, Play, CornerDownLeft, Eye, Navigation } from "lucide-react";

interface DocumentViewerProps {
  title: string;
  text: string;
  currentSentenceIndex: number;
  isPlaying: boolean;
  onSentenceClick: (index: number) => void;
  isLoading: boolean;
}

export default function DocumentViewer({
  title,
  text,
  currentSentenceIndex,
  isPlaying,
  onSentenceClick,
  isLoading,
}: DocumentViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState<boolean>(true);

  // Parse text into sentences and table rows safely
  const sentences = useMemo(() => {
    if (!text) return [];
    const lines = text.split(/\r?\n/);
    const result: string[] = [];
    
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      
      // Skip Markdown table divider rows, e.g. |---|---| or | :--- | ---: |
      if (/^\|?\s*[-:]+\s*(?:\|\s*[-:]+\s*)*\|?$/.test(trimmed)) {
        continue;
      }
      
      if (trimmed.includes("|")) {
        // It is a table row! Treat the entire row as a single cohesive unit
        result.push(trimmed);
      } else {
        // It's standard text. Let's split it into sentences using standard punctuation
        const matches = trimmed.match(/[^.!?]+[.!?]+(\s+|$)|[^.!?]+$/g);
        if (matches) {
          for (const m of matches) {
            const s = m.trim();
            if (s.length > 0) {
              result.push(s);
            }
          }
        } else {
          result.push(trimmed);
        }
      }
    }
    return result;
  }, [text]);

  // Compute precise reading progress
  const progressPercent = useMemo(() => {
    if (sentences.length === 0) return 0;
    if (currentSentenceIndex < 0) return 0;
    return Math.round(((currentSentenceIndex + 1) / sentences.length) * 100);
  }, [sentences, currentSentenceIndex]);

  // Handle auto-scroll to active sentence if enabled
  useEffect(() => {
    if (autoScroll && currentSentenceIndex >= 0 && containerRef.current) {
      const activeElement = containerRef.current.querySelector(
        `[data-sentence-index="${currentSentenceIndex}"]`
      );
      if (activeElement) {
        activeElement.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }
    }
  }, [currentSentenceIndex, autoScroll]);

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 bg-neutral-950/60 rounded-2xl border border-neutral-800/60 backdrop-blur-md overflow-hidden shadow-2xl">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between px-6 py-4 gap-3 border-b border-neutral-800/80 bg-neutral-900/40">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-[#EB0029] animate-pulse" />
          <h2 className="text-sm font-semibold tracking-wide text-neutral-300 uppercase truncate max-w-[200px] sm:max-w-[280px]" title={title}>
            {title || "No Document Loaded"}
          </h2>
        </div>
        
        {/* Navigation, Progress Metrics and AutoScroll controllers */}
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
          {sentences.length > 0 && (
            <div className="text-[11px] text-neutral-400 font-bold tracking-wider bg-neutral-900/80 px-2.5 py-1 rounded-full border border-neutral-800 flex items-center gap-1.5">
              <span>READING:</span>
              <span className="text-[#FF3E5C] font-extrabold">{progressPercent}%</span>
              <span className="text-neutral-600">({currentSentenceIndex >= 0 ? currentSentenceIndex + 1 : 0}/{sentences.length})</span>
            </div>
          )}

          {/* Toggle for Auto-Scroll feature */}
          <div className="flex items-center gap-1.5 bg-neutral-900/80 px-3 py-1.5 rounded-xl border border-neutral-800 select-none">
            <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wide">Auto-Scroll</span>
            <button
              onClick={() => setAutoScroll(!autoScroll)}
              className={`w-8 h-4.5 rounded-full p-0.5 transition-colors duration-300 outline-none flex items-center ${
                autoScroll ? "bg-[#EB0029]" : "bg-neutral-800"
              }`}
              title={autoScroll ? "Disable Auto-Scroll" : "Enable Auto-Scroll"}
            >
              <div
                className={`w-3.5 h-3.5 rounded-full bg-white shadow-md transition-transform duration-300 ease-out ${
                  autoScroll ? "translate-x-3.5" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Progress Bar indicator */}
      {sentences.length > 0 && (
        <div className="w-full h-[3px] bg-neutral-900 relative flex-shrink-0">
          <div
            className="h-full bg-gradient-to-r from-[#EB0029] to-[#FF3E5C] shadow-[0_0_8px_rgba(235,0,41,0.6)] transition-all duration-300 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      )}

      {/* Main content body */}
      <div
        ref={containerRef}
        id="document-text-container"
        className="flex-1 overflow-y-auto px-6 py-8 space-y-6 scrollbar-thin scrollbar-thumb-neutral-800"
      >
        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-64 space-y-4">
            <div className="w-10 h-10 border-2 border-neutral-800 border-t-[#EB0029] rounded-full animate-spin" />
            <p className="text-sm text-neutral-400 font-medium">Gemini is parsing document layout...</p>
          </div>
        ) : sentences.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center px-4 space-y-4">
            <div className="w-12 h-12 rounded-full bg-neutral-900 flex items-center justify-center border border-neutral-800 text-neutral-500">
              <Play size={20} />
            </div>
            <div>
              <p className="text-base text-neutral-300 font-medium">No text content available</p>
              <p className="text-xs text-neutral-500 mt-1">Upload a PDF or TXT document, or enter a URL above to begin.</p>
            </div>
          </div>
        ) : (
          <div className="leading-relaxed text-lg tracking-wide space-y-4 selection:bg-[#EB0029]/30">
            {sentences.map((sentence, index) => {
              const isActive = index === currentSentenceIndex;
              const isTableRow = sentence.includes("|");

              if (isTableRow) {
                const rawCells = sentence.split("|").map((c) => c.trim());
                // Filter out empty ends if it starts/ends with pipe
                const cells = rawCells.filter((_, idx) => {
                  if (idx === 0 && rawCells[0] === "") return false;
                  if (idx === rawCells.length - 1 && rawCells[rawCells.length - 1] === "") return false;
                  return true;
                });

                const isHeader = cells.some((c) =>
                  /\b(type|symbol|description|example|header|value|formula)\b/gi.test(c)
                );

                return (
                  <div
                    key={index}
                    data-sentence-index={index}
                    onClick={() => onSentenceClick(index)}
                    className={`block w-full rounded-xl border transition-all duration-300 my-2 cursor-pointer p-3 overflow-x-auto ${
                      isActive
                        ? "bg-[#EB0029]/10 border-[#EB0029] text-[#FF3E5C]"
                        : isHeader
                        ? "bg-neutral-900/60 border-neutral-800 text-neutral-300 font-semibold"
                        : "bg-neutral-900/30 border-neutral-800/40 text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900/60"
                    }`}
                    title="Click to read this row"
                  >
                    <div className="flex items-center min-w-[500px] gap-4 text-sm divide-x divide-neutral-800">
                      {cells.map((cell, cIdx) => (
                        <div key={cIdx} className={`flex-1 px-3 py-1 ${cIdx === 0 ? "" : "pl-4"}`}>
                          {cell}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              }

              return (
                <span
                  key={index}
                  data-sentence-index={index}
                  onClick={() => onSentenceClick(index)}
                  className={`inline mr-2 rounded-md px-1.5 py-0.5 cursor-pointer transition-all duration-300 select-text ${
                    isActive
                      ? "bg-[#EB0029]/15 text-[#FF3E5C] font-semibold border-b-2 border-[#EB0029] shadow-sm shadow-[#EB0029]/10"
                      : "text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900/60"
                  }`}
                  title="Click to start reading from here"
                >
                  {sentence}
                  {isActive && isPlaying && (
                    <span className="inline-flex items-center ml-1 align-middle text-[#EB0029]">
                      <Volume2 size={14} className="animate-bounce" />
                    </span>
                  )}
                </span>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer Hint */}
      {sentences.length > 0 && (
        <div className="px-6 py-2 bg-neutral-900/20 border-t border-neutral-900/60 flex items-center justify-between text-[11px] text-neutral-500">
          <div className="flex items-center gap-1.5">
            <CornerDownLeft size={10} />
            <span>Click on any sentence to skip direct to reading it</span>
          </div>
          <div className="hidden sm:flex items-center gap-2">
            <span>Progress: {progressPercent}%</span>
            <span>•</span>
            <span>Auto-Scroll: {autoScroll ? "ON" : "OFF"}</span>
          </div>
        </div>
      )}
    </div>
  );
}
