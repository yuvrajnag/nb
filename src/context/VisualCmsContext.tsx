import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { getSupabaseClient } from '../lib/supabase';
import { useAuth } from './AuthContext';
import {
  applyBrandingToDocument,
  applyThemeToElement,
  computeChangeSummary,
  createOriginalSiteBaseline,
  hydrateVisualSiteState,
  type ChangeSummaryItem,
  type EditablePageKey,
  type VisualSiteState,
} from '../features/cms/siteModel';

const PUBLISHED_CACHE_KEY = 'nb_visual_cms_published_v1';
const DRAFT_LOCAL_BACKUP_KEY = 'nb_visual_cms_draft_backup_v1';
const ONBOARDING_SEEN_KEY = 'nb_visual_cms_guide_seen_v1';

export type PreviewDevice = 'auto' | 'mobile' | 'tablet' | 'desktop';
export type SaveStatus = 'saved' | 'unsaved' | 'saving' | 'error' | 'offline';

export interface ActiveEditTarget {
  kind:
    | 'pages'
    | 'sections'
    | 'add-section'
    | 'theme'
    | 'branding'
    | 'media'
    | 'publish'
    | 'history'
    | 'guide'
    | 'banner'
    | 'home-about'
    | 'home-theme-kit'
    | 'home-updates'
    | 'home-faq'
    | 'event'
    | 'events-hero'
    | 'arena-section'
    | 'frame'
    | 'contest'
    | 'zeno'
    | 'about-hero'
    | 'staff'
    | 'sponsor'
    | 'forms'
    | 'rules'
    | 'winners'
    | 'intro'
    | 'quicklinks'
    | 'custom-section';
  pageKey: EditablePageKey;
  id?: string;
  label: string;
}

export interface SiteRevisionItem {
  id: string;
  revision: number;
  kind: 'draft' | 'publish' | 'restore';
  summary: string;
  affected_pages: string[];
  state_json: VisualSiteState;
  actor_name: string;
  created_at: string;
}

export interface SiteSavepointItem {
  id: string;
  name: string;
  description: string;
  is_baseline: boolean;
  is_auto: boolean;
  state_json: VisualSiteState;
  created_by_name: string;
  created_at: string;
}

interface VisualCmsContextValue {
  /** Active state rendered by public components (published in visitor mode, draft in edit/preview mode) */
  site: VisualSiteState;
  publishedSite: VisualSiteState;
  draftSite: VisualSiteState;
  isAdmin: boolean;
  isEditMode: boolean;
  isPreviewMode: boolean;
  previewDevice: PreviewDevice;
  /** Non-null when previewing an older revision or savepoint */
  previewSnapshotLabel: string | null;
  activeSheet: ActiveEditTarget | null;
  selectedSectionId: string | null;
  saveStatus: SaveStatus;
  saveError: string | null;
  conflictNotice: string | null;
  lastPublishedAt: string | null;
  publishedRevision: number;
  draftRevision: number;
  pendingChanges: ChangeSummaryItem[];
  hasPendingChanges: boolean;
  canUndo: boolean;
  canRedo: boolean;
  revisions: SiteRevisionItem[];
  savepoints: SiteSavepointItem[];
  toastMessage: string | null;
  showGuide: boolean;
  setShowGuide: (open: boolean) => void;
  enterEditMode: () => void;
  exitEditMode: () => void;
  togglePreviewMode: () => void;
  setPreviewMode: (val: boolean) => void;
  setPreviewDevice: (device: PreviewDevice) => void;
  openSheet: (target: ActiveEditTarget | null) => void;
  closeSheet: () => void;
  selectSection: (sectionId: string | null) => void;
  /** Apply a completed visual edit to draft with meaningful Undo/Redo history & debounced autosave */
  updateDraft: (mutator: (draft: VisualSiteState) => VisualSiteState, actionLabel?: string) => void;
  undo: () => void;
  redo: () => void;
  saveDraftNow: (force?: boolean) => Promise<boolean>;
  reloadLatestDraft: () => Promise<void>;
  publishChanges: (options?: { scope?: 'all' | EditablePageKey | 'theme' | 'branding'; summary?: string }) => Promise<boolean>;
  discardUnsavedChanges: () => void;
  createSavepoint: (name: string, description?: string) => Promise<boolean>;
  previewHistoricalState: (state: VisualSiteState, label: string) => void;
  exitHistoricalPreview: () => void;
  restoreHistoricalState: (state: VisualSiteState, label: string, publishImmediately?: boolean) => Promise<boolean>;
  restoreOriginalDesign: (
    scope: 'all' | 'theme' | 'branding' | 'page',
    pageKey?: EditablePageKey,
  ) => void;
  refreshHistory: () => Promise<void>;
  notify: (msg: string) => void;
}

