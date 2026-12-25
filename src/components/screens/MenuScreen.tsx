"use client";

import { BookOpen, Gift, Users } from "lucide-react";
import type { LevelType } from "@/hooks/useGameLogic";
import type { Screen } from "./types";

type MenuScreenProps = {
  setScreen: (screen: Screen) => void;
  playClick: () => void;
  startSoloGame: (level: LevelType) => void;
};

export function MenuScreen({ setScreen, playClick, startSoloGame }: MenuScreenProps) {
  return (
    <div className="flex flex-col items-center w-full max-w-lg animate-in fade-in zoom-in duration-500 py-4">
      <div className="mb-6 text-center">
        <h2 className="text-4xl md:text-5xl font-black mb-2">Ready to race?</h2>
        <p className="text-white/60 text-sm">Spatial cognitive training.</p>
      </div>

      <div className="w-full flex flex-col gap-3">

        <button onClick={() => { playClick(); setScreen("MultiplayerMenu"); }} className="w-full group relative overflow-hidden rounded-2xl bg-gradient-to-r from-[var(--accent)] to-rose-500 p-[2px] transition-transform hover:scale-[1.02] active:scale-95 shadow-[0_0_30px_rgba(255,77,157,0.3)]">
          <div className="flex items-center justify-center gap-4 bg-black/60 backdrop-blur-sm px-6 py-5 rounded-[14px]">
            <Users size={28} className="text-white shrink-0" />
            <div className="text-left">
              <div className="font-black text-xl text-white tracking-widest font-display">MULTIPLAYER HUB</div>
              <div className="text-white/70 text-sm">Race globally or play with friends</div>
            </div>
          </div>
        </button>

        <div className="w-full bg-black/40 backdrop-blur-md border border-white/10 rounded-2xl p-4">
          <div className="text-white/40 text-xs font-bold tracking-widest uppercase mb-3">Solo Practice</div>
          <div className="grid grid-cols-3 gap-2">
            <button onClick={() => { playClick(); startSoloGame("Easy"); }} className="bg-white/10 hover:bg-white/20 py-3 rounded-xl font-bold transition-all border border-white/5">Easy</button>
            <button onClick={() => { playClick(); startSoloGame("Medium"); }} className="bg-white/10 hover:bg-white/20 py-3 rounded-xl font-bold transition-all border border-[var(--primary)]/50 shadow-[0_0_15px_rgba(108,43,217,0.3)]">Medium</button>
            <button onClick={() => { playClick(); startSoloGame("Hard"); }} className="bg-white/10 hover:bg-white/20 py-3 rounded-xl font-bold transition-all border border-white/5">Hard</button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => { playClick(); setScreen("Rewards"); }}
            className="flex items-center justify-center gap-2 bg-black/40 backdrop-blur-md hover:bg-yellow-400/10 py-3 rounded-xl font-bold transition-all duration-300 border border-yellow-400/40 shadow-[0_0_12px_rgba(250,204,21,0.2)] hover:shadow-[0_0_20px_rgba(250,204,21,0.4)]"
          >
            <Gift size={18} /> Daily Rewards
          </button>

          <button
            onClick={() => { playClick(); setScreen("Manual"); }}
            className="flex items-center justify-center gap-2 bg-black/40 backdrop-blur-md hover:bg-white/10 py-3 rounded-xl font-bold transition-all duration-300 border border-white/10 shadow-[0_0_12px_rgba(255,255,255,0.05)] hover:shadow-[0_0_18px_rgba(255,255,255,0.15)]"
          >
            <BookOpen size={18} /> How to Play
          </button>
        </div>

      </div>
    </div>
  );
}
