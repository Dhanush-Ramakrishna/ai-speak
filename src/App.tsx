import React, { useState, useEffect, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  FileText,
  Upload,
  Globe2,
  FileCheck,
  Play,
  RotateCcw,
  Sparkles,
  Link,
  BookOpen,
  CheckCircle,
  HelpCircle,
  AlertCircle,
  Plus,
} from "lucide-react";
import { DocumentData } from "./types";
import DocumentViewer from "./components/DocumentViewer";
import ControlPanel from "./components/ControlPanel";
import FloatingAssistant from "./components/FloatingAssistant";

// Elegant preloaded sample documents so the application is immediately interactive
const SAMPLE_DOCS: DocumentData[] = [
  {
    id: "sample-1",
    title: "OxygenOS AI & The Future of Operating Systems",
    type: "sample",
    size: "1.2 KB",
    createdAt: "Just now",
    text: `OxygenOS has introduced deep, integrated AI capabilities that transform standard smart devices into contextual reading assistants. At the heart of this innovation is AI Speak, an operating-system level feature designed to read articles, books, and documents aloud with ultra-natural speech profiles. By coupling multimodal AI models with hardware-optimized speech-to-text and text-to-speech engines, the user experience becomes completely friction-free. Users can seamlessly pause, fast-forward, adjust pitch, or translate the active document into dozens of global languages. Furthermore, the system extracts critical insights, summaries, and action items in real-time, functioning as a fully interactive document dialogue assistant. As operating systems move closer to agentic architectures, features like AI Speak represent the bridge between raw artificial intelligence and daily human productivity.`,
  },
  {
    id: "sample-2",
    title: "The Art of Coffee and Roasting Science",
    type: "sample",
    size: "1.1 KB",
    createdAt: "Just now",
    text: `Coffee roasting is both an intricate art and a precise chemical science. The process begins with raw green coffee beans, which are loaded into a heated rotating drum. As the beans absorb thermal energy, their moisture evaporates, turning the beans a light yellow color while releasing a sweet, hay-like aroma. Around 196 degrees Celsius, the beans undergo a dramatic physical reaction known as the first crack. The beans expand in size and release steam with a distinct popping sound. At this stage, complex Maillard reactions and sugar caramelization are rapidly occurring, developing the rich chocolate, caramel, and fruity flavor compounds we love. Light roasts are dropped immediately after the first crack to preserve delicate origin notes. Darker roasts are roasted longer, sometimes reaching a second crack, where oils rise to the bean surface, yielding a bold, smoky body with low acidity.`,
  },
  {
    id: "sample-3",
    title: "Hypothesis Testing & Mathematical Formulations",
    type: "sample",
    size: "1.6 KB",
    createdAt: "Just now",
    text: `Hypothesis testing is an essential part of scientific inquiry and decision making under uncertainty. To understand how statistical testing works, we formulate a null hypothesis and an alternative hypothesis.

| Hypothesis Type | Symbol | Description | Example |
| Null Hypothesis | H0 | No change or no effect | The mean profit = $50,000 |
| Alternative Hypothesis | H1 or Ha | Change or effect exists | The mean profit ≠ $50,000 |

The form of the alternative hypothesis determines the exact type of test we run:
- Two-tailed test: H1: parameter ≠ value (tests for any difference)
- Left-tailed test: H1: parameter < value (tests for decrease)
- Right-tailed test: H1: parameter > value (tests for increase)

In many fields of engineering and science, we also compute statistical parameters involving square roots. For instance, the standard error is calculated as the standard deviation divided by the square root of the sample size: SE = σ / sqrt(n). 

Another critical formula is the z-score of the sample mean, which tells us how many standard deviations the sample mean is from the hypothesized population mean μ0: z = (x̅ - μ0) / (σ / √n). 

When working with proportions, the test statistic is calculated using the following formula. Test statistic for proportion: z = \frac{\hat{p} - p_0}{\sqrt{\frac{p_0(1-p_0)}{n}}} = \frac{0.65 - 0.60}{\sqrt{\frac{0.60 \times 0.40}{100}}} = \frac{0.05}{0.049} \approx 1.02.

If the p-value is less than the significance level α, we reject the null hypothesis H0 in favor of the alternative hypothesis Ha.`,
  }
];

