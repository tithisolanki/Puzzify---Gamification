"use client";

import type { ChangeEvent } from "react";
import { Activity, ArrowLeft, Crown, Shield, Snowflake, Target, User, Wand2 } from "lucide-react";
import type { ProfileData } from "@/hooks/useProfile";
import type { Screen } from "./types";

type ProfileScreenProps = {
  profile: ProfileData;
  playerInitials: string;
  updateProfile: (updates: Partial<ProfileData>) => void;
  setScreen: (screen: Screen) => void;
};

export function ProfileScreen({ profile, playerInitials, updateProfile, setScreen }: ProfileScreenProps) {
  const handlePhotoUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    // Shrink to a small square JPEG so it fits in localStorage and in multiplayer messages.
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const size = 128;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        const side = Math.min(img.width, img.height);
        ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
        updateProfile({ photoDataUrl: canvas.toDataURL("image/jpeg", 0.8) });
      }
      URL.revokeObjectURL(objectUrl);
    };
    img.onerror = () => URL.revokeObjectURL(objectUrl);
    img.src = objectUrl;
    event.target.value = "";
  };
  return (
    <div className="w-full max-w-md sm:max-w-lg glass-panel rounded-3xl p-5 sm:p-8 animate-in fade-in zoom-in-95 overflow-y-auto max-h-[calc(100vh-120px)]">
      <button onClick={() => setScreen("Menu")} className="mb-6 flex items-center gap-2 text-white/50 hover:text-white transition-colors font-bold">
        <ArrowLeft size={20} /> Back to Menu
      </button>
      <h2 className="text-3xl font-black mb-8 flex items-center gap-3"><User /> Your Profile</h2>

      <div className="space-y-6">
        <div className="bg-black/30 rounded-2xl p-4 flex items-center gap-4 border border-white/5">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 overflow-hidden flex items-center justify-center text-2xl font-black shadow-lg">
            {profile.photoDataUrl ? (
              <img src={profile.photoDataUrl} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              playerInitials
            )}
          </div>
          <div>
            <h3 className="font-bold text-xl">{profile.gamerName}</h3>
            <p className="text-white/50 text-sm">Active Competitor</p>
          </div>
        </div>

        <div className="bg-white/5 rounded-xl p-4 border border-white/5 space-y-3">
          <div>
            <label className="text-xs text-white/50 uppercase font-bold">Gamer Name</label>
            <input
              value={profile.gamerName}
              maxLength={20}
              onChange={(e) => updateProfile({ gamerName: e.target.value || "Player 1" })}
              className="mt-1 w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 outline-none focus:border-[var(--accent)]"
            />
          </div>
          <div>
            <label className="text-xs text-white/50 uppercase font-bold">Profile Photo</label>
            <input
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="mt-1 w-full text-xs text-white/70 file:mr-3 file:rounded file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div className="bg-white/5 rounded-xl p-4 border border-white/5">
            <Activity className="text-green-400 mb-2" />
            <div className="text-2xl font-black">{profile.totalGames}</div>
            <div className="text-xs text-white/50 uppercase font-bold">Games Played</div>
          </div>
          <div className="bg-white/5 rounded-xl p-4 border border-white/5">
            <Target className="text-blue-400 mb-2" />
            <div className="text-2xl font-black">
              {profile.totalGames > 0 ? Math.round((profile.totalWins / profile.totalGames) * 100) : 0}%
            </div>
            <div className="text-xs text-white/50 uppercase font-bold">Win Rate</div>
          </div>
          <div className="bg-white/5 rounded-xl p-4 border border-white/5">
            <Crown className="text-yellow-400 mb-2" />
            <div className="text-2xl font-black">{profile.totalWins}</div>
            <div className="text-xs text-white/50 uppercase font-bold">Total Wins</div>
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="text-sm font-bold text-white/50 uppercase tracking-widest mt-6 mb-2">High Scores</h4>
          <div className="flex justify-between items-center bg-white/5 p-3 rounded-lg border border-white/5">
            <span>Easy</span><span className="font-bold font-mono text-[var(--accent)]">{profile.bestScoreEasy}</span>
          </div>
          <div className="flex justify-between items-center bg-white/5 p-3 rounded-lg border border-white/5">
            <span>Medium</span><span className="font-bold font-mono text-[var(--accent)]">{profile.bestScoreMedium}</span>
          </div>
          <div className="flex justify-between items-center bg-white/5 p-3 rounded-lg border border-white/5">
            <span>Hard</span><span className="font-bold font-mono text-[var(--accent)]">{profile.bestScoreHard}</span>
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="text-sm font-bold text-white/50 uppercase tracking-widest mt-6 mb-2">Powerup Inventory</h4>
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white/5 rounded-xl p-3 border border-white/5 text-center">
              <Shield className="mx-auto mb-1 text-blue-300" size={18} />
              <div className="text-xl font-black">{profile.inventory.shield}</div>
            </div>
            <div className="bg-white/5 rounded-xl p-3 border border-white/5 text-center">
              <Snowflake className="mx-auto mb-1 text-cyan-300" size={18} />
              <div className="text-xl font-black">{profile.inventory.freeze}</div>
            </div>
            <div className="bg-white/5 rounded-xl p-3 border border-white/5 text-center">
              <Wand2 className="mx-auto mb-1 text-fuchsia-300" size={18} />
              <div className="text-xl font-black">{profile.inventory.autoMatch}</div>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="text-sm font-bold text-white/50 uppercase tracking-widest mt-6 mb-2">Last 10 Matches</h4>
          {profile.matchHistory.length === 0 ? (
            <div className="bg-white/5 p-3 rounded-lg border border-white/5 text-sm text-white/60">
              No matches recorded yet.
            </div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {profile.matchHistory.map((entry) => (
                <div key={entry.id} className="bg-white/5 p-3 rounded-lg border border-white/5 text-sm">
                  <div className="flex justify-between items-center">
                    <span className={`font-bold ${entry.isWin ? "text-emerald-400" : "text-rose-400"}`}>
                      {entry.isWin ? "WIN" : "LOSS"}
                    </span>
                    <span className="text-white/50 text-xs">{new Date(entry.timestamp).toLocaleString()}</span>
                  </div>
                  <div className="mt-1 flex justify-between text-white/80">
                    <span>{entry.mode.toUpperCase()} • {entry.level}</span>
                    <span className="font-mono font-bold text-[var(--accent)]">{entry.score}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
