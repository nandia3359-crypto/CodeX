"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode, WheelEvent as ReactWheelEvent } from "react";
import { type HeroCustomization, initialHeroCustomization, normalizeHeroCustomization } from "@/lib/hero-customization";
import type { ImageSegmenter, ImageSegmenterResult } from "@mediapipe/tasks-vision";

type Props = {
  image?: { src: string; name: string };
  fallback: ReactNode;
  saved: HeroCustomization;
  presets: Record<string, HeroCustomization>;
  onSave: (value: HeroCustomization) => void;
  onSavePreset: (name: string, value: HeroCustomization) => void;
};

type BrushMode = "erase" | "restore";
type Position = { x: number; y: number };

const backgrounds: Record<HeroCustomization["background"], string> = {
  transparent: "TRANSPARENT",
  solid: "SOLID COLOR",
  dark: "OBSIDIAN",
  violet: "ARCANE",
  gothic: "GOTHIC HALL",
  cyberpunk: "NEON CITY",
  custom: "CUSTOM IMAGE",
};

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Could not read the selected image."));
    reader.onerror = () => reject(new Error("Could not read the selected image."));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = document.createElement("img");
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("The hero image could not be loaded."));
    image.src = src;
  });
}

function backgroundStyle(value: HeroCustomization): CSSProperties {
  if (value.background === "custom" && value.backgroundSrc) return { backgroundImage: `url("${value.backgroundSrc}")` };
  if (value.background === "solid") return { backgroundColor: value.backgroundColor };
  if (value.background === "dark") return { backgroundImage: "radial-gradient(ellipse at 50% 70%, #55605a, #111820 72%)" };
  if (value.background === "violet") return { backgroundImage: "radial-gradient(ellipse at 55% 60%, #68497d, #171322 74%)" };
  if (value.background === "gothic") return { backgroundImage: "linear-gradient(180deg, #34343b, #121418 62%, #08090d)" };
  if (value.background === "cyberpunk") return { backgroundImage: "linear-gradient(135deg, #111c2c, #451c5b 52%, #09292b)" };
  if (value.background === "transparent") return {};
  return {};
}

function imageFilter(value: HeroCustomization): string {
  const filters = [`brightness(${value.characterBrightness}%)`, `hue-rotate(${value.hue}deg)`, `saturate(${value.saturation}%)`];
  if (value.effect === "outline") filters.push("drop-shadow(0 0 2px #e6d7ac)", "drop-shadow(0 0 5px #090c10)");
  if (value.effect === "glow") filters.push("drop-shadow(0 0 13px rgba(153, 202, 242, .88))");
  if (value.effect === "aura") filters.push("drop-shadow(0 0 16px rgba(202, 158, 255, .86))");
  if (value.shadow > 0) filters.push(`drop-shadow(0 12px ${Math.round(value.shadow / 4)}px rgba(0, 0, 0, ${value.shadow / 150}))`);
  return filters.join(" ");
}

function EditorRange({ label, value, min, max, step = 1, unit = "", onChange }: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
}) {
  return <label className="hero-editor-range"><span>{label}<b>{value}{unit}</b></span><input type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.currentTarget.value))} /></label>;
}