const VisualCmsContext = createContext<VisualCmsContextValue | null>(null);

function readCachedPublished(): VisualSiteState {
  if (typeof window === 'undefined') return createOriginalSiteBaseline();
  try {
    const raw = window.localStorage.getItem(PUBLISHED_CACHE_KEY);
    if (!raw) return createOriginalSiteBaseline();
    return hydrateVisualSiteState(JSON.parse(raw));
  } catch {
    return createOriginalSiteBaseline();
  }
}

export function VisualCmsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const isAdmin = Boolean(user?.isAdmin);
  const actorName = user?.publicDisplayName || 'Administrator';

  const [publishedSite, setPublishedSite] = useState<VisualSiteState>(readCachedPublished);
  const [draftSite, setDraftSite] = useState<VisualSiteState>(readCachedPublished);
  const [publishedRevision, setPublishedRevision] = useState<number>(1);
  const [draftRevision, setDraftRevision] = useState<number>(0);
  const [lastPublishedAt, setLastPublishedAt] = useState<string | null>(null);

  const [isEditMode, setIsEditMode] = useState(false);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [previewDevice, setPreviewDevice] = useState<PreviewDevice>('auto');
  const [previewSnapshot, setPreviewSnapshot] = useState<{ state: VisualSiteState; label: string } | null>(null);
  const [activeSheet, setActiveSheet] = useState<ActiveEditTarget | null>(null);
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);

  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [conflictNotice, setConflictNotice] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState(false);

  const [past, setPast] = useState<VisualSiteState[]>([]);
  const [future, setFuture] = useState<VisualSiteState[]>([]);

  const [revisions, setRevisions] = useState<SiteRevisionItem[]>([]);
  const [savepoints, setSavepoints] = useState<SiteSavepointItem[]>([]);

  const draftRef = useRef<VisualSiteState>(draftSite);
  draftRef.current = draftSite;
  const draftRevRef = useRef<number>(draftRevision);
  draftRevRef.current = draftRevision;
  const autosaveTimerRef = useRef<number | null>(null);
  const adminHydratedRef = useRef(false);

  const notify = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  // 1. Load public published state for ALL visitors + Realtime updates
  useEffect(() => {
    let active = true;
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const fetchPublished = async () => {
      try {
        const { data } = await supabase
          .from('site_builder_published')
          .select('state_json, revision, published_at')
          .eq('id', 'live')
          .maybeSingle();

        if (!active || !data || !data.state_json || Object.keys(data.state_json as object).length === 0) {
          return;
        }
        const hydrated = hydrateVisualSiteState(data.state_json);
        setPublishedSite(hydrated);
        setPublishedRevision(Number(data.revision ?? 1));
        setLastPublishedAt(data.published_at ? String(data.published_at) : null);
        try {
          window.localStorage.setItem(PUBLISHED_CACHE_KEY, JSON.stringify(hydrated));
        } catch {
          // ignore quota errors
        }
        // Only sync draftSite when admin hasn't loaded a separate draft workspace yet
        if (!adminHydratedRef.current) {
          setDraftSite(hydrated);
        }
      } catch {
        // Keep cached/baseline state on transient network failure
      }
    };

    void fetchPublished();

    const channel = supabase
      .channel('nova-visual-cms-published')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'site_builder_published' },
        () => {
          void fetchPublished();
        },
      )
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, []);

  // 2. Load admin draft workspace, version history, and savepoints lazily when admin enters Edit Mode
  const refreshHistory = useCallback(async () => {
    if (!isAdmin) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const [revRes, spRes] = await Promise.all([
      supabase
        .from('site_builder_revisions')
        .select('id, revision, kind, summary, affected_pages, state_json, actor_name, created_at')
        .order('created_at', { ascending: false })
        .limit(30),
      supabase
        .from('site_builder_savepoints')
        .select('id, name, description, is_baseline, is_auto, state_json, created_by_name, created_at')
        .order('is_baseline', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(25),
    ]);
    if (revRes.data) {
      setRevisions(
        revRes.data.map((r) => ({
          id: String(r.id),
          revision: Number(r.revision),
          kind: r.kind as 'draft' | 'publish' | 'restore',
          summary: String(r.summary || 'Website update'),
          affected_pages: Array.isArray(r.affected_pages) ? (r.affected_pages as string[]) : [],
          state_json: hydrateVisualSiteState(r.state_json),
          actor_name: String(r.actor_name || 'Administrator'),
          created_at: String(r.created_at),
        })),
      );
    }
    if (spRes.data) {
      setSavepoints(
        spRes.data.map((s) => ({
          id: String(s.id),
          name: String(s.name),
          description: String(s.description || ''),
          is_baseline: Boolean(s.is_baseline),
          is_auto: Boolean(s.is_auto),
          state_json: hydrateVisualSiteState(s.state_json),
          created_by_name: String(s.created_by_name || 'Administrator'),
          created_at: String(s.created_at),
        })),
      );
    }
  }, [isAdmin]);

  const reloadLatestDraft = useCallback(async () => {
    if (!isAdmin) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;
    try {
      const { data } = await supabase
        .from('site_builder_draft')
        .select('state_json, revision, updated_at')
        .eq('id', 'workspace')
        .maybeSingle();

      if (data && data.state_json && Object.keys(data.state_json as object).length > 0) {
        const hydrated = hydrateVisualSiteState(data.state_json);
        setDraftSite(hydrated);
        setDraftRevision(Number(data.revision ?? 1));
        setConflictNotice(null);
        setSaveError(null);
        setSaveStatus('saved');
      } else {
        setDraftSite(publishedSite);
        setDraftRevision(0);
      }
      adminHydratedRef.current = true;
      // Ensure protected Original NOVA BLAZE baseline savepoint exists once
      void supabase.rpc('create_site_savepoint', {
        p_name: 'Original NOVA BLAZE',
        p_description: 'Protected original NOVA BLAZE design & content baseline.',
        p_state: createOriginalSiteBaseline(),
        p_actor_name: actorName,
        p_is_baseline: true,
      });
      await refreshHistory();
    } catch {
      // Fallback to local backup if offline
      try {
        const local = window.localStorage.getItem(DRAFT_LOCAL_BACKUP_KEY);
        if (local) setDraftSite(hydrateVisualSiteState(JSON.parse(local)));
      } catch {
        // ignore
      }
    }
  }, [isAdmin, publishedSite, actorName, refreshHistory]);

  useEffect(() => {
    if (!isAdmin) {
      setIsEditMode(false);
      setIsPreviewMode(false);
      setActiveSheet(null);
      setPreviewSnapshot(null);
      adminHydratedRef.current = false;
      return;
    }
    if (isEditMode && !adminHydratedRef.current) {
      void reloadLatestDraft();
    }
  }, [isAdmin, isEditMode, reloadLatestDraft]);

  // 3. Apply active theme & branding cleanly to the document
  const activeSite = useMemo(() => {
    if (previewSnapshot) return previewSnapshot.state;
    if (isAdmin && (isEditMode || isPreviewMode)) return draftSite;
    return publishedSite;
  }, [previewSnapshot, isAdmin, isEditMode, isPreviewMode, draftSite, publishedSite]);

  useEffect(() => {
    applyThemeToElement(document.documentElement, activeSite.theme.tokens);
    applyBrandingToDocument(activeSite.branding);
  }, [activeSite.theme.tokens, activeSite.branding]);

  // 4. Concurrency-safe debounced draft autosave
  const saveDraftNow = useCallback(
    async (force = false): Promise<boolean> => {
      if (!isAdmin) return false;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setSaveStatus('offline');
        setSaveError('You are offline. Your changes are kept safely on this device.');
        return false;
      }
      const supabase = getSupabaseClient();
      if (!supabase) {
        setSaveStatus('saved');
        return true;
      }
      setSaveStatus('saving');
      setSaveError(null);
      try {
        const { data, error } = await supabase.rpc('save_site_builder_draft', {
          p_state: draftRef.current,
          p_expected_revision: force ? 0 : draftRevRef.current,
          p_actor_name: actorName,
        });
        if (error) {
          const msg = error.message || 'Could not save draft.';
          if (msg.includes('REVISION_CONFLICT')) {
            setConflictNotice(
              'Someone else changed this website while you were editing. Reload their latest draft or overwrite carefully.',
            );
            setSaveStatus('error');
            setSaveError('Someone else updated this draft. Tap Reload Latest to sync.');
            return false;
          }
          setSaveStatus('error');
          setSaveError(msg);
          return false;
        }
        const row = Array.isArray(data) ? data[0] : data;
        if (row?.revision) {
          setDraftRevision(Number(row.revision));
        }
        setConflictNotice(null);
        setSaveStatus('saved');
        return true;
      } catch (err) {
        setSaveStatus('error');
        setSaveError(err instanceof Error ? err.message : 'Unable to save draft right now.');
        return false;
      }
    },
    [isAdmin, actorName],
  );

  const scheduleAutosave = useCallback(
    (nextState: VisualSiteState) => {
      try {
        window.localStorage.setItem(DRAFT_LOCAL_BACKUP_KEY, JSON.stringify(nextState));
      } catch {
        // ignore quota errors
      }
      setSaveStatus('unsaved');
      if (autosaveTimerRef.current) {
        window.clearTimeout(autosaveTimerRef.current);
      }
      autosaveTimerRef.current = window.setTimeout(() => {
        void saveDraftNow(false);
      }, 1100);
    },
    [saveDraftNow],
  );

  useEffect(() => {
    return () => {
      if (autosaveTimerRef.current) window.clearTimeout(autosaveTimerRef.current);
    };
  }, []);

  const updateDraft = useCallback(
    (mutator: (draft: VisualSiteState) => VisualSiteState, actionLabel?: string) => {
      setDraftSite((prev) => {
        const next = mutator(structuredClone(prev));
        setPast((h) => [...h.slice(-39), prev]);
        setFuture([]);
        scheduleAutosave(next);
        return next;
      });
      if (actionLabel) notify(actionLabel);
    },
    [scheduleAutosave, notify],
  );

  const undo = useCallback(() => {
    setPast((prevPast) => {
      if (prevPast.length === 0) return prevPast;
      const previous = prevPast[prevPast.length - 1];
      setFuture((f) => [draftRef.current, ...f.slice(0, 39)]);
      setDraftSite(previous);
      scheduleAutosave(previous);
      notify('Undid last change');
      return prevPast.slice(0, -1);
    });
  }, [scheduleAutosave, notify]);

  const redo = useCallback(() => {
    setFuture((prevFuture) => {
      if (prevFuture.length === 0) return prevFuture;
      const next = prevFuture[0];
      setPast((p) => [...p.slice(-39), draftRef.current]);
      setDraftSite(next);
      scheduleAutosave(next);
      notify('Redid change');
      return prevFuture.slice(1);
    });
  }, [scheduleAutosave, notify]);

  // Keyboard Undo / Redo shortcuts on Desktop (Ctrl/Cmd+Z, Ctrl/Cmd+Y / Shift+Z)
  useEffect(() => {
    if (!isEditMode || isPreviewMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey)) {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isEditMode, isPreviewMode, undo, redo]);

  const pendingChanges = useMemo(
    () => computeChangeSummary(publishedSite, draftSite),
    [publishedSite, draftSite],
  );

  const publishChanges = useCallback(
    async (options?: { scope?: 'all' | EditablePageKey | 'theme' | 'branding'; summary?: string }) => {
      if (!isAdmin) return false;
      const scope = options?.scope ?? 'all';

      // Build target state to publish (full draft OR scoped subset merged onto live published state)
      let stateToPublish: VisualSiteState = structuredClone(draftRef.current);
      if (scope !== 'all') {
        stateToPublish = structuredClone(publishedSite);
        if (scope === 'theme') {
          stateToPublish.theme = structuredClone(draftRef.current.theme);
        } else if (scope === 'branding') {
          stateToPublish.branding = structuredClone(draftRef.current.branding);
        } else {
          stateToPublish.pageSections[scope] = structuredClone(draftRef.current.pageSections[scope]);
          if (scope === 'home') stateToPublish.home = structuredClone(draftRef.current.home);
          if (scope === 'arena') {
            stateToPublish.arena = structuredClone(draftRef.current.arena);
            stateToPublish.frames = structuredClone(draftRef.current.frames);
          }
          if (scope === 'events') {
            stateToPublish.events = structuredClone(draftRef.current.events);
            stateToPublish.eventsPage = structuredClone(draftRef.current.eventsPage);
          }
          if (scope === 'zeno') stateToPublish.zeno = structuredClone(draftRef.current.zeno);
          if (scope === 'about') {
            stateToPublish.about = structuredClone(draftRef.current.about);
            stateToPublish.sponsors = structuredClone(draftRef.current.sponsors);
            stateToPublish.forms = structuredClone(draftRef.current.forms);
          }
          if (scope === 'rules') stateToPublish.rules = structuredClone(draftRef.current.rules);
          if (scope === 'winners') stateToPublish.winners = structuredClone(draftRef.current.winners);
          if (scope === 'contests') stateToPublish.contests = structuredClone(draftRef.current.contests);
          if (scope === 'intro') stateToPublish.intro = structuredClone(draftRef.current.intro);
          if (scope === 'global') {
            stateToPublish.quickLinks = structuredClone(draftRef.current.quickLinks);
            stateToPublish.branding = structuredClone(draftRef.current.branding);
          }
        }
      }

      const diff = computeChangeSummary(publishedSite, stateToPublish);
      const summaryText =
        options?.summary?.trim() ||
        (diff.length > 0 ? diff.map((d) => `${d.label}: ${d.detail}`).join(' · ') : 'Published website update');
      const affected = diff.map((d) => d.area);

      const supabase = getSupabaseClient();
      if (!supabase) {
        setPublishedSite(stateToPublish);
        setSaveStatus('saved');
        notify('Your changes are live.');
        return true;
      }

      setSaveStatus('saving');
      setSaveError(null);
      try {
        const { data, error } = await supabase.rpc('publish_site_builder', {
          p_state: stateToPublish,
          p_summary: summaryText,
          p_affected_pages: affected,
          p_actor_name: actorName,
          p_kind: 'publish',
        });
        if (error) throw error;
        const row = Array.isArray(data) ? data[0] : data;
        setPublishedSite(stateToPublish);
        if (scope === 'all') {
          setDraftSite(stateToPublish);
        }
        if (row?.published_revision) setPublishedRevision(Number(row.published_revision));
        if (row?.draft_revision) setDraftRevision(Number(row.draft_revision));
        if (row?.published_at) setLastPublishedAt(String(row.published_at));
        try {
          window.localStorage.setItem(PUBLISHED_CACHE_KEY, JSON.stringify(stateToPublish));
        } catch {
          // ignore
        }
        setSaveStatus('saved');
        setConflictNotice(null);
        await refreshHistory();
        notify('Your changes are live.');
        return true;
      } catch (err) {
        setSaveStatus('error');
        setSaveError(err instanceof Error ? err.message : 'Publishing failed. The live website was not changed.');
        return false;
      }
    },
    [isAdmin, publishedSite, actorName, refreshHistory, notify],
  );

  const discardUnsavedChanges = useCallback(() => {
    setPast((p) => [...p.slice(-39), draftRef.current]);
    setFuture([]);
    setDraftSite(structuredClone(publishedSite));
    scheduleAutosave(structuredClone(publishedSite));
    notify('Discarded unpublished changes');
  }, [publishedSite, scheduleAutosave, notify]);

  const createSavepoint = useCallback(
    async (name: string, description = ''): Promise<boolean> => {
      if (!isAdmin) return false;
      const supabase = getSupabaseClient();
      if (!supabase) return false;
      const { error } = await supabase.rpc('create_site_savepoint', {
        p_name: name.trim() || 'Saved Snapshot',
        p_description: description.trim(),
        p_state: draftRef.current,
        p_actor_name: actorName,
        p_is_baseline: false,
      });
      if (error) {
        setSaveError(error.message);
        return false;
      }
      await refreshHistory();
      notify(`Savepoint "${name.trim() || 'Saved Snapshot'}" created`);
      return true;
    },
    [isAdmin, actorName, refreshHistory, notify],
  );

  const restoreHistoricalState = useCallback(
    async (state: VisualSiteState, label: string, publishImmediately = false): Promise<boolean> => {
      const clean = hydrateVisualSiteState(state);
      setPast((p) => [...p.slice(-39), draftRef.current]);
      setFuture([]);
      setDraftSite(clean);
      setPreviewSnapshot(null);

      if (!publishImmediately) {
        scheduleAutosave(clean);
        notify(`Loaded "${label}" into your draft — preview & publish when ready`);
        return true;
      }

      const supabase = getSupabaseClient();
      if (!supabase) {
        setPublishedSite(clean);
        notify(`Restored "${label}" live`);
        return true;
      }

      const { data, error } = await supabase.rpc('publish_site_builder', {
        p_state: clean,
        p_summary: `Restored ${label}`,
        p_affected_pages: ['all'],
        p_actor_name: actorName,
        p_kind: 'restore',
      });
      if (error) {
        setSaveError(error.message);
        return false;
      }
      const row = Array.isArray(data) ? data[0] : data;
      setPublishedSite(clean);
      if (row?.published_revision) setPublishedRevision(Number(row.published_revision));
      if (row?.draft_revision) setDraftRevision(Number(row.draft_revision));
      try {
        window.localStorage.setItem(PUBLISHED_CACHE_KEY, JSON.stringify(clean));
      } catch {
        // ignore
      }
      await refreshHistory();
      notify(`Restored "${label}" — your changes are live.`);
      return true;
    },
    [actorName, scheduleAutosave, refreshHistory, notify],
  );

  const restoreOriginalDesign = useCallback(
    (scope: 'all' | 'theme' | 'branding' | 'page', pageKey?: EditablePageKey) => {
      const original = createOriginalSiteBaseline();
      updateDraft((d) => {
        if (scope === 'all') return original;
        if (scope === 'theme') {
          d.theme = structuredClone(original.theme);
          return d;
        }
        if (scope === 'branding') {
          d.branding = structuredClone(original.branding);
          return d;
        }
        if (scope === 'page' && pageKey) {
          d.pageSections[pageKey] = structuredClone(original.pageSections[pageKey]);
          if (pageKey === 'home') d.home = structuredClone(original.home);
          if (pageKey === 'arena') {
            d.arena = structuredClone(original.arena);
            d.frames = structuredClone(original.frames);
          }
          if (pageKey === 'events') {
            d.events = structuredClone(original.events);
            d.eventsPage = structuredClone(original.eventsPage);
          }
          if (pageKey === 'zeno') d.zeno = structuredClone(original.zeno);
          if (pageKey === 'about') {
            d.about = structuredClone(original.about);
            d.sponsors = structuredClone(original.sponsors);
            d.forms = structuredClone(original.forms);
          }
          if (pageKey === 'rules') d.rules = structuredClone(original.rules);
          if (pageKey === 'winners') d.winners = structuredClone(original.winners);
          if (pageKey === 'contests') d.contests = structuredClone(original.contests);
          if (pageKey === 'intro') d.intro = structuredClone(original.intro);
          if (pageKey === 'global') d.quickLinks = structuredClone(original.quickLinks);
        }
        return d;
      }, 'Restored original NOVA BLAZE design to draft');
    },
    [updateDraft],
  );

  const enterEditMode = useCallback(() => {
    if (!isAdmin) return;
    setIsEditMode(true);
    setIsPreviewMode(false);
    setPreviewSnapshot(null);
    try {
      if (!window.localStorage.getItem(ONBOARDING_SEEN_KEY)) {
        setShowGuide(true);
        window.localStorage.setItem(ONBOARDING_SEEN_KEY, '1');
      }
    } catch {
      // ignore
    }
  }, [isAdmin]);

  const exitEditMode = useCallback(() => {
    setIsEditMode(false);
    setIsPreviewMode(false);
    setPreviewDevice('auto');
    setPreviewSnapshot(null);
    setActiveSheet(null);
    setSelectedSectionId(null);
  }, []);

  const value = useMemo<VisualCmsContextValue>(
    () => ({
      site: activeSite,
      publishedSite,
      draftSite,
      isAdmin,
      isEditMode: isAdmin && isEditMode,
      isPreviewMode: isAdmin && isPreviewMode,
      previewDevice,
      previewSnapshotLabel: previewSnapshot?.label ?? null,
      activeSheet,
      selectedSectionId,
      saveStatus,
      saveError,
      conflictNotice,
      lastPublishedAt,
      publishedRevision,
      draftRevision,
      pendingChanges,
      hasPendingChanges: pendingChanges.length > 0,
      canUndo: past.length > 0,
      canRedo: future.length > 0,
      revisions,
      savepoints,
      toastMessage,
      showGuide,
      setShowGuide,
      enterEditMode,
      exitEditMode,
      togglePreviewMode: () => {
        setActiveSheet(null);
        setIsPreviewMode((v) => !v);
      },
      setPreviewMode: (val) => {
        if (val) setActiveSheet(null);
        setIsPreviewMode(val);
      },
      setPreviewDevice,
      openSheet: (target) => {
        setIsPreviewMode(false);
        setActiveSheet(target);
      },
      closeSheet: () => setActiveSheet(null),
      selectSection: setSelectedSectionId,
      updateDraft,
      undo,
      redo,
      saveDraftNow,
      reloadLatestDraft,
      publishChanges,
      discardUnsavedChanges,
      createSavepoint,
      previewHistoricalState: (state, label) => {
        setActiveSheet(null);
        setPreviewSnapshot({ state, label });
        setIsPreviewMode(true);
      },
      exitHistoricalPreview: () => {
        setPreviewSnapshot(null);
        setIsPreviewMode(false);
      },
      restoreHistoricalState,
      restoreOriginalDesign,
      refreshHistory,
      notify,
    }),
    [
      activeSite,
      publishedSite,
      draftSite,
      isAdmin,
      isEditMode,
      isPreviewMode,
      previewDevice,
      previewSnapshot,
      activeSheet,
      selectedSectionId,
      saveStatus,
      saveError,
      conflictNotice,
      lastPublishedAt,
      publishedRevision,
      draftRevision,
      pendingChanges,
      past.length,
      future.length,
      revisions,
      savepoints,
      toastMessage,
      showGuide,
      enterEditMode,
      exitEditMode,
      updateDraft,
      undo,
      redo,
      saveDraftNow,
      reloadLatestDraft,
      publishChanges,
      discardUnsavedChanges,
      createSavepoint,
      restoreHistoricalState,
      restoreOriginalDesign,
      refreshHistory,
      notify,
    ],
  );

  return <VisualCmsContext.Provider value={value}>{children}</VisualCmsContext.Provider>;
}

export function useVisualCms(): VisualCmsContextValue {
  const ctx = useContext(VisualCmsContext);
  if (!ctx) {
    throw new Error('useVisualCms must be used inside VisualCmsProvider');
  }
  return ctx;
}
