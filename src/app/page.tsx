"use client";

import { useState, useEffect, useRef } from "react";
import { HUD } from "@/components/HUD";
import { LevelType, TileData, useGameLogic } from "@/hooks/useGameLogic";
import { useProfile } from "@/hooks/useProfile";
import { useMultiplayer } from "@/hooks/useMultiplayer";
import { useAudio } from "@/hooks/useAudio";
import { useBackgroundMusic } from "@/hooks/useBackgroundMusic";
import { ShieldAlert } from "lucide-react";
import type { Screen } from "@/components/screens/types";
import { NavDock } from "@/components/layout/NavDock";
import { AppHeader } from "@/components/layout/AppHeader";
import { MenuScreen } from "@/components/screens/MenuScreen";
import { MultiplayerMenuScreen } from "@/components/screens/MultiplayerMenuScreen";
import { RoomLobbyScreen } from "@/components/screens/RoomLobbyScreen";
import { MatchmakingScreen } from "@/components/screens/MatchmakingScreen";
import { RewardsScreen } from "@/components/screens/RewardsScreen";
import { ManualScreen } from "@/components/screens/ManualScreen";
import { ProfileScreen } from "@/components/screens/ProfileScreen";
import { SettingsScreen } from "@/components/screens/SettingsScreen";
import { StoreScreen } from "@/components/screens/StoreScreen";
import { GameOverPanel } from "@/components/play/GameOverPanel";
import { LiveFeedPanel } from "@/components/play/LiveFeedPanel";
import { OpponentPanel } from "@/components/play/OpponentPanel";
import { PauseOverlay } from "@/components/play/PauseOverlay";
import { GameToolbar } from "@/components/play/GameToolbar";
import { FocusMeter } from "@/components/play/FocusMeter";
import { BoardView } from "@/components/play/BoardView";
import { PowerupsPanel } from "@/components/play/PowerupsPanel";
import { SaboteurPanel } from "@/components/play/SaboteurPanel";
import { TargetImagePanel } from "@/components/play/TargetImagePanel";

// Coins paid for a win (doubled in multiplayer).
const WIN_COIN_REWARD: Record<LevelType, number> = { Easy: 20, Medium: 40, Hard: 60 };


