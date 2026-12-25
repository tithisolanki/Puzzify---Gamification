"use client";



type FocusMeterProps = {
  focusMeter: number;
  isCalmMode: boolean;
};

export function FocusMeter({ focusMeter, isCalmMode }: FocusMeterProps) {
  return (
    <div className="w-full glass-panel h-4 rounded-full mb-4 overflow-hidden relative border border-white/20">
      <div className={`h-full transition-all duration-300 ${isCalmMode ? 'bg-blue-400 shadow-[0_0_15px_rgba(96,165,250,0.8)]' : 'bg-gradient-to-r from-[var(--primary)] to-[var(--accent)]'}`} style={{ width: `${focusMeter}%` }} />
      {isCalmMode && <div className="absolute inset-0 flex items-center justify-center text-[10px] font-black tracking-widest uppercase drop-shadow-md">Calm Mode Active</div>}
    </div>
  );
}
