"use client";

import { useState } from "react";
import { Crown, Map, ShieldAlert } from "lucide-react";
import { HeatmapOverlay } from "@/components/HeatmapOverlay";

type GridConfig = { cols: number; size: number };

type GameOverPanelProps = {
  didWinMatch: boolean;
  isWin: boolean;
  opponentWon: boolean;
  opponentLost: boolean;
  lastWinReward: number;
  timer: number;
  accuracy: number;
  moves: number;
  maxCombo: number;
  cognitiveScore: number;
  imageUrl: string;
  gridConfig: GridConfig;
  clickFrequencies: Record<string, number>;
  onBack: () => void;
};

export function GameOverPanel({ didWinMatch, isWin, opponentWon, opponentLost, lastWinReward, timer, accuracy, moves, maxCombo, cognitiveScore, imageUrl, gridConfig, clickFrequencies, onBack }: GameOverPanelProps) {
  const [showHeatmap, setShowHeatmap] = useState(false);
  return (
    <div className="text-center bg-black/80 backdrop-blur-2xl p-8 rounded-3xl border border-white/20 shadow-[0_0_50px_rgba(0,0,0,0.5)] max-w-xl mx-auto w-full z-50">
      {!didWinMatch ? (
        <>
          <ShieldAlert size={64} className="mx-auto mb-4 text-red-500 drop-shadow-lg" />
          <h2 className="text-4xl font-black mb-2 text-red-400">DEFEAT!</h2>
          <p className="text-white/60 mb-6">
            {opponentWon ? "Your opponent completed the puzzle first." : "You ran out of time."}
          </p>
        </>
      ) : (
        <>
          <Crown size={64} className="mx-auto mb-4 text-yellow-400 drop-shadow-lg" />
          <h2 className="text-4xl font-black mb-2 text-green-400">VICTORY!</h2>
          <p className="text-white/60 mb-6">
            {isWin
              ? "You mastered the spatial puzzle."
              : opponentLost
                ? "The solver ran out of time."
                : "Your opponent disconnected."}
          </p>
          {lastWinReward > 0 && (
            <p className="text-yellow-400 font-bold -mt-4 mb-6">+{lastWinReward} 🪙</p>
          )}
        </>
      )}

      {/* Advanced Post-Game Analytics */}
      <div className="bg-white/5 rounded-2xl p-4 mb-6 border border-white/10 text-left">
        <h3 className="text-xl font-bold mb-4 border-b border-white/10 pb-2">Match Analytics</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <div className="text-white/50 text-xs font-bold uppercase mb-1">Time Taken</div>
            <div className="text-xl font-black">{timer}s</div>
          </div>
          <div>
            <div className="text-white/50 text-xs font-bold uppercase mb-1">Accuracy</div>
            <div className="text-xl font-black text-emerald-400">{accuracy}%</div>
          </div>
          <div>
            <div className="text-white/50 text-xs font-bold uppercase mb-1">Total Moves</div>
            <div className="text-xl font-black text-purple-400">{moves}</div>
          </div>
          <div>
            <div className="text-white/50 text-xs font-bold uppercase mb-1">Max Combo</div>
            <div className="text-xl font-black text-pink-400">{maxCombo}</div>
          </div>
        </div>
        <div className="mt-4 pt-4 border-t border-white/10 flex justify-between items-end">
          <div>
            <div className="text-white/50 text-xs font-bold uppercase mb-1">Cognitive Score</div>
            <div className="text-3xl font-black text-[var(--accent)] drop-shadow-[0_0_10px_rgba(255,77,157,0.5)]">{cognitiveScore}</div>
          </div>
          <button
            onClick={() => setShowHeatmap(!showHeatmap)}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-bold transition-all ${showHeatmap ? 'bg-orange-500 text-white' : 'bg-white/10 hover:bg-white/20'}`}
          >
            <Map size={16} /> {showHeatmap ? "Hide Heatmap" : "View Heatmap"}
          </button>
        </div>
      </div>

      {showHeatmap && (
        <div className="w-full aspect-square relative mb-6 rounded-2xl overflow-hidden border border-white/20">
          <img src={imageUrl} alt="" className="absolute inset-0 w-full h-full object-cover opacity-30 grayscale" />
          <HeatmapOverlay cols={gridConfig.cols} size={gridConfig.size} clickFrequencies={clickFrequencies} />
        </div>
      )}

      <button
        onClick={onBack}
        className="w-full py-4 rounded-xl bg-gradient-to-r from-[var(--primary)] to-[var(--accent)] font-black text-lg hover:opacity-90 active:scale-95 transition-all shadow-[0_0_20px_rgba(255,77,157,0.4)]"
      >
        RETURN TO MENU
      </button>
    </div>
  );
}
