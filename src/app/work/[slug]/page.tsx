"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  motion,
  type MotionValue,
  useMotionValue,
  useMotionValueEvent,
  useSpring,
  useTransform,
} from "framer-motion";
import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import MeshText from "@/app/component/MeshText";
import {
  isVideoUrl,
  getOptimizedImageUrl,
  getOptimizedVideoUrl,
} from "@/lib/media";
import { slugify } from "@/lib/slug";

interface Project {
  id: string;
  slug?: string;
  title: string;
  category: string;
  thumbnail: string;
  gif?: string;
}

function projectIndex(index: number, count: number) {
  return ((index % count) + count) % count;
}

// Keep the same DOM nodes as they cross the first/last project boundary.
// Each item's own height defines its stride, including the thumbnail gap.
function LoopItem({
  index,
  position,
  className,
  children,
}: {
  index: number;
  position: MotionValue<number>;
  className: string;
  children: React.ReactNode;
}) {
  const y = useTransform(position, (value) => `${(index - value) * 100 - 50}%`);
  return (
    <motion.div
      className={`absolute top-1/2 w-full ${className}`}
      style={{ y }}
    >
      {children}
    </motion.div>
  );
}

function ProjectMedia({ project, active }: { project: Project; active: boolean }) {
  const media = project.gif || project.thumbnail;
  const video = isVideoUrl(media);
  const still = video ? project.thumbnail : media;
  const videoRef = useRef<HTMLVideoElement>(null);

  // Skip video downloads for projects passing through during a fast scroll.
  useEffect(() => {
    const player = videoRef.current;
    if (!active || !player) return;

    const timer = window.setTimeout(() => {
      player.src = getOptimizedVideoUrl(media, { width: 1280 });
      player.play().catch(() => {});
    }, 100);
    return () => {
      window.clearTimeout(timer);
      player.pause();
      player.removeAttribute("src");
      player.load();
    };
  }, [active, media]);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-sm bg-zinc-900 shadow-2xl">
      {still && !isVideoUrl(still) && (
        <Image
          src={getOptimizedImageUrl(still, { width: 1200, quality: 80 })}
          alt={project.title}
          fill
          sizes="(max-width: 768px) 95vw, 768px"
          loading="eager"
          className="pointer-events-none object-cover"
          draggable={false}
        />
      )}
      {video && active && (
        <video
          ref={videoRef}
          loop
          muted
          playsInline
          onPlaying={(event) => { event.currentTarget.style.opacity = "1"; }}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity"
        />
      )}
      {!media && (
        <div className="absolute inset-0 flex items-center justify-center text-xs uppercase tracking-widest text-zinc-600">
          No Media
        </div>
      )}
    </div>
  );
}

function wrapTitle(title: string, maxCharacters = 18) {
  const words = title.trim().split(/\s+/);
  const lines: string[] = [];
  let currentLine = "";

  for (const word of words) {
    const nextLine = currentLine ? `${currentLine} ${word}` : word;
    if (currentLine && nextLine.length > maxCharacters) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = nextLine;
    }
  }

  if (currentLine) lines.push(currentLine);
  return lines.length > 0 ? lines : [title];
}

