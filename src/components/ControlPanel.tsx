import React from "react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Volume2,
  VolumeX,
  Gauge,
  UserCheck,
} from "lucide-react";
import Soundwave from "./Soundwave";

interface ControlPanelProps {
  isPlaying: boolean;
  onPlayPause: () => void;
  onNext: () => void;
  onPrev: () => void;
  onRestart: () => void;
  speed: number;
  onSpeedChange: (speed: number) => void;
  volume: number;
  onVolumeChange: (volume: number) => void;
  voices: SpeechSynthesisVoice[];
  selectedVoice: SpeechSynthesisVoice | null;
  onVoiceChange: (voiceName: string) => void;
  hasDocument: boolean;
}

export default function ControlPanel({
  isPlaying,
  onPlayPause,
  onNext,
  onPrev,
  onRestart,
  speed,
  onSpeedChange,
  volume,
  onVolumeChange,
  voices,
  selectedVoice,
  onVoiceChange,
  hasDocument,
}: ControlPanelProps) {
  return (
    <div className="w-full bg-neutral-900/80 border border-neutral-800/80 rounded-2xl p-6 backdrop-blur-lg shadow-xl space-y-6">
      {/* Playback Progress Indicator & Wave */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-neutral-800 pb-5">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-[#EB0029]/10 border border-[#EB0029]/20 rounded-xl text-[#EB0029]">
            <Gauge size={18} />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-neutral-200">System Voice Controller</h3>
            <p className="text-xs text-neutral-400 mt-0.5">
              {isPlaying ? "Active Voice Output" : "Voice Idle"}
            </p>
          </div>
        </div>

        {/* Dynamic visualizer */}
        <Soundwave isActive={isPlaying} color="bg-[#EB0029]" />
      </div>

      {/* Core Media Keys */}
      <div className="flex flex-wrap items-center justify-center gap-4">
        {/* Restart Button */}
        <button
          onClick={onRestart}
          disabled={!hasDocument}
          className="p-3 rounded-xl bg-neutral-800/60 hover:bg-neutral-800 text-neutral-400 hover:text-neutral-200 transition-all border border-neutral-700/30 disabled:opacity-30 disabled:cursor-not-allowed"
          title="Restart from beginning"
        >
          <RotateCcw size={18} />
        </button>

        {/* Previous Sentence */}
        <button
          onClick={onPrev}
          disabled={!hasDocument}
          className="p-3 rounded-xl bg-neutral-800/60 hover:bg-neutral-800 text-neutral-400 hover:text-neutral-200 transition-all border border-neutral-700/30 disabled:opacity-30 disabled:cursor-not-allowed"
          title="Previous sentence"
        >
          <SkipBack size={18} />
        </button>

        {/* PLAY / PAUSE - Highlighted Central Button */}
        <button
          onClick={onPlayPause}
          disabled={!hasDocument}
          className={`px-8 py-3.5 rounded-2xl flex items-center gap-2 font-semibold tracking-wide transition-all shadow-lg active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed ${
            isPlaying
              ? "bg-[#EB0029] hover:bg-[#EB0029]/90 text-white shadow-[#EB0029]/20"
              : "bg-neutral-100 hover:bg-neutral-200 text-neutral-950 shadow-white/5"
          }`}
          title={isPlaying ? "Pause" : "Play"}
        >
          {isPlaying ? (
            <>
              <Pause size={20} fill="currentColor" />
              <span>PAUSE</span>
            </>
          ) : (
            <>
              <Play size={20} fill="currentColor" />
              <span>SPEAK</span>
            </>
          )}
        </button>

        {/* Next Sentence */}
        <button
          onClick={onNext}
          disabled={!hasDocument}
          className="p-3 rounded-xl bg-neutral-800/60 hover:bg-neutral-800 text-neutral-400 hover:text-neutral-200 transition-all border border-neutral-700/30 disabled:opacity-30 disabled:cursor-not-allowed"
          title="Next sentence"
        >
          <SkipForward size={18} />
        </button>
      </div>

      {/* Sliders Block */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-neutral-800/50">
        {/* Speed Adjustment */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-neutral-400 font-medium">
            <span>READING SPEED</span>
            <span className="text-[#EB0029] font-semibold bg-[#EB0029]/10 px-1.5 py-0.5 rounded">
              {speed.toFixed(2)}x
            </span>
          </div>
          <input
            type="range"
            min="0.5"
            max="2.0"
            step="0.1"
            value={speed}
            onChange={(e) => onSpeedChange(parseFloat(e.target.value))}
            disabled={!hasDocument}
            className="w-full h-1 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-[#EB0029] disabled:opacity-30"
          />
          <div className="flex justify-between text-[10px] text-neutral-500 font-semibold px-0.5">
            <span>0.5x (Slow)</span>
            <span>1.0x (Normal)</span>
            <span>2.0x (Fast)</span>
          </div>
        </div>

        {/* Volume Adjustment */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-neutral-400 font-medium">
            <span>VOLUME</span>
            <div className="flex items-center gap-1 text-neutral-300">
              {volume === 0 ? <VolumeX size={12} /> : <Volume2 size={12} />}
              <span>{Math.round(volume * 100)}%</span>
            </div>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={volume}
            onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
            className="w-full h-1 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-neutral-300"
          />
          <div className="flex justify-between text-[10px] text-neutral-500 font-semibold px-0.5">
            <span>Mute</span>
            <span>50%</span>
            <span>100%</span>
          </div>
        </div>
      </div>

      {/* Voice Selection Panel */}
      <div className="pt-4 border-t border-neutral-800/50 space-y-3">
        <div className="flex items-center gap-2 text-xs text-neutral-400 font-medium">
          <UserCheck size={14} className="text-neutral-500" />
          <span>SELECT NATIVE VOICE PROFILE</span>
        </div>
        {voices.length === 0 ? (
          <p className="text-xs text-neutral-500 italic">
            Retrieving browser system voice engines...
          </p>
        ) : (
          <div className="relative">
            <select
              value={selectedVoice?.name || ""}
              onChange={(e) => onVoiceChange(e.target.value)}
              className="w-full bg-neutral-950 border border-neutral-800 text-xs text-neutral-300 rounded-xl px-4 py-3 appearance-none focus:outline-none focus:ring-1 focus:ring-[#EB0029] focus:border-[#EB0029]"
            >
              {voices.map((voice) => (
                <option key={voice.name} value={voice.name}>
                  {voice.name} ({voice.lang}) {voice.localService ? "[Local]" : ""}
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-neutral-400">
              <svg className="fill-current h-4 w-4" viewBox="0 0 20 20">
                <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
              </svg>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
