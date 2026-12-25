"use client";

import { ArrowLeft, BookOpen } from "lucide-react";
import type { Screen } from "./types";

type ManualScreenProps = {
  setScreen: (screen: Screen) => void;
};

export function ManualScreen({ setScreen }: ManualScreenProps) {
  return (
    <div className="w-full max-w-2xl glass-panel rounded-3xl p-6 animate-in fade-in zoom-in-95 overflow-y-auto max-h-[calc(100vh-120px)]">
      <button onClick={() => setScreen("Menu")} className="mb-6 flex items-center gap-2 text-white/50 hover:text-white transition-colors font-bold">
        <ArrowLeft size={20} /> Back to Menu
      </button>
      <h2 className="text-3xl font-black mb-6 flex items-center gap-3"><BookOpen /> How to Play</h2>

      <div className="space-y-6 text-white/80 leading-relaxed">
        <section>
          <h3 className="text-xl font-bold text-white mb-2">The Basics</h3>
          <p>Welcome to Puzzify! Your goal is to reconstruct a scrambled image by swapping tiles.</p>
          <ul className="list-disc pl-5 mt-2 space-y-1">
            <li>Click a tile to <strong>select</strong> it.</li>
            <li>Click a second tile to <strong>swap</strong> their positions.</li>
            <li>When a tile lands in its correct spot, it locks in place with a green glow!</li>
          </ul>
        </section>

        <section>
          <h3 className="text-xl font-bold text-white mb-2">Multiplayer Races</h3>
          <p>In Multiplayer, you race against a live opponent. Both players get the exact same image and starting layout.</p>
          <ul className="list-disc pl-5 mt-2 space-y-1">
            <li><strong>Focus Meter:</strong> Fill it by making correct swaps quickly.</li>
            <li><strong>Interference Attacks:</strong> Build a combo (3+ correct swaps in a row) to automatically attack your opponent! Attacks include blurring their screen, shaking their tiles, or delaying their inputs.</li>
            <li><strong>Calm Mode:</strong> Reach 100% focus with a 5x combo to gain temporary immunity from incoming attacks.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
