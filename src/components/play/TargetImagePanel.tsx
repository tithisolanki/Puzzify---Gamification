"use client";

import { Target } from "lucide-react";

type GridConfig = { cols: number; size: number };

type TargetImagePanelProps = {
  imageUrl: string;
  gridConfig: GridConfig;
};

export function TargetImagePanel({ imageUrl, gridConfig }: TargetImagePanelProps) {
  return (
    <div className="glass-panel rounded-2xl p-4 shadow-2xl flex flex-col items-center relative overflow-hidden group border border-white/20">
      <div className="text-white/50 text-xs font-bold uppercase tracking-wider mb-3 text-center w-full flex justify-between items-center z-10">
        <span>Target Image</span>
        <Target size={14} />
      </div>
      <div className="w-full aspect-square rounded-xl overflow-hidden shadow-inner border border-white/20 relative">
        <div className={`absolute inset-0 z-10 pointer-events-none grid gap-0.5 ${gridConfig.cols === 4 ? "grid-cols-4" : gridConfig.cols === 6 ? "grid-cols-6" : "grid-cols-8"}`}>
          {Array.from({ length: gridConfig.size }).map((_, i) => (
            <div key={i} className="border border-white/30 w-full h-full rounded-sm"></div>
          ))}
        </div>
        <img src={imageUrl} alt="Target reference" className="w-full h-full object-cover pointer-events-none" />
      </div>
    </div>
  );
}
