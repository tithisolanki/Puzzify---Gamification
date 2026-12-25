"use client";

import type { CSSProperties } from "react";
import { Snowflake } from "lucide-react";
import { GameBoard } from "@/components/GameBoard";
import type { TileData } from "@/hooks/useGameLogic";

type GridConfig = { cols: number; size: number };

type BoardViewProps = {
  boardTiles: TileData[];
  onTileClick: (id: string) => void;
  selectedId: string | null;
  imageUrl: string;
  gridConfig: GridConfig;
  colorBlindMode: boolean;
  isInverted: boolean;
  isFrozen: boolean;
  showFog: boolean;
  fogMaskStyle: CSSProperties;
  fakeHighlightIds: string[];
  lockedTileId: string | null;
  showLockedNote: boolean;
  lockedTileMovesRemaining: number;
};

export function BoardView({ boardTiles, onTileClick, selectedId, imageUrl, gridConfig, colorBlindMode, isInverted, isFrozen, showFog, fogMaskStyle, fakeHighlightIds, lockedTileId, showLockedNote, lockedTileMovesRemaining }: BoardViewProps) {
  return (
    <>
    <div className={`w-full aspect-square relative flex items-center justify-center transition-transform duration-300 ${isInverted ? "rotate-90" : ""}`}>
      <GameBoard tiles={boardTiles} onTileClick={onTileClick} colorBlindMode={colorBlindMode} imageUrl={imageUrl} gridConfig={gridConfig} selectedId={selectedId} />
      {showFog && <div className="absolute inset-0 rounded-2xl pointer-events-none" style={fogMaskStyle} />}
      {(fakeHighlightIds.length > 0 || lockedTileId) && (
        <div className={`absolute inset-2 grid gap-1 sm:gap-2 ${gridConfig.cols === 4 ? "grid-cols-4" : gridConfig.cols === 6 ? "grid-cols-6" : "grid-cols-8"} pointer-events-none`}>
          {boardTiles.map((tile) => (
            <div key={`fx-${tile.id}`} className={`rounded-xl ${fakeHighlightIds.includes(tile.id) ? "ring-2 ring-yellow-300/70 bg-yellow-300/15 animate-pulse" : ""} ${lockedTileId === tile.id ? "ring-2 ring-red-500/80 bg-red-500/20" : ""}`} />
          ))}
        </div>
      )}
      {isFrozen && (
        <div className="absolute inset-0 bg-cyan-900/60 backdrop-blur-sm rounded-2xl flex items-center justify-center border-2 border-cyan-400 pointer-events-none z-20 shadow-[0_0_50px_rgba(34,211,238,0.4)]">
          <div className="flex flex-col items-center animate-pulse">
            <Snowflake size={64} className="text-cyan-300 mb-4 drop-shadow-lg" />
            <span className="text-cyan-100 font-black text-3xl tracking-widest uppercase font-display">Frozen</span>
          </div>
        </div>
      )}
    </div>
    {showLockedNote && lockedTileMovesRemaining > 0 && (
      <div className="mt-2 text-xs text-center text-red-300 font-bold">Locked tile active: {lockedTileMovesRemaining} move(s) left</div>
    )}
    </>
  );
}
