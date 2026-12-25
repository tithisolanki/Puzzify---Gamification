"use client";

import { Zap } from "lucide-react";
import { OpponentBoard } from "@/components/OpponentBoard";
import type { PlayerProfile } from "@/hooks/useMultiplayer";

type GridConfig = { cols: number; size: number };

type OpponentPanelProps = {
  opponentProfile: PlayerProfile | null;
  opponentProgress: number;
  opponentStatus: string;
  opponentMatchedIndices: number[];
  imageUrl: string;
  gridConfig: GridConfig;
};

export function OpponentPanel({ opponentProfile, opponentProgress, opponentStatus, opponentMatchedIndices, imageUrl, gridConfig }: OpponentPanelProps) {
  return (
    <div className="glass-panel rounded-2xl p-4 shadow-[0_0_30px_rgba(255,77,157,0.1)] flex flex-col relative overflow-hidden border border-[var(--accent)]/30">
      <div className="text-[var(--accent)] text-xs font-bold uppercase tracking-wider mb-3 flex items-center justify-between">
        <span className="flex items-center gap-2 font-display"><Zap size={14} /> {opponentProfile?.gamerName || 'Opponent'}</span>
        <span className="font-display">{opponentProgress}%</span>
      </div>
      <div className="text-[11px] text-white/60 mb-2">{opponentStatus}</div>
      <OpponentBoard cols={gridConfig.cols} size={gridConfig.size} imageUrl={imageUrl} matchedIndices={opponentMatchedIndices} />
      <div className="mt-3 w-full bg-white/10 h-2 rounded-full overflow-hidden shadow-inner relative">
        <div className="h-full bg-gradient-to-r from-[var(--accent)] to-rose-400 transition-all duration-500 ease-out" style={{ width: `${opponentProgress}%` }} />
      </div>
    </div>
  );
}
