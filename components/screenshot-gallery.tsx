"use client";

import Image from "next/image";
import { ArrowLeft, ArrowRight, ImageIcon, Maximize2 } from "lucide-react";
import { useState } from "react";

const screens = [
  { file: "home", name: "Home", alt: "Soundi Home with the live audio spectrum, master volume, and now playing controls." },
  { file: "audio", name: "Audio", alt: "Soundi Audio with volume sliders for individual applications." },
  { file: "hearing", name: "Hearing", alt: "Soundi Hearing with protection settings and volume limits." },
  { file: "music-studio", name: "Music Studio", alt: "Soundi Music Studio with playback, library, and mixing controls." },
  { file: "enhance", name: "Enhance", alt: "Soundi Enhance showing presets and equalizer controls." },
  { file: "modes", name: "Modes", alt: "Soundi Modes showing sound presets for different activities." },
  { file: "voice-studio", name: "Voice Studio", alt: "Soundi Voice Studio with noise suppression and virtual microphone controls." },
  { file: "assistant", name: "Assistant", alt: "Soundi Assistant on-device voice and text command interface." },
  { file: "soundi-player", name: "Soundi Player", alt: "Soundi Player with a media viewer, seek bar, and playback controls." },
] as const;

export function ScreenshotGallery() {
  const [index, setIndex] = useState(0);
  const [missing, setMissing] = useState<string[]>([]);
  const screen = screens[index];
  const src = `/screenshots/${screen.file}.webp`;
  const unavailable = missing.includes(screen.file);

  function step(direction: number) {
    setIndex((current) => (current + direction + screens.length) % screens.length);
  }

  return (
    <section className="screenshot-gallery" aria-label="Soundi screenshots" aria-roledescription="carousel" id="screenshots">
      <div className="gallery-frame">
        <div className="gallery-titlebar">
          <div className="gallery-app-label">
            <Image
              src={screen.file === "soundi-player" ? "/brand/soundi-player.png" : "/brand/soundi.png"}
              width={16}
              height={16}
              sizes="16px"
              alt=""
            />
            Soundi {screen.name === "Soundi Player" ? "Player" : "7.0"}
          </div>
          {!unavailable && (
            <a className="screenshot-expand" href={src} target="_blank" rel="noopener noreferrer"
              aria-label={`Open the full-size ${screen.name} screenshot in a new tab`} title="Open full-size screenshot">
              <Maximize2 size={15} aria-hidden="true" />
            </a>
          )}
        </div>
        <div className="gallery-viewport" aria-live="polite" aria-atomic="true">
          {unavailable ? (
            <div className="screenshot-placeholder">
              <ImageIcon size={28} aria-hidden="true" />
              <p>{screen.name} screenshot coming soon.</p>
            </div>
          ) : (
            <Image
              key={screen.file}
              src={src}
              alt={screen.alt}
              fill
              preload={index === 0}
              fetchPriority={index === 0 ? "high" : undefined}
              quality={95}
              sizes="(max-width: 640px) calc(100vw - 34px), (max-width: 1048px) calc(100vw - 50px), 998px"
              onError={() => setMissing((previous) => [...previous, screen.file])}
            />
          )}
        </div>
      </div>
      <div className="gallery-controls">
        <div className="gallery-screens" aria-label="Choose a screenshot">
          {screens.map(({ file, name }, screenIndex) => (
            <button
              key={file}
              type="button"
              aria-pressed={index === screenIndex}
              onClick={() => setIndex(screenIndex)}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="gallery-arrows">
          <button type="button" onClick={() => step(-1)} aria-label="Previous screenshot">
            <ArrowLeft size={17} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => step(1)} aria-label="Next screenshot">
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
