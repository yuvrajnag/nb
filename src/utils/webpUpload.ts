import { getSupabaseClient } from '../lib/supabase';
import { logAdminAudit } from '../features/admin/adminTypes';

export interface WebPConversionResult {
  blob: Blob;
  mimeType: string;
  fileName: string;
  width: number;
  height: number;
  originalBytes: number;
  webpBytes: number;
  savingsPct: number;
  convertedToWebP: boolean;
}

export interface WebPUploadOptions {
  adminUserId: string;
  category: 'banners' | 'events' | 'frames' | 'sponsors' | 'general';
  title?: string;
  altText?: string;
  maxDimension?: number;
  quality?: number;
}

export interface WebPUploadResult extends WebPConversionResult {
  publicUrl: string;
  storagePath: string;
}

const ACCEPTED_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
  'image/bmp',
  'image/avif',
]);

const MAX_INPUT_BYTES = 15 * 1024 * 1024; // 15 MB raw input before WebP compression

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function stripExtension(name: string): string {
  return name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9-_]+/g, '-').replace(/^-+|-+$/g, '') || 'image';
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not decode this image file. Please pick a valid PNG, JPG, or WebP image.'));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), mimeType, quality);
    } catch {
      resolve(null);
    }
  });
}

/**
 * Converts any standard browser image (PNG, JPG, GIF, BMP, AVIF, WEBP) to an
 * optimized `.webp` Blob client-side, preserving alpha transparency and capping
 * max resolution for fast site loading.
 */
export async function convertImageToWebP(
  file: File,
  options?: { maxDimension?: number; quality?: number },
): Promise<WebPConversionResult> {
  if (!file) {
    throw new Error('No image file selected.');
  }
  if (file.type && !ACCEPTED_TYPES.has(file.type.toLowerCase())) {
    throw new Error('Please upload an image file (PNG, JPG, WEBP, GIF, or AVIF).');
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error(`Image is too large (${formatFileSize(file.size)}). Maximum upload size is 15 MB.`);
  }

  const maxDimension = options?.maxDimension ?? 1920;
  const quality = options?.quality ?? 0.86;
  const baseName = stripExtension(file.name);

  const img = await loadImageElement(file);
  const srcW = img.naturalWidth || img.width || 1;
  const srcH = img.naturalHeight || img.height || 1;

  let targetW = srcW;
  let targetH = srcH;
  if (srcW > maxDimension || srcH > maxDimension) {
    const scale = maxDimension / Math.max(srcW, srcH);
    targetW = Math.max(1, Math.round(srcW * scale));
    targetH = Math.max(1, Math.round(srcH * scale));
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Your browser could not initialize image conversion.');
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.clearRect(0, 0, targetW, targetH);
  ctx.drawImage(img, 0, 0, targetW, targetH);

  const webpBlob = await canvasToBlob(canvas, 'image/webp', quality);
  const isActuallyWebP = Boolean(webpBlob && webpBlob.type === 'image/webp');
  const finalBlob = isActuallyWebP && webpBlob ? webpBlob : file;
  const finalMime = isActuallyWebP ? 'image/webp' : file.type || 'image/png';
  const ext = isActuallyWebP ? 'webp' : file.name.split('.').pop()?.toLowerCase() || 'png';

  const originalBytes = file.size;
  const webpBytes = finalBlob.size;
  const savingsPct =
    originalBytes > 0 ? Math.max(0, Math.round(((originalBytes - webpBytes) / originalBytes) * 100)) : 0;

  return {
    blob: finalBlob,
    mimeType: finalMime,
    fileName: `${baseName}.${ext}`,
    width: targetW,
    height: targetH,
    originalBytes,
    webpBytes,
    savingsPct,
    convertedToWebP: isActuallyWebP,
  };
}

/**
 * Converts an image to WebP, uploads it to Supabase Storage (`media` bucket),
 * registers it in `public.media_assets`, and returns its public CDN URL.
 */
export async function uploadAdminWebPImage(
  file: File,
  options: WebPUploadOptions,
): Promise<WebPUploadResult> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error('Supabase is not configured. Connect your Supabase project to upload images.');
  }

  const converted = await convertImageToWebP(file, {
    maxDimension: options.maxDimension,
    quality: options.quality,
  });

  if (converted.webpBytes > 10 * 1024 * 1024) {
    throw new Error('Converted WebP is still over 10 MB. Try a smaller image.');
  }

  const rand = Math.random().toString(36).slice(2, 8);
  const cleanName = stripExtension(converted.fileName).slice(0, 40);
  const ext = converted.convertedToWebP ? 'webp' : converted.fileName.split('.').pop() || 'png';
  const storagePath = `media/${options.category}/${Date.now()}-${cleanName}-${rand}.${ext}`;

  const uploadRes = await supabase.storage.from('media').upload(storagePath, converted.blob, {
    contentType: converted.mimeType,
    cacheControl: '31536000',
    upsert: false,
  });

  if (uploadRes.error) {
    throw new Error(uploadRes.error.message || 'Image upload failed. Please try again.');
  }

  const { data: pub } = supabase.storage.from('media').getPublicUrl(storagePath);
  const publicUrl = pub.publicUrl;

  const { data: inserted } = await supabase
    .from('media_assets')
    .insert({
      title: options.title?.trim() || stripExtension(file.name).replace(/-/g, ' '),
      category: options.category,
      storage_path: storagePath,
      public_url: publicUrl,
      alt_text: options.altText?.trim() || options.title?.trim() || stripExtension(file.name),
      mime_type: converted.mimeType,
      size_bytes: converted.webpBytes,
      uploaded_by: options.adminUserId,
    })
    .select('id')
    .maybeSingle();

  await logAdminAudit(
    options.adminUserId,
    'media_upload_webp',
    'media_assets',
    String(inserted?.id ?? storagePath),
    {
      category: options.category,
      width: converted.width,
      height: converted.height,
      originalBytes: converted.originalBytes,
      webpBytes: converted.webpBytes,
      savingsPct: converted.savingsPct,
    },
  );

  return {
    ...converted,
    publicUrl,
    storagePath,
  };
}
