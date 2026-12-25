"use client";

import { useState, useEffect, useRef, useCallback } from "react";

export type MatchHistoryEntry = {
  id: string;
  timestamp: number;
  level: "Easy" | "Medium" | "Hard";
  mode: "solo" | "normal" | "fog" | "solver_saboteur";
  score: number;
  isWin: boolean;
};

export type ProfileData = {
  gamerName: string;
  photoDataUrl: string;
  bestScoreEasy: number;
  bestScoreMedium: number;
  bestScoreHard: number;
  totalGames: number;
  totalWins: number;
  colorBlindMode: boolean;
  audioEnabled: boolean;
  musicEnabled: boolean;
  coins: number;
  inventory: {
    shield: number;
    freeze: number;
    autoMatch: number;
  };
  lastSpinTimestamp: number;
  matchHistory: MatchHistoryEntry[];
};

const DEFAULT_PROFILE: ProfileData = {
  gamerName: "Player 1",
  photoDataUrl: "",
  bestScoreEasy: 0,
  bestScoreMedium: 0,
  bestScoreHard: 0,
  totalGames: 0,
  totalWins: 0,
  colorBlindMode: false,
  audioEnabled: true,
  musicEnabled: true,
  coins: 100, // starting coins
  inventory: {
    shield: 1,
    freeze: 1,
    autoMatch: 1,
  },
  lastSpinTimestamp: 0,
  matchHistory: [],
};

const STORAGE_KEY = "puzzify_profile";

export function useProfile() {
  const [profile, setProfile] = useState<ProfileData>(DEFAULT_PROFILE);
  const [isLoaded, setIsLoaded] = useState(false);
  // Always holds the latest profile, so checks like "do I have this item?" are correct
  // immediately, even before React re-renders (e.g. on a fast double-click).
  const profileRef = useRef<ProfileData>(DEFAULT_PROFILE);

  const commit = useCallback((next: ProfileData) => {
    profileRef.current = next;
    setProfile(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage full or blocked (e.g. private mode); keep playing with in-memory state.
    }
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const loaded: ProfileData = {
          ...DEFAULT_PROFILE,
          ...parsed,
          inventory: { ...DEFAULT_PROFILE.inventory, ...(parsed?.inventory || {}) },
        };
        profileRef.current = loaded;
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setProfile(loaded);
      } catch {
        console.error("Failed to parse profile data");
      }
    }
    setIsLoaded(true);
  }, []);

  const updateProfile = useCallback((updates: Partial<ProfileData>) => {
    commit({ ...profileRef.current, ...updates });
  }, [commit]);

  const addCoins = useCallback((amount: number) => {
    const prev = profileRef.current;
    commit({ ...prev, coins: Math.max(0, prev.coins + amount) });
  }, [commit]);

  // Returns false (and changes nothing) if there are not enough coins.
  const spendCoins = useCallback((amount: number): boolean => {
    const prev = profileRef.current;
    if (prev.coins < amount) return false;
    commit({ ...prev, coins: prev.coins - amount });
    return true;
  }, [commit]);

  const updateInventory = useCallback((updates: Partial<ProfileData["inventory"]>) => {
    const prev = profileRef.current;
    commit({ ...prev, inventory: { ...prev.inventory, ...updates } });
  }, [commit]);

  const addPowerup = useCallback((type: keyof ProfileData["inventory"], amount: number = 1) => {
    const prev = profileRef.current;
    commit({
      ...prev,
      inventory: { ...prev.inventory, [type]: Math.max(0, prev.inventory[type] + amount) },
    });
  }, [commit]);

  // Returns true only if one was actually available and has now been used.
  const consumePowerup = useCallback((type: keyof ProfileData["inventory"]): boolean => {
    const prev = profileRef.current;
    if (prev.inventory[type] <= 0) return false;
    commit({
      ...prev,
      inventory: { ...prev.inventory, [type]: prev.inventory[type] - 1 },
    });
    return true;
  }, [commit]);

  const canSpin = () => {
    return Date.now() - profile.lastSpinTimestamp >= 24 * 60 * 60 * 1000;
  };

  const markSpinNow = useCallback(() => {
    updateProfile({ lastSpinTimestamp: Date.now() });
  }, [updateProfile]);

  const recordGame = useCallback((
    level: "Easy" | "Medium" | "Hard",
    score: number,
    isWin: boolean,
    mode: MatchHistoryEntry["mode"] = "solo"
  ) => {
    const prev = profileRef.current;
    const key = `bestScore${level}` as "bestScoreEasy" | "bestScoreMedium" | "bestScoreHard";
    // Only wins count toward best score.
    const newBest = isWin && score > prev[key] ? score : prev[key];
    commit({
      ...prev,
      [key]: newBest,
      totalGames: prev.totalGames + 1,
      totalWins: prev.totalWins + (isWin ? 1 : 0),
      matchHistory: [
        {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          timestamp: Date.now(),
          level,
          mode,
          score,
          isWin,
        },
        ...prev.matchHistory,
      ].slice(0, 10),
    });
  }, [commit]);

  return {
    profile,
    updateProfile,
    addCoins,
    spendCoins,
    updateInventory,
    addPowerup,
    consumePowerup,
    canSpin,
    markSpinNow,
    recordGame,
    isLoaded
  };
}
