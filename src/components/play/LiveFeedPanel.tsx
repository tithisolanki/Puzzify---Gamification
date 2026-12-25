"use client";

import { useEffect, type RefObject } from "react";
import { Camera, CameraOff } from "lucide-react";

type LiveFeedPanelProps = {
  stream: MediaStream | null;
  localVideoRef: RefObject<HTMLVideoElement | null>;
  captureCanvasRef: RefObject<HTMLCanvasElement | null>;
  opponentFrameDataUrl: string | null;
};

export function LiveFeedPanel({ stream, localVideoRef, captureCanvasRef, opponentFrameDataUrl }: LiveFeedPanelProps) {
  // Show the camera in the <video> once both exist. (The video element only renders
  // while there is a stream, so the stream cannot be attached before this.)
  useEffect(() => {
    const video = localVideoRef.current;
    if (!video || !stream) return;
    video.srcObject = stream;
    video.play().catch(() => {});
    return () => {
      video.srcObject = null;
    };
  }, [stream, localVideoRef]);

  return (
    <div className="glass-panel rounded-2xl p-4 flex flex-col gap-4 shadow-[0_0_30px_rgba(0,240,255,0.1)] neon-border">
      <div className="text-white/50 text-xs font-bold uppercase tracking-wider text-center w-full flex justify-between items-center">
        <span>Live Feeds</span>
        <Camera size={14} />
      </div>
      <div className="flex flex-row xl:flex-col gap-4 justify-center">
        <div className="relative w-32 h-24 xl:w-full xl:h-36 bg-black/80 rounded-xl overflow-hidden border border-[var(--primary)]/50">
          {stream ? (
            <video ref={localVideoRef} autoPlay muted playsInline className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-[10px] text-white/60 px-2 text-center">
              <CameraOff size={16} className="mb-1" />
              Camera Off
            </div>
          )}
          <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-[10px] text-white/80 px-1 py-1 text-center font-bold">You</div>
        </div>
        <div className="relative w-32 h-24 xl:w-full xl:h-36 bg-black/80 rounded-xl overflow-hidden border border-[var(--accent)]/50">
          {opponentFrameDataUrl ? (
            <img src={opponentFrameDataUrl} alt="Opponent live" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[10px] text-white/60 px-2 text-center">Waiting feed...</div>
          )}
          <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-[10px] text-white/80 px-1 py-1 text-center font-bold">Opponent</div>
        </div>
      </div>
      <canvas ref={captureCanvasRef} className="hidden" />
    </div>
  );
}
