import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../../../context/AuthContext';
import { getSupabaseClient } from '../../../lib/supabase';
import { validateCustomSlug } from '../../../utils/platoValidation';
import { layoutBracket } from '../engine/layout';
import {
  exportTournamentJson,
  importTournamentJson,
} from '../engine/serialize';
import type { TournamentState } from '../engine/types';
import { soundEngine } from '../../../utils/soundEngine';
import {
  IconClose,
  IconDownload,
  IconImage,
  IconLink,
  IconPrinter,
  IconUpload,
} from './BracketIcons';
import { safeCopyText } from './CopyMenu';
import styles from './ShareMenu.module.css';

interface ShareMenuProps {
  state: TournamentState;
  onImportBracket: (imported: TournamentState) => void;
  onClose: () => void;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildPrintableBracketSvg(state: TournamentState): {
  svg: string;
  width: number;
  height: number;
} {
  const layout = layoutBracket(state, state.settings.density);
  const byId = new Map(state.participants.map((p) => [p.id, p]));
  const matchById = new Map(state.matches.map((m) => [m.id, m]));
  const headerH = 54;
  const w = layout.width;
  const h = layout.height + headerH;

  const lines: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`,
    `<rect width="${w}" height="${h}" fill="#010615"/>`,
    `<text x="36" y="34" fill="#3474F7" font-family="Orbitron, sans-serif" font-size="20" font-weight="800">${escapeXml(state.name)}</text>`,
    `<text x="${w - 36}" y="34" text-anchor="end" fill="#9BA9D8" font-family="Rajdhani, sans-serif" font-size="14">NOVA BLAZE ARENA · ${state.participants.length} PLAYERS</text>`,
    `<g transform="translate(0, ${headerH})">`,
  ];

  // Connectors
  for (const c of layout.connectors) {
    lines.push(
      `<path d="${c.path}" fill="none" stroke="${c.active ? '#3474F7' : '#2144D2'}" stroke-width="${c.active ? 2.4 : 1.75}"/>`,
    );
  }
  if (layout.championNode?.connectorPath) {
    lines.push(
      `<path d="${layout.championNode.connectorPath}" fill="none" stroke="${layout.championNode.championId ? '#F2C94C' : '#2144D2'}" stroke-width="2.2"/>`,
    );
  }

  // Round headers
  for (const rh of layout.roundHeaders) {
    lines.push(
      `<rect x="${rh.x}" y="${rh.y}" width="${rh.w}" height="26" fill="#060C37" stroke="#1B2866"/>`,
      `<text x="${rh.x + 8}" y="${rh.y + 17}" fill="#F4F6FF" font-family="Orbitron, sans-serif" font-size="10" font-weight="700">${escapeXml(rh.label)}</text>`,
    );
  }

  // Match cards
  for (const r of layout.rects) {
    const m = matchById.get(r.matchId);
    if (!m) continue;
    const p1 = m.p1 ? byId.get(m.p1)?.name ?? 'TBD' : 'TBD';
    const p2 = m.p2 ? byId.get(m.p2)?.name ?? 'TBD' : 'TBD';
    if (m.status === 'bye') {
      const adv = m.p1 ? p1 : p2;
      lines.push(
        `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="#050B2F" stroke="#1B2866" stroke-dasharray="4 3"/>`,
        `<text x="${r.x + 10}" y="${r.y + r.h / 2 + 4}" fill="#9BA9D8" font-family="Rajdhani, sans-serif" font-size="13">${escapeXml(adv)} (BYE)</text>`,
      );
      continue;
    }

    lines.push(
      `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="#060C37" stroke="${m.status === 'done' ? '#2144D2' : '#1B2866'}"/>`,
      `<line x1="${r.x}" y1="${r.y + r.h / 2}" x2="${r.x + r.w}" y2="${r.y + r.h / 2}" stroke="#151B6D"/>`,
      `<text x="${r.x + 10}" y="${r.y + r.h * 0.34}" fill="${m.winnerId === m.p1 ? '#3474F7' : '#F4F6FF'}" font-family="Rajdhani, sans-serif" font-size="13" font-weight="700">${escapeXml(p1)}</text>`,
      `<text x="${r.x + r.w - 10}" y="${r.y + r.h * 0.34}" text-anchor="end" fill="#3474F7" font-family="Orbitron, sans-serif" font-size="12">${m.status === 'done' ? m.score1 : ''}</text>`,
      `<text x="${r.x + 10}" y="${r.y + r.h * 0.78}" fill="${m.winnerId === m.p2 ? '#3474F7' : '#F4F6FF'}" font-family="Rajdhani, sans-serif" font-size="13" font-weight="700">${escapeXml(p2)}</text>`,
      `<text x="${r.x + r.w - 10}" y="${r.y + r.h * 0.78}" text-anchor="end" fill="#3474F7" font-family="Orbitron, sans-serif" font-size="12">${m.status === 'done' ? m.score2 : ''}</text>`,
    );
  }

  // Champion node
  if (layout.championNode) {
    const cn = layout.championNode;
    const cName = cn.championId ? byId.get(cn.championId)?.name ?? 'TBD' : 'TBD';
    lines.push(
      `<rect x="${cn.x}" y="${cn.y}" width="${cn.w}" height="${cn.h}" fill="#09124D" stroke="#F2C94C" stroke-width="2"/>`,
      `<text x="${cn.x + 12}" y="${cn.y + 24}" fill="#F2C94C" font-family="Orbitron, sans-serif" font-size="10" font-weight="800">CHAMPION</text>`,
      `<text x="${cn.x + 12}" y="${cn.y + 50}" fill="#F4F6FF" font-family="Orbitron, sans-serif" font-size="15" font-weight="800">${escapeXml(cName)}</text>`,
    );
  }

  lines.push('</g></svg>');
  return { svg: lines.join(''), width: w, height: h };
}

export function ShareMenu({ state, onImportBracket, onClose }: ShareMenuProps) {
  const { user, requireMemberAccess } = useAuth();
  const defaultSlug = state.name
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  const [slugInput, setSlugInput] = useState(defaultSlug);
  const [publishing, setPublishing] = useState(false);
  const [publishedUrl, setPublishedUrl] = useState<string | null>(null);
  const [slugError, setSlugError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [exportingPng, setExportingPng] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handlePublishShortLink = async (e: FormEvent) => {
    e.preventDefault();
    setSlugError(null);
    setStatusMsg(null);

    if (!requireMemberAccess(() => {})) {
      onClose();
      return;
    }

    const check = validateCustomSlug(slugInput);
    if (!check.valid || !check.slug) {
      soundEngine.playError();
      setSlugError(check.reason ?? 'Choose a valid name (4–62 letters, numbers, or hyphens).');
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase || !user?.id) {
      setSlugError('Backend connection is required to publish short custom links.');
      return;
    }

    setPublishing(true);
    try {
      // Check if slug is already taken before creating a bracket record
      const { data: existingSlug } = await supabase
        .from('shared_resources')
        .select('slug, creator_id, resource_id, resource_type')
        .eq('slug', check.slug)
        .maybeSingle();

      if (existingSlug && existingSlug.creator_id !== user.id) {
        soundEngine.playError();
        setSlugError(`"/${check.slug}" is already taken. Try another name.`);
        return;
      }

      let bracketId: string;
      if (existingSlug && existingSlug.creator_id === user.id && existingSlug.resource_type === 'bracket') {
        bracketId = existingSlug.resource_id;
        const { error: updErr } = await supabase
          .from('brackets')
          .update({
            name: state.name,
            format: state.settings.format,
            state_json: state,
            updated_at: new Date().toISOString(),
          })
          .eq('id', bracketId);
        if (updErr) throw updErr;
      } else {
        const { data: inserted, error: insErr } = await supabase
          .from('brackets')
          .insert({
            creator_id: user.id,
            name: state.name,
            format: state.settings.format,
            visibility: 'public',
            state_json: state,
          })
          .select('id')
          .single();
        if (insErr || !inserted?.id) throw insErr ?? new Error('Unable to save bracket.');
        bracketId = String(inserted.id);

        const { error: slugErr } = await supabase.rpc('reserve_shared_slug', {
          p_slug: check.slug,
          p_resource_type: 'bracket',
          p_resource_id: bracketId,
          p_visibility: 'public',
        });
        if (slugErr) {
          const msg = slugErr.message.toLowerCase();
          if (msg.includes('duplicate') || msg.includes('unique') || msg.includes('23505')) {
            soundEngine.playError();
            setSlugError(`"/${check.slug}" is already taken. Try another name.`);
            return;
          }
          throw slugErr;
        }
      }

      const shortUrl = `${window.location.origin}/${check.slug}`;
      setPublishedUrl(shortUrl);
      await safeCopyText(shortUrl);
      soundEngine.playTicket();
      setStatusMsg(`Live short link copied: ${shortUrl}`);
    } catch (err) {
      soundEngine.playError();
      const raw = err instanceof Error ? err.message : 'Unable to publish custom link.';
      if (/duplicate|unique|already/i.test(raw)) {
        setSlugError(`"/${check.slug}" is already taken. Try another name.`);
      } else {
        setSlugError(raw);
      }
    } finally {
      setPublishing(false);
    }
  };

  const handleExportJson = () => {
    const json = exportTournamentJson(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${state.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'bracket'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    soundEngine.playSuccess();
    setStatusMsg('Bracket JSON downloaded.');
  };

  const handleImportJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = importTournamentJson(text);
    if (!parsed) {
      soundEngine.playError();
      setStatusMsg('Invalid bracket JSON file.');
      return;
    }
    onImportBracket(parsed);
    setStatusMsg(`Imported "${parsed.name}"!`);
    e.target.value = '';
  };

  const handleDownloadPng = async () => {
    setExportingPng(true);
    try {
      const { svg, width, height } = buildPrintableBracketSvg(state);
      const scale = width > 2400 ? 1 : 2;
      const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Image render failed'));
        img.src = url;
      });
      const canvas = document.createElement('canvas');
      canvas.width = Math.min(8192, width * scale);
      canvas.height = Math.min(8192, height * scale);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.scale(canvas.width / width, canvas.height / height);
        ctx.drawImage(img, 0, 0);
        const pngUrl = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = pngUrl;
        a.download = `${state.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'bracket'}.png`;
        a.click();
        soundEngine.playSuccess();
        setStatusMsg('High-res PNG downloaded!');
      }
      URL.revokeObjectURL(url);
    } catch {
      setStatusMsg('PNG export failed in this browser. Try Print or Export JSON.');
    } finally {
      setExportingPng(false);
    }
  };

  const handlePrint = () => {
    onClose();
    window.setTimeout(() => window.print(), 100);
  };

  const content = (
    <div className={styles.backdrop} role="presentation" onClick={onClose}>
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-label="Share and export bracket"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.header}>
          <div>
            <span className={styles.eyebrow}>SHARE &amp; EXPORT</span>
            <h3 className={styles.title}>Send or Save Bracket</h3>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            aria-label="Close share menu"
            onClick={onClose}
          >
            <IconClose size={14} />
          </button>
        </div>

        <form className={styles.slugForm} onSubmit={(e) => void handlePublishShortLink(e)}>
          <label htmlFor="nb-bracket-slug" className={styles.slugLabel}>
            <IconLink size={13} /> CREATE SHORT LIVE LINK
          </label>
          <div className={styles.slugRow}>
            <span className={styles.slugPrefix}>/</span>
            <input
              id="nb-bracket-slug"
              type="text"
              className={styles.slugInput}
              value={slugInput}
              disabled={publishing}
              onChange={(e) => {
                setSlugInput(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'));
                setSlugError(null);
              }}
              placeholder="my-tournament"
            />
            <button type="submit" className={styles.slugBtn} disabled={publishing}>
              {publishing ? 'SAVING...' : 'SHARE'}
            </button>
          </div>
          {slugError && (
            <p className={styles.slugError} role="alert">
              {slugError}
            </p>
          )}
          {publishedUrl && (
            <div className={styles.publishedBox}>
              <span>{publishedUrl}</span>
              <button
                type="button"
                className={styles.copyShortBtn}
                onClick={() => {
                  void safeCopyText(publishedUrl);
                  setStatusMsg('Short link copied!');
                }}
              >
                COPY
              </button>
            </div>
          )}
        </form>

        <div className={styles.actionGrid}>
          <button
            type="button"
            className={styles.actionCard}
            disabled={exportingPng}
            onClick={() => void handleDownloadPng()}
          >
            <strong className={styles.actionHeading}>
              <IconImage size={14} />{' '}
              {exportingPng ? 'Rendering PNG...' : 'Download PNG (2x)'}
            </strong>
            <span>Crisp dark-mode image ready for Discord or Instagram.</span>
          </button>

          <button type="button" className={styles.actionCard} onClick={handleExportJson}>
            <strong className={styles.actionHeading}>
              <IconDownload size={14} /> Export JSON Backup
            </strong>
            <span>Save full tournament state to restore later.</span>
          </button>

          <button
            type="button"
            className={styles.actionCard}
            onClick={() => fileRef.current?.click()}
          >
            <strong className={styles.actionHeading}>
              <IconUpload size={14} /> Import JSON
            </strong>
            <span>Load a saved tournament file from your device.</span>
          </button>

          <button type="button" className={styles.actionCard} onClick={handlePrint}>
            <strong className={styles.actionHeading}>
              <IconPrinter size={14} /> Print Clean Sheet
            </strong>
            <span>Ink-friendly black-on-white print layout.</span>
          </button>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          className="sr-only"
          onChange={(e) => void handleImportJson(e)}
        />

        {statusMsg && (
          <div className={styles.statusMsg} role="status">
            {statusMsg}
          </div>
        )}
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
}