export default function Home() {
  const [screen, setScreen] = useState<Screen>("Menu");
  const [level, setLevel] = useState<LevelType>("Medium");
  const [isMultiplayer, setIsMultiplayer] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const [matchmakingDifficulty, setMatchmakingDifficulty] = useState<LevelType | "Random">("Random");
  const [activeTileId, setActiveTileId] = useState<string | null>(null);
  const [selectedSabotageAction, setSelectedSabotageAction] = useState<"lock_tile" | "fake_highlight" | "invert_controls" | null>(null);
  const [lockedTileId, setLockedTileId] = useState<string | null>(null);
  const [lockedTileMovesRemaining, setLockedTileMovesRemaining] = useState(0);
  const [fakeHighlightIds, setFakeHighlightIds] = useState<string[]>([]);
  const [invertMovesRemaining, setInvertMovesRemaining] = useState(0);
  const [allInterferenceUntil, setAllInterferenceUntil] = useState(0);
  const [inputDelayUntil, setInputDelayUntil] = useState(0);
  // The live camera stream (null = camera off). The live-feed panel shows it in its <video>.
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const localCameraEnabled = cameraStream !== null;
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [sabotageCooldownUntil, setSabotageCooldownUntil] = useState(0);
  const [activeShield, setActiveShield] = useState(false);
  const [shieldAbsorbing, setShieldAbsorbing] = useState(false);
  const [frozenUntil, setFrozenUntil] = useState(0);
  const [powerupCooldown, setPowerupCooldown] = useState(0);
  const [nowMs, setNowMs] = useState(0);
  // The match the camera was last auto-started for, so it starts once per match
  // and stays off if the player turns it off.
  const autoCameraMatchRef = useRef<string | null>(null);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const captureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const hasRecordedGameRef = useRef(false);
  const hasNotifiedWinRef = useRef(false);
  const [lastWinReward, setLastWinReward] = useState(0);

  const { profile, updateProfile, recordGame, isLoaded, addCoins, spendCoins, addPowerup, consumePowerup, canSpin, markSpinNow } = useProfile();
  const { playClick, playPowerup, playWin, playLose } = useAudio(profile.audioEnabled);
  // Looping background music; waits for profile settings so a muted player never hears it.
  useBackgroundMusic(isLoaded && profile.musicEnabled);
  const mp = useMultiplayer();

  // Initialize game logic with seed, audio settings, and custom time limits
  // If multiplayer, we rely on mp.actualLevel for the exact difficulty
  const gameLevel = isMultiplayer && mp.actualLevel ? mp.actualLevel : level;
  const game = useGameLogic(gameLevel, isMultiplayer ? mp.seed : null, profile.audioEnabled, isMultiplayer ? mp.customTimeLimit : null);

  // Derived metrics
  const accuracy = game.totalSwaps > 0 ? Math.round((game.matches / game.totalSwaps) * 100) : 0;
  const isFrozen = nowMs < frozenUntil;
  const canSolve = (!isMultiplayer || mp.activeMode !== "solver_saboteur" || mp.myRole === "solver") && !isFrozen;
  const isInverted = invertMovesRemaining > 0;
  const currentMillis = nowMs;
  const canSpinNow = canSpin();
  const isFullInterferenceBurst = nowMs < allInterferenceUntil;
  const boardTiles: TileData[] = isMultiplayer && mp.activeMode === "solver_saboteur" && mp.myRole === "saboteur" && mp.opponentTileSnapshot?.length
    ? (mp.opponentTileSnapshot as TileData[])
    : game.tiles;
  const playerInitials = profile.gamerName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("") || "P1";

  // Final Score logic
  const cognitiveScore = Math.max(0, game.score + (accuracy * 10) + (game.maxCombo * 50));

  // Follow multiplayer state changes by adjusting state during render
  // (https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes).
  const matchKey = mp.room && mp.seed !== null ? `${mp.room}:${mp.seed}` : null;
  const [seenMatchKey, setSeenMatchKey] = useState<string | null>(null);
  const [seenRoomCode, setSeenRoomCode] = useState<string | null>(null);
  const [seenMoves, setSeenMoves] = useState(0);

  if (mp.roomCode !== seenRoomCode) {
    // Room created or joined: go to the lobby
    setSeenRoomCode(mp.roomCode);
    if (mp.roomCode) setScreen("RoomLobby");
  }
  if (matchKey !== seenMatchKey) {
    // A match started (public matchmaking or private room): go to the game
    setSeenMatchKey(matchKey);
    if (matchKey && (screen === "Matchmaking" || screen === "RoomLobby")) setScreen("Play");
  }
  if (game.moves !== seenMoves) {
    // Each move uses up one turn of the "lock tile" and "invert controls" sabotages
    setSeenMoves(game.moves);
    if (canSolve && game.moves > 0) {
      if (lockedTileMovesRemaining > 0) {
        const next = lockedTileMovesRemaining - 1;
        setLockedTileMovesRemaining(next);
        if (next === 0) setLockedTileId(null);
      }
      if (invertMovesRemaining > 0) setInvertMovesRemaining(invertMovesRemaining - 1);
    }
  }

  const { sendProgress, sendInterference, sendVideoFrame, notifyWin, notifyLoss } = mp;
  // In Solver vs Saboteur the saboteur has no puzzle of their own: their result is decided by the solver.
  const isSaboteur = isMultiplayer && mp.activeMode === "solver_saboteur" && mp.myRole === "saboteur";

  useEffect(() => {
    // Sync progress outwards: only when the board actually changes
    if (isMultiplayer && game.isPlaying) {
      const status = mp.activeMode === "solver_saboteur" && mp.myRole === "saboteur"
        ? "Opponent is sabotaging..."
        : "Opponent is solving...";
      const tileSnapshot = mp.activeMode === "solver_saboteur" && mp.myRole === "solver" ? game.tiles : null;
      const matchedIndices = game.tiles.filter(t => t.isMatched).map(t => t.correctIndex);
      sendProgress(game.progressPercentage, matchedIndices, status, tileSnapshot);
    }
  }, [game.progressPercentage, isMultiplayer, game.isPlaying, sendProgress, mp.activeMode, mp.myRole, game.tiles]);

  useEffect(() => {
    // Sync attacks outwards
    if (isMultiplayer && game.outgoingAttack) {
      if (
        mp.activeMode === "solver_saboteur" &&
        game.outgoingAttack.type === "delay" &&
        game.outgoingAttack.intensity === "light"
      ) {
        return;
      }
      sendInterference(game.outgoingAttack);
    }
  }, [game.outgoingAttack, isMultiplayer, sendInterference, mp.activeMode]);

  useEffect(() => {
    const interval = setInterval(() => setNowMs(Date.now()), 200);
    return () => clearInterval(interval);
  }, []);

  const { subscribe } = mp;
  const activeShieldRef = useRef(false);
  useEffect(() => {
    activeShieldRef.current = activeShield;
  }, [activeShield]);

  useEffect(() => subscribe("sabotage", ({ actionType, payload }) => {
    if (actionType === "lock_tile" && payload?.tileId) {
      setLockedTileId(payload.tileId);
      setLockedTileMovesRemaining(payload.movesCount || 3);
    }
    if (actionType === "fake_highlight") {
      setFakeHighlightIds(payload?.tileIds || []);
      setTimeout(() => setFakeHighlightIds([]), payload?.durationMs || 1800);
    }
    if (actionType === "invert_controls") {
      setInvertMovesRemaining(1);
      setAllInterferenceUntil(Date.now() + (payload?.burstMs || 2400));
    }
    if (actionType === "input_delay") {
      setInputDelayUntil(Date.now() + (payload?.durationMs || 1800));
    }
  }), [subscribe]);

  useEffect(() => subscribe("powerup", ({ actionType, payload }) => {
    if (actionType === "freeze") {
      setFrozenUntil(Date.now() + (payload?.durationMs || 5000));
    }
  }), [subscribe]);

  useEffect(() => subscribe("interference", () => {
    // An active shield absorbs one incoming attack.
    if (!activeShieldRef.current) return;
    activeShieldRef.current = false;
    setActiveShield(false);
    setShieldAbsorbing(true);
    setTimeout(() => setShieldAbsorbing(false), 1500);
  }), [subscribe]);

  useEffect(() => {
    if (!isMultiplayer || !mp.isLiveCaptureEnabled || !localCameraEnabled) return;
    if (!localVideoRef.current || !captureCanvasRef.current) return;

    const interval = setInterval(() => {
      const video = localVideoRef.current;
      const canvas = captureCanvasRef.current;
      if (!video || !canvas || video.videoWidth === 0 || video.videoHeight === 0) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      canvas.width = 224;
      canvas.height = 126;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const frameData = canvas.toDataURL("image/jpeg", 0.55);
      sendVideoFrame(frameData);
    }, 700);

    return () => clearInterval(interval);
  }, [isMultiplayer, mp.isLiveCaptureEnabled, sendVideoFrame, localCameraEnabled]);

  const startCamera = async () => {
    if (localStreamRef.current) return; // already on
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError("Camera is not supported in this browser.");
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 180, frameRate: { ideal: 15, max: 24 } },
        audio: false
      });
      localStreamRef.current = stream;
      setCameraError(null);
      setCameraStream(stream);
    } catch {
      setCameraError("Camera permission denied or unavailable.");
    }
  };

  const stopCamera = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    setCameraStream(null);
  };

  useEffect(() => {
    // Turn the camera on once at the start of each live-capture match.
    if (screen !== "Play" || !isMultiplayer || !mp.isLiveCaptureEnabled || !matchKey) return;
    if (autoCameraMatchRef.current === matchKey) return;
    autoCameraMatchRef.current = matchKey;
    startCamera();
  }, [screen, isMultiplayer, mp.isLiveCaptureEnabled, matchKey]);

  useEffect(() => {
    return () => {
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  useEffect(() => {
    // Tell the opponent how our puzzle ended, once per match
    if (!game.isGameOver) {
      hasNotifiedWinRef.current = false;
      return;
    }
    if (!isMultiplayer || isSaboteur || hasNotifiedWinRef.current) return;
    hasNotifiedWinRef.current = true;
    if (game.isWin) {
      notifyWin();
    } else if (mp.activeMode === "solver_saboteur") {
      notifyLoss();
    }
  }, [game.isGameOver, game.isWin, isMultiplayer, isSaboteur, mp.activeMode, notifyWin, notifyLoss]);

  // A match is over when our puzzle ends (solved or out of time), or the opponent won, lost or left.
  const isMatchOver = isSaboteur
    ? mp.opponentWon || mp.opponentLost || mp.opponentLeft
    : game.isGameOver || (isMultiplayer && (mp.opponentWon || mp.opponentLeft));
  const didWinMatch = isSaboteur
    ? !mp.opponentWon && (mp.opponentLost || mp.opponentLeft)
    : game.isWin || (isMultiplayer && mp.opponentLeft && !mp.opponentWon && !game.isGameOver);

  useEffect(() => {
    // Record every finished game (solo and multiplayer) once, and pay coins for a win.
    if (screen !== "Play") return;
    if (!isMatchOver) {
      hasRecordedGameRef.current = false;
      return;
    }
    if (hasRecordedGameRef.current) return;
    hasRecordedGameRef.current = true;
    const mode = isMultiplayer ? mp.activeMode : "solo";
    recordGame(gameLevel, cognitiveScore, didWinMatch, mode);
    const reward = didWinMatch ? WIN_COIN_REWARD[gameLevel] * (isMultiplayer ? 2 : 1) : 0;
    if (reward > 0) addCoins(reward);
    setLastWinReward(reward);
    if (didWinMatch) playWin(); else playLose();
  }, [screen, isMatchOver, didWinMatch, isMultiplayer, gameLevel, cognitiveScore, recordGame, addCoins, mp.activeMode, playWin, playLose]);

  if (!isLoaded) return <div className="min-h-screen bg-[var(--background)] flex items-center justify-center text-white">Loading...</div>;

  const startSoloGame = (selectedLevel: LevelType) => {
    setIsMultiplayer(false);
    setLevel(selectedLevel);
    setIsPaused(false);
    setScreen("Play");
    game.initGame();
  };



  const handleBoardTileClick = (id: string) => {
    setActiveTileId(id);
    if (isMultiplayer && mp.activeMode === "solver_saboteur" && mp.myRole === "saboteur") {
      if (selectedSabotageAction === "lock_tile") {
        triggerSabotage("lock_tile", id);
      } else if (selectedSabotageAction === "fake_highlight") {
        triggerSabotage("fake_highlight", id);
      }
      return;
    }
    if (!canSolve) return;
    if (lockedTileId === id) return;
    const clickAction = () => {
      if (!isInverted) {
        game.handleSwap(id);
        return;
      }
      const match = id.match(/tile-(\d+)/);
      if (match) {
        const idx = parseInt(match[1], 10);
        const size = game.getGridConfig().size;
        game.handleSwap(`tile-${size - 1 - idx}`);
      } else {
        game.handleSwap(id);
      }
    };
    if (nowMs < inputDelayUntil) {
      setTimeout(clickAction, 180);
      return;
    }
    clickAction();
  };

  const triggerSabotage = (
    actionType: "lock_tile" | "fake_highlight" | "invert_controls" | "input_delay",
    targetTileId?: string
  ) => {
    if (Date.now() < sabotageCooldownUntil || !isMultiplayer || mp.myRole !== "saboteur" || mp.activeSabotage) return;
    setSabotageCooldownUntil(Date.now() + 5000);
    if (actionType === "lock_tile") {
      if (!targetTileId) return;
      mp.sendSabotageAction({ actionType, payload: { tileId: targetTileId, movesCount: 3 } });
      setSelectedSabotageAction(null);
      return;
    }
    if (actionType === "fake_highlight") {
      const board = mp.opponentTileSnapshot?.length ? (mp.opponentTileSnapshot as TileData[]) : game.tiles;
      const base = targetTileId ? [targetTileId] : [];
      const rest = board
        .filter((t) => !t.isMatched && !base.includes(t.id))
        .slice(0, 2)
        .map((t) => t.id);
      const wrongTiles = [...base, ...rest];
      mp.sendSabotageAction({ actionType, payload: { tileIds: wrongTiles, durationMs: 1800 } });
      setSelectedSabotageAction(null);
      return;
    }
    if (actionType === "invert_controls") {
      mp.sendSabotageAction({ actionType, payload: { movesCount: 1, burstMs: 2500 } });
      return;
    }
    mp.sendSabotageAction({ actionType, payload: { durationMs: 1800 } });
  };

  const startPublicMatchmaking = () => {
    playClick();
    setIsMultiplayer(true);
    setIsPaused(false);
    setScreen("Matchmaking");
    mp.joinMatchmaking(matchmakingDifficulty, { gamerName: profile.gamerName, photoDataUrl: profile.photoDataUrl });
  };

  const handleCreateRoom = () => {
    playClick();
    setIsMultiplayer(true);
    setIsPaused(false);
    mp.createPrivateRoom({ gamerName: profile.gamerName, photoDataUrl: profile.photoDataUrl });
  };

  const handleJoinRoom = (code: string) => {
    playClick();
    if (code.trim().length === 6) {
      setIsMultiplayer(true);
      setIsPaused(false);
      mp.joinPrivateRoom(code.trim(), { gamerName: profile.gamerName, photoDataUrl: profile.photoDataUrl });
    }
  };

  const handlePause = () => {
    setIsPaused(true);
    game.pauseTimer();
  };

  const handleResume = () => {
    setIsPaused(false);
    game.resumeTimer();
  };

  const handleGameOverBack = () => {
    stopCamera();
    setScreen("Menu");
  };

  const activateShield = () => {
    if (!consumePowerup("shield")) return;
    playClick();
    playPowerup("shield");
    setActiveShield(true);
    setPowerupCooldown(Date.now() + 15000);
  };

  const activateFreeze = () => {
    if (!consumePowerup("freeze")) return;
    playClick();
    playPowerup("freeze");
    mp.sendPowerupAction({ actionType: "freeze", payload: { durationMs: 4000 } });
    setPowerupCooldown(Date.now() + 15000);
  };

  const activateAutoMatch = () => {
    if (!consumePowerup("autoMatch")) return;
    if (!game.autoMatch()) {
      // Nothing to place right now: give the powerup back.
      addPowerup("autoMatch", 1);
      return;
    }
    playClick();
    playPowerup("auto");
    setPowerupCooldown(Date.now() + 15000);
  };

  const gridConfig = game.getGridConfig();

  // Determine interference classes
  let interferenceClass = "";
  if (isMultiplayer && mp.activeInterference && !activeShield && !shieldAbsorbing) {
    const intensity = mp.activeInterference.intensity;
    const blurClass = mp.activeInterference.type === "blur" ? (intensity === "high" ? "blur-lg" : intensity === "medium" ? "blur-md" : "blur-sm") : "";
    const shakeClass = mp.activeInterference.type === "shake" ? "animate-[shake_0.25s_ease-in-out_infinite]" : "";
    const delayClass = mp.activeInterference.type === "delay" ? "pointer-events-none opacity-70" : "";
    const glitchClass = mp.activeInterference.type === "glitch" ? "animate-glitch saturate-0 contrast-125" : "";
    interferenceClass = `${blurClass} ${shakeClass} ${delayClass} ${glitchClass} transition-all duration-300`;
  }
  if (isFullInterferenceBurst) {
    interferenceClass = `blur-md animate-[shake_0.25s_ease-in-out_infinite] animate-glitch saturate-0 contrast-125 ${interferenceClass}`;
  }

  const fogMaskStyle = (() => {
    if (!isMultiplayer || mp.activeMode !== "fog") return {};
    const activeId = activeTileId || game.selectedId || "tile-0";
    const activeIndex = game.tiles.findIndex((t) => t.id === activeId);
    const index = activeIndex >= 0 ? activeIndex : 0;
    const cols = game.getGridConfig().cols;
    const rows = game.getGridConfig().size / cols;
    const col = index % cols;
    const row = Math.floor(index / cols);
    const x = ((col + 0.5) / cols) * 100;
    const y = ((row + 0.5) / rows) * 100;
    return {
      background: `radial-gradient(circle at ${x}% ${y}%, transparent 0%, transparent 16%, rgba(0,0,0,0.86) 36%)`
    };
  })();

  return (
    <main
      className="min-h-screen text-white overflow-hidden flex flex-col relative font-sans bg-cover bg-center"
      style={{ backgroundImage: "url('/bg.png')" }}
    >

      {/* Decorative background elements */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-[var(--primary)] rounded-full blur-[150px] opacity-20 pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-[var(--accent)] rounded-full blur-[150px] opacity-20 pointer-events-none" />

      {/* Global Sidebar / Dock */}
      <NavDock
        screen={screen}
        setScreen={setScreen}
        playClick={playClick}
      />

      {/* Header */}
      <AppHeader
        coins={profile.coins}
        photoDataUrl={profile.photoDataUrl}
        setScreen={setScreen}
        playClick={playClick}
      />

      {/* Screen Content */}
      <div className="flex-1 w-full max-w-7xl mx-auto p-4 md:pl-28 pb-28 md:pb-8 flex flex-col items-center justify-center z-10 relative overflow-y-auto">

        {screen === "Menu" && <MenuScreen
          setScreen={setScreen}
          playClick={playClick}
          startSoloGame={startSoloGame}
        />}

        {screen === "MultiplayerMenu" && (
          <MultiplayerMenuScreen
            joinError={mp.joinError}
            matchmakingDifficulty={matchmakingDifficulty}
            setMatchmakingDifficulty={setMatchmakingDifficulty}
            setScreen={setScreen}
            startPublicMatchmaking={startPublicMatchmaking}
            handleCreateRoom={handleCreateRoom}
            joinRoom={handleJoinRoom}
          />
        )}

        {screen === "RoomLobby" && (
          <RoomLobbyScreen
            profile={profile}
            playerInitials={playerInitials}
            roomCode={mp.roomCode}
            isHost={mp.isHost}
            opponentJoined={mp.opponentJoined}
            opponentProfile={mp.opponentProfile}
            roomSettings={mp.roomSettings}
            updateRoomSettings={mp.updateRoomSettings}
            startPrivateGame={mp.startPrivateGame}
            setScreen={setScreen}
          />
        )}

        {screen === "Matchmaking" && (
          <MatchmakingScreen
            matchmakingDifficulty={matchmakingDifficulty}
            leaveMatchmaking={mp.leaveMatchmaking}
            setScreen={setScreen}
          />
        )}

        {screen === "Play" && (
          <div className="w-full h-full flex flex-col animate-in fade-in slide-in-from-bottom-8 duration-500">

            {isMatchOver ? (
              <GameOverPanel
                didWinMatch={didWinMatch}
                isWin={game.isWin}
                opponentWon={isMultiplayer && mp.opponentWon}
                opponentLost={mp.opponentLost}
                lastWinReward={lastWinReward}
                timer={game.timer}
                accuracy={accuracy}
                moves={game.moves}
                maxCombo={game.maxCombo}
                cognitiveScore={cognitiveScore}
                imageUrl={game.imageUrl}
                gridConfig={gridConfig}
                clickFrequencies={game.clickFrequencies}
                onBack={handleGameOverBack}
              />
            ) : (
              <div className="w-full max-w-[1500px] flex flex-col xl:flex-row items-center xl:items-start justify-center gap-6 flex-1 px-2 z-10">
                {/* LEFT COLUMN: Camera & Opponent (Multiplayer Only) */}
                {isMultiplayer && (
                  <div className="w-full xl:w-72 shrink-0 flex flex-col gap-4 animate-slide-up" style={{ animationDelay: '0.1s' }}>
                    {mp.isLiveCaptureEnabled && (
                      <LiveFeedPanel
                        stream={cameraStream}
                        localVideoRef={localVideoRef}
                        captureCanvasRef={captureCanvasRef}
                        opponentFrameDataUrl={mp.opponentFrameDataUrl}
                      />
                    )}

                    <OpponentPanel
                      opponentProfile={mp.opponentProfile}
                      opponentProgress={mp.opponentProgress}
                      opponentStatus={mp.opponentStatus}
                      opponentMatchedIndices={mp.opponentMatchedIndices}
                      imageUrl={game.imageUrl}
                      gridConfig={gridConfig}
                    />
                  </div>
                )}

                {/* CENTER COLUMN: Main Game Area */}
                <div className={`flex-1 w-full max-w-2xl flex flex-col relative animate-slide-up ${interferenceClass}`}>
                  {/* Pause Overlay */}
                  {isPaused && (
                    <PauseOverlay
                      playClick={playClick}
                      onResume={handleResume}
                      onExit={handleGameOverBack}
                    />
                  )}

                  <GameToolbar
                    canSolve={canSolve}
                    showCameraToggle={isMultiplayer && mp.isLiveCaptureEnabled}
                    localCameraEnabled={localCameraEnabled}
                    playClick={playClick}
                    showHint={game.showHint}
                    startCamera={startCamera}
                    stopCamera={stopCamera}
                    onPause={handlePause}
                  />
                  {cameraError && <div className="text-xs text-red-300 mb-2 bg-red-900/50 p-2 rounded-lg border border-red-500">{cameraError}</div>}

                  {isMultiplayer && mp.activeInterference && (
                    <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-red-500 text-white font-black px-4 py-1 rounded-full animate-bounce z-50 flex items-center shadow-[0_0_20px_rgba(239,68,68,0.8)] font-display">
                      <ShieldAlert size={16} className="mr-2" /> WARNING: INTERFERENCE
                    </div>
                  )}

                  <HUD score={game.score} moves={game.moves} timer={game.timer} timeLimit={game.timeLimit} combo={game.combo} accuracy={accuracy} />

                  <FocusMeter
                    focusMeter={game.focusMeter}
                    isCalmMode={game.isCalmMode}
                  />

                  <BoardView
                    boardTiles={boardTiles}
                    onTileClick={handleBoardTileClick}
                    selectedId={mp.myRole === "saboteur" ? null : game.selectedId}
                    imageUrl={game.imageUrl}
                    gridConfig={gridConfig}
                    colorBlindMode={profile.colorBlindMode}
                    isInverted={isInverted}
                    isFrozen={isFrozen}
                    showFog={isMultiplayer && mp.activeMode === "fog"}
                    fogMaskStyle={fogMaskStyle}
                    fakeHighlightIds={fakeHighlightIds}
                    lockedTileId={lockedTileId}
                    showLockedNote={isMultiplayer && mp.activeMode === "solver_saboteur"}
                    lockedTileMovesRemaining={lockedTileMovesRemaining}
                  />
                </div>

                {/* RIGHT COLUMN: Tools & Target */}
                <div className="w-full xl:w-72 shrink-0 flex flex-col gap-4 animate-slide-up" style={{ animationDelay: '0.2s' }}>

                  {/* Powerups Area */}
                  {canSolve && (
                    <PowerupsPanel
                      inventory={profile.inventory}
                      isMultiplayer={isMultiplayer}
                      activeShield={activeShield}
                      cooldownActive={currentMillis < powerupCooldown}
                      onShield={activateShield}
                      onFreeze={activateFreeze}
                      onAutoMatch={activateAutoMatch}
                    />
                  )}

                  {isMultiplayer && mp.activeMode === "solver_saboteur" && (
                    <SaboteurPanel
                      myRole={mp.myRole}
                      currentMillis={currentMillis}
                      sabotageCooldownUntil={sabotageCooldownUntil}
                      selectedSabotageAction={selectedSabotageAction}
                      setSelectedSabotageAction={setSelectedSabotageAction}
                      triggerSabotage={triggerSabotage}
                      playClick={playClick}
                    />
                  )}

                  {/* Target Image Preview */}
                  <TargetImagePanel
                    imageUrl={game.imageUrl}
                    gridConfig={gridConfig}
                  />

                </div>

              </div>
            )}
          </div>
        )}

        {screen === "Rewards" && (
          <RewardsScreen
            profile={profile}
            nowMs={nowMs}
            canSpinNow={canSpinNow}
            playClick={playClick}
            addCoins={addCoins}
            addPowerup={addPowerup}
            markSpinNow={markSpinNow}
          />
        )}

        {screen === "Manual" && <ManualScreen setScreen={setScreen} />}

        {screen === "Profile" && (
          <ProfileScreen
            profile={profile}
            playerInitials={playerInitials}
            updateProfile={updateProfile}
            setScreen={setScreen}
          />
        )}

        {screen === "Settings" && (
          <SettingsScreen
            profile={profile}
            updateProfile={updateProfile}
            setScreen={setScreen}
          />
        )}

        {screen === "Store" && (
          <StoreScreen
            spendCoins={spendCoins}
            addPowerup={addPowerup}
            playClick={playClick}
            setScreen={setScreen}
          />
        )}
      </div>
    </main>
  );
}
