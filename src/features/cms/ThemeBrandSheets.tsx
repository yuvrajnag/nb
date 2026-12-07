import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useVisualCms } from '../../context/VisualCmsContext';
import {
  applyThemeToElement,
  BUILTIN_THEME_PRESETS,
  ORIGINAL_NOVA_BLAZE_TOKENS,
  replaceMediaUrlEverywhere,
  sanitizeHexColor,
  sanitizeSafeUrl,
  type SiteBranding,
  type SiteThemeTokens,
  type ThemePreset,
} from './siteModel';
import { VisualImageEditor } from './VisualImageEditor';
import { CmsIcon } from './CmsIcons';
import styles from './VisualEditor.module.css';

const COLOR_FIELDS: Array<{ key: keyof SiteThemeTokens; label: string; group: 'main' | 'ui' }> = [
  { key: 'primaryAccent', label: 'Primary Accent Color', group: 'main' },
  { key: 'secondaryAccent', label: 'Secondary Accent Color', group: 'main' },
  { key: 'highlightColor', label: 'Highlight & Glow Color', group: 'main' },
  { key: 'mainBg', label: 'Main Background', group: 'main' },
  { key: 'outerBg', label: 'Outer Page Background', group: 'main' },
  { key: 'cardBg', label: 'Card Background', group: 'main' },
  { key: 'secondarySurface', label: 'Secondary Panel Surface', group: 'ui' },
  { key: 'textColor', label: 'Main Text Color', group: 'ui' },
  { key: 'mutedText', label: 'Secondary Text Color', group: 'ui' },
  { key: 'borderColor', label: 'Card & Frame Borders', group: 'ui' },
  { key: 'headerBg', label: 'Header & Navigation Bar', group: 'ui' },
  { key: 'hudSurface', label: 'HUD & Sheet Panels', group: 'ui' },
  { key: 'buttonBg', label: 'Primary Button Fill', group: 'ui' },
  { key: 'buttonText', label: 'Primary Button Text', group: 'ui' },
];

