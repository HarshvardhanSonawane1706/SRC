import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Volume2, VolumeX } from 'lucide-react';

export const SRC_LOGO_PATH =
  '/assets/aistudio/SRC_logo_without_tagline_a4828684.png';
export const SRC_INTRO_VIDEO_PATH =
  '/assets/aistudio/LOGO_VIDEO_portrait_19fd24b7.mp4';

interface LogoSplashIntroProps {
  onComplete: () => void;
}

export const LogoSplashIntro: React.FC<LogoSplashIntroProps> = ({
  onComplete,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const ambientCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const completedRef = useRef(false);
  const [videoReady, setVideoReady] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const finishIntro = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onComplete();
  };

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setPrefersReducedMotion(reduced);

    if (reduced) {
      const quickTimer = window.setTimeout(finishIntro, 1200);
      return () => window.clearTimeout(quickTimer);
    }

    const video = videoRef.current;
    if (video) {
      video.muted = true;
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          setVideoFailed(true);
        });
      }
    }

    // Live ambient backdrop synced frame-by-frame to the playing video
    let rafId = 0;
    const syncAmbientFrame = () => {
      const vid = videoRef.current;
      const canvas = ambientCanvasRef.current;
      if (vid && canvas && vid.readyState >= 2 && !vid.paused && !vid.ended) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
        }
      }
      rafId = window.requestAnimationFrame(syncAmbientFrame);
    };
    rafId = window.requestAnimationFrame(syncAmbientFrame);

    // Safety ceiling so visitors are never trapped if a browser stalls video playback
    const safetyTimer = window.setTimeout(finishIntro, 12500);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        finishIntro();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(safetyTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (!videoFailed) return;
    const fallbackTimer = window.setTimeout(finishIntro, 2000);
    return () => window.clearTimeout(fallbackTimer);
  }, [videoFailed]);

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !isMuted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!nextMuted) {
      void video.play().catch(() => {});
    }
  };

  return (
    <motion.div
      role="presentation"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0B0D10] select-none overflow-hidden"
    >
      {/* Live frame-synced ambient backdrop canvas matching the video's exact colors dynamically */}
      {!prefersReducedMotion && !videoFailed && (
        <canvas
          ref={ambientCanvasRef}
          width={27}
          height={48}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 w-full h-full object-cover scale-125 blur-3xl saturate-[1.15] transition-opacity duration-500 ${
            videoReady ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}

      {!prefersReducedMotion && !videoFailed ? (
        <div
          className="relative z-10 w-full h-full flex items-center justify-center"
        >
          <video
            ref={videoRef}
            src={SRC_INTRO_VIDEO_PATH}
            autoPlay
            muted
            playsInline
            preload="auto"
            onLoadedData={() => setVideoReady(true)}
            onPlaying={() => setVideoReady(true)}
            onEnded={finishIntro}
            onError={() => setVideoFailed(true)}
            className={`w-full h-full object-cover md:w-auto md:max-w-full md:h-full md:object-contain md:[mask-image:linear-gradient(to_right,transparent_0%,black_10%,black_90%,transparent_100%)] md:[-webkit-mask-image:linear-gradient(to_right,transparent_0%,black_10%,black_90%,transparent_100%)] transition-opacity duration-300 ${
              videoReady ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, scale: 0.88 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 w-[min(74vw,300px)] sm:w-[min(56vw,340px)] aspect-square flex items-center justify-center p-4"
        >
          <img
            src={SRC_LOGO_PATH}
            alt="Jhulelal Institute of Technology Students’ Representative Council (JIT SRC) Official Crest"
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain rounded-full drop-shadow-[0_24px_48px_rgba(0,0,0,0.5)]"
          />
        </motion.div>
      )}

      {/* Subtle Bottom-Right Controls: Sound Toggle + Skip Intro */}
      <div className="absolute bottom-5 right-5 sm:bottom-7 sm:right-7 z-20 flex items-center gap-2.5 pb-safe">
        {!prefersReducedMotion && !videoFailed && (
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? 'Unmute intro audio' : 'Mute intro audio'}
            className="w-10 h-10 rounded-full bg-black/35 hover:bg-black/55 text-white/90 border border-white/15 backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer"
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>
        )}

        <button
          type="button"
          onClick={finishIntro}
          className="min-h-[40px] px-4 py-2 rounded-full bg-black/35 hover:bg-black/55 text-xs font-medium tracking-wide text-white/90 border border-white/15 backdrop-blur-md transition-colors cursor-pointer whitespace-nowrap"
        >
          Skip Intro
        </button>
      </div>
    </motion.div>
  );
};