/**
 * Utility function to clean up documents or sentences specifically for the TTS Engine
 * so they sound exceptionally natural, removing raw visual markers, bracketed references,
 * stray symbols, and awkward page labels, while translating math formulas (e.g. square roots,
 * exponents, equations), hypothesis notation (e.g., H0, Ha), statistical indicators,
 * and tabular writings into natural spoken words.
 */
function cleanTextForSpeech(text: string): string {
  if (!text) return "";
  
  // If this is a table row with pipes, let's translate it into a natural descriptive spoken sentence first
  if (text.includes("|")) {
    const rawCells = text.split("|").map((c) => c.trim());
    const cells = rawCells.filter((_, idx) => {
      if (idx === 0 && rawCells[0] === "") return false;
      if (idx === rawCells.length - 1 && rawCells[rawCells.length - 1] === "") return false;
      return true;
    });

    if (cells.length > 1) {
      // Check if it's a header row
      const isHeader = cells.some((c) =>
        /\b(type|symbol|description|example|header|value|formula)\b/gi.test(c)
      );
      if (isHeader) {
        // Clean each cell individually
        const cleanedHeaders = cells.map((c) => cleanTextForSpeech(c)).join(", ");
        return `Table columns are: ${cleanedHeaders}.`;
      } else {
        const cleanCells = cells.map((c) => cleanTextForSpeech(c));
        
        // Match specific known patterns for the Hypotheses table to sound perfect:
        const firstLower = cleanCells[0].toLowerCase();
        if (firstLower.includes("null hypothesis")) {
          return `Null Hypothesis, represented by symbol null hypothesis. Description: ${cleanCells[2]}. Example: ${cleanCells[3]}.`;
        }
        if (firstLower.includes("alternative hypothesis")) {
          return `Alternative Hypothesis, represented by symbol alternative hypothesis. Description: ${cleanCells[2]}. Example: ${cleanCells[3]}.`;
        }

        // Generic beautiful fallback for table rows
        const [first, ...rest] = cleanCells;
        return `${first}. Details are: ${rest.join(". ")}.`;
      }
    }
  }

  let clean = text;

  // --- LaTeX & ADVANCED MATHEMATICS SUPPORT (e.g. Test statistics, p-hat, fraction notation) ---
  // Recursively resolve \frac{A}{B} to "A over B" to handle nested fractions perfectly
  let lastState = "";
  while (clean !== lastState) {
    lastState = clean;
    clean = clean.replace(/\\frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/gi, " $1 over $2 ");
  }

  // Support LaTeX multiplication notation and general times symbols
  clean = clean.replace(/\\times/gi, " times ");
  clean = clean.replace(/\\cdot/gi, " times ");
  clean = clean.replace(/\\approx/gi, " is approximately equal to ");

  // p-hat symbols and variants
  clean = clean.replace(/\\hat\{p\}/gi, " p hat ");
  clean = clean.replace(/\\hat\s+p\b/gi, " p hat ");
  clean = clean.replace(/p̂/g, " p hat ");

  // x-bar LaTeX symbols
  clean = clean.replace(/\\bar\{x\}/gi, " x-bar ");
  clean = clean.replace(/\\bar\s+x\b/gi, " x-bar ");

  // Subscript variables (e.g., p_0, p_1, p_a)
  clean = clean.replace(/\bp_0\b|\bp_\{0\}\b/gi, " p naught ");
  clean = clean.replace(/\bp_1\b|\bp_\{1\}\b/gi, " p alternative ");
  clean = clean.replace(/\bp_a\b|\bp_\{a\}\b/gi, " p alternative ");
  clean = clean.replace(/\bp_hat\b/gi, " p hat ");

  // Implicit multiplication: e.g. p_0(1-p_0) -> p_0 times the quantity (1-p_0)
  // Let's replace any variable or number directly adjacent to parentheses:
  // e.g., 0.60(0.40) or p(1-p) or n(x)
  clean = clean.replace(/([a-zA-Z0-9_̂\-]+)\s*\(([^)]+)\)/g, " $1 times the quantity $2 ");
  // Also match multiple parenthesis blocks like (0.60)(0.40) -> 0.60 times 0.40
  clean = clean.replace(/\(([^)]+)\)\s*\(([^)]+)\)/g, " $1 times $2 ");

  // z-score equation styling
  clean = clean.replace(/\bz\s*=\s*/gi, " z score equals ");

  // --- 1. PRE-CLEANING TABLES ---
  // Remove markdown table divider rows (e.g., |---|---| or | :--- | ---: |)
  clean = clean.replace(/\|\s*[-:]+\s*(?:\|\s*[-:]+\s*)*\|/g, " ");
  // Replace remaining table pipes | with a comma and space for natural pausing
  clean = clean.replace(/\|/g, ", ");

  // --- 2. HYPOTHESIS TESTING TERMS ---
  clean = clean.replace(/\b[Hh]_?0\b/g, " null hypothesis ");
  clean = clean.replace(/\b[Hh]_?[1aA]\b/g, " alternative hypothesis ");
  
  // Statistical hypothesis symbols
  clean = clean.replace(/μ_?0/g, " null mean ");
  clean = clean.replace(/μ_?[1aA]/g, " alternative mean ");
  clean = clean.replace(/p_?[-_]?value/gi, " p-value ");

  // --- 3. SQUARE ROOTS & POWER ROOTS ---
  // LaTeX style: \sqrt{expression} -> square root of expression
  clean = clean.replace(/\\sqrt\{([^}]+)\}/g, " square root of $1 ");
  // Function style: sqrt(expression) -> square root of expression
  clean = clean.replace(/\bsqrt\s*\(\s*([^)]+)\)/gi, " square root of $1 ");
  // Unicode symbol: √expression or √(expression)
  clean = clean.replace(/√\s*\(\s*([^)]+)\)/g, " square root of $1 ");
  clean = clean.replace(/√\s*([a-zA-Z0-9]+)/g, " square root of $1 ");

  // Exponents/Powers: e.g. x^2 -> x squared, x^3 -> x cubed, x^4 -> x to the power of 4
  clean = clean.replace(/([a-zA-Z0-9]+)\^2\b/g, " $1 squared ");
  clean = clean.replace(/([a-zA-Z0-9]+)\^3\b/g, " $1 cubed ");
  clean = clean.replace(/([a-zA-Z0-9]+)\^([0-9nN]+)\b/g, " $1 to the power of $2 ");

  // --- 4. GREEK & STATISTICAL SYMBOLS ---
  clean = clean.replace(/[μµ]/g, " mean "); // mu commonly stands for mean in stats
  clean = clean.replace(/[σ]/g, " standard deviation "); // sigma
  clean = clean.replace(/[α]/g, " significance level alpha "); // alpha
  clean = clean.replace(/[β]/g, " beta ");
  clean = clean.replace(/[χ]_?2|[χ]\^2/g, " chi squared ");
  clean = clean.replace(/[θ]/g, " theta ");
  clean = clean.replace(/[λ]/g, " lambda ");
  clean = clean.replace(/[Δδ]/g, " delta ");
  clean = clean.replace(/[π]/g, " pi ");
  clean = clean.replace(/[Σ]/g, " sum of ");
  clean = clean.replace(/[∞]/g, " infinity ");
  clean = clean.replace(/[x̄x̅]/g, " x-bar ");

  // --- 5. MATH COMPARISONS & OPERATORS ---
  clean = clean.replace(/±/g, " plus or minus ");
  clean = clean.replace(/≠/g, " is not equal to ");
  clean = clean.replace(/≈/g, " is approximately equal to ");
  clean = clean.replace(/≤/g, " is less than or equal to ");
  clean = clean.replace(/≥/g, " is greater than or equal to ");
  clean = clean.replace(/</g, " is less than ");
  clean = clean.replace(/>/g, " is greater than ");
  clean = clean.replace(/=/g, " equals ");
  clean = clean.replace(/%/g, " percent ");

  // Basic operators inside numbers to prevent raw character pronunciation
  // e.g. "5 + 3" -> "5 plus 3"
  clean = clean.replace(/(\d+)\s*\+\s*(\d+)/g, "$1 plus $2");
  clean = clean.replace(/(\d+)\s*[\*×]\s*(\d+)/g, "$1 times $2");
  clean = clean.replace(/(\d+)\s*[\/÷]\s*(\d+)/g, "$1 divided by $2");

  // --- 6. STANDARD VISUAL CLEANUP ---
  // Remove bracketed citations or standalone brackets (e.g., "[12]", "[page 4]", "(Table 2)")
  clean = clean.replace(/\[\d+\]/g, "");
  clean = clean.replace(/\[[Pp]age\s+\d+\]/gi, "");
  
  // Remove standard page indicators like "Page 12", "page 4", etc.
  clean = clean.replace(/\b[Pp]age\s+\d+\b/gi, "");

  // Convert dollars intelligently: e.g. $250 -> 250 dollars
  clean = clean.replace(/\$(\d+(?:\.\d+)?)/g, "$1 dollars");
  // Remove any remaining stray dollars symbols
  clean = clean.replace(/\$/g, "");

  // Remove stars/asterisks (commonly used for markdown emphasis like **bold** or *italic*)
  clean = clean.replace(/\*/g, " ");

  // Remove hashtags/pound signs
  clean = clean.replace(/#/g, " ");

  // Remove braces/brackets themselves but keep the content inside (if not stripped by citation cleaning)
  clean = clean.replace(/[\[\]\(\)\{\}]/g, " ");

  // Handle hyphens and dashes: replace with spaces to introduce natural timing pauses instead of literal words
  clean = clean.replace(/[-—–]+/g, " ");

  // Clean up multiple spaces
  clean = clean.replace(/\s+/g, " ").trim();

  return clean;
}