function ManualCorrection({ source, cutout, onCancel, onApply }: {
  source: string;
  cutout: string;
  onCancel: () => void;
  onApply: (src: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const originalRef = useRef<HTMLImageElement | null>(null);
  const lastPoint = useRef<Position | null>(null);
  const [mode, setMode] = useState<BrushMode>("restore");
  const [brush, setBrush] = useState(28);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([loadImage(source), loadImage(cutout)]).then(([original, edited]) => {
      if (!active || !canvasRef.current) return;
      const canvas = canvasRef.current;
      canvas.width = edited.naturalWidth;
      canvas.height = edited.naturalHeight;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("This browser could not open the image correction canvas.");
      context.drawImage(edited, 0, 0, canvas.width, canvas.height);
      originalRef.current = original;
    }).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Could not open manual correction."));
    return () => { active = false; };
  }, [source, cutout]);

  const paint = (event: ReactPointerEvent<HTMLCanvasElement>, start: boolean) => {
    const canvas = canvasRef.current;
    const original = originalRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context || !original) return;
    const bounds = canvas.getBoundingClientRect();
    const point = {
      x: (event.clientX - bounds.left) * canvas.width / bounds.width,
      y: (event.clientY - bounds.top) * canvas.height / bounds.height,
    };
    const previous = start ? point : lastPoint.current;
    lastPoint.current = point;
    if (!previous) return;
    const radius = brush * canvas.width / bounds.width / 2;
    const dx = point.x - previous.x;
    const dy = point.y - previous.y;
    const length = Math.hypot(dx, dy);
    const perpendicular = length ? { x: -dy / length * radius, y: dx / length * radius } : { x: radius, y: 0 };
    context.save();
    context.beginPath();
    if (!length) {
      context.arc(point.x, point.y, radius, 0, Math.PI * 2);
    } else {
      context.moveTo(previous.x + perpendicular.x, previous.y + perpendicular.y);
      context.lineTo(point.x + perpendicular.x, point.y + perpendicular.y);
      context.arc(point.x, point.y, radius, Math.atan2(perpendicular.y, perpendicular.x), Math.atan2(-perpendicular.y, -perpendicular.x));
      context.lineTo(previous.x - perpendicular.x, previous.y - perpendicular.y);
      context.arc(previous.x, previous.y, radius, Math.atan2(-perpendicular.y, -perpendicular.x), Math.atan2(perpendicular.y, perpendicular.x));
      context.closePath();
    }
    if (mode === "erase") {
      context.globalCompositeOperation = "destination-out";
      context.strokeStyle = "#000";
      context.fill();
    } else {
      context.clip();
      context.drawImage(original, 0, 0, canvas.width, canvas.height);
    }
    context.restore();
  };

  const apply = () => {
    try {
      const canvas = canvasRef.current;
      if (!canvas) throw new Error("The correction canvas is not ready.");
      onApply(canvas.toDataURL("image/png"));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save manual corrections.");
    }
  };

  return <div className="hero-correction-overlay" role="dialog" aria-modal="true" aria-label="Manual background removal correction">
    <div className="hero-correction-dialog">
      <header><div><span>MASK REFINEMENT</span><h2>Restore character · remove leftover background</h2></div><button type="button" onClick={onCancel} aria-label="Close correction">×</button></header>
      <p>Paint over the image to correct the cutout. Restore paints pixels from the untouched original; Erase makes pixels transparent.</p>
      <div className="hero-correction-tools">
        <button type="button" className={mode === "restore" ? "selected" : ""} onClick={() => setMode("restore")}>RESTORE</button>
        <button type="button" className={mode === "erase" ? "selected" : ""} onClick={() => setMode("erase")}>ERASE</button>
        <label>BRUSH {brush}px<input type="range" min="6" max="100" value={brush} onChange={(event) => setBrush(Number(event.currentTarget.value))} /></label>
      </div>
      <div className="hero-correction-canvas"><canvas ref={canvasRef} onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); paint(event, true); }} onPointerMove={(event) => { if (event.buttons === 1) paint(event, false); }} onPointerUp={() => { lastPoint.current = null; }} onPointerCancel={() => { lastPoint.current = null; }} aria-label="Paint over the cutout to restore or erase pixels" /></div>
      {error && <p className="hero-editor-error" role="alert">{error}</p>}
      <footer><button type="button" onClick={onCancel}>CANCEL</button><button type="button" className="hero-editor-primary" onClick={apply}>APPLY CORRECTIONS</button></footer>
    </div>
  </div>;
}

