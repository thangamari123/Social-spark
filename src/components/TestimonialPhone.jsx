import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Clock, LoaderCircle, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { cn } from "../utils/cn";

const HIDE_CONTROLS_AFTER = 2000;

// Asks the server whether the video file exists, so a missing upload shows a friendly
// "coming soon" state instead of a broken player. SPA hosts answer missing files with
// index.html, so an HTML response also counts as missing.
async function probeVideo(src, signal) {
  try {
    const res = await fetch(src, { method: "HEAD", signal });
    const type = res.headers.get("content-type") ?? "";
    if (res.status === 404 || (res.ok && type.includes("text/html"))) return "missing";
    return "ready";
  } catch (error) {
    if (error.name === "AbortError") throw error;
    return "ready"; // let the <video> element decide via its error event
  }
}

const sideButton = "absolute w-[3px] bg-gradient-to-b from-[#6c6c72] via-[#3a3a3e] to-[#2a2a2e]";

export default function TestimonialPhone({ testimonial, active = true, canPlay = false, onPlayingChange, className }) {
  const { id, name, role, company, title, youtubeId, embedUrl, video, poster } = testimonial;
  const resolvedEmbedUrl = embedUrl || (youtubeId ? `https://www.youtube.com/embed/${youtubeId}?rel=0` : "");

  const rootRef = useRef(null);
  const videoRef = useRef(null);
  const hideTimer = useRef(null);

  const [nearViewport, setNearViewport] = useState(false);
  const [availability, setAvailability] = useState("unknown"); // unknown | ready | missing
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [controlsVisible, setControlsVisible] = useState(true);

  // Only attach the video source once the phone is close to the viewport.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || nearViewport) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: "300px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [nearViewport]);

  useEffect(() => {
    if (!nearViewport || resolvedEmbedUrl) return;
    const controller = new AbortController();
    probeVideo(video, controller.signal)
      .then(setAvailability)
      .catch(() => {});
    return () => controller.abort();
  }, [nearViewport, video, resolvedEmbedUrl]);

  // The carousel decides which single phone may play; everyone else pauses.
  useEffect(() => {
    if (!canPlay) videoRef.current?.pause();
  }, [canPlay]);

  useEffect(() => () => clearTimeout(hideTimer.current), []);

  const revealControls = useCallback(() => {
    setControlsVisible(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) setControlsVisible(false);
    }, HIDE_CONTROLS_AFTER);
  }, []);

  const markMissing = () => {
    setAvailability("missing");
    setStarted(false);
    setPlaying(false);
    setBuffering(false);
  };

  // Called directly from a click, so playback with sound is allowed by the browser.
  const play = async () => {
    const el = videoRef.current;
    if (!el || availability === "missing") return;
    setStarted(true);
    try {
      el.muted = muted;
      if (el.ended) el.currentTime = 0;
      await el.play();
    } catch (error) {
      if (error.name === "NotSupportedError") markMissing();
    }
  };

  const togglePlay = () => {
    const el = videoRef.current;
    if (el && !el.paused) el.pause();
    else play();
    revealControls();
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    if (videoRef.current) videoRef.current.muted = next;
    revealControls();
  };

  const seek = (event) => {
    const el = videoRef.current;
    if (!el?.duration) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1);
    el.currentTime = ratio * el.duration;
    setProgress(ratio);
    revealControls();
  };

  const onScreenTap = () => {
    if (!controlsVisible) revealControls();
    else togglePlay();
  };

  const showCenterIcon = started && (!playing || buffering);

  return (
    <div ref={rootRef} className={cn("relative w-full", className)}>
      {/* Blue glow behind the active phone */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute -inset-x-8 top-10 bottom-10 rounded-[4rem] bg-spark/40 blur-3xl transition-opacity duration-700",
          active ? "opacity-100" : "opacity-0",
        )}
      />

      {/* Titanium frame */}
      <div className="relative rounded-[2.25rem] bg-[linear-gradient(145deg,#606066_0%,#2a2a2d_16%,#151517_48%,#2c2c30_84%,#66666c_100%)] p-[7px] shadow-[0_50px_90px_-30px_rgba(0,0,0,0.9),0_0_0_1px_rgba(255,255,255,0.08)] sm:rounded-[2.75rem] sm:p-[9px]">
        <span aria-hidden="true" className="pointer-events-none absolute inset-[1.5px] rounded-[2.15rem] ring-1 ring-white/20 ring-inset sm:rounded-[2.65rem]" />
        <span aria-hidden="true" className={cn(sideButton, "top-[14%] -left-[3px] h-[4%] rounded-l-[2px]")} />
        <span aria-hidden="true" className={cn(sideButton, "top-[21%] -left-[3px] h-[8%] rounded-l-[2px]")} />
        <span aria-hidden="true" className={cn(sideButton, "top-[31%] -left-[3px] h-[8%] rounded-l-[2px]")} />
        <span aria-hidden="true" className={cn(sideButton, "top-[25%] -right-[3px] h-[12%] rounded-r-[2px]")} />

        {/* Screen: strict 9:16 */}
        <div
          className="relative aspect-[9/16] overflow-hidden rounded-[1.8rem] bg-black ring-1 ring-black sm:rounded-[2.2rem]"
          onPointerMove={(event) => !resolvedEmbedUrl && event.pointerType === "mouse" && started && revealControls()}
          onFocus={() => !resolvedEmbedUrl && started && revealControls()}
        >
          {resolvedEmbedUrl ? (
            <iframe
              src={resolvedEmbedUrl}
              title={title ? `${title} — ${name}` : `Video testimonial from ${name}`}
              loading="lazy"
              allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="relative z-10 size-full border-0"
            />
          ) : (
            <>
              <img
                src={poster}
                alt={`Video thumbnail: ${name}, ${role} at ${company}`}
                width={540}
                height={960}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 size-full object-cover"
              />

              <video
                ref={videoRef}
                src={nearViewport && availability !== "missing" ? video : undefined}
                preload="none"
                playsInline
                aria-label={`Video testimonial from ${name}, ${role} at ${company}`}
                className={cn(
                  "absolute inset-0 size-full object-cover transition-opacity duration-500",
                  started ? "opacity-100" : "opacity-0",
                )}
                onPlay={() => {
                  setPlaying(true);
                  setEnded(false);
                  onPlayingChange?.(id, true);
                  revealControls();
                }}
                onPause={() => {
                  setPlaying(false);
                  setControlsVisible(true);
                  clearTimeout(hideTimer.current);
                  onPlayingChange?.(id, false);
                }}
                onEnded={() => setEnded(true)}
                onWaiting={() => setBuffering(true)}
                onPlaying={() => setBuffering(false)}
                onCanPlay={() => setBuffering(false)}
                onTimeUpdate={(event) => {
                  const el = event.currentTarget;
                  setProgress(el.duration ? el.currentTime / el.duration : 0);
                }}
                onError={() => nearViewport && markMissing()}
              />
            </>
          )}

          {/* Glass glare + legibility gradients */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 bg-[linear-gradient(115deg,rgba(255,255,255,0.14)_0%,rgba(255,255,255,0)_32%)]" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/45 to-transparent" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/55 to-transparent" />

          {/* Dynamic island */}
          <div
            aria-hidden="true"
            className="absolute top-2 left-1/2 z-30 flex h-[20px] w-[32%] -translate-x-1/2 items-center justify-end rounded-full bg-black pr-2 sm:top-2.5 sm:h-[26px] sm:pr-2.5"
          >
            <span className="size-1.5 rounded-full bg-[#1b2232] ring-1 ring-white/10 sm:size-2" />
          </div>

          {!started ? (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 sm:gap-4">
              {availability === "missing" ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-black/50 px-3 py-1.5 font-sub text-xs font-medium text-white ring-1 ring-white/20 backdrop-blur-md sm:gap-2 sm:px-4 sm:py-2 sm:text-sm">
                  <Clock aria-hidden="true" className="size-3.5 sm:size-4" />
                  Video coming soon
                </span>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={play}
                    aria-label={`Play video testimonial from ${name}`}
                    className="relative grid size-16 place-items-center rounded-full bg-white/15 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.4)] ring-1 ring-white/40 backdrop-blur-xl transition-[transform,background-color] duration-500 ease-out-expo hover:scale-105 hover:bg-white/25 sm:size-20"
                  >
                    {active && <span aria-hidden="true" className="absolute inset-0 animate-pulse-ring rounded-full ring-2 ring-white/50" />}
                    <Play aria-hidden="true" className="ml-0.5 size-6 fill-current sm:ml-1 sm:size-8" />
                  </button>
                  <span className="rounded-full bg-black/35 px-3 py-0.5 font-sub text-xs font-medium text-white backdrop-blur-md sm:px-3.5 sm:py-1 sm:text-sm">
                    Watch story
                  </span>
                </>
              )}
            </div>
          ) : (
            <>
              {/* Tap surface: first tap reveals controls, next tap toggles playback */}
              <button
                type="button"
                tabIndex={-1}
                aria-hidden="true"
                onClick={onScreenTap}
                className="absolute inset-0 z-10 cursor-pointer"
              />

              <AnimatePresence>
                {showCenterIcon && (
                  <motion.span
                    key={buffering ? "buffering" : "paused"}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.25 }}
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-1/2 z-10 -mt-8 -ml-8 grid size-16 place-items-center rounded-full bg-black/40 text-white ring-1 ring-white/25 backdrop-blur-md"
                  >
                    {buffering && playing ? (
                      <LoaderCircle className="size-7 animate-spin" />
                    ) : ended ? (
                      <RotateCcw className="size-7" />
                    ) : (
                      <Play className="ml-1 size-7 fill-current" />
                    )}
                  </motion.span>
                )}
              </AnimatePresence>

              <motion.div
                initial={false}
                animate={{ opacity: controlsVisible ? 1 : 0, y: controlsVisible ? 0 : 10 }}
                transition={{ duration: 0.3 }}
                className={cn(
                  "absolute inset-x-2.5 bottom-2.5 z-20 flex items-center gap-1 rounded-full bg-black/50 p-1 ring-1 ring-white/15 backdrop-blur-md",
                  !controlsVisible && "pointer-events-none",
                )}
              >
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={playing ? "Pause video" : ended ? "Replay video" : "Play video"}
                  className="grid size-11 shrink-0 place-items-center rounded-full text-white transition-colors hover:bg-white/15"
                >
                  {playing ? (
                    <Pause aria-hidden="true" className="size-5 fill-current" />
                  ) : ended ? (
                    <RotateCcw aria-hidden="true" className="size-5" />
                  ) : (
                    <Play aria-hidden="true" className="ml-0.5 size-5 fill-current" />
                  )}
                </button>

                <div
                  role="progressbar"
                  aria-label="Video progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(progress * 100)}
                  onPointerDown={seek}
                  className="flex h-11 min-w-0 flex-1 cursor-pointer items-center px-1"
                >
                  <span className="block h-1 w-full overflow-hidden rounded-full bg-white/25">
                    <span
                      className="block h-full origin-left rounded-full bg-spark"
                      style={{ transform: `scaleX(${progress})` }}
                    />
                  </span>
                </div>

                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? "Unmute video" : "Mute video"}
                  aria-pressed={muted}
                  className="grid size-11 shrink-0 place-items-center rounded-full text-white transition-colors hover:bg-white/15"
                >
                  {muted ? <VolumeX aria-hidden="true" className="size-5" /> : <Volume2 aria-hidden="true" className="size-5" />}
                </button>
              </motion.div>
            </>
          )}

          {/* Dim the side phones */}
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-0 z-30 bg-ink/40 transition-opacity duration-500",
              active ? "opacity-0" : "opacity-100",
            )}
          />
        </div>
      </div>
    </div>
  );
}
