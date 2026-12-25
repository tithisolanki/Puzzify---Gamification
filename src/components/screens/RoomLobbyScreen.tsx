"use client";

import { ArrowLeft } from "lucide-react";
import type { LevelType } from "@/hooks/useGameLogic";
import type { GameMode, PlayerProfile, RoomSettings } from "@/hooks/useMultiplayer";
import type { ProfileData } from "@/hooks/useProfile";
import type { Screen } from "./types";

const MODE_CARDS: { id: GameMode; title: string; description: string }[] = [
  {
    id: "normal",
    title: "Normal Mode",
    description: "Classic race with adaptive interference and full board visibility."
  },
  {
    id: "fog",
    title: "Fog-of-War Mode",
    description: "Only a spotlight around your active tile is visible. Memory matters."
  },
  {
    id: "solver_saboteur",
    title: "Solver vs Saboteur",
    description: "One solves while the other disrupts with tactical sabotage abilities."
  }
];

type RoomLobbyScreenProps = {
  profile: Pick<ProfileData, "gamerName" | "photoDataUrl">;
  playerInitials: string;
  roomCode: string | null;
  isHost: boolean;
  opponentJoined: boolean;
  opponentProfile: PlayerProfile | null;
  roomSettings: RoomSettings;
  updateRoomSettings: (settings: Partial<RoomSettings>) => void;
  startPrivateGame: () => void;
  setScreen: (screen: Screen) => void;
};

