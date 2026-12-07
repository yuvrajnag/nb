import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent,
} from 'react';
import { ChamferBox } from '../ui/ChamferBox';
import { ChamferButton } from '../ui/ChamferButton';
import { SectionHeader } from '../ui/SectionHeader';
import { TutorialButton, ZenoGuideModal } from '../ui/ZenoGuideModal';
import { useVisualCms } from '../../context/VisualCmsContext';
import { EditablePencil } from '../../features/cms/EditableRegion';
import styles from './FrameCreationSection.module.css';

interface FrameCreationSectionProps {
  isDesktop: boolean;
}

interface FrameTemplate {
  id: string;
  name: string;
  src: string;
}

interface PfpTransform {
  offsetX: number;
  offsetY: number;
  zoom: number;
  rotation: number;
  flipX: boolean;
  flipY: boolean;
}

const OUTPUT_SIZE = 1254;
const CLIP_RADIUS = 550;

const DEFAULT_TRANSFORM: PfpTransform = {
  offsetX: 0,
  offsetY: 0,
  zoom: 1,
  rotation: 0,
  flipX: false,
  flipY: false,
};

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function drawComposition(
  ctx: CanvasRenderingContext2D,
  pfpImg: HTMLImageElement | null,
  frameImg: HTMLImageElement | null,
  t: PfpTransform,
) {
  const half = OUTPUT_SIZE / 2;
  ctx.clearRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

  if (pfpImg && pfpImg.naturalWidth > 0 && pfpImg.naturalHeight > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, CLIP_RADIUS, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();

    const baseScale =
      (CLIP_RADIUS * 2) / Math.min(pfpImg.naturalWidth, pfpImg.naturalHeight);
    const drawW = pfpImg.naturalWidth * baseScale;
    const drawH = pfpImg.naturalHeight * baseScale;

    ctx.translate(half + t.offsetX, half + t.offsetY);
    ctx.rotate((t.rotation * Math.PI) / 180);
    ctx.scale((t.flipX ? -1 : 1) * t.zoom, (t.flipY ? -1 : 1) * t.zoom);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(pfpImg, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  }

  if (frameImg && frameImg.naturalWidth > 0) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(frameImg, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
  }
}

export function FrameCreationSection({ isDesktop }: FrameCreationSectionProps) {
  const { site, openSheet } = useVisualCms();

  // Authoritative frame list from Visual CMS (if all hidden/removed -> genuine empty state, ZERO resurrection!)
  const templates: FrameTemplate[] = site.frames
    .filter((f) => !f.hidden && Boolean(f.src))
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((f) => ({ id: f.id, name: f.name, src: f.src }));

  const [selectedId, setSelectedId] = useState<string>(templates[0]?.id ?? '');

  useEffect(() => {
    if (templates.length > 0 && !templates.some((t) => t.id === selectedId)) {
      setSelectedId(templates[0].id);
    }
  }, [templates, selectedId]);
  const [pfpUrl, setPfpUrl] = useState<string | null>(null);
  const [transform, setTransform] = useState<PfpTransform>(DEFAULT_TRANSFORM);
  const [isDragging, setIsDragging] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [tutorialOpen, setTutorialOpen] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pfpImgRef = useRef<HTMLImageElement | null>(null);
  const frameImgRef = useRef<HTMLImageElement | null>(null);
  const dragStartRef = useRef<{
    pointerId: number;
    clientX: number;
    clientY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const selectedTemplate =
    templates.find((t) => t.id === selectedId) ?? templates[0] ?? null;

  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawComposition(ctx, pfpImgRef.current, frameImgRef.current, transform);
  }, [transform]);

  // Load selected frame template image
  useEffect(() => {
    if (!selectedTemplate?.src) {
      frameImgRef.current = null;
      renderCanvas();
      return;
    }
    let active = true;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!active) return;
      frameImgRef.current = img;
      renderCanvas();
    };
    img.src = selectedTemplate.src;
    return () => {
      active = false;
    };
  }, [selectedTemplate?.src, renderCanvas]);

  // Load uploaded user PFP image
  useEffect(() => {
    if (!pfpUrl) {
      pfpImgRef.current = null;
      renderCanvas();
      return;
    }
    let active = true;
    const img = new Image();
    img.onload = () => {
      if (!active) return;
      pfpImgRef.current = img;
      renderCanvas();
    };
    img.onerror = () => {
      if (!active) return;
      setError('Could not load that image. Try a PNG, JPG, or WEBP file.');
    };
    img.src = pfpUrl;
    return () => {
      active = false;
    };
  }, [pfpUrl, renderCanvas]);

  // Re-draw whenever transform changes
  useEffect(() => {
    renderCanvas();
  }, [renderCanvas]);

  // Revoke object URL on change/unmount
  useEffect(() => {
    return () => {
      if (pfpUrl && pfpUrl.startsWith('blob:')) {
        URL.revokeObjectURL(pfpUrl);
      }
    };
  }, [pfpUrl]);

  const loadImageFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file (PNG, JPG, or WEBP).');
      return;
    }
    setError(null);
    setExportNotice(null);
    const objectUrl = URL.createObjectURL(file);
    setPfpUrl(objectUrl);
    setTransform(DEFAULT_TRANSFORM);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    loadImageFile(e.target.files?.[0]);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    loadImageFile(e.dataTransfer.files?.[0]);
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!pfpUrl) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = {
      pointerId: e.pointerId,
      clientX: e.clientX,
      clientY: e.clientY,
      originX: transform.offsetX,
      originY: transform.offsetY,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const start = dragStartRef.current;
    const canvas = canvasRef.current;
    if (!start || !canvas || start.pointerId !== e.pointerId) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = OUTPUT_SIZE / rect.width;
    const dx = (e.clientX - start.clientX) * ratio;
    const dy = (e.clientY - start.clientY) * ratio;
    setTransform((prev) => ({
      ...prev,
      offsetX: clamp(start.originX + dx, -600, 600),
      offsetY: clamp(start.originY + dy, -600, 600),
    }));
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (dragStartRef.current?.pointerId === e.pointerId) {
      dragStartRef.current = null;
      setIsDragging(false);
    }
  };

  const handleWheel = (e: WheelEvent<HTMLCanvasElement>) => {
    if (!pfpUrl) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    setTransform((prev) => ({
      ...prev,
      zoom: clamp(Number((prev.zoom + delta).toFixed(2)), 0.4, 3.5),
    }));
  };

  const handleDownloadPng = () => {
    if (!pfpUrl || !pfpImgRef.current) {
      setError('Upload your profile picture first to export a PNG.');
      return;
    }

    const outCanvas = document.createElement('canvas');
    outCanvas.width = OUTPUT_SIZE;
    outCanvas.height = OUTPUT_SIZE;
    const ctx = outCanvas.getContext('2d');
    if (!ctx) return;

    drawComposition(ctx, pfpImgRef.current, frameImgRef.current, transform);

    const triggerDownload = (href: string) => {
      const a = document.createElement('a');
      a.href = href;
      a.download = `nova-blaze-${selectedTemplate.id}-1254.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setExportNotice('EXPORTED 1254×1254 TRANSPARENT PNG');
    };

    if (typeof outCanvas.toBlob === 'function') {
      outCanvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        triggerDownload(url);
        window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      }, 'image/png');
    } else {
      triggerDownload(outCanvas.toDataURL('image/png'));
    }
  };

  return (
    <section
      id="frame-creation"
      className={`${styles.section} ${isDesktop ? styles.desktop : ''}`}
      aria-label="Frame studio"
    >
      <SectionHeader
        title={site.arena.framesTitle || 'FRAME STUDIO'}
        isDesktop={isDesktop}
        rightSlot={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <EditablePencil
              label="Frame Studio"
              onClick={() => openSheet({ kind: 'frame', pageKey: 'arena', label: 'Edit Frame Studio' })}
            />
            <TutorialButton onClick={() => setTutorialOpen(true)} />
          </div>
        }
      />

      {templates.length === 0 ? (
        <ChamferBox accent="both-bevel">
          <div style={{ padding: 26, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
            <strong style={{ fontFamily: 'var(--font-display)', fontSize: 15 }}>NO FRAMES AVAILABLE RIGHT NOW</strong>
            <p style={{ color: 'var(--muted)', fontSize: 13.5 }}>Check back soon for new official NOVA BLAZE avatar frames.</p>
          </div>
        </ChamferBox>
      ) : (
      <ChamferBox
        className={styles.card}
        innerClassName={styles.inner}
        accent={isDesktop ? 'both-bevel' : 'top-left'}
      >
        {/* Left: Interactive 1:1 transparent canvas stage */}
        <div className={styles.stageCol}>
          <div
            className={`${styles.stageWrap} ${isDragOver ? styles.stageDragOver : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={handleDrop}
          >
            <canvas
              ref={canvasRef}
              width={OUTPUT_SIZE}
              height={OUTPUT_SIZE}
              className={`${styles.canvas} ${pfpUrl ? (isDragging ? styles.canvasGrabbing : styles.canvasGrab) : ''}`}
              aria-label="Frame studio live 1254 by 1254 preview"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onWheel={handleWheel}
            />

            {!pfpUrl && (
              <button
                type="button"
                className={styles.emptyOverlay}
                onClick={() => fileInputRef.current?.click()}
              >
                <span className={styles.uploadPlus}>+</span>
                <span className={styles.uploadPrompt}>UPLOAD YOUR PFP</span>
                <span className={styles.uploadHint}>TAP OR DROP IMAGE</span>
              </button>
            )}
          </div>

          <div className={styles.stageMeta}>
            <span>1254 × 1254 PX</span>
          </div>
        </div>

        {/* Right: Templates, photo controls & export */}
        <div className={styles.controlsCol}>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className={styles.hiddenInput}
            aria-label="Upload profile image"
            onChange={handleFileChange}
          />

          <div className={styles.uploadBar}>
            <ChamferButton
              variant="outline"
              className={styles.uploadBtn}
              onClick={() => fileInputRef.current?.click()}
            >
              {pfpUrl ? 'CHANGE PHOTO' : 'UPLOAD PHOTO'}
            </ChamferButton>
            {pfpUrl && (
              <ChamferButton
                variant="chip"
                className={styles.clearBtn}
                onClick={() => {
                  setPfpUrl(null);
                  setTransform(DEFAULT_TRANSFORM);
                  setExportNotice(null);
                  setError(null);
                }}
              >
                REMOVE
              </ChamferButton>
            )}
          </div>

          <span id="frame-template-label" className={styles.groupLabel}>
            SELECT FRAME TEMPLATE
          </span>
          <div
            className={styles.templateGrid}
            role="radiogroup"
            aria-labelledby="frame-template-label"
          >
            {templates.map((tpl) => {
              const active = tpl.id === selectedId;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  aria-label={tpl.name}
                  className={`${styles.templateCard} ${active ? styles.templateActive : ''}`}
                  onClick={() => {
                    setSelectedId(tpl.id);
                    setExportNotice(null);
                  }}
                >
                  <img
                    src={tpl.src}
                    alt=""
                    className={styles.templateThumb}
                    loading="lazy"
                    decoding="async"
                  />
                  <span className={styles.templateName}>{tpl.name}</span>
                </button>
              );
            })}
          </div>

          <span className={styles.groupLabel}>ADJUST PHOTO</span>

          <div className={styles.adjustGrid}>
            <div className={styles.sliderRow}>
              <div className={styles.sliderHeader}>
                <label htmlFor="fs-zoom" className={styles.sliderLabel}>
                  ZOOM
                </label>
                <span className={styles.sliderVal}>
                  {Math.round(transform.zoom * 100)}%
                </span>
              </div>
              <div className={styles.sliderControls}>
                <button
                  type="button"
                  className={styles.stepBtn}
                  aria-label="Zoom out"
                  disabled={!pfpUrl}
                  onClick={() =>
                    setTransform((p) => ({
                      ...p,
                      zoom: clamp(Number((p.zoom - 0.1).toFixed(2)), 0.4, 3.5),
                    }))
                  }
                >
                  −
                </button>
                <input
                  id="fs-zoom"
                  type="range"
                  min={0.4}
                  max={3.5}
                  step={0.02}
                  value={transform.zoom}
                  disabled={!pfpUrl}
                  onChange={(e) =>
                    setTransform((p) => ({ ...p, zoom: Number(e.target.value) }))
                  }
                  className={styles.rangeInput}
                />
                <button
                  type="button"
                  className={styles.stepBtn}
                  aria-label="Zoom in"
                  disabled={!pfpUrl}
                  onClick={() =>
                    setTransform((p) => ({
                      ...p,
                      zoom: clamp(Number((p.zoom + 0.1).toFixed(2)), 0.4, 3.5),
                    }))
                  }
                >
                  +
                </button>
              </div>
            </div>

            <div className={styles.sliderRow}>
              <div className={styles.sliderHeader}>
                <label htmlFor="fs-rotate" className={styles.sliderLabel}>
                  ROTATE
                </label>
                <span className={styles.sliderVal}>{transform.rotation}°</span>
              </div>
              <div className={styles.sliderControls}>
                <button
                  type="button"
                  className={styles.stepBtn}
                  aria-label="Rotate left 90 degrees"
                  disabled={!pfpUrl}
                  onClick={() =>
                    setTransform((p) => ({
                      ...p,
                      rotation: ((p.rotation - 90 + 540) % 360) - 180,
                    }))
                  }
                >
                  ↺
                </button>
                <input
                  id="fs-rotate"
                  type="range"
                  min={-180}
                  max={180}
                  step={1}
                  value={transform.rotation}
                  disabled={!pfpUrl}
                  onChange={(e) =>
                    setTransform((p) => ({
                      ...p,
                      rotation: Number(e.target.value),
                    }))
                  }
                  className={styles.rangeInput}
                />
                <button
                  type="button"
                  className={styles.stepBtn}
                  aria-label="Rotate right 90 degrees"
                  disabled={!pfpUrl}
                  onClick={() =>
                    setTransform((p) => ({
                      ...p,
                      rotation: ((p.rotation + 90 + 540) % 360) - 180,
                    }))
                  }
                >
                  ↻
                </button>
              </div>
            </div>
          </div>

          <div className={styles.quickActions}>
            <button
              type="button"
              className={`${styles.actionChip} ${transform.flipX ? styles.actionChipActive : ''}`}
              disabled={!pfpUrl}
              onClick={() =>
                setTransform((p) => ({ ...p, flipX: !p.flipX }))
              }
            >
              FLIP H
            </button>
            <button
              type="button"
              className={`${styles.actionChip} ${transform.flipY ? styles.actionChipActive : ''}`}
              disabled={!pfpUrl}
              onClick={() =>
                setTransform((p) => ({ ...p, flipY: !p.flipY }))
              }
            >
              FLIP V
            </button>
            <button
              type="button"
              className={styles.actionChip}
              disabled={!pfpUrl}
              onClick={() => setTransform(DEFAULT_TRANSFORM)}
            >
              RESET
            </button>
          </div>

          {error && (
            <p className={styles.errorText} role="alert">
              {error}
            </p>
          )}
          {exportNotice && (
            <p className={styles.successText} role="status">
              {exportNotice}
            </p>
          )}

          <ChamferButton
            variant="primary"
            className={styles.downloadBtn}
            onClick={handleDownloadPng}
          >
            DOWNLOAD PNG (1254×1254)
          </ChamferButton>
        </div>
      </ChamferBox>
      )}

      <ZenoGuideModal
        topic="frame"
        open={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
      />
    </section>
  );
}
