"use client";

import type { Dispatch, SetStateAction } from "react";
import type { PlayerRole, SabotageActionType } from "@/hooks/useMultiplayer";

type SelectableSabotage = "lock_tile" | "fake_highlight" | "invert_controls" | null;

type SaboteurPanelProps = {
  myRole: PlayerRole;
  currentMillis: number;
  sabotageCooldownUntil: number;
  selectedSabotageAction: SelectableSabotage;
  setSelectedSabotageAction: Dispatch<SetStateAction<SelectableSabotage>>;
  triggerSabotage: (actionType: SabotageActionType) => void;
  playClick: () => void;
};

export function SaboteurPanel({ myRole, currentMillis, sabotageCooldownUntil, selectedSabotageAction, setSelectedSabotageAction, triggerSabotage, playClick }: SaboteurPanelProps) {
  return (
    <div className="glass-panel rounded-2xl p-4 shadow-2xl neon-border">
      <div className="text-xs font-bold uppercase tracking-widest text-center text-white/70 mb-3">
        Role: <span className={myRole === "solver" ? "text-[var(--primary)]" : "text-[var(--accent)]"}>{myRole}</span>
      </div>
      {myRole === "saboteur" && (
        <div className="flex flex-col gap-2">
          <button onClick={() => { playClick(); setSelectedSabotageAction((prev) => prev === "lock_tile" ? null : "lock_tile"); }} disabled={currentMillis < sabotageCooldownUntil} className={`p-2 rounded-xl text-xs font-bold border ${selectedSabotageAction === "lock_tile" ? "bg-red-500/30 border-red-400" : "bg-white/10 border-white/20"} disabled:opacity-50 transition-all`}>
            Lock (3 moves)
          </button>
          <button onClick={() => { playClick(); setSelectedSabotageAction((prev) => prev === "fake_highlight" ? null : "fake_highlight"); }} disabled={currentMillis < sabotageCooldownUntil} className={`p-2 rounded-xl text-xs font-bold border ${selectedSabotageAction === "fake_highlight" ? "bg-yellow-500/30 border-yellow-300" : "bg-white/10 border-white/20"} disabled:opacity-50 transition-all`}>
            Fake Highlight
          </button>
          <button onClick={() => { playClick(); triggerSabotage("invert_controls"); }} disabled={currentMillis < sabotageCooldownUntil} className="p-2 rounded-xl text-xs font-bold border bg-purple-500/20 border-purple-300 disabled:opacity-50 transition-all">
            Rotate + Glitch
          </button>
          <div className="text-[10px] text-center text-white/60 mt-1">
            {selectedSabotageAction ? "Target a tile..." : (currentMillis < sabotageCooldownUntil ? "Cooldown..." : "Select ability.")}
          </div>
        </div>
      )}
    </div>
  );
}
