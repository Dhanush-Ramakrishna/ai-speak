export interface DocumentData {
  id: string;
  title: string;
  text: string;
  type: "pdf" | "text" | "url" | "sample";
  size?: string;
  createdAt: string;
}

export interface VoiceProfile {
  name: string;
  lang: string;
  gender?: "male" | "female" | "neutral";
  localService: boolean;
  nativeVoice: SpeechSynthesisVoice;
}

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  content: string;
  timestamp: string;
}

export interface PlaybackState {
  isPlaying: boolean;
  isPaused: boolean;
  speed: number;
  pitch: number;
  volume: number;
  currentParagraphIndex: number;
  currentWordIndex: number;
  currentWordText: string;
}

export type TranslationLanguage = {
  code: string;
  name: string;
  voiceLangCode: string;
};

export const SUPPORTED_LANGUAGES: TranslationLanguage[] = [
  { code: "Spanish", name: "Español (Spanish)", voiceLangCode: "es" },
  { code: "French", name: "Français (French)", voiceLangCode: "fr" },
  { code: "German", name: "Deutsch (German)", voiceLangCode: "de" },
  { code: "Japanese", name: "日本語 (Japanese)", voiceLangCode: "ja" },
  { code: "Chinese", name: "中文 (Chinese)", voiceLangCode: "zh" },
  { code: "Hindi", name: "हिन्दी (Hindi)", voiceLangCode: "hi" },
  { code: "Italian", name: "Italiano (Italian)", voiceLangCode: "it" },
  { code: "Korean", name: "한국어 (Korean)", voiceLangCode: "ko" },
  { code: "Portuguese", name: "Português (Portuguese)", voiceLangCode: "pt" },
  { code: "Russian", name: "Русский (Russian)", voiceLangCode: "ru" },
];
