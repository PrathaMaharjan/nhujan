"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { getOptimizedImageUrl } from "@/lib/media";
import { showreelPreviewIsImage, showreelPreviewUrl } from "@/lib/showreel";

interface BrandItem {
  id?: string;
  name: string;
  image: string;
  order?: number;
  posX?: number;
  posY?: number;
  scale?: number;
}

interface ArtistItem {
  id?: string;
  name: string;
  order?: number;
}

const FALLBACK_BRAND_LOGOS: BrandItem[] = [
  { name: "ADIDAS", image: "/Adidas_Logo 2.png" },
  { name: "CLOSEUP", image: "/Closeup logo.png" },
  { name: "UNILEVER", image: "/brands/Unilever.svg" },
  { name: "DARAZ", image: "/Daraz_Logo.png" },
  { name: "ESEWA", image: "/esewa.png" },
];

const FALLBACK_ARTISTS: ArtistItem[] = [
  { name: "Shushant KC" },
  { name: "Ujjan Shakya" },
  { name: "LYNCON" },
  { name: "Ashutosh KC" },
  { name: "Swoopna Suman" },
  { name: "Swarna Band" },
];

function BrandSticker({
  name,
  image,
  posX = 0,
  posY = 0,
  scale = 1,
  style,
}: {
  name: string;
  image: string;
  posX?: number;
  posY?: number;
  scale?: number;
  style?: React.CSSProperties;
}) {
  const dragRef = useRef({
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    active: false,
  });

  const [state, setState] = useState({ x: 0, y: 0, lift: 0, active: false });

  const clamp = (value: number, min: number, max: number) =>
    Math.min(Math.max(value, min), max);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      active: true,
    };

    setState({ x: 0, y: 0, lift: 8, active: true });
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;

    const dx = event.clientX - dragRef.current.lastX;
    const dy = event.clientY - dragRef.current.lastY;
    const distX = event.clientX - dragRef.current.startX;
    const distY = event.clientY - dragRef.current.startY;
    const distance = Math.hypot(distX, distY);
    const velocity = Math.hypot(dx, dy);

    const nextX = clamp(distX * 0.22, -28, 28);
    const nextY = clamp(distY * 0.22, -28, 28);
    const lift = clamp(distance * 0.12 + velocity * 0.08, 8, 20);

    setState({
      x: nextX,
      y: nextY,
      lift,
      active: true,
    });

    dragRef.current.lastX = event.clientX;
    dragRef.current.lastY = event.clientY;
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current.active = false;
    event.currentTarget.releasePointerCapture(event.pointerId);
    setState({ x: 0, y: 0, lift: 0, active: false });
  };

  if (!image) return null;

  return (
    <div
      className="flex h-12 w-28 items-center justify-center overflow-hidden select-none sm:h-14 sm:w-36 md:h-16 md:w-44"
      style={{ ...style, touchAction: "pan-y" }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={() => {
        dragRef.current.active = false;
        setState({ x: 0, y: 0, lift: 0, active: false });
      }}
    >
      <div
        className="brand-logo"
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          transform: `translate3d(calc(${posX}% + ${state.x}px), calc(${posY}% + ${state.y - state.lift}px), 0) rotateX(${state.y * -0.35}deg) rotateY(${state.x * 0.35}deg) scale(${scale * (state.active ? 1.08 : 1)})`,
          transformStyle: "preserve-3d",
          transition: state.active
            ? "none"
            : "transform 620ms cubic-bezier(0.34, 1.56, 0.64, 1)",
          filter: "brightness(0) invert(1)",
          cursor: "grab",
        }}
      >
        <Image
          src={getOptimizedImageUrl(image, { width: 200, quality: 80 })}
          alt={name}
          width={160}
          height={40}
          unoptimized={typeof image === "string" && image.endsWith(".svg")}
          draggable={false}
          className="h-8 w-24 object-contain pointer-events-none select-none sm:h-9 sm:w-32 md:h-10 md:w-40"
        />
      </div>
    </div>
  );
}