export function RoomLobbyScreen({ profile, playerInitials, roomCode, isHost, opponentJoined, opponentProfile, roomSettings, updateRoomSettings, startPrivateGame, setScreen }: RoomLobbyScreenProps) {
  return (
    <div className="w-full max-w-3xl glass-panel rounded-3xl p-8 animate-in fade-in zoom-in-95 relative overflow-hidden">
      {/* Large background code */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[150px] font-black text-white/[0.02] pointer-events-none">
        {roomCode}
      </div>

      <button onClick={() => setScreen("MultiplayerMenu")} className="mb-6 flex items-center gap-2 text-white/50 hover:text-white transition-colors font-bold z-10 relative">
        <ArrowLeft size={20} /> Leave Room
      </button>

      <div className="flex flex-col items-center mb-10 z-10 relative">
        <span className="text-[var(--accent)] font-bold text-sm uppercase tracking-widest mb-2">Room Code</span>
        <div className="text-6xl font-black font-mono tracking-[0.2em]">{roomCode}</div>
      </div>

      <div className="grid md:grid-cols-2 gap-8 z-10 relative">
        {/* Players Panel */}
        <div className="bg-black/30 border border-white/10 rounded-2xl p-6">
          <h3 className="text-xl font-bold mb-6 border-b border-white/10 pb-2">Players</h3>
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between bg-white/5 p-4 rounded-xl border border-[var(--primary)]/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-purple-500 overflow-hidden flex items-center justify-center font-black">
                  {profile.photoDataUrl ? (
                    <img src={profile.photoDataUrl} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    playerInitials
                  )}
                </div>
                <span className="font-bold">{profile.gamerName}</span>
              </div>
              <span className="text-xs bg-[var(--primary)] px-2 py-1 rounded font-bold uppercase">Host</span>
            </div>
            <div className={`flex items-center justify-between p-4 rounded-xl border ${opponentJoined ? 'bg-white/5 border-green-500/50' : 'bg-transparent border-dashed border-white/20'}`}>
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full overflow-hidden flex items-center justify-center font-black ${opponentJoined ? 'bg-pink-500' : 'bg-white/10 text-white/30'}`}>
                  {opponentJoined ? (
                    opponentProfile?.photoDataUrl ? (
                      <img src={opponentProfile.photoDataUrl} alt="Opponent" className="w-full h-full object-cover" />
                    ) : (
                      opponentProfile?.gamerName.substring(0, 2).toUpperCase() || 'P2'
                    )
                  ) : '?'}
                </div>
                <span className={`font-bold ${opponentJoined ? 'text-white' : 'text-white/50'}`}>
                  {opponentJoined ? (opponentProfile?.gamerName || 'Player 2') : 'Waiting...'}
                </span>
              </div>
              {opponentJoined && <span className="text-xs bg-green-500 px-2 py-1 rounded font-bold uppercase">Ready</span>}
            </div>
          </div>
        </div>

        {/* Settings Panel */}
        <div className="bg-black/30 border border-white/10 rounded-2xl p-6 flex flex-col">
          <h3 className="text-xl font-bold mb-6 border-b border-white/10 pb-2 flex justify-between items-center">
            Settings
            {!isHost && <span className="text-xs text-white/40 uppercase tracking-widest">(Host Only)</span>}
          </h3>

          <div className="flex-1 space-y-4">
            <div className="flex justify-between items-center bg-white/5 p-3 rounded-xl border border-white/5">
              <span className="text-sm font-bold text-white/70">Difficulty</span>
              {isHost ? (
                <select
                  className="bg-transparent text-white font-black outline-none cursor-pointer"
                  value={roomSettings.difficulty}
                  onChange={(e) => updateRoomSettings({ difficulty: e.target.value as LevelType })}
                >
                  <option className="bg-gray-900" value="Easy">Easy</option>
                  <option className="bg-gray-900" value="Medium">Medium</option>
                  <option className="bg-gray-900" value="Hard">Hard</option>
                </select>
              ) : (
                <span className="font-black text-white">{roomSettings.difficulty}</span>
              )}
            </div>

            <div className="flex justify-between items-center bg-white/5 p-3 rounded-xl border border-white/5">
              <span className="text-sm font-bold text-white/70">Time Limit</span>
              {isHost ? (
                <select
                  className="bg-transparent text-white font-black outline-none cursor-pointer"
                  value={roomSettings.timeLimit}
                  onChange={(e) => updateRoomSettings({ timeLimit: parseInt(e.target.value) })}
                  disabled={roomSettings.mode === "solver_saboteur"}
                >
                  <option className="bg-gray-900" value={-1}>Default Match</option>
                  <option className="bg-gray-900" value={60}>1 Minute</option>
                  <option className="bg-gray-900" value={180}>3 Minutes</option>
                  <option className="bg-gray-900" value={300}>5 Minutes</option>
                  <option className="bg-gray-900" value={0}>No Limit</option>
                </select>
              ) : (
                <span className="font-black text-white">
                  {roomSettings.timeLimit === -1 ? "Default" : roomSettings.timeLimit === 0 ? "No Limit" : `${roomSettings.timeLimit / 60} Min`}
                </span>
              )}
            </div>

            <div className="bg-white/5 p-3 rounded-xl border border-white/5">
              <span className="text-sm font-bold text-white/70 block mb-3">Gameplay Mode</span>
              <div className="grid gap-2">
                {MODE_CARDS.map((mode) => {
                  const active = roomSettings.mode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      disabled={!isHost}
                      onClick={() => updateRoomSettings({ mode: mode.id, ...(mode.id === "solver_saboteur" ? { timeLimit: -1 } : {}) })}
                      className={`text-left rounded-lg p-3 border transition-all ${active
                        ? "border-[var(--accent)] bg-[var(--accent)]/10"
                        : "border-white/10 bg-black/20 hover:border-white/30"
                        } disabled:opacity-60`}
                    >
                      <div className="font-bold text-sm">{mode.title}</div>
                      <div className="text-xs text-white/60 mt-1">{mode.description}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-between items-center bg-white/5 p-3 rounded-xl border border-white/5">
              <span className="text-sm font-bold text-white/70">Live Player Capture</span>
              {isHost ? (
                <button
                  onClick={() => updateRoomSettings({ liveCaptureEnabled: !roomSettings.liveCaptureEnabled })}
                  className={`px-3 py-1 rounded-lg text-xs font-bold ${roomSettings.liveCaptureEnabled ? "bg-green-500/30 text-green-200" : "bg-white/10 text-white/70"
                    }`}
                >
                  {roomSettings.liveCaptureEnabled ? "Enabled" : "Disabled"}
                </button>
              ) : (
                <span className="font-black text-white">{roomSettings.liveCaptureEnabled ? "Enabled" : "Disabled"}</span>
              )}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-white/10">
            {isHost ? (
              <button
                onClick={startPrivateGame}
                disabled={!opponentJoined}
                className="w-full py-4 rounded-xl bg-gradient-to-r from-[var(--primary)] to-[var(--accent)] font-black text-lg transition-all disabled:opacity-50 disabled:grayscale hover:opacity-90 active:scale-95 shadow-[0_0_20px_rgba(255,77,157,0.4)]"
              >
                {opponentJoined ? "START RACE" : "WAITING FOR P2..."}
              </button>
            ) : (
              <div className="w-full py-4 rounded-xl bg-white/10 font-black text-lg text-center text-white/50 uppercase tracking-widest animate-pulse">
                Waiting for host...
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