export function ThemeEditorSheet({ onClose }: { onClose: () => void }) {
  const { draftSite, updateDraft, restoreOriginalDesign } = useVisualCms();
  const [tokens, setTokens] = useState<SiteThemeTokens>(() => structuredClone(draftSite.theme.tokens));
  const [activePresetId, setActivePresetId] = useState(draftSite.theme.activePresetId);
  const [customPresets, setCustomPresets] = useState<ThemePreset[]>(() =>
    structuredClone(draftSite.theme.customPresets),
  );
  const [newPresetName, setNewPresetName] = useState('');
  const [tab, setTab] = useState<'presets' | 'colors' | 'type'>('presets');

  // Instant live preview of the entire website as you tap presets or pick colors!
  useEffect(() => {
    applyThemeToElement(document.documentElement, tokens);
    return () => {
      applyThemeToElement(document.documentElement, draftSite.theme.tokens);
    };
  }, [tokens, draftSite.theme.tokens]);

  const allPresets = [...BUILTIN_THEME_PRESETS, ...customPresets];

  const applyPreset = (preset: ThemePreset) => {
    setActivePresetId(preset.id);
    setTokens(structuredClone(preset.tokens));
  };

  const setColor = (key: keyof SiteThemeTokens, val: string) => {
    setActivePresetId('custom');
    setTokens((prev) => ({ ...prev, [key]: val }));
  };

  const saveCustomPreset = () => {
    const clean = newPresetName.trim() || `Custom Theme ${customPresets.length + 1}`;
    const preset: ThemePreset = {
      id: `custom-${Date.now().toString(36)}`,
      name: clean,
      tokens: structuredClone(tokens),
    };
    setCustomPresets((prev) => [...prev, preset]);
    setActivePresetId(preset.id);
    setNewPresetName('');
  };

  const handleApply = () => {
    // Validate every color before saving into draft
    const validated: SiteThemeTokens = { ...tokens };
    for (const f of COLOR_FIELDS) {
      const k = f.key as keyof SiteThemeTokens;
      const fallback = ORIGINAL_NOVA_BLAZE_TOKENS[k] as string;
      (validated[k] as string) = sanitizeHexColor(String(tokens[k]), fallback);
    }
    updateDraft((d) => {
      d.theme = {
        activePresetId,
        tokens: validated,
        customPresets,
      };
      return d;
    }, 'Updated website colors & theme in draft');
    onClose();
  };

  return (
    <>
      <div className={styles.sheetBody}>
        <div className={styles.btnRow}>
          <button
            type="button"
            className={`${styles.btn} ${tab === 'presets' ? styles.btnPrimary : styles.btnSecondary} ${styles.btnGrow}`}
            onClick={() => setTab('presets')}
          >
            Presets
          </button>
          <button
            type="button"
            className={`${styles.btn} ${tab === 'colors' ? styles.btnPrimary : styles.btnSecondary} ${styles.btnGrow}`}
            onClick={() => setTab('colors')}
          >
            Colors
          </button>
          <button
            type="button"
            className={`${styles.btn} ${tab === 'type' ? styles.btnPrimary : styles.btnSecondary} ${styles.btnGrow}`}
            onClick={() => setTab('type')}
          >
            Fonts &amp; Style
          </button>
        </div>

        <div className={styles.bannerInfo}>
          Changes stay in your draft until you tap <strong>Publish</strong>. Visitors keep seeing the live theme until then.
        </div>

        {tab === 'presets' && (
          <>
            {allPresets.map((preset) => (
              <div
                key={preset.id}
                className={`${styles.presetCard} ${activePresetId === preset.id ? styles.presetCardActive : ''}`}
              >
                <button
                  type="button"
                  style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, textAlign: 'left' }}
                  onClick={() => applyPreset(preset)}
                >
                  <div className={styles.swatchDots}>
                    <span className={styles.swatchDot} style={{ background: preset.tokens.mainBg }} />
                    <span className={styles.swatchDot} style={{ background: preset.tokens.primaryAccent }} />
                    <span className={styles.swatchDot} style={{ background: preset.tokens.secondaryAccent }} />
                    <span className={styles.swatchDot} style={{ background: preset.tokens.highlightColor }} />
                  </div>
                  <div className={styles.listRowMain}>
                    <span className={styles.listRowTitle}>{preset.name}</span>
                    {preset.protected && <span className={styles.listRowSub}>Protected Original Baseline</span>}
                  </div>
                </button>
                {!preset.protected && (
                  <button
                    type="button"
                    className={`${styles.miniBtn} ${styles.miniBtnDanger}`}
                    aria-label="Delete custom preset"
                    onClick={() => setCustomPresets((p) => p.filter((x) => x.id !== preset.id))}
                  >
                    <CmsIcon name="trash" size={13} />
                  </button>
                )}
              </div>
            ))}

            <div className={styles.cardBox}>
              <span className={styles.fieldLabel}>Save Current Look as a Preset</span>
              <div className={styles.btnRow}>
                <input
                  className={styles.input}
                  style={{ flex: 1 }}
                  placeholder="e.g. Neon Summer"
                  value={newPresetName}
                  onChange={(e) => setNewPresetName(e.target.value)}
                />
                <button type="button" className={`${styles.btn} ${styles.btnSecondary}`} onClick={saveCustomPreset}>
                  Save Preset
                </button>
              </div>
            </div>
          </>
        )}

        {tab === 'colors' && (
          <>
            <span className={styles.fieldLabel}>MAIN COLORS</span>
            {COLOR_FIELDS.filter((f) => f.group === 'main').map((f) => (
              <div key={f.key} className={styles.field}>
                <label className={styles.fieldLabel}>{f.label}</label>
                <div className={styles.colorRow}>
                  <input
                    type="color"
                    className={styles.colorSwatch}
                    value={sanitizeHexColor(String(tokens[f.key]), '#3474F7')}
                    onChange={(e) => setColor(f.key, e.target.value.toUpperCase())}
                  />
                  <input
                    className={styles.input}
                    value={String(tokens[f.key])}
                    onChange={(e) => setColor(f.key, e.target.value)}
                  />
                </div>
              </div>
            ))}

            <details>
              <summary className={styles.advancedSummary}>▸ Surface, Header, HUD &amp; Button Colors</summary>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 8 }}>
                {COLOR_FIELDS.filter((f) => f.group === 'ui').map((f) => (
                  <div key={f.key} className={styles.field}>
                    <label className={styles.fieldLabel}>{f.label}</label>
                    <div className={styles.colorRow}>
                      <input
                        type="color"
                        className={styles.colorSwatch}
                        value={sanitizeHexColor(String(tokens[f.key]), '#060C37')}
                        onChange={(e) => setColor(f.key, e.target.value.toUpperCase())}
                      />
                      <input
                        className={styles.input}
                        value={String(tokens[f.key])}
                        onChange={(e) => setColor(f.key, e.target.value)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </details>
          </>
        )}

        {tab === 'type' && (
          <>
            <div className={styles.field}>
              <label className={styles.fieldLabel}>Heading Font</label>
              <select
                className={styles.select}
                value={tokens.headingFont}
                onChange={(e) =>
                  setTokens((p) => ({ ...p, headingFont: e.target.value as SiteThemeTokens['headingFont'] }))
                }
              >
                <option value="Orbitron">Orbitron (Original NOVA BLAZE)</option>
                <option value="Rajdhani">Rajdhani</option>
                <option value="Space Grotesk">Space Grotesk</option>
                <option value="Exo 2">Exo 2</option>
                <option value="Inter">Inter (Clean Sans)</option>
              </select>
            </div>

            <div className={styles.field}>
              <label className={styles.fieldLabel}>Body Font</label>
              <select
                className={styles.select}
                value={tokens.bodyFont}
                onChange={(e) =>
                  setTokens((p) => ({ ...p, bodyFont: e.target.value as SiteThemeTokens['bodyFont'] }))
                }
              >
                <option value="Rajdhani">Rajdhani (Original NOVA BLAZE)</option>
                <option value="Inter">Inter</option>
                <option value="Space Grotesk">Space Grotesk</option>
                <option value="Exo 2">Exo 2</option>
                <option value="System UI">System UI</option>
              </select>
            </div>

            <div className={styles.field}>
              <label className={styles.fieldLabel}>Glow Intensity ({tokens.glowIntensity}%)</label>
              <input
                type="range"
                min={0}
                max={100}
                value={tokens.glowIntensity}
                onChange={(e) => setTokens((p) => ({ ...p, glowIntensity: Number(e.target.value) }))}
              />
            </div>

            <div className={styles.field}>
              <label className={styles.fieldLabel}>Text Size Scale ({tokens.textScale}%)</label>
              <input
                type="range"
                min={90}
                max={112}
                value={tokens.textScale}
                onChange={(e) => setTokens((p) => ({ ...p, textScale: Number(e.target.value) }))}
              />
            </div>

            <div className={styles.row2}>
              <div className={styles.field}>
                <label className={styles.fieldLabel}>Section Spacing</label>
                <select
                  className={styles.select}
                  value={tokens.sectionSpacing}
                  onChange={(e) =>
                    setTokens((p) => ({ ...p, sectionSpacing: e.target.value as SiteThemeTokens['sectionSpacing'] }))
                  }
                >
                  <option value="compact">Compact</option>
                  <option value="normal">Normal (Default)</option>
                  <option value="spacious">Spacious</option>
                </select>
              </div>
              <div className={styles.field}>
                <label className={styles.fieldLabel}>Card Corners</label>
                <select
                  className={styles.select}
                  value={tokens.cornerStyle}
                  onChange={(e) =>
                    setTokens((p) => ({ ...p, cornerStyle: e.target.value as SiteThemeTokens['cornerStyle'] }))
                  }
                >
                  <option value="chamfer">Sci-Fi Chamfer (Original)</option>
                  <option value="rounded">Soft Rounded</option>
                  <option value="sharp">Sharp Square</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              className={`${styles.btn} ${styles.btnSecondary}`}
              onClick={() => {
                setTokens({ ...ORIGINAL_NOVA_BLAZE_TOKENS });
                setActivePresetId('original-nova-blaze');
                restoreOriginalDesign('theme');
              }}
            >
              Reset to Original NOVA BLAZE Theme
            </button>
          </>
        )}
      </div>

      <div className={styles.sheetFooter}>
        <button type="button" className={`${styles.btn} ${styles.btnSecondary} ${styles.btnGrow}`} onClick={onClose}>
          Cancel
        </button>
        <button type="button" className={`${styles.btn} ${styles.btnPrimary} ${styles.btnGrow}`} onClick={handleApply}>
          Apply Theme
        </button>
      </div>
    </>
  );
}

