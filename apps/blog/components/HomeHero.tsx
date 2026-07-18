"use client";

import { useEffect, useState } from "react";
import type { CSSProperties } from "react";

type HomeHeroProps = {
  backgroundImage: string;
  kicker: string;
  title: string;
  description: string;
};

export default function HomeHero({ backgroundImage, kicker, title, description }: HomeHeroProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = 0;

    const update = () => {
      const heroHeight = window.innerHeight * 0.66;
      const start = heroHeight * 0.5;
      const range = heroHeight * 0.35;
      const raw = (window.scrollY - start) / range;
      const next = Math.min(Math.max(raw, 0), 1);
      setProgress(next);
      frame = 0;
    };

    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      if (frame) {
        window.cancelAnimationFrame(frame);
      }
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <section
      className="hero-banner"
      style={
        {
          backgroundImage: `linear-gradient(180deg, rgba(16, 17, 18, 0.16) 0%, rgba(16, 17, 18, 0.56) 100%), url(${backgroundImage})`,
          "--glass-opacity": `${progress * 0.46}`,
          "--glass-blur": `${progress * 22}px`,
          "--glass-highlight": `${progress * 0.18}`,
          "--glass-shadow": `${progress * 0.16}`,
        } as CSSProperties
      }
    >
      <div className="hero-glass-layer" />
      <div className="shell hero-overlay">
        <div className="hero-content">
          <div className="hero-copy">
            <p className="hero-kicker">{kicker}</p>
            <h1>{title}</h1>
            <p>{description}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
