"use client";



type PauseOverlayProps = {
  playClick: () => void;
  onResume: () => void;
  onExit: () => void;
};

export function PauseOverlay({ playClick, onResume, onExit }: PauseOverlayProps) {
  return (
    <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-md rounded-3xl flex flex-col items-center justify-center border border-[var(--primary)]/30 shadow-[0_0_50px_rgba(0,240,255,0.2)]">
      <h2 className="text-5xl font-black mb-8 tracking-widest uppercase font-display bg-clip-text text-transparent bg-gradient-to-r from-[var(--primary)] to-[var(--accent)]">Paused</h2>
      <div className="flex flex-col gap-4 w-full max-w-xs">
        <button onClick={() => { playClick(); onResume(); }} className="w-full py-4 rounded-xl bg-gradient-to-r from-[var(--primary)] to-[var(--accent)] font-black text-lg hover:opacity-90 active:scale-95 transition-all shadow-[0_0_20px_rgba(0,240,255,0.4)]">
          RESUME
        </button>
        <button onClick={() => { playClick(); onExit(); }} className="w-full py-4 rounded-xl bg-white/10 hover:bg-white/20 font-black text-lg active:scale-95 transition-all border border-white/10">
          EXIT GAME
        </button>
      </div>
    </div>
  );
}