export function BrandingEditorSheet({ onClose }: { onClose: () => void }) {
  const { user } = useAuth();
  const { draftSite, updateDraft, restoreOriginalDesign } = useVisualCms();
  const [form, setForm] = useState<SiteBranding>(() => structuredClone(draftSite.branding));
  const [err, setErr] = useState<string | null>(null);
  const adminUserId = user?.id || 'admin';

  const handleApply = () => {
    const linkCheck = sanitizeSafeUrl(form.announcementBar.linkUrl);
    if (!linkCheck.valid) {
      setErr(linkCheck.reason ?? 'Invalid announcement link.');
      return;
    }
    updateDraft((d) => {
      d.branding = {
        ...form,
        siteName: form.siteName.trim() || 'NOVA BLAZE',
        playersJoined: Math.max(0, Math.round(Number(form.playersJoined) || 0)),
        announcementBar: {
          ...form.announcementBar,
          linkUrl: linkCheck.value,
        },
      };
      return d;
    }, 'Updated branding & logo in draft');
    onClose();
  };

  const handleGlobalLogoChange = (
    nextUrl: string,
    opts?: { replaceEverywhere?: boolean; oldUrl?: string },
  ) => {
    setForm((prev) => ({ ...prev, logoUrl: nextUrl }));
    if (opts?.replaceEverywhere && opts.oldUrl) {
      updateDraft((d) => replaceMediaUrlEverywhere(d, opts.oldUrl!, nextUrl));
    }
  };

  return (
    <>
      <div className={styles.sheetBody}>
        {err && <div className={styles.bannerErr}>{err}</div>}

        <div className={styles.field}>
          <label className={styles.fieldLabel}>Website Display Name</label>
          <input
            className={styles.input}
            value={form.siteName}
            onChange={(e) => setForm({ ...form, siteName: e.target.value })}
            placeholder="NOVA BLAZE"
          />
          <p className={styles.fieldHelp}>Updates the header, mobile bar, browser tab, and linked brand text automatically.</p>
        </div>

        <div className={styles.field}>
          <label className={styles.fieldLabel}>Header Subtitle</label>
          <input
            className={styles.input}
            value={form.subtitle}
            onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
            placeholder="PLATO GAMING GROUP"
          />
        </div>

        <div className={styles.field}>
          <label className={styles.fieldLabel}>Community Member Count</label>
          <input
            type="number"
            min={0}
            className={styles.input}
            value={form.playersJoined}
            onChange={(e) => setForm({ ...form, playersJoined: Number(e.target.value) })}
          />
        </div>

        <VisualImageEditor
          label="Main Website Logo"
          recommendedText="Transparent PNG or WebP (square). Leave empty to keep the original NOVA BLAZE winged crest."
          value={form.logoUrl}
          previousValue={draftSite.branding.logoUrl}
          aspect="square"
          adminUserId={adminUserId}
          category="sponsors"
          maxDimension={512}
          onChange={handleGlobalLogoChange}
        />

        <div className={styles.cardBox}>
          <span className={styles.fieldLabel}>TOP ANNOUNCEMENT BAR</span>
          <label className={styles.toggleRow}>
            <span>Show announcement bar on all pages</span>
            <input
              type="checkbox"
              checked={form.announcementBar.enabled}
              onChange={(e) =>
                setForm({
                  ...form,
                  announcementBar: { ...form.announcementBar, enabled: e.target.checked },
                })
              }
            />
          </label>
          {form.announcementBar.enabled && (
            <>
              <input
                className={styles.input}
                value={form.announcementBar.text}
                placeholder="Announcement message..."
                onChange={(e) =>
                  setForm({
                    ...form,
                    announcementBar: { ...form.announcementBar, text: e.target.value },
                  })
                }
              />
              <div className={styles.row2}>
                <input
                  className={styles.input}
                  value={form.announcementBar.linkLabel}
                  placeholder="Button Label"
                  onChange={(e) =>
                    setForm({
                      ...form,
                      announcementBar: { ...form.announcementBar, linkLabel: e.target.value },
                    })
                  }
                />
                <input
                  className={styles.input}
                  value={form.announcementBar.linkUrl}
                  placeholder="/events"
                  onChange={(e) =>
                    setForm({
                      ...form,
                      announcementBar: { ...form.announcementBar, linkUrl: e.target.value },
                    })
                  }
                />
              </div>
            </>
          )}
        </div>

        <div className={styles.cardBox}>
          <span className={styles.fieldLabel}>NAVIGATION LABELS &amp; FOOTER</span>
          <div className={styles.row2}>
            <div className={styles.field}>
              <label className={styles.fieldHelp}>Home Tab</label>
              <input
                className={styles.input}
                value={form.navLabels.home}
                onChange={(e) => setForm({ ...form, navLabels: { ...form.navLabels, home: e.target.value } })}
              />
            </div>
            <div className={styles.field}>
              <label className={styles.fieldHelp}>Arena Tab</label>
              <input
                className={styles.input}
                value={form.navLabels.arena}
                onChange={(e) => setForm({ ...form, navLabels: { ...form.navLabels, arena: e.target.value } })}
              />
            </div>
          </div>
          <div className={styles.row2}>
            <div className={styles.field}>
              <label className={styles.fieldHelp}>Zeno Tab</label>
              <input
                className={styles.input}
                value={form.navLabels.zeno}
                onChange={(e) => setForm({ ...form, navLabels: { ...form.navLabels, zeno: e.target.value } })}
              />
            </div>
            <div className={styles.field}>
              <label className={styles.fieldHelp}>Footer Brand Name</label>
              <input
                className={styles.input}
                value={form.footerBrandText}
                onChange={(e) => setForm({ ...form, footerBrandText: e.target.value })}
              />
            </div>
          </div>
          <label className={styles.toggleRow}>
            <span>Show Zeno Overdrive footer mini-game</span>
            <input
              type="checkbox"
              checked={form.showFooterGame}
              onChange={(e) => setForm({ ...form, showFooterGame: e.target.checked })}
            />
          </label>
        </div>

        <details>
          <summary className={styles.advancedSummary}>▸ Separate Favicon, Intro Logo &amp; Default Avatar</summary>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 8 }}>
            <VisualImageEditor
              label="Browser Tab Favicon"
              recommendedText="Square icon (128×128 or 256×256 PNG/WebP)."
              value={form.faviconUrl}
              aspect="square"
              adminUserId={adminUserId}
              category="sponsors"
              maxDimension={256}
              allowReplaceEverywhere={false}
              onChange={(url) => setForm((p) => ({ ...p, faviconUrl: url }))}
            />
            <VisualImageEditor
              label="Intro Page Logo Override (Optional)"
              recommendedText="Leave empty to use Main Website Logo."
              value={form.introLogoUrl}
              aspect="square"
              adminUserId={adminUserId}
              category="sponsors"
              maxDimension={512}
              allowReplaceEverywhere={false}
              onChange={(url) => setForm((p) => ({ ...p, introLogoUrl: url }))}
            />
          </div>
        </details>

        <button
          type="button"
          className={`${styles.btn} ${styles.btnSecondary}`}
          onClick={() => {
            restoreOriginalDesign('branding');
            onClose();
          }}
        >
          Restore Original Branding
        </button>
      </div>

      <div className={styles.sheetFooter}>
        <button type="button" className={`${styles.btn} ${styles.btnSecondary} ${styles.btnGrow}`} onClick={onClose}>
          Cancel
        </button>
        <button type="button" className={`${styles.btn} ${styles.btnPrimary} ${styles.btnGrow}`} onClick={handleApply}>
          Apply Branding
        </button>
      </div>
    </>
  );
}
