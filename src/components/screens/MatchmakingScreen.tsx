"use client";

import type { LevelType } from "@/hooks/useGameLogic";
import type { Screen } from "./types";

type MatchmakingScreenProps = {
  matchmakingDifficulty: LevelType | "Random";
  leaveMatchmaking: () => void;
  setScreen: (screen: Screen) => void;
};

export function MatchmakingScreen({ matchmakingDifficulty, leaveMatchmaking, setScreen }: MatchmakingScreenProps) {
  return (
    <div className="text-center animate-in fade-in zoom-in duration-500 flex flex-col items-center glass-panel p-12 rounded-3xl">
      <div className="w-24 h-24 border-4 border-[var(--accent)] border-t-transparent rounded-full animate-spin mb-8 shadow-[0_0_30px_rgba(255,77,157,0.5)]"></div>
      <h2 className="text-3xl font-black mb-2">Finding Opponent...</h2>
      <p className="text-white/50">Pool: <strong className="text-white">{matchmakingDifficulty}</strong></p>
      <button onClick={() => { leaveMatchmaking(); setScreen("MultiplayerMenu"); }} className="mt-8 text-white/40 hover:text-white transition-colors">Cancel</button>
    </div>
  );
}
