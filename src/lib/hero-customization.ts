export type HeroCustomization = {
  cutoutSrc: string | null;
  background: "transparent" | "solid" | "dark" | "violet" | "gothic" | "cyberpunk" | "custom";
  backgroundColor: string;
  backgroundSrc: string | null;
  backgroundBlur: number;
  backgroundBrightness: number;
  zoom: number;
  scale: number;
  x: number;
  y: number;
  rotation: number;
  view: "full" | "upper" | "face";
  characterBrightness: number;
  hue: number;
  saturation: number;
  effect: "none" | "outline" | "glow" | "aura";
  shadow: number;
};

export const initialHeroCustomization: HeroCustomization = {
  cutoutSrc: null,
  background: "transparent",
  backgroundColor: "#111820",
  backgroundSrc: null,
  backgroundBlur: 0,
  backgroundBrightness: 100,
  zoom: 1,
  scale: 1,
  x: 0,
  y: 0,
  rotation: 0,
  view: "full",
  characterBrightness: 100,
  hue: 0,
  saturation: 100,
  effect: "none",
  shadow: 35,
};

export function normalizeHeroCustomization(value?: Partial<HeroCustomization>): HeroCustomization {
  const result = { ...initialHeroCustomization, ...value };
  return {
    ...result,
    zoom: clamp(result.zoom, 0.65, 2.4),
    scale: clamp(result.scale, 0.65, 1.2),
    x: clamp(result.x, -10, 10),
    y: clamp(result.y, -10, 10),
    rotation: clamp(result.rotation, -18, 18),
    backgroundBlur: clamp(result.backgroundBlur, 0, 20),
    backgroundBrightness: clamp(result.backgroundBrightness, 40, 140),
    characterBrightness: clamp(result.characterBrightness, 60, 140),
    hue: clamp(result.hue, 0, 360),
    saturation: clamp(result.saturation, 0, 180),
    shadow: clamp(result.shadow, 0, 100),
  };
}

function clamp(value: number, min: number, max: number): number {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;
}
