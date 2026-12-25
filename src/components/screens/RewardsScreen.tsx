"use client";

import { useState } from "react";
import { Gift, Shield, Snowflake, Wand2 } from "lucide-react";
import { SpinWheel, type WheelSegment } from "@/components/SpinWheel";
import type { ProfileData } from "@/hooks/useProfile";

const DAY_MS = 24 * 60 * 60 * 1000;

type RewardsScreenProps = {
  profile: ProfileData;
  nowMs: number;
  canSpinNow: boolean;
  playClick: () => void;
  addCoins: (amount: number) => void;
  addPowerup: (type: keyof ProfileData["inventory"], amount?: number) => void;
  markSpinNow: () => void;
};

export function RewardsScreen({ profile, nowMs, canSpinNow, playClick, addCoins, addPowerup, markSpinNow }: RewardsScreenProps) {
  const [spinResult, setSpinResult] = useState<string | null>(null);
  const [spinVisualRotation, setSpinVisualRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const spinRemainingMs = Math.max(0, (profile.lastSpinTimestamp + DAY_MS) - nowMs);

  const formatCooldown = (ms: number) => {
    const totalSeconds = Math.ceil(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${hours}h ${minutes}m ${seconds}s`;
  };

  // Wheel segments — order must match rewardPool below
  const WHEEL_SEGMENTS: WheelSegment[] = [
    { label: "50 Coins",      subLabel: "+50",  color: "#0ea5e9", glowColor: "rgba(14,165,233,0.6)",  emoji: "🪙" },
    { label: "100 Coins",     subLabel: "+100", color: "#8b5cf6", glowColor: "rgba(139,92,246,0.6)",  emoji: "💰" },
    { label: "Shield",        subLabel: "+1",   color: "#3b82f6", glowColor: "rgba(59,130,246,0.6)",  emoji: "🛡️" },
    { label: "Freeze",        subLabel: "+1",   color: "#06b6d4", glowColor: "rgba(6,182,212,0.6)",   emoji: "❄️" },
    { label: "Auto-Match",    subLabel: "+1",   color: "#d946ef", glowColor: "rgba(217,70,239,0.6)",  emoji: "✨" },
    { label: "50 Coins",      subLabel: "+50",  color: "#f59e0b", glowColor: "rgba(245,158,11,0.6)",  emoji: "🪙" },
  ];
  const NUM_SEGMENTS = WHEEL_SEGMENTS.length;
  const SEG_ANGLE = 360 / NUM_SEGMENTS;

  const handleDailySpin = () => {
    if (!canSpinNow || isSpinning) return;
    playClick();

    const roll = Math.random();
    const thresholds = [0.30, 0.55, 0.70, 0.82, 0.92, 1.00];
    const rewards = [
      { segIndex: 0, label: "50 Coins",      apply: () => addCoins(50) },
      { segIndex: 1, label: "100 Coins",     apply: () => addCoins(100) },
      { segIndex: 2, label: "Shield +1",     apply: () => addPowerup("shield", 1) },
      { segIndex: 3, label: "Freeze +1",     apply: () => addPowerup("freeze", 1) },
      { segIndex: 4, label: "Auto-Match +1", apply: () => addPowerup("autoMatch", 1) },
      { segIndex: 5, label: "50 Coins",      apply: () => addCoins(50) },
    ];
    const winningReward = rewards.find((_, i) => roll <= thresholds[i]) ?? rewards[0];
    const { segIndex } = winningReward;

    // Compute target rotation so that the pointer (top) lands at the center of the winning segment.
    // The wheel SVG draws segment[i] starting at angle i * SEG_ANGLE.
    // Pointer is at the top. To land segment[i]'s center under the pointer,
    // we need the wheel to rotate so that -(segIndex * SEG_ANGLE + SEG_ANGLE/2) degrees is at top.
    // Add full extra spins for drama.
    const landAngle = -(segIndex * SEG_ANGLE + SEG_ANGLE / 2);
    const extraSpins = 5 * 360;
    const currentNormalized = ((spinVisualRotation % 360) + 360) % 360;
    const targetNormalized = ((landAngle % 360) + 360) % 360;
    let delta = targetNormalized - currentNormalized;
    if (delta <= 0) delta += 360;
    const newRotation = spinVisualRotation + extraSpins + delta;

    winningReward.apply();
    markSpinNow();
    setIsSpinning(true);
    setSpinResult(null);
    setSpinVisualRotation(newRotation);
    setTimeout(() => {
      setIsSpinning(false);
      setSpinResult(`🎉 You won ${winningReward.label}!`);
    }, 3600);
  };
  return (
    <div className="w-full max-w-3xl glass-panel rounded-3xl p-6 animate-in fade-in zoom-in-95 overflow-y-auto max-h-[calc(100vh-120px)]">
      <h2 className="text-3xl font-black mb-1 flex items-center gap-3"><Gift /> Daily Rewards</h2>
      <p className="text-white/50 text-sm mb-6">Spin once every 24 hours to earn coins or powerups.</p>

      <div className="flex flex-col md:flex-row gap-8 items-center justify-center">

        {/* Wheel */}
        <div className="flex flex-col items-center gap-5">
          <SpinWheel
            segments={WHEEL_SEGMENTS}
            targetRotation={spinVisualRotation}
            isSpinning={isSpinning}
            size={320}
          />
          <button
            onClick={handleDailySpin}
            disabled={!canSpinNow || isSpinning}
            className="px-10 py-4 rounded-2xl bg-gradient-to-r from-[var(--primary)] to-[var(--accent)] font-black text-lg tracking-widest uppercase disabled:opacity-40 hover:opacity-90 active:scale-95 transition-all shadow-[0_0_25px_rgba(0,240,255,0.4)] disabled:shadow-none"
          >
            {isSpinning ? "Spinning..." : canSpinNow ? "SPIN!" : "LOCKED"}
          </button>
        </div>

        {/* Right panel */}
        <div className="flex flex-col gap-4 w-full md:w-64">

          {/* Countdown / ready */}
          <div className="bg-white/5 rounded-2xl border border-white/10 p-4 text-center">
            {canSpinNow ? (
              <>
                <div className="text-4xl mb-1">🎡</div>
                <div className="font-black text-[var(--primary)] text-lg">Ready to Spin!</div>
                <div className="text-white/50 text-xs mt-1">Your daily spin awaits</div>
              </>
            ) : (
              <>
                <div className="text-4xl mb-1">⏳</div>
                <div className="font-bold text-white/70 text-sm">Next spin in</div>
                <div className="font-black text-[var(--accent)] text-xl mt-1 tabular-nums">{formatCooldown(spinRemainingMs)}</div>
              </>
            )}
          </div>

          {/* Win result */}
          {spinResult && (
            <div className="bg-emerald-500/15 border border-emerald-400/40 rounded-2xl p-4 font-bold text-emerald-300 text-center animate-in fade-in zoom-in-95">
              <div className="text-2xl mb-1">🏆</div>
              {spinResult}
            </div>
          )}

          {/* Possible rewards legend */}
          <div className="bg-white/5 rounded-2xl border border-white/10 p-4">
            <h4 className="font-bold text-xs uppercase tracking-widest text-white/50 mb-3">Possible Prizes</h4>
            <div className="space-y-2">
              {WHEEL_SEGMENTS.slice(0, 5).map((seg, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full shrink-0" style={{ background: seg.color }} />
                  <span className="text-sm text-white/80">{seg.emoji} {seg.label} {seg.subLabel}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Inventory */}
          <div className="bg-white/5 rounded-2xl border border-white/10 p-4">
            <h4 className="font-bold text-xs uppercase tracking-widest text-white/50 mb-3">Your Inventory</h4>
            <div className="grid grid-cols-3 gap-2 text-center text-sm">
              <div className="bg-white/5 rounded-xl p-2">
                <Shield className="mx-auto mb-1 text-blue-300" size={16} />
                <div className="font-black">{profile.inventory.shield}</div>
              </div>
              <div className="bg-white/5 rounded-xl p-2">
                <Snowflake className="mx-auto mb-1 text-cyan-300" size={16} />
                <div className="font-black">{profile.inventory.freeze}</div>
              </div>
              <div className="bg-white/5 rounded-xl p-2">
                <Wand2 className="mx-auto mb-1 text-fuchsia-300" size={16} />
                <div className="font-black">{profile.inventory.autoMatch}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
