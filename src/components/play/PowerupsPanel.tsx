"use client";

import { Shield, Snowflake, Wand2 } from "lucide-react";
import type { ProfileData } from "@/hooks/useProfile";

type PowerupsPanelProps = {
  inventory: ProfileData["inventory"];
  isMultiplayer: boolean;
  activeShield: boolean;
  cooldownActive: boolean;
  onShield: () => void;
  onFreeze: () => void;
  onAutoMatch: () => void;
};

export function PowerupsPanel({ inventory, isMultiplayer, activeShield, cooldownActive, onShield, onFreeze, onAutoMatch }: PowerupsPanelProps) {
  return (
    <div className="glass-panel rounded-2xl p-4 shadow-[0_0_30px_rgba(0,240,255,0.1)] neon-border">
      <div className="text-white/50 text-xs font-bold uppercase tracking-wider mb-3 text-center w-full">Powerups</div>
      <div className="flex gap-4 justify-center relative z-10">
        <button onClick={onShield} disabled={cooldownActive || activeShield || inventory.shield <= 0} className={`p-3 rounded-xl border transition-all ${activeShield ? 'bg-blue-500/50 border-blue-300 shadow-[0_0_15px_rgba(59,130,246,0.6)]' : 'bg-white/10 hover:bg-white/20 border-white/20'} disabled:opacity-50 relative group`}>
          <Shield size={24} className={activeShield ? 'text-blue-200' : 'text-blue-400'} />
          <span className="absolute -top-2 -right-2 text-[10px] rounded-full bg-black/80 px-1.5 py-0.5 border border-white/20">{inventory.shield}</span>
        </button>
        <button onClick={onFreeze} disabled={cooldownActive || !isMultiplayer || inventory.freeze <= 0} className="p-3 rounded-xl border bg-white/10 hover:bg-white/20 border-white/20 transition-all disabled:opacity-50 relative group">
          <Snowflake size={24} className="text-cyan-400" />
          <span className="absolute -top-2 -right-2 text-[10px] rounded-full bg-black/80 px-1.5 py-0.5 border border-white/20">{inventory.freeze}</span>
        </button>
        <button onClick={onAutoMatch} disabled={cooldownActive || inventory.autoMatch <= 0} className="p-3 rounded-xl border bg-white/10 hover:bg-white/20 border-white/20 transition-all disabled:opacity-50 relative group">
          <Wand2 size={24} className="text-fuchsia-400" />
          <span className="absolute -top-2 -right-2 text-[10px] rounded-full bg-black/80 px-1.5 py-0.5 border border-white/20">{inventory.autoMatch}</span>
        </button>
      </div>
    </div>
  );
}
