"use client";

import { useState } from "react";
import { ArrowLeft, DoorOpen, Globe, Hash, Users } from "lucide-react";
import type { LevelType } from "@/hooks/useGameLogic";
import type { Screen } from "./types";

type MultiplayerMenuScreenProps = {
  joinError: string | null;
  matchmakingDifficulty: LevelType | "Random";
  setMatchmakingDifficulty: (level: LevelType | "Random") => void;
  setScreen: (screen: Screen) => void;
  startPublicMatchmaking: () => void;
  handleCreateRoom: () => void;
  joinRoom: (code: string) => void;
};

export function MultiplayerMenuScreen({ joinError, matchmakingDifficulty, setMatchmakingDifficulty, setScreen, startPublicMatchmaking, handleCreateRoom, joinRoom }: MultiplayerMenuScreenProps) {
  const [joinCodeInput, setJoinCodeInput] = useState("");
  const handleJoinRoom = () => joinRoom(joinCodeInput);
  return (
    <div className="w-full max-w-4xl glass-panel rounded-3xl p-6 animate-in fade-in zoom-in-95 overflow-y-auto max-h-[calc(100vh-120px)]">
      <button onClick={() => setScreen("Menu")} className="mb-6 flex items-center gap-2 text-white/50 hover:text-white transition-colors font-bold">
        <ArrowLeft size={20} /> Back to Menu
      </button>
      <h2 className="text-3xl font-black mb-8 flex items-center gap-3"><Users /> Multiplayer Hub</h2>

      <div className="flex flex-col gap-5">
        {/* Quick Match Section */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-5 shadow-[0_20px_40px_rgba(0,0,0,0.35)]">
          <h3 className="text-xl font-bold mb-4 flex items-center gap-2"><Globe size={18} className="text-blue-400" /> Public Matchmaking</h3>
          <div className="flex flex-col gap-3">
            <div className="flex justify-between items-center bg-black/30 p-3 rounded-xl border border-white/5">
              <span className="text-sm font-bold text-white/70">Difficulty</span>
              <select
                className="bg-black/50 text-white font-black outline-none cursor-pointer rounded-lg px-3 py-1 border border-white/20"
                value={matchmakingDifficulty}
                onChange={(e) => setMatchmakingDifficulty(e.target.value as LevelType | "Random")}
              >
                <option className="bg-gray-900" value="Random">🎲 Random</option>
                <option className="bg-gray-900" value="Easy">Easy</option>
                <option className="bg-gray-900" value="Medium">Medium</option>
                <option className="bg-gray-900" value="Hard">Hard</option>
              </select>
            </div>
            <button onClick={startPublicMatchmaking} className="w-full py-3 rounded-xl bg-[var(--primary)] hover:bg-purple-600 font-bold transition-all">
              Find Random Match
            </button>
          </div>
        </div>

        <div className="flex items-center gap-4 w-full">
          <div className="h-px bg-white/10 flex-1"></div>
          <span className="text-white/40 text-xs font-bold tracking-widest uppercase">Or Play with Friends</span>
          <div className="h-px bg-white/10 flex-1"></div>
        </div>

        {/* Private Rooms Section */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5 flex flex-col items-center justify-center text-center">
            <DoorOpen size={32} className="text-[var(--accent)] mb-3" />
            <h4 className="font-bold mb-2">Host Game</h4>
            <p className="text-xs text-white/50 mb-4">Create a custom room.</p>
            <button onClick={handleCreateRoom} className="w-full py-2 rounded-lg bg-white/10 hover:bg-white/20 font-bold text-sm transition-all border border-[var(--accent)]/30">
              Create Room
            </button>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl p-5 flex flex-col items-center justify-center text-center">
            <Hash size={32} className="text-yellow-400 mb-3" />
            <h4 className="font-bold mb-2">Join Game</h4>
            <p className="text-xs text-white/50 mb-2">Enter 6-digit code.</p>
            <div className="w-full flex flex-col gap-2">
              <input
                type="text"
                placeholder="CODE"
                maxLength={6}
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                className="w-full bg-black/50 border border-white/10 rounded-lg py-2 px-3 text-center font-mono font-black uppercase text-tracking-widest focus:border-[var(--primary)] outline-none"
              />
              <button
                onClick={handleJoinRoom}
                disabled={joinCodeInput.length !== 6}
                className="w-full py-2 rounded-lg bg-[var(--accent)] hover:bg-pink-600 font-bold text-sm transition-all disabled:opacity-50"
              >
                Join
              </button>
            </div>
          </div>
        </div>

        {joinError && (
          <div className="text-red-400 text-sm font-bold text-center animate-pulse">{joinError}</div>
        )}
      </div>
    </div>
  );
}
