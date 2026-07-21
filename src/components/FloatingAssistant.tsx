import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Sparkles,
  FileText,
  MessageSquare,
  Globe2,
  ChevronRight,
  ChevronLeft,
  X,
  Send,
  Volume2,
  Download,
  AlertTriangle,
  Play,
  Pause,
} from "lucide-react";
import Markdown from "react-markdown";
import { ChatMessage, SUPPORTED_LANGUAGES } from "../types";

interface FloatingAssistantProps {
  documentText: string;
  documentTitle: string;
  onReplaceText: (translatedText: string, newTitle: string) => void;
}

export default function FloatingAssistant({
  documentText,
  documentTitle,
  onReplaceText,
}: FloatingAssistantProps) {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<"summary" | "chat" | "translate" | "premium">("summary");

  // Summary state
  const [summary, setSummary] = useState<string>("");
  const [isSummarizing, setIsSummarizing] = useState<boolean>(false);

  // Chat state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState<string>("");
  const [isChatSending, setIsChatSending] = useState<boolean>(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Translation state
  const [selectedLang, setSelectedLang] = useState<string>("Spanish");
  const [isTranslating, setIsTranslating] = useState<boolean>(false);
  const [translatedSnippet, setTranslatedSnippet] = useState<string>("");

  // Premium TTS state
  const [premiumText, setPremiumText] = useState<string>("");
  const [premiumVoice, setPremiumVoice] = useState<string>("Kore");
  const [isGeneratingTts, setIsGeneratingTts] = useState<boolean>(false);
  const [ttsAudioUrl, setTtsAudioUrl] = useState<string>("");
  const [isPlayingTts, setIsPlayingTts] = useState<boolean>(false);
  const premiumAudioRef = useRef<HTMLAudioElement | null>(null);

  // Error/Success state feedback
  const [errorText, setErrorText] = useState<string>("");

  // Auto-scroll chat to bottom
  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatMessages, isChatSending]);

  // Clean audio on unmount or tab change
  useEffect(() => {
    return () => {
      if (premiumAudioRef.current) {
        premiumAudioRef.current.pause();
        setIsPlayingTts(false);
      }
    };
  }, [activeTab]);

  // Pre-fill premium TTS text box when document text changes or when a summary is generated
  useEffect(() => {
    if (documentText) {
      setPremiumText(documentText.substring(0, 150) + "...");
    }
  }, [documentText]);

  // 1. Summarize Handler
  const handleSummarize = async () => {
    if (!documentText) {
      setErrorText("Please load a document first.");
      return;
    }
    setIsSummarizing(true);
    setErrorText("");
    try {
      const response = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: documentText }),
      });
      const data = await response.json();
      if (data.error) throw new Error(data.error);
      setSummary(data.summary);
    } catch (err: any) {
      setErrorText(err.message || "Failed to generate AI Summary.");
    } finally {
      setIsSummarizing(false);
    }
  };

  // 2. Chat Handler
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim() || !documentText) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: "user",
      content: inputMessage,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setChatMessages((prev) => [...prev, userMsg]);
    setInputMessage("");
    setIsChatSending(true);
    setErrorText("");

    try {
      const response = await fetch("/api/qa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentText: documentText,
          question: userMsg.content,
          chatHistory: chatMessages,
        }),
      });
      const data = await response.json();
      if (data.error) throw new Error(data.error);

      const modelMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: "model",
        content: data.answer,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setChatMessages((prev) => [...prev, modelMsg]);
    } catch (err: any) {
      setErrorText(err.message || "Error generating response.");
    } finally {
      setIsChatSending(false);
    }
  };

  // 3. Translate Handler
  const handleTranslate = async () => {
    if (!documentText) {
      setErrorText("Please load a document first.");
      return;
    }
    setIsTranslating(true);
    setErrorText("");
    try {
      const response = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: documentText, targetLanguage: selectedLang }),
      });
      const data = await response.json();
      if (data.error) throw new Error(data.error);

      setTranslatedSnippet(data.translatedText);
    } catch (err: any) {
      setErrorText(err.message || "Translation failed.");
    } finally {
      setIsTranslating(false);
    }
  };

  const applyTranslationToReader = () => {
    if (!translatedSnippet) return;
    onReplaceText(translatedSnippet, `${documentTitle} [Translated into ${selectedLang}]`);
    setTranslatedSnippet("");
    setIsOpen(false);
  };

  // 4. Premium TTS Handler
  const handleGeneratePremiumTts = async () => {
    if (!premiumText.trim()) return;
    setIsGeneratingTts(true);
    setErrorText("");
    setTtsAudioUrl("");
    setIsPlayingTts(false);

    try {
      const response = await fetch("/api/premium-tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: premiumText, voiceName: premiumVoice }),
      });
      const data = await response.json();
      if (data.error) throw new Error(data.error);

      // Convert Base64 output back to audio blob URL
      const binary = atob(data.base64Audio);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: "audio/wav" });
      const audioUrl = URL.createObjectURL(blob);
      setTtsAudioUrl(audioUrl);
    } catch (err: any) {
      setErrorText(err.message || "Failed to generate premium TTS.");
    } finally {
      setIsGeneratingTts(false);
    }
  };

  const togglePlayTts = () => {
    if (!ttsAudioUrl) return;
    if (!premiumAudioRef.current) {
      premiumAudioRef.current = new Audio(ttsAudioUrl);
      premiumAudioRef.current.onended = () => setIsPlayingTts(false);
    }

    if (isPlayingTts) {
      premiumAudioRef.current.pause();
      setIsPlayingTts(false);
    } else {
      premiumAudioRef.current.play();
      setIsPlayingTts(true);
    }
  };

  return (
    <>
      {/* Floating Pill on screen edge when closed */}
      <AnimatePresence>
        {!isOpen && (
          <motion.div
            id="floating-assistant-pill"
            initial={{ x: 100, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 100, opacity: 0 }}
            onClick={() => setIsOpen(true)}
            className="fixed right-0 top-1/3 z-50 flex items-center gap-2 pl-4 pr-3 py-3.5 rounded-l-2xl bg-gradient-to-r from-[#EB0029] to-[#FF3E5C] text-white shadow-xl cursor-pointer select-none hover:pl-5 transition-all group"
          >
            <div className="absolute left-1 top-1.5 w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
            <Sparkles size={18} className="animate-pulse" />
            <span className="text-xs font-bold tracking-wider uppercase pr-1">AI ASSISTANT</span>
            <ChevronLeft size={16} className="group-hover:translate-x-[-2px] transition-transform" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Slide-out Sidebar Drawer */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop Dimmer */}
            <motion.div
              id="sidebar-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-black z-40"
            />

            {/* Main Drawer Container */}
            <motion.div
              id="sidebar-drawer"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="fixed right-0 top-0 bottom-0 w-full sm:w-[480px] bg-[#0A0A0A] border-l border-neutral-900 z-50 flex flex-col shadow-2xl"
            >
              {/* Header */}
              <div className="flex items-center justify-between p-5 border-b border-neutral-900 bg-neutral-950/40">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 bg-[#EB0029]/10 rounded-lg text-[#EB0029]">
                    <Sparkles size={16} />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold tracking-wider text-neutral-100 uppercase">
                      OxygenOS AI Assistant
                    </h2>
                    <p className="text-[10px] text-neutral-400">Contextual intelligence engine</p>
                  </div>
                </div>

                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-lg bg-neutral-900 text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 transition"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Quick Tab Selectors */}
              <div className="grid grid-cols-4 border-b border-neutral-900 text-xs">
                {/* Summarize Tab */}
                <button
                  onClick={() => setActiveTab("summary")}
                  className={`py-3.5 flex flex-col items-center gap-1 font-medium transition-colors ${
                    activeTab === "summary"
                      ? "text-[#EB0029] bg-neutral-900/40 border-b-2 border-[#EB0029]"
                      : "text-neutral-400 hover:text-neutral-200"
                  }`}
                >
                  <FileText size={14} />
                  <span>Summary</span>
                </button>

                {/* Q&A Chat Tab */}
                <button
                  onClick={() => setActiveTab("chat")}
                  className={`py-3.5 flex flex-col items-center gap-1 font-medium transition-colors ${
                    activeTab === "chat"
                      ? "text-[#EB0029] bg-neutral-900/40 border-b-2 border-[#EB0029]"
                      : "text-neutral-400 hover:text-neutral-200"
                  }`}
                >
                  <MessageSquare size={14} />
                  <span>Chat Q&A</span>
                </button>

                {/* Translate Tab */}
                <button
                  onClick={() => setActiveTab("translate")}
                  className={`py-3.5 flex flex-col items-center gap-1 font-medium transition-colors ${
                    activeTab === "translate"
                      ? "text-[#EB0029] bg-neutral-900/40 border-b-2 border-[#EB0029]"
                      : "text-neutral-400 hover:text-neutral-200"
                  }`}
                >
                  <Globe2 size={14} />
                  <span>Translate</span>
                </button>

                {/* Premium Voice Tab */}
                <button
                  onClick={() => setActiveTab("premium")}
                  className={`py-3.5 flex flex-col items-center gap-1 font-medium transition-colors ${
                    activeTab === "premium"
                      ? "text-[#EB0029] bg-neutral-900/40 border-b-2 border-[#EB0029]"
                      : "text-neutral-400 hover:text-neutral-200"
                  }`}
                >
                  <Volume2 size={14} />
                  <span>Premium TTS</span>
                </button>
              </div>

              {/* Feedbacks / Errors panel */}
              {errorText && (
                <div className="mx-5 mt-4 p-3 rounded-xl bg-red-950/40 border border-red-900/40 flex items-start gap-2 text-xs text-red-400">
                  <AlertTriangle size={14} className="mt-0.5 flex-shrink-0" />
                  <span>{errorText}</span>
                </div>
              )}

              {/* Active Workspace Viewport */}
              <div className="flex-1 overflow-y-auto p-5 scrollbar-thin scrollbar-thumb-neutral-800">
                {/* TAB 1: SUMMARY */}
                {activeTab === "summary" && (
                  <div className="space-y-4">
                    {!summary && !isSummarizing ? (
                      <div className="flex flex-col items-center justify-center text-center py-12 space-y-4">
                        <div className="w-12 h-12 rounded-full bg-neutral-900/80 border border-neutral-800 flex items-center justify-center text-[#EB0029]">
                          <FileText size={20} />
                        </div>
                        <div>
                          <h4 className="text-sm font-semibold text-neutral-300">Generate AI Document Summary</h4>
                          <p className="text-xs text-neutral-500 max-w-[280px] mt-1">
                            Analyze document sections, extracting action items and core takeaway summaries.
                          </p>
                        </div>
                        <button
                          onClick={handleSummarize}
                          disabled={!documentText}
                          className="px-6 py-2.5 rounded-xl bg-[#EB0029] text-white text-xs font-bold shadow-lg hover:bg-[#EB0029]/90 transition disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          Generate Now
                        </button>
                      </div>
                    ) : isSummarizing ? (
                      <div className="flex flex-col items-center justify-center py-20 space-y-3">
                        <div className="w-8 h-8 border-2 border-neutral-800 border-t-[#EB0029] rounded-full animate-spin" />
                        <span className="text-xs text-neutral-400">Gemini is reading and structuring summary...</span>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">
                            AI GENERATED DOCUMENT SYNOPSIS
                          </span>
                          <button
                            onClick={handleSummarize}
                            className="text-xs text-[#EB0029] hover:underline font-medium flex items-center gap-1"
                          >
                            Regenerate
                          </button>
                        </div>
                        <div className="prose prose-invert prose-xs max-w-none text-neutral-300 bg-neutral-950/40 p-4 border border-neutral-900 rounded-2xl leading-relaxed text-sm markdown-body space-y-2">
                          <Markdown>{summary}</Markdown>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 2: CHAT Q&A */}
                {activeTab === "chat" && (
                  <div className="flex flex-col h-[400px] sm:h-[450px]">
                    <div className="flex-1 overflow-y-auto space-y-3 pr-1 scrollbar-thin">
                      {chatMessages.length === 0 ? (
                        <div className="flex flex-col items-center justify-center text-center py-12 space-y-3">
                          <div className="w-12 h-12 rounded-full bg-neutral-900/80 border border-neutral-800 flex items-center justify-center text-[#EB0029]">
                            <MessageSquare size={18} />
                          </div>
                          <div>
                            <h4 className="text-sm font-semibold text-neutral-300">Document Dialogue Chat</h4>
                            <p className="text-xs text-neutral-500 max-w-[280px] mt-1">
                              Ask any specific questions about the loaded document. The AI replies based exactly on context.
                            </p>
                          </div>
                        </div>
                      ) : (
                        chatMessages.map((msg) => (
                          <div
                            key={msg.id}
                            className={`flex flex-col max-w-[85%] ${
                              msg.role === "user" ? "ml-auto items-end" : "mr-auto items-start"
                            }`}
                          >
                            <div
                              className={`p-3 rounded-2xl text-xs leading-relaxed ${
                                msg.role === "user"
                                  ? "bg-[#EB0029] text-white rounded-tr-none"
                                  : "bg-neutral-900 text-neutral-200 rounded-tl-none border border-neutral-800/60"
                              }`}
                            >
                              <Markdown>{msg.content}</Markdown>
                            </div>
                            <span className="text-[9px] text-neutral-600 mt-1 px-1">{msg.timestamp}</span>
                          </div>
                        ))
                      )}

                      {isChatSending && (
                        <div className="flex items-center gap-2 mr-auto bg-neutral-900 border border-neutral-800/60 p-3 rounded-2xl rounded-tl-none max-w-[85%]">
                          <div className="flex gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-neutral-500 animate-bounce" />
                            <span className="w-1.5 h-1.5 rounded-full bg-neutral-500 animate-bounce delay-75" />
                            <span className="w-1.5 h-1.5 rounded-full bg-neutral-500 animate-bounce delay-150" />
                          </div>
                        </div>
                      )}
                      <div ref={chatBottomRef} />
                    </div>

                    {/* Chat Input form */}
                    <form onSubmit={handleSendMessage} className="mt-4 flex gap-2">
                      <input
                        type="text"
                        placeholder={documentText ? "Ask anything about the document..." : "Load a document first..."}
                        value={inputMessage}
                        onChange={(e) => setInputMessage(e.target.value)}
                        disabled={!documentText || isChatSending}
                        className="flex-1 bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2.5 text-xs text-neutral-200 focus:outline-none focus:border-[#EB0029] disabled:opacity-40"
                      />
                      <button
                        type="submit"
                        disabled={!documentText || !inputMessage.trim() || isChatSending}
                        className="p-2.5 bg-[#EB0029] text-white rounded-xl hover:bg-[#EB0029]/90 disabled:opacity-30 flex items-center justify-center transition"
                      >
                        <Send size={14} />
                      </button>
                    </form>
                  </div>
                )}

                {/* TAB 3: TRANSLATE */}
                {activeTab === "translate" && (
                  <div className="space-y-4">
                    <div className="p-4 bg-neutral-950 rounded-2xl border border-neutral-900 space-y-4">
                      <div className="space-y-2">
                        <label className="text-xs text-neutral-400 font-semibold uppercase">
                          TARGET TRANSLATION LANGUAGE
                        </label>
                        <select
                          value={selectedLang}
                          onChange={(e) => setSelectedLang(e.target.value)}
                          className="w-full bg-neutral-900 border border-neutral-800 text-xs text-neutral-300 rounded-xl px-3 py-2.5 outline-none"
                        >
                          {SUPPORTED_LANGUAGES.map((lang) => (
                            <option key={lang.code} value={lang.code}>
                              {lang.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <button
                        onClick={handleTranslate}
                        disabled={!documentText || isTranslating}
                        className="w-full py-2.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-950 text-xs font-bold transition flex items-center justify-center gap-1.5 disabled:opacity-30"
                      >
                        {isTranslating ? (
                          <>
                            <div className="w-3.5 h-3.5 border-2 border-neutral-300 border-t-neutral-950 rounded-full animate-spin" />
                            <span>Translating...</span>
                          </>
                        ) : (
                          <>
                            <Globe2 size={14} />
                            <span>Translate Document</span>
                          </>
                        )}
                      </button>
                    </div>

                    {translatedSnippet && (
                      <div className="space-y-3 bg-neutral-950/40 border border-neutral-900 p-4 rounded-2xl">
                        <div className="flex items-center justify-between text-xs font-bold text-neutral-400">
                          <span>TRANSLATION RESULT PREVIEW</span>
                          <span className="text-[#EB0029]">{selectedLang}</span>
                        </div>
                        <div className="text-xs text-neutral-300 leading-relaxed max-h-40 overflow-y-auto pr-1">
                          {translatedSnippet}
                        </div>
                        <button
                          onClick={applyTranslationToReader}
                          className="w-full py-2 bg-[#EB0029]/10 hover:bg-[#EB0029]/20 border border-[#EB0029]/20 text-[#EB0029] text-xs font-semibold rounded-xl transition"
                        >
                          Load in Active Reader & Read Aloud
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 4: PREMIUM STUDIO TTS */}
                {activeTab === "premium" && (
                  <div className="space-y-4">
                    <div className="p-4 bg-neutral-950 rounded-2xl border border-neutral-900 space-y-4">
                      <div className="space-y-2">
                        <label className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">
                          STUDIO VOICE SELECTION
                        </label>
                        <select
                          value={premiumVoice}
                          onChange={(e) => setPremiumVoice(e.target.value)}
                          className="w-full bg-neutral-900 border border-neutral-800 text-xs text-neutral-300 rounded-xl px-3 py-2.5 outline-none"
                        >
                          <option value="Kore">Kore (Male - Standard Deep)</option>
                          <option value="Puck">Puck (Male - Crisp/British)</option>
                          <option value="Charon">Charon (Female - Natural Warm)</option>
                          <option value="Fenrir">Fenrir (Male - Dramatic Dark)</option>
                          <option value="Zephyr">Zephyr (Female - Bright Clear)</option>
                        </select>
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">
                          SPEECH TEXT CONTENT (MAX 600 CHR)
                        </label>
                        <textarea
                          placeholder="Type or edit text to speak..."
                          value={premiumText}
                          onChange={(e) => setPremiumText(e.target.value)}
                          maxLength={600}
                          className="w-full h-24 bg-neutral-900 border border-neutral-800 rounded-xl p-3 text-xs text-neutral-300 focus:outline-none focus:border-[#EB0029]"
                        />
                        <div className="flex justify-end text-[10px] text-neutral-500 font-semibold">
                          {premiumText.length}/600 characters
                        </div>
                      </div>

                      <button
                        onClick={handleGeneratePremiumTts}
                        disabled={!premiumText.trim() || isGeneratingTts}
                        className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#EB0029] to-[#FF3E5C] text-white text-xs font-bold transition flex items-center justify-center gap-1.5 disabled:opacity-30"
                      >
                        {isGeneratingTts ? (
                          <>
                            <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            <span>Generating Studio Voice...</span>
                          </>
                        ) : (
                          <>
                            <Volume2 size={14} />
                            <span>Generate Premium Voice</span>
                          </>
                        )}
                      </button>
                    </div>

                    {ttsAudioUrl && (
                      <div className="p-4 bg-neutral-950/80 border border-neutral-900 rounded-2xl flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <button
                            onClick={togglePlayTts}
                            className="p-2.5 rounded-full bg-[#EB0029] text-white hover:bg-[#EB0029]/90 transition"
                          >
                            {isPlayingTts ? <Pause size={14} /> : <Play size={14} fill="currentColor" />}
                          </button>
                          <div>
                            <span className="text-xs font-bold text-neutral-200">Studio Voice Generated</span>
                            <p className="text-[10px] text-neutral-500 mt-0.5">Voice Profile: {premiumVoice}</p>
                          </div>
                        </div>

                        <a
                          href={ttsAudioUrl}
                          download={`studio-voice-${premiumVoice}.wav`}
                          className="p-2 rounded-lg bg-neutral-900 text-neutral-400 hover:text-neutral-200 transition border border-neutral-800"
                        >
                          <Download size={14} />
                        </a>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
