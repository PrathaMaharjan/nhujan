"use client";

import React, { useRef, useState, useEffect } from "react";
import Link from "next/link";
import {
  isVideoUrl,
  getOptimizedImageUrl,
  getOptimizedVideoUrl,
} from "@/lib/media";

interface WorkCategory {
  title: string;
  slug: string;
  subtext: string;
  image: string;
}

const FALLBACK_DEFAULT_BG =
  "https://images.unsplash.com/photo-1536440136628-849c177e76a1?q=80&w=2000&auto=format&fit=crop";

export default function WorkSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const hudFrameRef = useRef<HTMLDivElement>(null);
  const spotlightInnerRef = useRef<HTMLDivElement>(null);

  const [isHovered, setIsHovered] = useState(false);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const targetPos = useRef<{ x: number; y: number } | null>(null);
  const currentPos = useRef<{ x: number; y: number } | null>(null);
  const animFrameId = useRef<number | null>(null);

  const [defaultBgImage, setDefaultBgImage] = useState(FALLBACK_DEFAULT_BG);
  const [workCategories, setWorkCategories] = useState<WorkCategory[]>([]);

  useEffect(() => {
    fetch("/api/work-categories")
      .then((res) => res.json())
      .then((data: { defaultImage: string | null; categories: WorkCategory[] }) => {
        if (data.defaultImage) setDefaultBgImage(data.defaultImage);
        if (Array.isArray(data.categories)) {
          setWorkCategories(
            data.categories
              .filter((c) => c.image) // only show categories that have an image set
              .map((c) => ({
                title: c.title,
                slug: `/work/${c.slug}`,
                subtext: c.subtext
                  ? c.subtext
                      .split("\n")
                      .map((l: string) => l.trim())
                      .filter(Boolean)
                      .join("\n")
                  : "",
                image: c.image,
              })),
          );
        }
      })
      .catch(() => {
        // silently keep empty/fallback state
      });
  }, []);

  const handleCategoryHover = (newIdx: number) => {
    if (newIdx !== activeIdx) {
      setActiveIdx(newIdx);
    }
  };

  useEffect(() => {
    const updateDimensions = () => {
      const isMobile = window.innerWidth < 768;
      const boxWidth = isMobile ? Math.min(320, window.innerWidth - 32) : 384;
      const boxHeight = (boxWidth * 9) / 16;
      return { boxWidth, boxHeight };
    };

    let { boxWidth, boxHeight } = updateDimensions();

    const handleResize = () => {
      const dims = updateDimensions();
      boxWidth = dims.boxWidth;
      boxHeight = dims.boxHeight;
    };

    window.addEventListener("resize", handleResize);

    let isRunning = false;

    const render = () => {
      if (targetPos.current && currentPos.current) {
        const ease = 0.14;
        const dx = targetPos.current.x - currentPos.current.x;
        const dy = targetPos.current.y - currentPos.current.y;

        currentPos.current.x += dx * ease;
        currentPos.current.y += dy * ease;

        const top = currentPos.current.y - boxHeight / 2;
        const left = currentPos.current.x - boxWidth / 2;

        if (hudFrameRef.current) {
          hudFrameRef.current.style.transform = `translate3d(${left}px, ${top}px, 0px)`;
          hudFrameRef.current.style.width = `${boxWidth}px`;
          hudFrameRef.current.style.height = `${boxHeight}px`;
        }

        if (spotlightInnerRef.current) {
          spotlightInnerRef.current.style.transform = `translate3d(${-left}px, ${-top}px, 0px)`;
        }

        if (Math.abs(dx) > 0.08 || Math.abs(dy) > 0.08) {
          animFrameId.current = requestAnimationFrame(render);
          return;
        }
      }

      isRunning = false;
      animFrameId.current = null;
    };

    const triggerRender = () => {
      if (!isRunning) {
        isRunning = true;
        animFrameId.current = requestAnimationFrame(render);
      }
    };

    // Attach trigger to window mousemove
    const onMove = () => triggerRender();
    window.addEventListener("mousemove", onMove, { passive: true });

    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", onMove);
      if (animFrameId.current) cancelAnimationFrame(animFrameId.current);
    };
  }, []);

  useEffect(() => {
    const handleGlobalMouseMove = (e: MouseEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();

      const isInside =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;

      if (isInside) {
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        targetPos.current = { x, y };

        if (!currentPos.current) {
          currentPos.current = { x, y };
        }

        setIsHovered(true);
      }
    };

    window.addEventListener("mousemove", handleGlobalMouseMove, {
      once: false,
    });
    return () => window.removeEventListener("mousemove", handleGlobalMouseMove);
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    targetPos.current = { x, y };
    if (!currentPos.current) {
      currentPos.current = { x, y };
    }
  };

  const handleMouseEnter = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    targetPos.current = { x, y };
    currentPos.current = { x, y };
    setIsHovered(true);
  };

  return (
    <section
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={() => setIsHovered(false)}
      className="relative flex h-[100dvh] w-full flex-col justify-center overflow-hidden bg-black px-4 pt-20 pb-20 uppercase selection:bg-white selection:text-black sm:px-8 sm:pt-24 sm:pb-24 md:px-16"
    >
      {/* Background Layers */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className={`absolute inset-0 transition-opacity duration-[1800ms] ease-[cubic-bezier(0.22,1,0.36,1)] overflow-hidden ${
            activeIdx === null ? "opacity-100" : "opacity-0"
          }`}
        >
          {isVideoUrl(defaultBgImage) ? (
            <video
              src={getOptimizedVideoUrl(defaultBgImage, { width: 1280 })}
              autoPlay
              loop
              muted
              playsInline
              preload="auto"
              className="w-full h-full object-cover"
            />
          ) : (
            <div
              className="w-full h-full bg-cover bg-center"
              style={{
                backgroundImage: `url('${getOptimizedImageUrl(defaultBgImage, { width: 1920 })}')`,
              }}
            />
          )}
        </div>

        {workCategories.map((cat, index) => {
          const isActive = index === activeIdx;

          return (
            <div
              key={cat.slug}
              className={`absolute inset-0 transition-all duration-[1800ms] ease-[cubic-bezier(0.22,1,0.36,1)] overflow-hidden ${
                isActive
                  ? "opacity-100 translate-x-0"
                  : activeIdx !== null && index < activeIdx
                    ? "-translate-x-full opacity-0"
                    : "translate-x-full opacity-0"
              }`}
            >
              {isVideoUrl(cat.image) ? (
                <video
                  src={getOptimizedVideoUrl(cat.image, { width: 1280 })}
                  autoPlay={isActive}
                  loop
                  muted
                  playsInline
                  preload={isActive ? "auto" : "none"}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div
                  className="w-full h-full bg-cover bg-center"
                  style={{
                    backgroundImage: `url('${getOptimizedImageUrl(cat.image, { width: 1920 })}')`,
                  }}
                />
              )}
            </div>
          );
        })}
      </div>

      <div className="absolute inset-0 bg-black/80 z-10 pointer-events-none" />

      {/* HUD Frame / Spotlight */}
      <div
        ref={hudFrameRef}
        className={`pointer-events-none absolute left-0 top-0 z-20 overflow-hidden rounded border border-white/20 transition-opacity duration-300 ease-out hidden md:block ${
          isHovered ? "opacity-100" : "opacity-0"
        }`}
      >
        <div
          ref={spotlightInnerRef}
          className="absolute inset-0 h-screen w-screen"
        >
          <div
            className={`absolute inset-0 h-full w-full transition-opacity duration-[1800ms] ease-[cubic-bezier(0.22,1,0.36,1)] overflow-hidden ${
              activeIdx === null ? "opacity-100" : "opacity-0"
            }`}
            style={{
              filter: "brightness(1.2) contrast(1.05)",
            }}
          >
            {isVideoUrl(defaultBgImage) ? (
              <video
                src={getOptimizedVideoUrl(defaultBgImage, { width: 1280 })}
                autoPlay
                loop
                muted
                playsInline
                preload="auto"
                className="w-full h-full object-cover"
              />
            ) : (
              <div
                className="w-full h-full bg-cover bg-center"
                style={{
                  backgroundImage: `url('${getOptimizedImageUrl(defaultBgImage, { width: 1920 })}')`,
                }}
              />
            )}
          </div>

          {workCategories.map((cat, index) => {
            const isActive = index === activeIdx;

            return (
              <div
                key={`spotlight-${cat.slug}`}
                className={`absolute inset-0 h-full w-full transition-all duration-[1800ms] ease-[cubic-bezier(0.22,1,0.36,1)] overflow-hidden ${
                  isActive
                    ? "opacity-100 translate-x-0"
                    : activeIdx !== null && index < activeIdx
                      ? "-translate-x-full opacity-0"
                      : "translate-x-full opacity-0"
                }`}
                style={{
                  filter: "brightness(1.2) contrast(1.05)",
                }}
              >
                {isVideoUrl(cat.image) ? (
                  <video
                    src={getOptimizedVideoUrl(cat.image, { width: 1280 })}
                    autoPlay={isActive}
                    loop
                    muted
                    playsInline
                    preload={isActive ? "auto" : "none"}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div
                    className="w-full h-full bg-cover bg-center"
                    style={{
                      backgroundImage: `url('${getOptimizedImageUrl(cat.image, { width: 1920 })}')`,
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>

        <div className="absolute top-0 left-0 h-4 w-4 border-l-2 border-t-2 border-white z-10" />
        <div className="absolute top-0 right-0 h-4 w-4 border-r-2 border-t-2 border-white z-10" />
        <div className="absolute bottom-0 left-0 h-4 w-4 border-l-2 border-b-2 border-white z-10" />
        <div className="absolute bottom-0 right-0 h-4 w-4 border-r-2 border-b-2 border-white z-10" />

        <div className="absolute inset-0 flex items-center justify-center z-10">
          <div className="relative h-3 w-5">
            <div className="absolute top-0 left-0 h-1.5 w-1.5 border-l border-t border-white/70" />
            <div className="absolute bottom-0 right-0 h-1.5 w-1.5 border-r border-b border-white/70" />
          </div>
        </div>

        <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-[10px] font-mono tracking-widest text-white drop-shadow-md z-10">
          <span className="text-white/90">
            {activeIdx !== null ? "CLICK TO OPEN" : "HOVER CATEGORY"}
          </span>
        </div>
      </div>

      <main className="relative z-30 mx-auto my-auto grid w-full max-w-7xl grid-cols-1 justify-items-center gap-5 text-slate-100 sm:gap-6 md:gap-8 lg:grid-cols-4">
        {workCategories.map((item, index) => (
          <Link
            key={item.slug}
            href={item.slug}
            onMouseEnter={() => handleCategoryHover(index)}
            onFocus={() => handleCategoryHover(index)}
            onTouchStart={() => handleCategoryHover(index)}
            className="flex w-full min-w-0 max-w-sm flex-col items-center py-2 text-center sm:py-2.5 lg:max-w-[18rem] lg:items-start lg:py-4 lg:text-left lg:[&:nth-child(n+5)]:col-span-2"
          >
            <h2
              className="mb-1.5 w-full text-2xl font-normal tracking-tight text-white drop-shadow-lg sm:mb-2 sm:text-3xl md:text-4xl lg:mb-3 lg:min-h-[2.1em] lg:text-[clamp(1.25rem,2.55vw,2.25rem)] lg:leading-[1.05]"
              style={{ fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif' }}
            >
              {item.title}
            </h2>
            <p className="max-w-xs whitespace-pre-line text-[9px] font-semibold leading-relaxed tracking-widest text-slate-300 sm:max-w-sm sm:text-[10px] lg:min-h-10">
              {item.subtext}
            </p>
          </Link>
        ))}
      </main>
    </section>
  );
}