export default function App() {
  // Document and file processing states
  const [documents, setDocuments] = useState<DocumentData[]>(SAMPLE_DOCS);
  const [activeDocId, setActiveDocId] = useState<string>("sample-1");
  const [isUrlLoading, setIsUrlLoading] = useState<boolean>(false);
  const [isPdfLoading, setIsPdfLoading] = useState<boolean>(false);
  const [urlInput, setUrlInput] = useState<string>("");
  const [dragActive, setDragActive] = useState<boolean>(false);

  // Speech synthesis configuration states
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentSentenceIndex, setCurrentSentenceIndex] = useState<number>(-1);
  const [speed, setSpeed] = useState<number>(1.0);
  const [volume, setVolume] = useState<number>(0.9);

  // App notification banner
  const [notification, setNotification] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);

  // Keep a reference to the active speech synthesis utterance
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Get active document data
  const activeDoc = useMemo(() => {
    return documents.find((doc) => doc.id === activeDocId) || null;
  }, [documents, activeDocId]);

  // Parse active document into sentence array
  const sentences = useMemo(() => {
    if (!activeDoc || !activeDoc.text) return [];
    const lines = activeDoc.text.split(/\r?\n/);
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
  }, [activeDoc]);

  // Fetch native browser voices on mount
  useEffect(() => {
    const loadVoices = () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        const availableVoices = window.speechSynthesis.getVoices();
        // Filter some popular clean english/global voices for display
        const sorted = [...availableVoices].sort((a, b) => {
          if (a.lang.startsWith("en") && !b.lang.startsWith("en")) return -1;
          if (!a.lang.startsWith("en") && b.lang.startsWith("en")) return 1;
          return a.name.localeCompare(b.name);
        });
        setVoices(sorted);

        // Auto-select first English voice if available, otherwise just first voice
        if (sorted.length > 0 && !selectedVoice) {
          const englishVoice = sorted.find((v) => v.lang.startsWith("en-US") || v.lang.startsWith("en"));
          setSelectedVoice(englishVoice || sorted[0]);
        }
      }
    };

    loadVoices();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }

    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Show temporary notifications
  const triggerNotification = (message: string, type: "success" | "error" | "info" = "success") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4500);
  };

  // Main speech player loop
  const speakSentence = (index: number) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      triggerNotification("Speech synthesis is not supported in this browser.", "error");
      return;
    }

    window.speechSynthesis.cancel();

    if (index < 0 || index >= sentences.length) {
      setIsPlaying(false);
      setCurrentSentenceIndex(-1);
      return;
    }

    setCurrentSentenceIndex(index);
    const textToSpeak = cleanTextForSpeech(sentences[index]);
    
    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }
    utterance.rate = speed;
    utterance.volume = volume;

    utterance.onend = () => {
      // Automatically advance to the next sentence
      if (index + 1 < sentences.length) {
        speakSentence(index + 1);
      } else {
        setIsPlaying(false);
        setCurrentSentenceIndex(-1);
        triggerNotification("Reading completed", "success");
      }
    };

    utterance.onerror = (e) => {
      console.warn("SpeechSynthesis utterance error:", e);
      // Don't error out on clean cancel
      if (e.error !== "interrupted") {
        setIsPlaying(false);
      }
    };

    activeUtteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  };

  // Playback Control Handlers
  const handlePlayPause = () => {
    if (!activeDoc) return;

    if (isPlaying) {
      // Pause
      window.speechSynthesis.cancel();
      setIsPlaying(false);
    } else {
      // Play / Resume
      setIsPlaying(true);
      const startFrom = currentSentenceIndex >= 0 ? currentSentenceIndex : 0;
      speakSentence(startFrom);
    }
  };

  const handleNext = () => {
    if (sentences.length === 0) return;
    const nextIndex = currentSentenceIndex + 1;
    if (nextIndex < sentences.length) {
      if (isPlaying) {
        speakSentence(nextIndex);
      } else {
        setCurrentSentenceIndex(nextIndex);
      }
    }
  };

  const handlePrev = () => {
    if (sentences.length === 0) return;
    const prevIndex = currentSentenceIndex - 1;
    if (prevIndex >= 0) {
      if (isPlaying) {
        speakSentence(prevIndex);
      } else {
        setCurrentSentenceIndex(prevIndex);
      }
    }
  };

  const handleRestart = () => {
    if (sentences.length === 0) return;
    if (isPlaying) {
      speakSentence(0);
    } else {
      setCurrentSentenceIndex(0);
    }
  };

  const handleSentenceClick = (index: number) => {
    if (isPlaying) {
      speakSentence(index);
    } else {
      setCurrentSentenceIndex(index);
    }
  };

  // Update speed/volume/voice dynamically
  const handleSpeedChange = (newSpeed: number) => {
    setSpeed(newSpeed);
    if (isPlaying && currentSentenceIndex >= 0) {
      // Restart current sentence with new rate instantly
      speakSentence(currentSentenceIndex);
    }
  };

  const handleVoiceChange = (voiceName: string) => {
    const voice = voices.find((v) => v.name === voiceName);
    if (voice) {
      setSelectedVoice(voice);
      if (isPlaying && currentSentenceIndex >= 0) {
        // Restart current sentence with new voice instantly
        speakSentence(currentSentenceIndex);
      }
    }
  };

  // Web URL Scraper Trigger
  const handleFetchUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;

    setIsUrlLoading(true);
    triggerNotification("Fetching webpage content...", "info");

    try {
      const response = await fetch("/api/fetch-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: urlInput }),
      });
      const data = await response.json();

      if (data.error) throw new Error(data.error);

      const newDoc: DocumentData = {
        id: `url-${Date.now()}`,
        title: data.title || "Webpage Article",
        text: data.text,
        type: "url",
        createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      setDocuments((prev) => [newDoc, ...prev]);
      setActiveDocId(newDoc.id);
      setCurrentSentenceIndex(-1);
      window.speechSynthesis.cancel();
      setIsPlaying(false);
      setUrlInput("");
      triggerNotification("Webpage fetched and processed via Gemini!", "success");
    } catch (error: any) {
      triggerNotification(error.message || "Failed to process webpage URL", "error");
    } finally {
      setIsUrlLoading(false);
    }
  };

  // Drag and drop events
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      await processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      await processFile(e.target.files[0]);
    }
  };

  // Parse Text or PDF document
  const processFile = async (file: File) => {
    const fileType = file.name.split(".").pop()?.toLowerCase();
    
    if (fileType === "txt") {
      const reader = new FileReader();
      reader.onload = (e) => {
        const textContent = e.target?.result as string;
        if (!textContent.trim()) {
          triggerNotification("The uploaded text file is empty.", "error");
          return;
        }

        const newDoc: DocumentData = {
          id: `txt-${Date.now()}`,
          title: file.name,
          text: textContent,
          type: "text",
          size: `${(file.size / 1024).toFixed(1)} KB`,
          createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        };

        setDocuments((prev) => [newDoc, ...prev]);
        setActiveDocId(newDoc.id);
        setCurrentSentenceIndex(-1);
        window.speechSynthesis.cancel();
        setIsPlaying(false);
        triggerNotification(`Text document "${file.name}" loaded successfully!`, "success");
      };
      reader.readAsText(file);
    } else if (fileType === "pdf") {
      setIsPdfLoading(true);
      triggerNotification("Sending PDF to Gemini for visual layout analysis & layout OCR...", "info");

      try {
        // Convert file to Base64
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const raw = reader.result as string;
            const cleanBase64 = raw.split(",")[1];
            resolve(cleanBase64);
          };
          reader.onerror = (err) => reject(err);
          reader.readAsDataURL(file);
        });

        const response = await fetch("/api/parse-pdf", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pdfBase64: base64 }),
        });
        const data = await response.json();

        if (data.error) throw new Error(data.error);

        if (!data.text || !data.text.trim()) {
          throw new Error("No readable text could be extracted from PDF.");
        }

        const newDoc: DocumentData = {
          id: `pdf-${Date.now()}`,
          title: file.name,
          text: data.text,
          type: "pdf",
          size: `${(file.size / 1024 / 1024).toFixed(1)} MB`,
          createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        };

        setDocuments((prev) => [newDoc, ...prev]);
        setActiveDocId(newDoc.id);
        setCurrentSentenceIndex(-1);
        window.speechSynthesis.cancel();
        setIsPlaying(false);
        triggerNotification(`PDF "${file.name}" parsed beautifully with Gemini OCR!`, "success");
      } catch (err: any) {
        triggerNotification(err.message || "Failed to parse PDF document", "error");
      } finally {
        setIsPdfLoading(false);
      }
    } else {
      triggerNotification("Unsupported file format. Please upload .txt or .pdf files.", "error");
    }
  };

  // Helper callback for assistant replacing or loading translated texts
  const handleReplaceText = (translatedText: string, newTitle: string) => {
    const updatedDoc: DocumentData = {
      id: `trans-${Date.now()}`,
      title: newTitle,
      text: translatedText,
      type: "text",
      createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setDocuments((prev) => [updatedDoc, ...prev]);
    setActiveDocId(updatedDoc.id);
    setCurrentSentenceIndex(-1);
    window.speechSynthesis.cancel();
    setIsPlaying(false);
    triggerNotification("Translated content loaded into active document reader!", "success");
  };

  return (
    <div className="min-h-screen bg-[#060606] text-neutral-100 flex flex-col font-sans relative overflow-x-hidden select-none">
      
      {/* Decorative premium tech background grid and glows */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#111111_1px,transparent_1px),linear-gradient(to_bottom,#111111_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-30 pointer-events-none" />
      <div className="absolute top-0 left-1/4 w-[400px] h-[400px] bg-[#EB0029]/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-0 w-[350px] h-[350px] bg-cyan-500/5 rounded-full blur-[120px] pointer-events-none" />

      {/* Floating System Notification Banner */}
      <AnimatePresence>
        {notification && (
          <motion.div
            id="system-notification"
            initial={{ y: -50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -50, opacity: 0 }}
            className="fixed top-6 left-1/2 transform -translate-x-1/2 z-50 flex items-center gap-3 px-5 py-3 rounded-2xl border backdrop-blur-md shadow-2xl max-w-sm sm:max-w-md"
            style={{
              backgroundColor:
                notification.type === "success"
                  ? "rgba(10, 45, 20, 0.85)"
                  : notification.type === "error"
                  ? "rgba(50, 10, 15, 0.85)"
                  : "rgba(20, 20, 30, 0.85)",
              borderColor:
                notification.type === "success"
                  ? "rgba(16, 185, 129, 0.4)"
                  : notification.type === "error"
                  ? "rgba(239, 68, 68, 0.4)"
                  : "rgba(59, 130, 246, 0.4)",
            }}
          >
            {notification.type === "success" && (
              <CheckCircle className="text-emerald-400 flex-shrink-0" size={18} />
            )}
            {notification.type === "error" && (
              <AlertCircle className="text-red-400 flex-shrink-0" size={18} />
            )}
            {notification.type === "info" && (
              <Sparkles className="text-blue-400 animate-spin flex-shrink-0" size={18} />
            )}
            <span className="text-xs font-semibold tracking-wide text-neutral-100">
              {notification.message}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Primary Header Navbar */}
      <header className="relative w-full border-b border-neutral-900 bg-neutral-950/60 backdrop-blur-md px-6 py-4 flex items-center justify-between z-10">
        <div className="flex items-center gap-3">
          {/* Custom Styled OnePlus/OxygenOS Red-white branding logo */}
          <div className="flex items-center gap-1">
            <span className="bg-[#EB0029] text-white font-extrabold text-xs px-2 py-1 rounded-md tracking-wider">
              AI
            </span>
            <span className="text-white font-black text-sm tracking-widest pl-1">SPEAK</span>
          </div>
          <div className="h-4 w-[1px] bg-neutral-800" />
          <span className="text-xs text-neutral-500 font-semibold tracking-widest uppercase">
            OxygenOS 15 Studio
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs text-neutral-400">
          <BookOpen size={14} className="text-neutral-500" />
          <span className="hidden sm:inline font-medium">Interactive Voice Engine</span>
        </div>
      </header>

      {/* Main Container Dashboard */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 min-h-0 relative z-10">
        
        {/* LEFT COLUMN: Controls, Uploads, Web loaders (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-6 min-h-0">
          
          {/* Document Source Panel */}
          <div className="bg-neutral-900/40 border border-neutral-800/80 rounded-2xl p-5 space-y-4 backdrop-blur-md">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold tracking-wider text-neutral-400 uppercase">
                LOAD DOCUMENT SOURCE
              </h2>
              <span className="text-[10px] text-neutral-500 font-semibold uppercase">
                PDF, Text or Web Links
              </span>
            </div>

            {/* URL fetch bar */}
            <form onSubmit={handleFetchUrl} className="flex gap-2">
              <div className="relative flex-1">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-neutral-500">
                  <Link size={14} />
                </span>
                <input
                  type="url"
                  placeholder="Paste article web link..."
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  disabled={isUrlLoading}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl pl-9 pr-4 py-2 text-xs text-neutral-300 focus:outline-none focus:border-[#EB0029] transition disabled:opacity-40"
                />
              </div>
              <button
                type="submit"
                disabled={isUrlLoading || !urlInput.trim()}
                className="px-4 py-2 bg-neutral-800 hover:bg-neutral-700 border border-neutral-700/60 rounded-xl text-xs font-semibold text-neutral-200 transition flex items-center gap-1.5 disabled:opacity-40"
              >
                {isUrlLoading ? "Loading..." : "Load"}
              </button>
            </form>

            <div className="flex items-center justify-between text-xs text-neutral-600 font-semibold py-1">
              <div className="h-[1px] flex-1 bg-neutral-800/60" />
              <span className="px-3">OR</span>
              <div className="h-[1px] flex-1 bg-neutral-800/60" />
            </div>

            {/* Drag and Drop Zone */}
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              className={`relative border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
                dragActive
                  ? "border-[#EB0029] bg-[#EB0029]/5"
                  : "border-neutral-800 hover:border-neutral-700 hover:bg-neutral-900/30"
              }`}
            >
              <input
                type="file"
                id="file-upload-input"
                className="hidden"
                accept=".txt,.pdf"
                onChange={handleFileChange}
                disabled={isPdfLoading}
              />
              <label
                htmlFor="file-upload-input"
                className="flex flex-col items-center justify-center space-y-2 cursor-pointer w-full h-full"
              >
                {isPdfLoading ? (
                  <div className="flex flex-col items-center space-y-2">
                    <div className="w-8 h-8 border-2 border-neutral-800 border-t-[#EB0029] rounded-full animate-spin" />
                    <span className="text-xs text-neutral-400 font-medium">Gemini OCR Scanning...</span>
                  </div>
                ) : (
                  <>
                    <div className="p-3 bg-neutral-950 rounded-xl text-[#EB0029] border border-neutral-800/80">
                      <Upload size={18} />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-neutral-300">Upload PDF or Text File</span>
                      <p className="text-[10px] text-neutral-500 mt-1">Drag and drop file here, or click to browse</p>
                    </div>
                  </>
                )}
              </label>
            </div>
          </div>

          {/* Quick Documents Explorer */}
          <div className="bg-neutral-900/40 border border-neutral-800/80 rounded-2xl p-5 space-y-3.5 backdrop-blur-md flex-1 overflow-y-auto min-h-[200px]">
            <h2 className="text-xs font-bold tracking-wider text-neutral-400 uppercase">
              ACTIVE DOCUMENTS LIBRARY
            </h2>
            <div className="space-y-2.5">
              {documents.map((doc) => {
                const isActive = doc.id === activeDocId;
                return (
                  <div
                    key={doc.id}
                    onClick={() => {
                      if (isPdfLoading || isUrlLoading) return;
                      setActiveDocId(doc.id);
                      setCurrentSentenceIndex(-1);
                      window.speechSynthesis.cancel();
                      setIsPlaying(false);
                    }}
                    className={`flex items-center justify-between p-3.5 rounded-xl border cursor-pointer transition-all ${
                      isActive
                        ? "bg-[#EB0029]/5 border-[#EB0029]/30 shadow-sm"
                        : "bg-neutral-950/40 border-neutral-900 hover:border-neutral-800"
                    }`}
                  >
                    <div className="flex items-center gap-3 truncate">
                      <div
                        className={`p-2 rounded-lg border ${
                          isActive
                            ? "bg-[#EB0029]/10 text-[#EB0029] border-[#EB0029]/20"
                            : "bg-neutral-900 text-neutral-400 border-neutral-800"
                        }`}
                      >
                        <FileText size={14} />
                      </div>
                      <div className="truncate">
                        <p className={`text-xs font-semibold truncate ${isActive ? "text-neutral-100" : "text-neutral-400"}`}>
                          {doc.title}
                        </p>
                        <span className="text-[9px] text-neutral-500 uppercase mt-0.5 font-bold tracking-wide">
                          Type: {doc.type} {doc.size ? `• ${doc.size}` : ""}
                        </span>
                      </div>
                    </div>
                    {isActive && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#EB0029]" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Core System Controls */}
          <ControlPanel
            isPlaying={isPlaying}
            onPlayPause={handlePlayPause}
            onNext={handleNext}
            onPrev={handlePrev}
            onRestart={handleRestart}
            speed={speed}
            onSpeedChange={handleSpeedChange}
            volume={volume}
            onVolumeChange={setVolume}
            voices={voices}
            selectedVoice={selectedVoice}
            onVoiceChange={handleVoiceChange}
            hasDocument={!!activeDoc}
          />

        </div>

        {/* RIGHT COLUMN: Large Active Document Reader (7 cols) */}
        <div className="lg:col-span-7 flex flex-col min-h-[450px] lg:min-h-0">
          <DocumentViewer
            title={activeDoc?.title || "No Document Loaded"}
            text={activeDoc?.text || ""}
            currentSentenceIndex={currentSentenceIndex}
            isPlaying={isPlaying}
            onSentenceClick={handleSentenceClick}
            isLoading={isPdfLoading || isUrlLoading}
          />
        </div>

      </main>

      {/* Floating System Side Assistant Panel */}
      <FloatingAssistant
        documentText={activeDoc?.text || ""}
        documentTitle={activeDoc?.title || ""}
        onReplaceText={handleReplaceText}
      />

    </div>
  );
}
