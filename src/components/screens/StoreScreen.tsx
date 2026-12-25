"use client";

import { ArrowLeft, Crown, Shield, ShoppingCart, Snowflake } from "lucide-react";
import type { ProfileData } from "@/hooks/useProfile";
import type { Screen } from "./types";

type StoreScreenProps = {
  spendCoins: (amount: number) => boolean;
  addPowerup: (type: keyof ProfileData["inventory"], amount?: number) => void;
  playClick: () => void;
  setScreen: (screen: Screen) => void;
};

export function StoreScreen({ spendCoins, addPowerup, playClick, setScreen }: StoreScreenProps) {
  return (
    <div className="w-full max-w-4xl animate-in fade-in zoom-in-95 overflow-y-auto max-h-[calc(100vh-120px)]">
      <div className="flex justify-between items-center mb-6">
        <button onClick={() => setScreen("Menu")} className="flex items-center gap-2 text-white/50 hover:text-white transition-colors font-bold">
          <ArrowLeft size={20} /> Back to Menu
        </button>
        <h2 className="text-3xl font-black text-center flex items-center gap-3">
          <ShoppingCart /> Item Shop
        </h2>
        <div className="w-24"></div>
      </div>

      <div className="grid md:grid-cols-3 gap-5">
        {/* Premium Box */}
        <div className="bg-black/70 border border-[var(--primary)] rounded-3xl p-6 relative overflow-hidden group shadow-[0_0_30px_rgba(108,43,217,0.3)]">
          <div className="absolute top-0 right-0 bg-[var(--primary)] text-xs font-bold px-3 py-1 rounded-bl-xl">POPULAR</div>
          <Crown size={48} className="text-yellow-400 mb-4 drop-shadow-[0_0_15px_rgba(250,204,21,0.5)] group-hover:scale-110 transition-transform" />
          <h3 className="text-2xl font-black mb-2">Premium Pass</h3>
          <p className="text-white/60 text-sm mb-6 min-h-[60px]">Ad-free experience, exclusive themes, and unlimited hints.</p>
          <button className="w-full py-3 rounded-xl bg-[var(--primary)] hover:bg-purple-600 font-bold transition-colors">
            $4.99 / month
          </button>
        </div>

        {/* Shield Pack */}
        <div className="bg-black/70 border border-white/20 rounded-3xl p-6">
          <Shield size={48} className="text-blue-400 mb-4" />
          <h3 className="text-2xl font-black mb-2">Shield x3</h3>
          <p className="text-white/60 text-sm mb-6 min-h-[60px]">Absorb incoming multiplayer interference.</p>
          <button
            onClick={() => {
              if (!spendCoins(150)) return;
              playClick();
              addPowerup("shield", 3);
            }}
            className="w-full py-3 rounded-xl bg-white/10 hover:bg-white/20 font-bold flex items-center justify-center gap-2 transition-colors border border-white/10"
          >
            <span className="text-yellow-400">🪙 150</span> Buy
          </button>
        </div>

        {/* Freeze + Auto Pack */}
        <div className="bg-black/70 border border-white/20 rounded-3xl p-6">
          <Snowflake size={48} className="text-cyan-400 mb-4" />
          <h3 className="text-2xl font-black mb-2">Control Pack</h3>
          <p className="text-white/60 text-sm mb-6 min-h-[60px]">Get Freeze x2 and Auto-Match x1.</p>
          <button
            onClick={() => {
              if (!spendCoins(220)) return;
              playClick();
              addPowerup("freeze", 2);
              addPowerup("autoMatch", 1);
            }}
            className="w-full py-3 rounded-xl bg-white/10 hover:bg-white/20 font-bold flex items-center justify-center gap-2 transition-colors border border-white/10"
          >
            <span className="text-yellow-400">🪙 220</span> Buy
          </button>
        </div>
      </div>
    </div>
  );
}