export function HeroImageEditor({ image, fallback, saved, presets, onSave, onSavePreset }: Props) {
  const [draft, setDraft] = useState(() => normalizeHeroCustomization(saved));
  const [originalMode, setOriginalMode] = useState(false);
  const [compareOriginal, setCompareOriginal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [cameraHistory, setCameraHistory] = useState<HeroCustomization[]>([]);
  const [redoHistory, setRedoHistory] = useState<HeroCustomization[]>([]);
  const [brushEditor, setBrushEditor] = useState(false);
  const [presetName, setPresetName] = useState("");
  const [motion, setMotion] = useState<"idle" | "walk" | "run" | "battle">("idle");
  const dragStart = useRef<{ pointer: Position; x: number; y: number; draft: HeroCustomization } | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const update = (patch: Partial<HeroCustomization>) => {
    setCameraHistory((items) => [...items.slice(-29), draft]);
    setRedoHistory([]);
    setDraft((current) => normalizeHeroCustomization({ ...current, ...patch }));
    setOriginalMode(false);
    setCompareOriginal(false);
    setMessage("");
  };

  const undo = () => {
    const previous = cameraHistory.at(-1);
    if (!previous) return;
    setRedoHistory((items) => [...items, draft]);
    setCameraHistory((items) => items.slice(0, -1));
    setDraft(previous);
    setOriginalMode(false);
    setCompareOriginal(false);
  };

  const redo = () => {
    const next = redoHistory.at(-1);
    if (!next) return;
    setCameraHistory((items) => [...items, draft]);
    setRedoHistory((items) => items.slice(0, -1));
    setDraft(next);
    setOriginalMode(false);
    setCompareOriginal(false);
  };

  const removeBackground = async () => {
    if (!image) return;
    setBusy(true);
    setError("");
    setMessage("Loading the segmentation model and processing your image in this browser…");
    let segmenter: ImageSegmenter | undefined;
    let result: ImageSegmenterResult | undefined;
    try {
      const [{ FilesetResolver, ImageSegmenter }, sourceImage] = await Promise.all([
        import("@mediapipe/tasks-vision"),
        loadImage(image.src),
      ]);
      const wasm = await FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/wasm");
      segmenter = await ImageSegmenter.createFromOptions(wasm, {
        baseOptions: {
          modelAssetPath: "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/1/selfie_multiclass_256x256.tflite",
        },
        runningMode: "IMAGE",
        outputCategoryMask: true,
        outputConfidenceMasks: true,
      });
      result = segmenter.segment(sourceImage);
      const confidenceMasks = result.confidenceMasks ?? [];
      const categories = result.categoryMask;
      const maskWidth = confidenceMasks[0]?.width ?? categories?.width;
      const maskHeight = confidenceMasks[0]?.height ?? categories?.height;
      if (!maskWidth || !maskHeight || (!confidenceMasks.length && !categories)) {
        throw new Error("The segmentation model did not return a usable foreground mask.");
      }
      const foregroundIndexes = segmenter.getLabels()
        .map((label, index) => ({ label: label.toLowerCase(), index }))
        .filter(({ label }) => !label.includes("background"))
        .map(({ index }) => index);
      const maskPixels = new Uint8ClampedArray(maskWidth * maskHeight * 4);
      if (confidenceMasks.length) {
        const foregroundMasks = (foregroundIndexes.length ? foregroundIndexes : confidenceMasks.map((_, index) => index).filter((index) => index !== 0))
          .filter((index) => confidenceMasks[index]);
        const masks = foregroundMasks.map((index) => confidenceMasks[index].getAsFloat32Array());
        for (let pixel = 0; pixel < maskWidth * maskHeight; pixel++) {
          let foregroundConfidence = 0;
          for (const mask of masks) foregroundConfidence += mask[pixel] ?? 0;
          const alpha = Math.max(0, Math.min(1, (foregroundConfidence - 0.08) / 0.12));
          const offset = pixel * 4;
          maskPixels[offset] = 255;
          maskPixels[offset + 1] = 255;
          maskPixels[offset + 2] = 255;
          maskPixels[offset + 3] = Math.round(alpha * 255);
        }
      } else {
        if (!categories) throw new Error("The segmentation model did not return a foreground mask.");
        const category = categories.getAsUint8Array();
        const backgroundIndex = segmenter.getLabels().findIndex((label) => label.toLowerCase().includes("background"));
        for (let pixel = 0; pixel < maskWidth * maskHeight; pixel++) {
          const alpha = category[pixel] === (backgroundIndex < 0 ? 0 : backgroundIndex) ? 0 : 255;
          const offset = pixel * 4;
          maskPixels[offset] = maskPixels[offset + 1] = maskPixels[offset + 2] = 255;
          maskPixels[offset + 3] = alpha;
        }
      }
      const maxDimension = 4096;
      const factor = Math.min(1, maxDimension / Math.max(sourceImage.naturalWidth, sourceImage.naturalHeight));
      const outputWidth = Math.max(1, Math.round(sourceImage.naturalWidth * factor));
      const outputHeight = Math.max(1, Math.round(sourceImage.naturalHeight * factor));
      const output = document.createElement("canvas");
      const maskCanvas = document.createElement("canvas");
      output.width = maskCanvas.width = outputWidth;
      output.height = maskCanvas.height = outputHeight;
      const context = output.getContext("2d");
      const maskContext = maskCanvas.getContext("2d");
      if (!context || !maskContext) throw new Error("This browser could not create the transparent image.");
      const maskData = new ImageData(maskPixels, maskWidth, maskHeight);
      maskContext.putImageData(maskData, 0, 0);
      context.drawImage(sourceImage, 0, 0, outputWidth, outputHeight);
      context.globalCompositeOperation = "destination-in";
      context.drawImage(maskCanvas, 0, 0, outputWidth, outputHeight);
      const cutout = output.toDataURL("image/png");
      update({ cutoutSrc: cutout, background: "transparent" });
      setOriginalMode(false);
      setMessage("Background removed locally. Inspect the edges, refine manually if needed, then save changes.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Background removal could not be completed.");
      setMessage("");
    } finally {
      result?.close();
      segmenter?.close();
      setBusy(false);
    }
  };

  const displayedSrc = compareOriginal || originalMode ? image?.src : draft.cutoutSrc || image?.src;
  const showingCutout = Boolean(draft.cutoutSrc && !compareOriginal && !originalMode);
  const totalScale = Math.min(draft.view === "full" ? 1.2 : 2.4, draft.zoom * draft.scale);
  const setZoom = (zoom: number) => update({
    zoom,
    view: zoom <= 1.1 ? "full" : zoom >= 1.7 ? "face" : "upper",
  });
  const fitView = () => update({ zoom: 1, scale: 1, x: 0, y: 0, rotation: 0, view: "full" });
  const onWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    setZoom(draft.zoom + (event.deltaY < 0 ? 0.08 : -0.08));
  };
  const onStagePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (brushEditor || !image) return;
    dragStart.current = { pointer: { x: event.clientX, y: event.clientY }, x: draft.x, y: draft.y, draft };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onStagePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragStart.current || !stageRef.current) return;
    const bounds = stageRef.current.getBoundingClientRect();
    const x = dragStart.current.x + (event.clientX - dragStart.current.pointer.x) / bounds.width * 100;
    const y = dragStart.current.y + (event.clientY - dragStart.current.pointer.y) / bounds.height * 100;
    setDraft((current) => normalizeHeroCustomization({ ...current, x, y }));
  };
  const downloadPng = async () => {
    if (!image) return;
    try {
      const source = await loadImage(showingCutout && draft.cutoutSrc ? draft.cutoutSrc : image.src);
      const canvas = document.createElement("canvas");
      const factor = Math.min(1, 4096 / Math.max(source.naturalWidth, source.naturalHeight));
      canvas.width = Math.round(source.naturalWidth * factor);
      canvas.height = Math.round(source.naturalHeight * factor);
      const context = canvas.getContext("2d");
      if (!context) throw new Error("This browser could not export a PNG.");
      context.drawImage(source, 0, 0, canvas.width, canvas.height);
      const link = document.createElement("a");
      link.href = canvas.toDataURL("image/png");
      link.download = `${image.name || "codex-hero"}-${showingCutout ? "transparent" : "original"}.png`;
      link.click();
      setMessage("PNG downloaded.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not export the PNG.");
    }
  };

  const savedPresetNames = Object.keys(presets);

  return <section className="hero-editor" aria-label="Advanced hero image editor">
    <header className="hero-editor-heading">
      <div><span>HERO LAB · NON-DESTRUCTIVE IMAGE EDITOR</span><h2>Shape the frame, keep the identity.</h2><p>The uploaded file stays untouched. Preview adjustments and transparent cutouts are saved separately on this browser.</p></div>
      <label className="hero-motion-picker">MOTION PREVIEW<select value={motion} onChange={(event) => setMotion(event.currentTarget.value as typeof motion)}><option value="idle">Idle</option><option value="walk">Walking</option><option value="run">Running</option><option value="battle">Battle stance</option></select></label>
    </header>
    <div className="hero-editor-layout">
      <aside className="hero-editor-panel hero-editor-tools">
        <h3>IMAGE & CAMERA</h3>
        <button type="button" className="hero-editor-action hero-editor-ai" onClick={removeBackground} disabled={!image || busy}>{busy ? "PROCESSING IMAGE…" : draft.cutoutSrc ? "REPROCESS BACKGROUND" : "✦ REMOVE BACKGROUND WITH AI"}</button>
        <small>First run downloads a segmentation model; processing stays in this browser. Model results can miss fine anime outlines—review and correct the cutout.</small>
        {draft.cutoutSrc && <div className="hero-editor-button-row"><button type="button" onClick={() => setBrushEditor(true)}>REFINE EDGES</button><button type="button" onClick={() => { update({ cutoutSrc: null }); setOriginalMode(true); }}>RESTORE ORIGINAL BACKGROUND</button></div>}
        <label className="hero-editor-select">BACKDROP<select value={draft.background} onChange={(event) => update({ background: event.currentTarget.value as HeroCustomization["background"] })}>{Object.entries(backgrounds).map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select></label>
        {draft.background === "custom" ? <label className="hero-editor-file">UPLOAD BACKGROUND<input type="file" accept="image/png,image/jpeg,image/webp" onChange={async (event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (!file) return;
          if (file.size > 10 * 1024 * 1024) { setError("Background image must be smaller than 10 MB."); return; }
          try { update({ background: "custom", backgroundSrc: await readFile(file) }); setError(""); }
          catch (reason) { setError(reason instanceof Error ? reason.message : "Could not load background image."); }
        }} /></label> : null}
        {draft.background === "solid" && <label className="hero-editor-color">BACKGROUND COLOR<input type="color" value={draft.backgroundColor} onChange={(event) => update({ backgroundColor: event.currentTarget.value })} /></label>}
        <EditorRange label="HEIGHT / WIDTH · LOCKED" value={Math.round(draft.scale * 100)} min={65} max={120} unit="%" onChange={(value) => update({ scale: value / 100 })} />
        <EditorRange label="CAMERA ZOOM" value={Math.round(draft.zoom * 100)} min={65} max={240} unit="%" onChange={(value) => setZoom(value / 100)} />
        <EditorRange label="HORIZONTAL" value={draft.x} min={-10} max={10} unit="%" onChange={(x) => update({ x })} />
        <EditorRange label="VERTICAL" value={draft.y} min={-10} max={10} unit="%" onChange={(y) => update({ y })} />
        <div className="hero-editor-button-row"><button type="button" onClick={fitView}>FIT / CENTER</button><button type="button" onClick={() => update({ zoom: 1.8, view: "face", x: 0, y: 4 })}>FACE</button><button type="button" onClick={() => update({ zoom: 1.3, view: "upper", x: 0, y: 2 })}>UPPER</button><button type="button" onClick={() => update({ zoom: 1, view: "full", x: 0, y: 0 })}>FULL BODY</button></div>
        <div className="hero-editor-button-row"><button type="button" onClick={() => update({ rotation: draft.rotation - 3 })}>↶ ROTATE</button><button type="button" onClick={() => update({ rotation: draft.rotation + 3 })}>ROTATE ↷</button></div>
        <EditorRange label="BACKGROUND BLUR" value={draft.backgroundBlur} min={0} max={20} unit="px" onChange={(backgroundBlur) => update({ backgroundBlur })} />
        <EditorRange label="BACKGROUND LIGHT" value={draft.backgroundBrightness} min={40} max={140} unit="%" onChange={(backgroundBrightness) => update({ backgroundBrightness })} />
      </aside>

      <div className="hero-editor-preview-column">
        <div className={`hero-editor-stage hero-bg-${draft.background}`} ref={stageRef} onWheel={onWheel} onPointerDown={onStagePointerDown} onPointerMove={onStagePointerMove} onPointerUp={() => {
          const start = dragStart.current;
          if (start && (start.x !== draft.x || start.y !== draft.y)) {
            setCameraHistory((items) => [...items.slice(-29), start.draft]);
            setRedoHistory([]);
          }
          dragStart.current = null;
        }} onPointerCancel={() => { dragStart.current = null; }}>
          <div className="hero-editor-backdrop-image" style={{ ...backgroundStyle(draft), filter: `blur(${draft.backgroundBlur}px) brightness(${draft.backgroundBrightness}%)` }} />
          <div className={`hero-editor-character motion-${motion} ${draft.effect === "aura" ? "with-aura" : ""}`} style={{ transform: `translate(${draft.x}%, ${draft.y}%) scale(${totalScale}) rotate(${draft.rotation}deg)`, filter: imageFilter(draft) }}>
            {image && displayedSrc
              ? <Image src={displayedSrc} alt={image.name} fill unoptimized sizes="(max-width: 760px) 90vw, 52vw" draggable={false} style={{ objectFit: "contain", objectPosition: draft.view === "face" ? "center 14%" : draft.view === "upper" ? "center 27%" : "center center" }} />
              : <div className="hero-editor-fallback">{fallback}</div>}
          </div>
          <div className="hero-editor-stage-label">{compareOriginal ? "ORIGINAL IMAGE" : originalMode ? "ORIGINAL APPEARANCE" : draft.cutoutSrc ? "AI CUTOUT · ORIGINAL FILE PRESERVED" : "ORIGINAL IMAGE · NO CUTOUT"} · {draft.view.toUpperCase()} VIEW</div>
          {draft.effect === "aura" && <span className="hero-editor-aura" />}
          <button type="button" className="hero-editor-zoom-in" onPointerDown={(event) => event.stopPropagation()} onClick={() => setZoom(draft.zoom + 0.1)} aria-label="Zoom in">+</button>
          <button type="button" className="hero-editor-zoom-out" onPointerDown={(event) => event.stopPropagation()} onClick={() => setZoom(draft.zoom - 0.1)} aria-label="Zoom out">−</button>
        </div>
        <div className="hero-editor-preview-actions">
          <span>Drag to position · Scroll to zoom · Proportions locked</span>
          <button type="button" onClick={() => setCompareOriginal((value) => !value)} disabled={!image}>{compareOriginal ? "SHOW EDITED" : "COMPARE ORIGINAL"}</button>
          <button type="button" onClick={() => {
            if (!originalMode) {
              update(initialHeroCustomization);
              setOriginalMode(true);
            } else {
              setOriginalMode(false);
            }
            setCompareOriginal(false);
          }} disabled={!image}>{originalMode ? "LEAVE ORIGINAL MODE" : "ORIGINAL APPEARANCE"}</button>
        </div>
        {motion !== "idle" && <p className="hero-editor-motion-note">This upload is a single still image. Motion preview animates the complete image only; it does not invent new poses or alter the character.</p>}
        {(error || message) && <p className={`hero-editor-feedback ${error ? "error" : ""}`} role={error ? "alert" : "status"}>{error || message}</p>}
      </div>

      <aside className="hero-editor-panel hero-editor-appearance">
        <h3>APPEARANCE & LIGHT</h3>
        <p>Color controls affect the entire artwork, not individual hair, eye, or clothing regions.</p>
        <EditorRange label="LIGHTING" value={draft.characterBrightness} min={60} max={140} unit="%" onChange={(characterBrightness) => update({ characterBrightness })} />
        <EditorRange label="COLOR TINT" value={draft.hue} min={0} max={360} unit="°" onChange={(hue) => update({ hue })} />
        <EditorRange label="SATURATION" value={draft.saturation} min={0} max={180} unit="%" onChange={(saturation) => update({ saturation })} />
        <EditorRange label="SHADOW" value={draft.shadow} min={0} max={100} onChange={(shadow) => update({ shadow })} />
        <label className="hero-editor-select">OUTLINE / AURA<select value={draft.effect} onChange={(event) => update({ effect: event.currentTarget.value as HeroCustomization["effect"] })}><option value="none">None</option><option value="outline">Fine outline</option><option value="glow">Cool glow</option><option value="aura">Arcane aura</option></select></label>
        <label className="hero-editor-select">SAVED PRESET<select defaultValue="" onChange={(event) => {
          const value = presets[event.currentTarget.value];
          if (value) { setDraft(normalizeHeroCustomization(value)); setMessage(`Loaded preset: ${event.currentTarget.value}`); }
        }}><option value="" disabled>Choose a saved preset</option>{savedPresetNames.map((name) => <option value={name} key={name}>{name}</option>)}</select></label>
        <label className="hero-editor-preset-name">PRESET NAME<input value={presetName} maxLength={24} onChange={(event) => setPresetName(event.currentTarget.value)} placeholder="My character look" /></label>
        <button type="button" className="hero-editor-action" onClick={() => {
          const name = presetName.trim();
          if (!name) { setError("Enter a preset name first."); return; }
          onSavePreset(name, draft);
          setMessage(`Preset “${name}” saved on this browser.`);
          setError("");
        }}>SAVE PRESET</button>
      </aside>
    </div>
    <footer className="hero-editor-footer">
      <button type="button" onClick={undo} disabled={cameraHistory.length === 0}>UNDO</button>
      <button type="button" onClick={redo} disabled={redoHistory.length === 0}>REDO</button>
      <button type="button" onClick={() => { setDraft(initialHeroCustomization); setOriginalMode(false); setCompareOriginal(false); setCameraHistory((items) => [...items, draft]); setRedoHistory([]); }}>RESET EDITS</button>
      <button type="button" onClick={downloadPng} disabled={!image}>{showingCutout ? "DOWNLOAD TRANSPARENT PNG" : "EXPORT IMAGE AS PNG"}</button>
      <button type="button" className="hero-editor-cancel" onClick={() => { setDraft(normalizeHeroCustomization(saved)); setOriginalMode(false); setCompareOriginal(false); setError(""); setMessage("Unsaved changes canceled."); }}>CANCEL</button>
      <button type="button" className="hero-editor-primary" onClick={() => {
        onSave(draft);
        setOriginalMode(false);
        setMessage("Hero appearance saved on this browser.");
      }}>SAVE CHANGES</button>
    </footer>
    {brushEditor && image && draft.cutoutSrc && <ManualCorrection source={image.src} cutout={draft.cutoutSrc} onCancel={() => setBrushEditor(false)} onApply={(cutoutSrc) => {
      update({ cutoutSrc });
      setBrushEditor(false);
      setMessage("Manual corrections applied to the preview.");
    }} />}
  </section>;
}
