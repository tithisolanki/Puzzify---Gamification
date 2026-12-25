"use client";

import { Settings, ShoppingCart, User } from "lucide-react";
import type { Screen } from "@/components/screens/types";

type AppHeaderProps = {
  coins: number;
  photoDataUrl: string;
  setScreen: (screen: Screen) => void;
  playClick: () => void;
};

export function AppHeader({ coins, photoDataUrl, setScreen, playClick }: AppHeaderProps) {
  return (
    <header className="w-full px-4 py-3 md:px-6 flex justify-between items-center z-10 relative bg-black/30 backdrop-blur-sm border-b border-white/5">
      <h1 className="text-2xl font-black tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-[var(--primary)] to-[var(--accent)] cursor-pointer" onClick={() => { playClick(); setScreen("Menu"); }}>
        PUZZIFY
      </h1>
      <div className="flex gap-3">
        <button onClick={() => { playClick(); setScreen("Store"); }} className="flex items-center gap-2 bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-full font-bold transition-all border border-white/5">
          <span className="text-yellow-400">🪙 {coins}</span>
          <ShoppingCart size={16} />
        </button>
        <button onClick={() => { playClick(); setScreen("Profile"); }} className="p-0 bg-white/10 hover:bg-white/20 rounded-full transition-all border border-white/5 overflow-hidden w-9 h-9 flex items-center justify-center">
          {photoDataUrl ? (
            <img src={photoDataUrl} alt="Profile" className="w-full h-full object-cover" />
          ) : (
            <User size={18} />
          )}
        </button>
        <button onClick={() => { playClick(); setScreen("Settings"); }} className="p-2 bg-white/10 hover:bg-white/20 rounded-full transition-all border border-white/5">
          <Settings size={18} />
        </button>
      </div>
    </header>
  );
}
