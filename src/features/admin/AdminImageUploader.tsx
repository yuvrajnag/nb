import { useEffect, useId, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { getSupabaseClient } from '../../lib/supabase';
import { formatFileSize, uploadAdminWebPImage } from '../../utils/webpUpload';
import styles from '../../pages/AdminPage.module.css';

export interface AdminImageUploaderProps {
  label: string;
  hint?: string;
  value: string;
  onChange: (publicUrl: string) => void;
  adminUserId: string;
  category: 'banners' | 'events' | 'frames' | 'sponsors' | 'general';
  titleHint?: string;
  maxDimension?: number;
  disabled?: boolean;
  aspect?: 'banner' | 'square';
  required?: boolean;
}

interface LibraryItem {
  id: string;
  title: string;
  category: string;
  public_url: string;
  size_bytes: number;
}

export function AdminImageUploader({
  label,
  hint,
  value,
  onChange,
  adminUserId,
  category,
  titleHint,
  maxDimension = 1920,
  disabled = false,
  aspect = 'banner',
  required = false,
}: AdminImageUploaderProps) {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [showLibrary, setShowLibrary] = useState(false);
  const [libraryItems, setLibraryItems] = useState<LibraryItem[]>([]);
  const [loadingLib, setLoadingLib] = useState(false);

  useEffect(() => {
    if (!showLibrary) return;
    let active = true;
    const loadLibrary = async () => {
      const supabase = getSupabaseClient();
      if (!supabase) return;
      setLoadingLib(true);
      const { data } = await supabase
        .from('media_assets')
        .select('id, title, category, public_url, size_bytes')
        .eq('is_archived', false)
        .order('created_at', { ascending: false })
        .limit(36);
      if (active) {
        setLibraryItems((data as LibraryItem[]) ?? []);
        setLoadingLib(false);
      }
    };
    void loadLibrary();
    return () => {
      active = false;
    };
  }, [showLibrary]);

  const processFile = async (file: File | undefined) => {
    if (!file || disabled || uploading) return;
    setUploading(true);
    setErrorText(null);
    setStatusNote('Converting to WebP & uploading...');
    try {
      const res = await uploadAdminWebPImage(file, {
        adminUserId,
        category,
        title: titleHint || file.name.replace(/\.[^.]+$/, ''),
        maxDimension,
      });
      onChange(res.publicUrl);
      const savedPart =
        res.savingsPct > 0
          ? ` (${formatFileSize(res.originalBytes)} → ${formatFileSize(res.webpBytes)}, -${res.savingsPct}%)`
          : ` (${formatFileSize(res.webpBytes)})`;
      setStatusNote(
        res.convertedToWebP
          ? `Auto-converted to WebP ${res.width}×${res.height}${savedPart}`
          : `Uploaded ${res.width}×${res.height}${savedPart}`,
      );
      setShowLibrary(false);
    } catch (err) {
      setStatusNote(null);
      setErrorText(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    void processFile(e.target.files?.[0]);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    void processFile(e.dataTransfer.files?.[0]);
  };

  return (
    <div className={styles.uploaderWrap}>
      <div className={styles.uploaderHeader}>
        <label className={styles.label} htmlFor={inputId}>
          {label}
          {required ? ' *' : ''}
        </label>
        <span className={styles.webpPill}>AUTO-WEBP</span>
      </div>
      {hint && <p className={styles.fieldHint}>{hint}</p>}

      <input
        ref={fileInputRef}
        id={inputId}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
        disabled={disabled || uploading}
        onChange={handleFileChange}
        className={styles.hiddenFileInput}
      />

      {value ? (
        <div className={styles.uploaderPreviewCard}>
          <div
            className={`${styles.uploaderThumbWrap} ${
              aspect === 'square' ? styles.uploaderThumbSquare : styles.uploaderThumbBanner
            }`}
          >
            <img src={value} alt={label} className={styles.uploaderThumb} />
          </div>
          <div className={styles.uploaderPreviewMeta}>
            {statusNote ? (
              <span className={styles.uploaderSuccessText}>✓ {statusNote}</span>
            ) : (
              <span className={styles.fieldHint}>Image attached &amp; ready to publish</span>
            )}
            <div className={styles.btnRow}>
              <button
                type="button"
                className={styles.btnPrimary}
                disabled={disabled || uploading}
                onClick={() => fileInputRef.current?.click()}
              >
                {uploading ? 'CONVERTING...' : 'REPLACE IMAGE'}
              </button>
              <button
                type="button"
                className={styles.btnSecondary}
                disabled={disabled || uploading}
                onClick={() => setShowLibrary((v) => !v)}
              >
                {showLibrary ? 'CLOSE LIBRARY' : 'MEDIA LIBRARY'}
              </button>
              <button
                type="button"
                className={styles.btnDanger}
                disabled={disabled || uploading}
                onClick={() => {
                  onChange('');
                  setStatusNote(null);
                  setErrorText(null);
                }}
              >
                REMOVE
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          className={`${styles.dropzone} ${dragging ? styles.dropzoneActive : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled && !uploading) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
        >
          <div className={styles.dropzoneIcon} aria-hidden="true">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
          </div>
          <div className={styles.dropzoneText}>
            <strong>{uploading ? 'Converting to WebP & uploading...' : 'Upload Image (PNG, JPG, WEBP)'}</strong>
            <span>Tap to pick from phone/PC or drag &amp; drop — automatically compressed to WebP</span>
          </div>
          <div className={styles.btnRow} style={{ justifyContent: 'center' }}>
            <button
              type="button"
              className={styles.btnPrimary}
              disabled={disabled || uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              {uploading ? 'CONVERTING...' : 'CHOOSE IMAGE'}
            </button>
            <button
              type="button"
              className={styles.btnSecondary}
              disabled={disabled || uploading}
              onClick={() => setShowLibrary((v) => !v)}
            >
              {showLibrary ? 'HIDE LIBRARY' : 'PICK FROM LIBRARY'}
            </button>
          </div>
        </div>
      )}

      {errorText && <div className={styles.bannerErr}>{errorText}</div>}

      {showLibrary && (
        <div className={styles.libraryPickerBox}>
          <div className={styles.libraryPickerHead}>
            <span className={styles.label}>SAVED MEDIA LIBRARY ({libraryItems.length})</span>
            <button type="button" className={styles.btnGhost} onClick={() => setShowLibrary(false)}>
              ✕ CLOSE
            </button>
          </div>
          {loadingLib ? (
            <p className={styles.fieldHint}>Loading uploaded images...</p>
          ) : libraryItems.length === 0 ? (
            <p className={styles.fieldHint}>No uploaded images yet. Use “Choose Image” above to upload your first WebP asset.</p>
          ) : (
            <div className={styles.libraryPickerGrid}>
              {libraryItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`${styles.libraryPickerItem} ${
                    value === item.public_url ? styles.libraryPickerItemActive : ''
                  }`}
                  onClick={() => {
                    onChange(item.public_url);
                    setStatusNote(`Selected "${item.title}" from Media Library`);
                    setErrorText(null);
                    setShowLibrary(false);
                  }}
                >
                  <img src={item.public_url} alt={item.title} className={styles.libraryPickerThumb} loading="lazy" />
                  <span className={styles.libraryPickerName}>{item.title}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
