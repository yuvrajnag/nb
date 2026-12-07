import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react';
import { getSupabaseClient } from '../../lib/supabase';
import { formatFileSize, uploadAdminWebPImage } from '../../utils/webpUpload';
import { CmsIcon } from './CmsIcons';
import styles from './VisualEditor.module.css';

interface MediaItem {
  id: string;
  title: string;
  category: string;
  public_url: string;
  alt_text: string;
  size_bytes: number;
  is_favorite?: boolean;
}

export interface VisualImageEditorProps {
  label: string;
  recommendedText?: string;
  value: string;
  previousValue?: string;
  altText?: string;
  focalX?: number;
  focalY?: number;
  fit?: 'cover' | 'contain';
  aspect?: 'banner' | 'card' | 'square';
  adminUserId: string;
  category: 'banners' | 'events' | 'frames' | 'sponsors' | 'general';
  maxDimension?: number;
  allowReplaceEverywhere?: boolean;
  onChange: (nextUrl: string, options?: { replaceEverywhere?: boolean; oldUrl?: string }) => void;
  onMetaChange?: (meta: { altText?: string; focalX?: number; focalY?: number; fit?: 'cover' | 'contain' }) => void;
}

async function renderCroppedWebPFile(
  file: File,
  opts: { zoom: number; panX: number; panY: number; rotateDeg: number; aspectRatio: number; maxDim: number },
): Promise<File> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Unable to read image.'));
      el.src = objectUrl;
    });

    const isSwapped = Math.abs(opts.rotateDeg) % 180 === 90;
    const srcW = isSwapped ? img.naturalHeight : img.naturalWidth;
    const srcH = isSwapped ? img.naturalWidth : img.naturalHeight;

    const outW = opts.aspectRatio >= 1 ? Math.min(opts.maxDim, Math.max(800, srcW)) : Math.round(Math.min(opts.maxDim, Math.max(800, srcH)) * opts.aspectRatio);
    const outH = Math.max(1, Math.round(outW / opts.aspectRatio));

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, outW, outH);

    const coverScale = Math.max(outW / srcW, outH / srcH) * opts.zoom;
    const offsetPxX = ((opts.panX - 50) / 100) * outW * 0.8;
    const offsetPxY = ((opts.panY - 50) / 100) * outH * 0.8;

    ctx.save();
    ctx.translate(outW / 2 - offsetPxX, outH / 2 - offsetPxY);
    ctx.rotate((opts.rotateDeg * Math.PI) / 180);
    ctx.scale(coverScale, coverScale);
    ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
    ctx.restore();

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.88));
    if (!blob) return file;
    const base = file.name.replace(/\.[^.]+$/, '') || 'image';
    return new File([blob], `${base}.webp`, { type: 'image/webp' });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function VisualImageEditor({
  label,
  recommendedText = 'Any PNG, JPG, or WebP from your phone or computer — auto-converted to WebP.',
  value,
  previousValue,
  altText = '',
  focalX = 50,
  focalY = 50,
  fit = 'cover',
  aspect = 'banner',
  adminUserId,
  category,
  maxDimension = 1920,
  allowReplaceEverywhere = true,
  onChange,
  onMetaChange,
}: VisualImageEditorProps) {
  const inputId = useId();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [replaceEverywhere, setReplaceEverywhere] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  // Interactive cropper state for newly selected local file
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingPreviewUrl, setPendingPreviewUrl] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [panX, setPanX] = useState(50);
  const [panY, setPanY] = useState(50);
  const [rotateDeg, setRotateDeg] = useState(0);

  // Media Library drawer state
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libSearch, setLibSearch] = useState('');
  const [libCat, setLibCat] = useState<string>('all');
  const [libItems, setLibItems] = useState<MediaItem[]>([]);
  const [loadingLib, setLoadingLib] = useState(false);

  const previewHeight = aspect === 'square' ? 190 : aspect === 'card' ? 160 : 138;
  const aspectRatio = aspect === 'square' ? 1 : aspect === 'card' ? 16 / 9 : 16 / 6;

  useEffect(() => {
    return () => {
      if (pendingPreviewUrl) URL.revokeObjectURL(pendingPreviewUrl);
    };
  }, [pendingPreviewUrl]);

  useEffect(() => {
    if (!libraryOpen) return;
    let active = true;
    const loadLib = async () => {
      const supabase = getSupabaseClient();
      if (!supabase) return;
      setLoadingLib(true);
      const { data } = await supabase
        .from('media_assets')
        .select('id, title, category, public_url, alt_text, size_bytes, is_favorite')
        .eq('is_archived', false)
        .order('is_favorite', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(60);
      if (active) {
        setLibItems((data as MediaItem[]) ?? []);
        setLoadingLib(false);
      }
    };
    void loadLib();
    return () => {
      active = false;
    };
  }, [libraryOpen]);

  const handleFilePick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrMsg(null);
    setStatusMsg(null);
    if (pendingPreviewUrl) URL.revokeObjectURL(pendingPreviewUrl);
    setPendingFile(file);
    setPendingPreviewUrl(URL.createObjectURL(file));
    setZoom(1);
    setPanX(50);
    setPanY(50);
    setRotateDeg(0);
    setLibraryOpen(false);
    if (fileRef.current) fileRef.current.value = '';
  };

  const commitPendingUpload = async (skipCrop: boolean) => {
    if (!pendingFile) return;
    setUploading(true);
    setErrMsg(null);
    try {
      const fileToUpload =
        skipCrop && zoom === 1 && rotateDeg === 0 && panX === 50 && panY === 50
          ? pendingFile
          : await renderCroppedWebPFile(pendingFile, {
              zoom,
              panX,
              panY,
              rotateDeg,
              aspectRatio,
              maxDim: maxDimension,
            });

      const uploaded = await uploadAdminWebPImage(fileToUpload, {
        adminUserId,
        category,
        title: altText || pendingFile.name.replace(/\.[^.]+$/, ''),
        altText: altText || pendingFile.name.replace(/\.[^.]+$/, ''),
        maxDimension,
      });

      const oldUrl = value;
      onChange(uploaded.publicUrl, { replaceEverywhere, oldUrl });
      const savings =
        uploaded.savingsPct > 0
          ? ` (${formatFileSize(uploaded.originalBytes)} → ${formatFileSize(uploaded.webpBytes)}, -${uploaded.savingsPct}%)`
          : ` (${formatFileSize(uploaded.webpBytes)})`;
      setStatusMsg(`Converted to WebP & saved${savings}`);
      setPendingFile(null);
      if (pendingPreviewUrl) {
        URL.revokeObjectURL(pendingPreviewUrl);
        setPendingPreviewUrl(null);
      }
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Could not upload this image.');
    } finally {
      setUploading(false);
    }
  };

  const toggleFavorite = async (item: MediaItem) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const nextFav = !item.is_favorite;
    await supabase.from('media_assets').update({ is_favorite: nextFav }).eq('id', item.id);
    setLibItems((prev) => prev.map((it) => (it.id === item.id ? { ...it, is_favorite: nextFav } : it)));
  };

  const filteredLib = libItems.filter((item) => {
    if (libCat === 'favorites' && !item.is_favorite) return false;
    if (libCat !== 'all' && libCat !== 'favorites' && item.category !== libCat) return false;
    const q = libSearch.trim().toLowerCase();
    if (!q) return true;
    return `${item.title} ${item.alt_text} ${item.category}`.toLowerCase().includes(q);
  });

  return (
    <div className={styles.cardBox}>
      <div className={styles.listRow} style={{ padding: 0, border: 'none', background: 'transparent' }}>
        <span className={styles.fieldLabel}>{label}</span>
        <span className={styles.hiddenPill} style={{ background: 'rgba(34,197,94,0.18)', borderColor: '#4ade80', color: '#86efac' }}>
          AUTO-WEBP
        </span>
      </div>
      <p className={styles.fieldHelp}>{recommendedText}</p>

      <input
        ref={fileRef}
        id={inputId}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
        onChange={handleFilePick}
        style={{ display: 'none' }}
      />

      {/* Interactive Crop / Zoom / Rotate Panel when a new photo was picked */}
      {pendingFile && pendingPreviewUrl ? (
        <div className={styles.cardBox} style={{ borderColor: 'var(--gold)' }}>
          <span className={styles.fieldLabel}>ADJUST &amp; CROP PHOTO</span>
          <div className={styles.cropPreviewStage} style={{ height: previewHeight }}>
            <img
              src={pendingPreviewUrl}
              alt="Crop preview"
              className={styles.cropPreviewImg}
              style={{
                objectFit: fit,
                objectPosition: `${panX}% ${panY}%`,
                transform: `scale(${zoom}) rotate(${rotateDeg}deg)`,
              }}
            />
          </div>

          <div className={styles.field}>
            <span className={styles.fieldHelp}>Zoom ({zoom.toFixed(1)}×)</span>
            <div className={styles.sliderRow}>
              <input
                type="range"
                min={1}
                max={3}
                step={0.1}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
              />
            </div>
          </div>

          <div className={styles.row2}>
            <div className={styles.field}>
              <span className={styles.fieldHelp}>Horizontal Focus ({panX}%)</span>
              <input type="range" min={0} max={100} value={panX} onChange={(e) => setPanX(Number(e.target.value))} />
            </div>
            <div className={styles.field}>
              <span className={styles.fieldHelp}>Vertical Focus ({panY}%)</span>
              <input type="range" min={0} max={100} value={panY} onChange={(e) => setPanY(Number(e.target.value))} />
            </div>
          </div>

          <div className={styles.btnRow}>
            <button
              type="button"
              className={`${styles.btn} ${styles.btnSecondary}`}
              onClick={() => setRotateDeg((d) => (d + 90) % 360)}
            >
              <CmsIcon name="rotate" size={14} />
              <span>Rotate 90°</span>
            </button>
            <button
              type="button"
              className={`${styles.btn} ${styles.btnPrimary} ${styles.btnGrow}`}
              disabled={uploading}
              onClick={() => void commitPendingUpload(false)}
            >
              {uploading ? 'Converting to WebP...' : 'Use Cropped Image'}
            </button>
          </div>
          <div className={styles.btnRow}>
            <button
              type="button"
              className={`${styles.btn} ${styles.btnSecondary} ${styles.btnGrow}`}
              disabled={uploading}
              onClick={() => void commitPendingUpload(true)}
            >
              Upload Full Original (Auto-WebP)
            </button>
            <button
              type="button"
              className={`${styles.btn} ${styles.btnDanger}`}
              disabled={uploading}
              onClick={() => {
                setPendingFile(null);
                setPendingPreviewUrl(null);
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <>
          {value && (
            <div className={styles.cropPreviewStage} style={{ height: previewHeight }}>
              <img
                src={value}
                alt={altText || label}
                className={styles.cropPreviewImg}
                style={{ objectFit: fit, objectPosition: `${focalX}% ${focalY}%` }}
              />
            </div>
          )}

          <div className={styles.btnRow}>
            <button
              type="button"
              className={`${styles.btn} ${styles.btnPrimary} ${styles.btnGrow}`}
              onClick={() => fileRef.current?.click()}
            >
              {value ? 'Replace Image' : 'Upload Image'}
            </button>
            <button
              type="button"
              className={`${styles.btn} ${styles.btnSecondary}`}
              onClick={() => setLibraryOpen((o) => !o)}
            >
              {libraryOpen ? 'Close Library' : 'Media Library'}
            </button>
          </div>

          {(value || previousValue) && (
            <div className={styles.btnRow}>
              {previousValue && previousValue !== value && (
                <button
                  type="button"
                  className={`${styles.btn} ${styles.btnSecondary}`}
                  onClick={() => onChange(previousValue)}
                >
                  Restore Previous
                </button>
              )}
              {value && (
                <button
                  type="button"
                  className={`${styles.btn} ${styles.btnDanger}`}
                  onClick={() => {
                    onChange('');
                    setStatusMsg('Image removed');
                  }}
                >
                  Remove Image
                </button>
              )}
            </div>
          )}
        </>
      )}

      {allowReplaceEverywhere && value && (
        <label className={styles.toggleRow}>
          <span>Replace everywhere this image is used</span>
          <input
            type="checkbox"
            checked={replaceEverywhere}
            onChange={(e) => setReplaceEverywhere(e.target.checked)}
          />
        </label>
      )}

      {onMetaChange && value && (
        <details>
          <summary className={styles.advancedSummary}>▸ Image Fit, Focal Point &amp; Alt Text</summary>
          <div className={styles.cardBox} style={{ marginTop: 8 }}>
            <div className={styles.field}>
              <span className={styles.fieldLabel}>Image Fit</span>
              <div className={styles.btnRow}>
                <button
                  type="button"
                  className={`${styles.btn} ${fit === 'cover' ? styles.btnPrimary : styles.btnSecondary}`}
                  onClick={() => onMetaChange({ fit: 'cover' })}
                >
                  Fill (Cover)
                </button>
                <button
                  type="button"
                  className={`${styles.btn} ${fit === 'contain' ? styles.btnPrimary : styles.btnSecondary}`}
                  onClick={() => onMetaChange({ fit: 'contain' })}
                >
                  Fit Inside (Contain)
                </button>
              </div>
            </div>
            <div className={styles.row2}>
              <div className={styles.field}>
                <span className={styles.fieldHelp}>Focal X ({focalX}%)</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={focalX}
                  onChange={(e) => onMetaChange({ focalX: Number(e.target.value) })}
                />
              </div>
              <div className={styles.field}>
                <span className={styles.fieldHelp}>Focal Y ({focalY}%)</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={focalY}
                  onChange={(e) => onMetaChange({ focalY: Number(e.target.value) })}
                />
              </div>
            </div>
            <div className={styles.field}>
              <label className={styles.fieldLabel}>Alt Description (Accessibility)</label>
              <input
                className={styles.input}
                value={altText}
                placeholder="Briefly describe this image"
                onChange={(e) => onMetaChange({ altText: e.target.value })}
              />
            </div>
          </div>
        </details>
      )}

      {statusMsg && (
        <div className={styles.bannerOk} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <CmsIcon name="check" size={14} />
          <span>{statusMsg}</span>
        </div>
      )}
      {errMsg && <div className={styles.bannerErr}>{errMsg}</div>}

      {/* Centralized Visual Media Library Drawer */}
      {libraryOpen && (
        <div className={styles.cardBox} style={{ borderColor: 'var(--gold)' }}>
          <span className={styles.fieldLabel}>CHOOSE FROM MEDIA LIBRARY</span>
          <input
            type="search"
            className={styles.input}
            placeholder="Search uploaded images..."
            value={libSearch}
            onChange={(e) => setLibSearch(e.target.value)}
          />
          <div className={styles.btnRow}>
            {(['all', 'favorites', 'banners', 'events', 'frames', 'sponsors'] as const).map((c) => (
              <button
                key={c}
                type="button"
                className={`${styles.miniBtn} ${libCat === c ? styles.miniBtnPrimary : ''}`}
                onClick={() => setLibCat(c)}
              >
                {c === 'favorites' ? (
                <>
                  <CmsIcon name="star" size={12} fill="currentColor" />
                  <span>Saved</span>
                </>
              ) : (
                c.toUpperCase()
              )}
              </button>
            ))}
          </div>

          {loadingLib ? (
            <p className={styles.fieldHelp}>Loading your images...</p>
          ) : filteredLib.length === 0 ? (
            <p className={styles.fieldHelp}>No images found here yet. Tap Upload Image above to add one.</p>
          ) : (
            <div className={styles.mediaGrid}>
              {filteredLib.map((item) => (
                <div
                  key={item.id}
                  className={`${styles.mediaItem} ${value === item.public_url ? styles.mediaItemActive : ''}`}
                >
                  <button
                    type="button"
                    style={{ textAlign: 'left', width: '100%', cursor: 'pointer' }}
                    onClick={() => {
                      const oldUrl = value;
                      onChange(item.public_url, { replaceEverywhere, oldUrl });
                      setStatusMsg(`Selected "${item.title}"`);
                      setLibraryOpen(false);
                    }}
                  >
                    <img src={item.public_url} alt={item.alt_text || item.title} className={styles.mediaThumb} loading="lazy" />
                    <div className={styles.listRowTitle} style={{ fontSize: 11.5, marginTop: 4 }}>
                      {item.title}
                    </div>
                  </button>
                  <div className={styles.btnRow} style={{ justifyContent: 'space-between' }}>
                    <span className={styles.listRowSub} style={{ fontSize: 10 }}>
                      {formatFileSize(item.size_bytes)}
                    </span>
                    <button
                      type="button"
                      className={styles.miniBtn}
                      style={{ minHeight: 24, minWidth: 24, padding: '0 5px', fontSize: 11 }}
                      title="Favorite"
                      onClick={() => void toggleFavorite(item)}
                    >
                      <CmsIcon name="star" size={12} fill={item.is_favorite ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
