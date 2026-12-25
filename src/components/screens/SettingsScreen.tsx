"use client";

import { ArrowLeft, EyeOff, Music, Settings, Volume2 } from "lucide-react";
import type { ProfileData } from "@/hooks/useProfile";
import type { Screen } from "./types";

type SettingsScreenProps = {
  profile: ProfileData;
  updateProfile: (updates: Partial<ProfileData>) => void;
  setScreen: (screen: Screen) => void;
};

export function SettingsScreen({ profile, updateProfile, setScreen }: SettingsScreenProps) {
  return (
    <div className="w-full max-w-md glass-panel rounded-3xl p-8 animate-in fade-in zoom-in-95">
      <button onClick={() => setScreen("Menu")} className="mb-6 flex items-center gap-2 text-white/50 hover:text-white transition-colors font-bold">
        <ArrowLeft size={20} /> Back to Menu
      </button>
      <h2 className="text-3xl font-black mb-8 flex items-center gap-3"><Settings /> Settings</h2>

      <div className="space-y-6">
        <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/5">
          <div className="flex items-center gap-3">
            <EyeOff className="text-blue-400" />
            <div>
              <div className="font-bold">Color-blind Mode</div>
              <div className="text-xs text-white/50">Add patterns to tiles</div>
            </div>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              className="sr-only peer"
              checked={profile.colorBlindMode}
              onChange={(e) => updateProfile({ colorBlindMode: e.target.checked })}
            />
            <div className="w-11 h-6 bg-white/20 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[var(--primary)]"></div>
          </label>
        </div>

        <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/5">
          <div className="flex items-center gap-3">
            <Volume2 className="text-green-400" />
            <div>
              <div className="font-bold">Sound Effects</div>
              <div className="text-xs text-white/50">In-game audio</div>
            </div>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              className="sr-only peer"
              checked={profile.audioEnabled}
              onChange={(e) => updateProfile({ audioEnabled: e.target.checked })}
            />
            <div className="w-11 h-6 bg-white/20 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[var(--primary)]"></div>
          </label>
        </div>

        <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/5">
          <div className="flex items-center gap-3">
            <Music className="text-purple-400" />
            <div>
              <div className="font-bold">Background Music</div>
              <div className="text-xs text-white/50">&ldquo;Game Music&rdquo; by vaitsez</div>
            </div>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              className="sr-only peer"
              checked={profile.musicEnabled}
              onChange={(e) => updateProfile({ musicEnabled: e.target.checked })}
            />
            <div className="w-11 h-6 bg-white/20 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[var(--primary)]"></div>
          </label>
        </div>
      </div>
    </div>
  );
}
