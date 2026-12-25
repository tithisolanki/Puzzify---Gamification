"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { InterferencePayload } from "./useMultiplayer";
import { useAudio } from "./useAudio";

export type LevelType = "Easy" | "Medium" | "Hard";

export type TileData = {
  id: string; // unique ID
  correctIndex: number;
  currentIndex: number;
  bgPositionX: number;
  bgPositionY: number;
  isMatched: boolean;
  isError: boolean;
  isHint?: boolean;
};

// Seeded PRNG (mulberry32): same seed gives the same sequence on every client.
function createRandom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle<T>(array: T[], seed: number): T[] {
  const newArray = [...array];
  const random = createRandom(seed);
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  return newArray;
}

// Deterministically move any tile still in its home slot, so no tile starts solved.
function removeFixedPoints(indices: number[]): number[] {
  const result = [...indices];
  const n = result.length;
  if (n < 2) return result;
  // Swapping slot i with its neighbour never leaves either slot fixed (values are unique),
  // and touches no earlier slot, so one pass is enough.
  for (let i = 0; i < n; i++) {
    if (result[i] === i) {
      const j = (i + 1) % n;
      [result[i], result[j]] = [result[j], result[i]];
    }
  }
  return result;
}

export function useGameLogic(level: LevelType, initialSeed?: number | null, audioEnabled: boolean = true, customTimeLimit?: number | null) {
  const { playSwap, playMatch, playError, playInterference } = useAudio(audioEnabled);
  const [tiles, setTiles] = useState<TileData[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [moves, setMoves] = useState(0);
  const [matches, setMatches] = useState(0);
  const [timer, setTimer] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [combo, setCombo] = useState(0);
  const [score, setScore] = useState(0);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isWin, setIsWin] = useState(false);
  const [imageUrl, setImageUrl] = useState<string>("");
  const [focusMeter, setFocusMeter] = useState(0); // 0 to 100
  const [isCalmMode, setIsCalmMode] = useState(false);
  const [maxCombo, setMaxCombo] = useState(0);
  const [totalSwaps, setTotalSwaps] = useState(0);
  const [clickFrequencies, setClickFrequencies] = useState<Record<string, number>>({});

  // Callbacks for multiplayer events
  const [outgoingAttack, setOutgoingAttack] = useState<InterferencePayload | null>(null);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const lockRef = useRef<boolean>(false);
  // Latest committed board, for clicks that run after a delay (input-delay sabotage).
  const tilesRef = useRef<TileData[]>([]);
  useEffect(() => {
    tilesRef.current = tiles;
  }, [tiles]);

  const getGridConfig = useCallback(() => {
    switch (level) {
      case "Easy": return { cols: 4, size: 16 };
      case "Medium": return { cols: 6, size: 36 };
      case "Hard": return { cols: 8, size: 64 };
    }
  }, [level]);

  const getTimeLimit = useCallback(() => {
    if (customTimeLimit !== undefined && customTimeLimit !== null && customTimeLimit !== -1) {
      return customTimeLimit; // -1 means default, 0 means unlimited
    }
    switch (level) {
      case "Easy": return 0; // No limit
      case "Medium": return 120; // 2 mins
      case "Hard": return 180; // 3 mins
    }
  }, [level, customTimeLimit]);

  // Seconds elapsed and the current limit live in refs, so the interval callback
  // always sees current values instead of the ones from the render that started it.
  const elapsedRef = useRef(0);
  const timeLimitRef = useRef(0);
  useEffect(() => {
    timeLimitRef.current = getTimeLimit();
  }, [getTimeLimit]);

  const startTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      elapsedRef.current += 1;
      setTimer(elapsedRef.current);
      const limit = timeLimitRef.current;
      if (limit > 0 && elapsedRef.current >= limit) {
        // Out of time: a loss.
        if (timerRef.current) clearInterval(timerRef.current);
        setIsPlaying(false);
        setIsGameOver(true);
        setIsWin(false);
      }
    }, 1000);
  }, []);

  const pauseTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
  }, []);

  const resumeTimer = useCallback(() => {
    if (isPlaying && !isGameOver) {
      startTimer();
    }
  }, [isPlaying, isGameOver, startTimer]);

  const initGame = useCallback(() => {
    const { cols, size } = getGridConfig();
    const rows = size / cols;

    // Use the provided seed for multiplayer sync, or generate a random one
    const gameSeed = initialSeed ?? Math.floor(Math.random() * 100000);
    // Use local images from public/images folder
    const images = ['/images/puzzle1.jpg', '/images/puzzle2.jpg', '/images/puzzle3.avif'];
    const imageIndex = gameSeed % images.length;
    setImageUrl(images[imageIndex]);

    const initialTiles: TileData[] = [];
    for (let i = 0; i < size; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);

      const bgPositionX = cols > 1 ? (col / (cols - 1)) * 100 : 0;
      const bgPositionY = rows > 1 ? (row / (rows - 1)) * 100 : 0;

      initialTiles.push({
        id: `tile-${i}`,
        correctIndex: i,
        currentIndex: i,
        bgPositionX,
        bgPositionY,
        isMatched: false,
        isError: false,
      });
    }

    // Shuffle using the seed so both players get the exact same layout
    const indices = Array.from({ length: size }, (_, i) => i);
    // Ensure complete derangement: no tile is in its original position
    const shuffledIndices = removeFixedPoints(seededShuffle(indices, gameSeed));

    const jumbledTiles = initialTiles.map((tile, i) => ({
      ...tile,
      currentIndex: shuffledIndices[i],
    }));

    const sortedJumbledTiles = [...jumbledTiles].sort((a, b) => a.currentIndex - b.currentIndex);

    setTiles(sortedJumbledTiles);
    setSelectedId(null);
    setMoves(0);
    setMatches(0);
    setTimer(0);
    elapsedRef.current = 0;
    timeLimitRef.current = getTimeLimit();
    setScore(0);
    setCombo(0);
    setFocusMeter(0);
    setIsCalmMode(false);
    setMaxCombo(0);
    setTotalSwaps(0);
    setClickFrequencies({});
    setIsGameOver(false);
    setIsWin(false);
    setOutgoingAttack(null);
    setIsPlaying(true);
    lockRef.current = false;
    startTimer();
  }, [getGridConfig, getTimeLimit, initialSeed, startTimer]);

  const showHint = useCallback(() => {
    // Smart Hint: Briefly pulse edge/corner tiles that are not matched yet
    const { cols, size } = getGridConfig();
    const rows = size / cols;
    
    setTiles(prev => prev.map(t => {
      if (t.isMatched) return t;
      const col = t.correctIndex % cols;
      const row = Math.floor(t.correctIndex / cols);
      const isEdge = col === 0 || col === cols - 1 || row === 0 || row === rows - 1;
      
      if (isEdge) {
        return { ...t, isHint: true };
      }
      return t;
    }));

    setTimeout(() => {
      setTiles(prev => prev.map(t => t.isHint ? { ...t, isHint: false } : t));
    }, 1200);
  }, [getGridConfig]);

  useEffect(() => {
    // Start a fresh puzzle whenever the seed, level or time limit changes
    // (e.g. a multiplayer match arrives). This resets state and starts the timer,
    // which is the kind of external sync effects are for.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    initGame();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [initialSeed, initGame]);

  // Called from the click handler that placed the last tile, with that move's numbers.
  const finishWin = (scoreSoFar: number, movesSoFar: number) => {
    setIsPlaying(false);
    setIsGameOver(true);
    setIsWin(true);
    if (timerRef.current) clearInterval(timerRef.current);

    const timeLimit = getTimeLimit();
    const timeBonus = timeLimit > 0 ? Math.max(0, timeLimit - elapsedRef.current) * 10 : 0;
    const finalScore = scoreSoFar + timeBonus - (movesSoFar * 2) + (level === "Hard" ? 500 : 250);
    setScore(Math.max(10, finalScore));
  };

  // Swap two tiles by id and mark any that landed home. Pure: no side effects.
  const swapTiles = (current: TileData[], firstId: string, secondId: string) => {
    const t1 = current.find(t => t.id === firstId);
    const t2 = current.find(t => t.id === secondId);
    if (!t1 || !t2) return null;
    const idx1 = t1.currentIndex;
    const idx2 = t2.currentIndex;
    let newMatchesFound = 0;
    const updated = current
      .map(t => {
        if (t.id === firstId) return { ...t, currentIndex: idx2 };
        if (t.id === secondId) return { ...t, currentIndex: idx1 };
        return t;
      })
      .sort((a, b) => a.currentIndex - b.currentIndex)
      .map(t => {
        if ((t.id === firstId || t.id === secondId) && t.currentIndex === t.correctIndex) {
          newMatchesFound++;
          return { ...t, isMatched: true };
        }
        return t;
      });
    return { updated, newMatchesFound };
  };

  const vibrate = (pattern: number | number[]) => {
    if (typeof window !== 'undefined' && 'vibrate' in navigator) {
      try { navigator.vibrate(pattern); } catch { }
    }
  };

  const handleSwap = (id: string) => {
    if (!isPlaying || lockRef.current) return;

    // Track click frequency for heatmap
    setClickFrequencies(prev => ({ ...prev, [id]: (prev[id] || 0) + 1 }));

    const currentTiles = tilesRef.current;
    const clickedTile = currentTiles.find(t => t.id === id);
    if (!clickedTile || clickedTile.isMatched) return;

    // First click: select the tile
    if (!selectedId) {
      vibrate(5);
      playSwap();
      setSelectedId(id);
      return;
    }

    // Clicking the same tile unselects it
    if (selectedId === id) {
      playSwap();
      setSelectedId(null);
      return;
    }

    // Second click: swap
    const result = swapTiles(currentTiles, selectedId, id);
    setSelectedId(null);
    if (!result) return;

    lockRef.current = true;
    setMoves(m => m + 1);
    setTotalSwaps(prev => prev + 1);
    playSwap();

    let { updated } = result;
    const { newMatchesFound } = result;

    if (newMatchesFound > 0) {
      vibrate([30, 50, 30]);
      playMatch();

      // Handle Combos and Focus
      const newCombo = combo + newMatchesFound;
      setCombo(newCombo);
      setMaxCombo(prev => Math.max(prev, newCombo));
      const matchScore = (50 * newMatchesFound) + (newCombo * 10);
      setScore(s => s + matchScore);

      const newFocus = Math.min(100, focusMeter + (newMatchesFound * 20));
      setFocusMeter(newFocus);

      if (newCombo >= 5 && newFocus === 100) {
        setIsCalmMode(true);
      }

      // Multiplayer Interference Logic:
      // 1) Correct placement always creates light pressure.
      // 2) Bigger combos escalate duration and intensity.
      const comboAttack: InterferencePayload | null =
        newCombo >= 5
          ? { type: "glitch", durationMs: 4200, intensity: "high" }
          : newCombo === 4
            ? { type: "shake", durationMs: 3400, intensity: "medium" }
            : newCombo === 3
              ? { type: "blur", durationMs: 2800, intensity: "medium" }
              : null;
      const baseAttack: InterferencePayload = { type: "delay", durationMs: 2200, intensity: "light" };
      setOutgoingAttack(comboAttack || baseAttack);
      playInterference();

      // Clear attack queue so it can be sent again.
      setTimeout(() => setOutgoingAttack(null), 100);

      const totalMatched = updated.filter(t => t.isMatched).length;
      setMatches(totalMatched);
      if (totalMatched === updated.length) {
        finishWin(score + matchScore, moves + 1);
      }
    } else {
      vibrate(100);
      playError();

      setCombo(0);
      if (focusMeter > 0) setFocusMeter(Math.max(0, focusMeter - 10));
      if (isCalmMode) setIsCalmMode(false);

      // Mark as error briefly
      updated = updated.map(t =>
        t.id === selectedId || t.id === id ? { ...t, isError: true } : t
      );
    }

    tilesRef.current = updated;
    setTiles(updated);

    // Clear error state after a split second
    setTimeout(() => {
      setTiles(prev => prev.map(t => t.isError ? { ...t, isError: false } : t));
      lockRef.current = false;
    }, 400);
  };

  // Returns true if it placed a tile, so the caller only spends a powerup when it worked.
  const autoMatch = (): boolean => {
    if (!isPlaying || lockRef.current) return false;

    const currentTiles = tilesRef.current;
    const t1 = currentTiles.find(t => !t.isMatched);
    if (!t1) return false;
    const t2 = currentTiles.find(t => t.currentIndex === t1.correctIndex);
    if (!t2 || t1.id === t2.id) return false;

    const result = swapTiles(currentTiles, t1.id, t2.id);
    if (!result) return false;

    if (result.newMatchesFound > 0) {
      vibrate([30, 50, 30]);
      playMatch();
      const matchScore = 50 * result.newMatchesFound;
      setScore(s => s + matchScore);
      const totalMatched = result.updated.filter(t => t.isMatched).length;
      setMatches(totalMatched);
      if (totalMatched === result.updated.length) {
        finishWin(score + matchScore, moves);
      }
    }
    if (selectedId === t1.id || selectedId === t2.id) setSelectedId(null);
    tilesRef.current = result.updated;
    setTiles(result.updated);
    return true;
  };

  return {
    tiles,
    moves,
    timer,
    matches,
    score,
    combo,
    focusMeter,
    isCalmMode,
    isPlaying,
    isGameOver,
    isWin,
    selectedId,
    outgoingAttack,
    maxCombo,
    totalSwaps,
    clickFrequencies,
    handleSwap,
    autoMatch,
    initGame,
    pauseTimer,
    resumeTimer,
    showHint,
    timeLimit: getTimeLimit(),
    imageUrl,
    getGridConfig,
    progressPercentage: Math.round((matches / getGridConfig().size) * 100)
  };
}