export default function WorkCategoryPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const [projects, setProjects] = useState<Project[]>([]);
  const [categoryTitle, setCategoryTitle] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const N = projects.length;

  useEffect(() => {
    if (!slug) return;

    fetch(`/api/work-categories/${slug}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((cat) => {
        if (cat?.title) setCategoryTitle(cat.title);
      })
      .catch(() => {});

    fetch(`/api/work-projects/${slug}`)
      .then((res) => res.json())
      .then((data: Project[]) => {
        if (Array.isArray(data)) {
          setProjects(data);
        }
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  }, [slug]);

  /*
   * --------------------------------------------------------
   * SCROLL TICK SOUND (synthesized — no audio file needed)
   * --------------------------------------------------------
   */
  const audioCtxRef = useRef<AudioContext | null>(null);

  const getAudioCtx = useCallback(() => {
    if (!audioCtxRef.current) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      audioCtxRef.current = new Ctx();
    }
    return audioCtxRef.current;
  }, []);

  const playTick = useCallback(
    (strength: number = 1) => {
      try {
        const ctx = getAudioCtx();

        const fire = () => {
          const now = ctx.currentTime;

          const osc = ctx.createOscillator();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(3200 + Math.random() * 400, now);
          osc.frequency.exponentialRampToValueAtTime(1600, now + 0.015);

          const gain = ctx.createGain();
          const peak = 0.6 * Math.min(1.8, Math.max(0.5, strength));
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.exponentialRampToValueAtTime(peak, now + 0.001);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);

          const filter = ctx.createBiquadFilter();
          filter.type = "highpass";
          filter.frequency.value = 1000;

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(ctx.destination);

          osc.start(now);
          osc.stop(now + 0.025);
        };

        if (ctx.state === "suspended") {
          return;
        } else {
          fire();
        }
      } catch {
        // audio not available — fail silently
      }
    },
    [getAudioCtx],
  );

  useEffect(() => {
    const unlock = () => {
      if (!window.AudioContext) return;
      const ctx = getAudioCtx();
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
    };
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock, { passive: true });
    window.addEventListener("wheel", unlock, { passive: true });
    window.addEventListener("touchstart", unlock, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      window.removeEventListener("wheel", unlock);
      window.removeEventListener("touchstart", unlock);
      audioCtxRef.current?.close().catch(() => {});
      audioCtxRef.current = null;
    };
  }, [getAudioCtx]);

  // The target and the displayed position are in project units. Only wrap
  // the data lookup, so scrolling never needs to jump or reset a DOM track.
  const target = useMotionValue(0);
  const position = useSpring(target, { stiffness: 520, damping: 45 });
  const [center, setCenter] = useState(0);
  const lastCenter = useRef(0);
  const snapTimer = useRef<number | undefined>(undefined);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const rowHeight = useRef(110);
  const [radius, setRadius] = useState(6);

  useMotionValueEvent(position, "change", (value) => {
    const next = Math.round(value);
    if (next === lastCenter.current) return;
    lastCenter.current = next;
    setCenter(next);
    playTick();
  });

  useEffect(() => {
    const sidebar = sidebarRef.current;
    if (!sidebar) return;
    const observer = new ResizeObserver(() => {
      const height = sidebar.firstElementChild?.getBoundingClientRect().height;
      if (!height) return;
      rowHeight.current = height;
      setRadius(Math.ceil(sidebar.clientHeight / (2 * height)) + 2);
    });
    observer.observe(sidebar);
    return () => observer.disconnect();
  }, [N]);

  const select = useCallback((index: number) => {
    if (N < 2) return;
    window.clearTimeout(snapTimer.current);
    target.set(index);
  }, [N, target]);

  const goTo = useCallback((direction: 1 | -1) => {
    select(Math.round(target.get()) + direction);
  }, [select, target]);

  useEffect(() => {
    if (N < 2) return;
    const handleWheel = (event: WheelEvent) => {
      if (event.ctrlKey || !event.deltaY) return;
      event.preventDefault();

      // Trackpads emit many small deltas. Preserve them and only round once
      // the gesture ends. A standard mouse notch advances about one project.
      const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 1 / 3
        : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? 1 : 1 / rowHeight.current;
      const delta = Math.max(-2, Math.min(2, event.deltaY * unit));
      target.set(target.get() + delta);
      window.clearTimeout(snapTimer.current);
      snapTimer.current = window.setTimeout(() => {
        target.set(Math.round(target.get()));
      }, 90);
    };

    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      event.preventDefault();
      goTo(event.key === "ArrowDown" ? 1 : -1);
    };

    window.addEventListener("wheel", handleWheel, { passive: false });
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("keydown", handleKey);
      window.clearTimeout(snapTimer.current);
    };
  }, [N, goTo, target]);

  const selectedIndex = N ? projectIndex(center, N) : 0;
  const activeProject = projects[selectedIndex];

  const touch = useRef<{
    y: number;
    time: number;
    start: number;
    onSidebar: boolean;
  } | null>(null);

  const handleTouchStart = (event: React.TouchEvent) => {
    if (N < 2 || event.touches.length !== 1) {
      if (touch.current?.onSidebar) select(Math.round(target.get()));
      touch.current = null;
      return;
    }
    touch.current = {
      y: event.touches[0].clientY,
      time: event.timeStamp,
      start: position.get(),
      onSidebar: sidebarRef.current?.contains(event.target as Node) ?? false,
    };
  };

  const handleTouchMove = (event: React.TouchEvent) => {
    const gesture = touch.current;
    if (!gesture?.onSidebar) return;
    const distance = gesture.y - event.touches[0].clientY;
    select(gesture.start + distance / rowHeight.current);
  };

  const handleTouchEnd = (event: React.TouchEvent) => {
    const gesture = touch.current;
    touch.current = null;
    if (!gesture) return;

    if (gesture.onSidebar) {
      select(Math.round(target.get()));
      return;
    }

    const distance = gesture.y - event.changedTouches[0].clientY;
    if (Math.abs(distance) > 40 && event.timeStamp - gesture.time < 600) {
      goTo(distance > 0 ? 1 : -1);
    }
  };

  if (loading) {
    return <main className="h-screen h-[100dvh] w-full bg-black" />;
  }

  if (N === 0 || !activeProject) {
    return (
      <main className="h-screen h-[100dvh] w-full bg-black text-white flex items-center justify-center">
        <p className="text-xs tracking-[0.3em] text-white/30 uppercase">
          {categoryTitle
            ? `No projects yet in ${categoryTitle}`
            : "No projects yet"}
        </p>
      </main>
    );
  }

  return (
    <main
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={() => {
        touch.current = null;
        select(Math.round(target.get()));
      }}
      className="relative h-screen h-[100dvh] w-full touch-pan-x touch-pinch-zoom overflow-hidden bg-black text-white select-none"
    >
      {/* Reuse the thumbnail behind the preview instead of decoding a second video. */}
      {activeProject.thumbnail && !isVideoUrl(activeProject.thumbnail) && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <Image
            src={getOptimizedImageUrl(activeProject.thumbnail, { width: 250, quality: 75 })}
            alt=""
            fill
            sizes="144px"
            loading="eager"
            className="scale-110 object-cover opacity-10 blur-[28px]"
          />
        </div>
      )}

      <div className="pointer-events-none absolute inset-0 z-10 flex justify-center overflow-hidden">
        <div className="animate-slit-open relative h-full w-full max-w-xl overflow-hidden md:max-w-3xl">
          {(N === 1 ? [0] : [-1, 0, 1]).map((offset) => {
            const index = center + offset;
            const project = projects[projectIndex(index, N)];
            return (
              <LoopItem
                key={index}
                index={index}
                position={position}
                className="flex h-full items-center justify-center p-4 sm:p-6 md:p-4"
              >
                <Link
                  href={`/work/${slug}/${project.slug || slugify(project.title) || project.id}`}
                  aria-label={project.title}
                  tabIndex={offset === 0 ? 0 : -1}
                  prefetch={false}
                  className="pointer-events-auto block aspect-[16/10] w-full max-w-[92vw] cursor-pointer sm:max-w-lg md:max-w-full"
                >
                  <ProjectMedia project={project} active={offset === 0} />
                </Link>
              </LoopItem>
            );
          })}
        </div>
      </div>

      {/* ==================================================
          MOBILE OVERLAY (Visible on screens < md)
          ================================================== */}
      <div className="md:hidden absolute inset-0 z-20 pointer-events-none flex flex-col justify-between pt-16 pb-16 px-4 sm:px-6">
        {/* Top Info Bar: Title & Category + Counter */}
        <div className="flex items-start justify-between gap-4 pointer-events-auto animate-signal-ui">
          <div className="max-w-[70%]">
            <div
              key={`mobile-title-${activeProject.id}`}
              className="motion-safe:animate-[titleIn_250ms_ease-out]"
            >
              <MeshText
                text={activeProject.title}
                color="#ffffff"
                font={{
                  fontFamily: "Inter",
                  fontWeight: 900,
                  fontSize: 18,
                  lineHeight: "1.1em",
                  letterSpacing: "0.01em",
                  textAlign: "left",
                }}
                glitchMode={false}
                enableHover={true}
                hoverIntensity={2.5}
                baseIntensity={0}
                fuzzRange={12}
                fps={60}
              />
            </div>
            <p
              key={`mobile-sub-${activeProject.id}`}
              className="mt-1 text-[9px] font-mono tracking-[0.2em] text-zinc-400 uppercase motion-safe:animate-[subtitleIn_250ms_ease-out]"
            >
              {activeProject.category}
            </p>
          </div>

          <div className="flex items-center gap-1.5 font-mono text-zinc-400">
            <span className="text-xl font-bold text-white tracking-tighter">
              {selectedIndex + 1 < 10
                ? `0${selectedIndex + 1}`
                : selectedIndex + 1}
            </span>
            <span className="text-xs text-red-500 font-bold">/</span>
            <span className="text-xs text-zinc-500">
              {N < 10 ? `0${N}` : N}
            </span>
          </div>
        </div>

        {/* Bottom Touch Navigation Controls */}
        <div className="flex items-center justify-between pointer-events-auto animate-signal-ui" hidden={N === 1}>
          <button
            type="button"
            onClick={() => goTo(-1)}
            aria-label="Previous Project"
            className="flex items-center gap-1.5 font-mono text-[9px] tracking-[0.2em] uppercase text-zinc-400 hover:text-white bg-zinc-950/70 border border-white/15 px-3 py-1.5 rounded backdrop-blur-sm active:scale-95 transition-all"
          >
            <span>↑</span>
            <span>PREV</span>
          </button>

          <button
            type="button"
            onClick={() => goTo(1)}
            aria-label="Next Project"
            className="flex items-center gap-1.5 font-mono text-[9px] tracking-[0.2em] uppercase text-zinc-400 hover:text-white bg-zinc-950/70 border border-white/15 px-3 py-1.5 rounded backdrop-blur-sm active:scale-95 transition-all"
          >
            <span>NEXT</span>
            <span>↓</span>
          </button>
        </div>
      </div>

      {/* ==================================================
          DESKTOP GRID OVERLAY CONTROLS (md and up)
          ================================================== */}
      <div
        className="hidden md:grid h-full w-full grid-cols-12 items-center relative z-20 pointer-events-none"
        style={{ padding: "0 4%" }}
      >
        <div
          className="col-span-3 flex flex-col justify-between h-full pointer-events-auto animate-signal-ui"
          style={{ paddingTop: "10%", paddingBottom: "10%" }}
        >
          <div />

          <div className="w-full max-w-xs md:max-w-sm">
            <div key={activeProject.id} className="motion-safe:animate-[titleIn_250ms_ease-out] space-y-0">
              {wrapTitle(activeProject.title).map((line, index) => (
                <MeshText
                  key={`${activeProject.id}-title-line-${index}`}
                  text={line}
                  color="#ffffff"
                  font={{
                    fontFamily: "Inter",
                    fontWeight: 900,
                    fontSize: 26,
                    lineHeight: "1.05em",
                    letterSpacing: "0.01em",
                    textAlign: "left",
                  }}
                  glitchMode={false}
                  enableHover={true}
                  hoverIntensity={2.5}
                  baseIntensity={0}
                  fuzzRange={12}
                  fps={60}
                />
              ))}
            </div>

            <p
              key={`${activeProject.id}-subtitle`}
              className="
                mt-3
                text-[10px]
                font-mono
                tracking-[0.25em]
                text-zinc-500
                uppercase
                motion-safe:animate-[subtitleIn_250ms_ease-out]
              "
            >
              {activeProject.category}
            </p>
          </div>

          <div />
        </div>

        <div className="col-span-6" />

        <div className="col-span-3 h-full flex items-center justify-end gap-3 pointer-events-auto animate-signal-ui">
          <div className="flex flex-col items-center font-mono text-zinc-400 select-none">
            <span className="text-3xl md:text-4xl font-bold text-white tracking-tighter transition-all duration-300">
              {selectedIndex + 1 < 10
                ? `0${selectedIndex + 1}`
                : selectedIndex + 1}
            </span>

            <div className="w-8 h-[1px] bg-red-600 my-1.5" />

            <span className="text-xl text-zinc-600">
              {N < 10 ? `0${N}` : N}
            </span>
          </div>

          <div
            ref={sidebarRef}
            role="group"
            aria-label="Project thumbnails"
            className="relative h-[80vh] w-36 overflow-clip"
          >
            {Array.from({ length: N === 1 ? 1 : 2 * radius + 1 }, (_, slot) => {
              const index = N === 1 ? 0 : center + slot - radius;
              const project = projects[projectIndex(index, N)];
              const isSelected = index === center;

              return (
                <LoopItem
                  key={index}
                  index={index}
                  position={position}
                  className={isSelected ? "z-10 py-2.5" : "py-2.5"}
                >
                  <button
                    type="button"
                    aria-label={project.title}
                    aria-current={isSelected ? "true" : undefined}
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => select(index)}
                    className={`relative block aspect-[16/10] w-full cursor-pointer overflow-hidden rounded-sm transition-[scale,opacity] duration-200 ease-out ${
                      isSelected
                        ? "scale-135 opacity-100 shadow-[0_10px_30px_rgba(0,0,0,0.9)]"
                        : "scale-90 opacity-35 hover:scale-95 hover:opacity-75"
                    }`}
                  >
                    {isVideoUrl(project.thumbnail) ? (
                      <video
                        src={getOptimizedVideoUrl(project.thumbnail, { width: 320 })}
                        muted
                        playsInline
                        preload="metadata"
                        className="pointer-events-none h-full w-full object-cover"
                      />
                    ) : project.thumbnail ? (
                      <Image
                        src={getOptimizedImageUrl(project.thumbnail, { width: 250, quality: 75 })}
                        alt=""
                        fill
                        sizes="144px"
                        loading="eager"
                        className="pointer-events-none object-cover"
                        draggable={false}
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-zinc-900 text-[9px] uppercase tracking-widest text-zinc-600">
                        N/A
                      </div>
                    )}
                  </button>
                </LoopItem>
              );
            })}
          </div>
        </div>
      </div>
    </main>
  );
}
