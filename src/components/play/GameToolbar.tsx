"use client";

import { Camera, CameraOff, Lightbulb, Pause } from "lucide-react";

type GameToolbarProps = {
  canSolve: boolean;
  showCameraToggle: boolean;
  localCameraEnabled: boolean;
  playClick: () => void;
  showHint: () => void;
  startCamera: () => void;
  stopCamera: () => void;
  onPause: () => void;
};

export function GameToolbar({ canSolve, showCameraToggle, localCameraEnabled, playClick, showHint, startCamera, stopCamera, onPause }: GameToolbarProps) {
  return (
    <div className="w-full flex justify-between mb-2">
      <div className="flex gap-2">
        <button onClick={() => { playClick(); showHint(); }} disabled={!canSolve} className="p-2 glass-panel hover:bg-white/20 rounded-full transition-all flex items-center gap-2 text-sm font-bold disabled:opacity-50">
          <Lightbulb size={16} className="text-yellow-400" /> Smart Hint
        </button>
        {showCameraToggle && (
          <button onClick={() => { playClick(); if (localCameraEnabled) { stopCamera(); } else { startCamera(); } }} className="p-2 glass-panel hover:bg-white/20 rounded-full transition-all flex items-center gap-2 text-sm font-bold">
            {localCameraEnabled ? <CameraOff size={16} className="text-red-400" /> : <Camera size={16} className="text-[var(--primary)]" />}
          </button>
        )}
      </div>
      <button onClick={() => { playClick(); onPause(); }} className="p-2 glass-panel hover:bg-white/20 rounded-full transition-all flex items-center gap-2 text-sm font-bold">
        <Pause size={16} /> Pause
      </button>
    </div>
  );
}