function ArtistSticker({
  name,
  style,
}: {
  name: string;
  style?: React.CSSProperties;
}) {
  const dragRef = useRef({
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    active: false,
  });

  const [state, setState] = useState({ x: 0, y: 0, lift: 0, active: false });

  const clamp = (value: number, min: number, max: number) =>
    Math.min(Math.max(value, min), max);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      active: true,
    };

    setState({ x: 0, y: 0, lift: 8, active: true });
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;

    const dx = event.clientX - dragRef.current.lastX;
    const dy = event.clientY - dragRef.current.lastY;
    const distX = event.clientX - dragRef.current.startX;
    const distY = event.clientY - dragRef.current.startY;
    const distance = Math.hypot(distX, distY);
    const velocity = Math.hypot(dx, dy);

    setState({
      x: clamp(distX * 0.22, -28, 28),
      y: clamp(distY * 0.22, -28, 28),
      lift: clamp(distance * 0.12 + velocity * 0.08, 8, 20),
      active: true,
    });

    dragRef.current.lastX = event.clientX;
    dragRef.current.lastY = event.clientY;
  };

  const resetDrag = (event?: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current.active = false;
    if (event?.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setState({ x: 0, y: 0, lift: 0, active: false });
  };

  return (
    <div
      className="group flex items-center justify-center select-none"
      style={{ ...style, touchAction: "pan-y" }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={resetDrag}
      onPointerCancel={resetDrag}
      onPointerLeave={() => {
        if (!dragRef.current.active) {
          setState({ x: 0, y: 0, lift: 0, active: false });
        }
      }}
    >
      <div
        className="px-2 py-1 font-sans text-[13px] font-black uppercase tracking-[0.02em] text-white/80 sm:text-[14px] md:text-[16px]"
        style={{
          transform: `translate3d(${state.x}px, ${state.y - state.lift}px, 0) rotateX(${state.y * -0.35}deg) rotateY(${state.x * 0.35}deg) scale(${state.active ? 1.08 : 1})`,
          transformStyle: "preserve-3d",
          transition: state.active
            ? "none"
            : "transform 620ms cubic-bezier(0.34, 1.56, 0.64, 1)",
          filter: state.active ? "brightness(1.2)" : "none",
          cursor: state.active ? "grabbing" : "grab",
        }}
      >
        <span className="transition-colors duration-300 group-hover:text-white">
          {name}
        </span>
      </div>
    </div>
  );
}

export default function BrandsPage() {
  const [brands, setBrands] = useState<BrandItem[]>([]);
  const [artists, setArtists] = useState<ArtistItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetch("/api/brands")
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load brands: ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (data) {
          if (Array.isArray(data.brands)) {
            setBrands(data.brands);
          }
          if (Array.isArray(data.artists)) {
            setArtists(data.artists);
          }
        }
      })
      .catch((err) => {
        console.error("Error loading brands/artists:", err);
        setBrands(FALLBACK_BRAND_LOGOS);
        setArtists(FALLBACK_ARTISTS);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  return (
    <main className="relative min-h-[100dvh] h-screen h-[100dvh] w-full overflow-hidden bg-black text-white select-none">
      {/* Translucent Frosted Glass Background Video (Grayscale / No Red Tint) */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        {showreelPreviewIsImage ? (
          <div
            aria-hidden="true"
            className="absolute inset-0 h-full w-full scale-110 bg-cover bg-center bg-no-repeat blur-[22px] brightness-[0.5] contrast-[1.15] opacity-55 transform-gpu sm:blur-[28px]"
            style={{ backgroundImage: `url(${showreelPreviewUrl})` }}
          />
        ) : (
          <video
            src={showreelPreviewUrl}
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            className="absolute inset-0 w-full h-full object-cover scale-110 filter blur-[22px] sm:blur-[28px] brightness-[0.5] contrast-[1.15] opacity-55 transform-gpu pointer-events-none"
          />
        )}
        {/* Deep Frosted Translucent Glass Overlay */}
        <div className="absolute inset-0 bg-black/60 backdrop-blur-[16px]" />
      </div>

      <div className="absolute inset-0 z-10 overflow-y-auto overflow-x-hidden">
        <div
          className={`flex min-h-full w-full items-center justify-center px-4 pb-20 pt-20 transition-opacity duration-700 sm:px-6 sm:pb-24 sm:pt-24 md:px-10 ${isLoading ? "opacity-0" : "opacity-100"}`}
        >
          <div className="my-auto flex w-full max-w-[1200px] flex-col items-center justify-center gap-8 sm:gap-10">
            {/* BRAND LOGOS SECTION */}
            <section className="flex w-full flex-col items-center justify-center">
              <h2 className="mb-4 sm:mb-5 font-sans text-[9px] sm:text-[10px] md:text-[11px] font-bold uppercase tracking-[0.28em] text-white/55">
                Brands
              </h2>

              <div className="flex w-full flex-wrap items-center justify-center gap-y-3 gap-x-0 sm:gap-y-4 sm:gap-x-1 md:gap-y-5 md:gap-x-2">
                {brands.map((brand, idx) => (
                  <BrandSticker
                    key={brand.id || `${brand.name}-${idx}`}
                    name={brand.name}
                    image={brand.image}
                    posX={brand.posX}
                    posY={brand.posY}
                    scale={brand.scale}
                  />
                ))}
              </div>
            </section>

            <div className="h-px w-20 bg-white/10" />

            {/* ARTISTS SECTION */}
            <section className="flex w-full flex-col items-center justify-center">
              <h2 className="mb-4 sm:mb-5 font-sans text-[9px] sm:text-[10px] md:text-[11px] font-bold uppercase tracking-[0.28em] text-white/55">
                Artists
              </h2>

              <div className="flex w-full flex-wrap items-center justify-center gap-3 sm:gap-4 md:gap-6">
                {artists.map((artist, idx) => (
                  <ArtistSticker
                    key={artist.id || `${artist.name}-${idx}`}
                    name={artist.name}
                  />
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
