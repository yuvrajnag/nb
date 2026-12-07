import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { getSupabaseClient } from '../../lib/supabase';
import { ChamferBox } from '../../components/ui/ChamferBox';
import styles from '../../pages/AdminPage.module.css';
import { logAdminAudit, type AdminModuleProps } from './adminTypes';
import { AdminImageUploader } from './AdminImageUploader';

interface EventRow {
  id: string;
  slug: string;
  title: string;
  category: 'bday' | 'themed';
  status: 'LIVE' | 'UPCOMING' | 'COMING SOON' | 'OVER';
  starts_at: string | null;
  ends_at: string | null;
  registration_deadline: string | null;
  capacity: number | null;
  prize_pool_label: string;
  theme: string | null;
  requirements: string;
  about: string;
  image_url: string | null;
}

const EMPTY_EVENT = {
  slug: '',
  title: '',
  category: 'themed' as 'bday' | 'themed',
  status: 'UPCOMING' as 'LIVE' | 'UPCOMING' | 'COMING SOON' | 'OVER',
  starts_at: '',
  ends_at: '',
  registration_deadline: '',
  capacity: '',
  prize_pool_label: '',
  theme: '',
  requirements: '',
  about: '',
  image_url: '',
};

export function EventsModule({ adminUserId }: AdminModuleProps) {
  const [events, setEvents] = useState<EventRow[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_EVENT);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const load = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) setMsg({ kind: 'err', text: error.message });
    else setEvents((data as EventRow[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase) {
      setMsg({ kind: 'err', text: 'Supabase not configured.' });
      return;
    }
    if (!form.title.trim()) {
      setMsg({ kind: 'err', text: 'Event title is required.' });
      return;
    }
    const cleanSlug = (form.slug.trim() || form.title.trim())
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '');

    const payload = {
      slug: cleanSlug,
      title: form.title.trim(),
      category: form.category,
      status: form.status,
      starts_at: form.starts_at ? new Date(form.starts_at).toISOString() : null,
      ends_at: form.ends_at ? new Date(form.ends_at).toISOString() : null,
      registration_deadline: form.registration_deadline
        ? new Date(form.registration_deadline).toISOString()
        : null,
      capacity: form.capacity ? Math.max(1, Number(form.capacity)) : null,
      prize_pool_label: form.prize_pool_label.trim(),
      theme: form.theme.trim() || null,
      requirements: form.requirements.trim(),
      about: form.about.trim(),
      image_url: form.image_url.trim() || null,
      updated_at: new Date().toISOString(),
    };

    setSaving(true);
    setMsg(null);
    try {
      if (editingId) {
        const { error } = await supabase.from('events').update(payload).eq('id', editingId);
        if (error) throw error;
        await logAdminAudit(adminUserId, 'event_update', 'events', editingId, { slug: cleanSlug, status: form.status });
        setMsg({ kind: 'ok', text: `Updated event "${payload.title}".` });
      } else {
        const { data, error } = await supabase
          .from('events')
          .insert({ ...payload, created_by: adminUserId })
          .select('id')
          .single();
        if (error) throw error;
        await logAdminAudit(adminUserId, 'event_create', 'events', String(data.id), { slug: cleanSlug });
        setMsg({ kind: 'ok', text: `Created event "${payload.title}".` });
      }
      setEditingId(null);
      setForm(EMPTY_EVENT);
      setFormOpen(false);
      await load();
    } catch (err) {
      setMsg({ kind: 'err', text: err instanceof Error ? err.message : 'Unable to save event.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (ev: EventRow) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const suffix = Date.now().toString().slice(-4);
    const { data, error } = await supabase
      .from('events')
      .insert({
        slug: `${ev.slug}-copy-${suffix}`,
        title: `${ev.title} (Copy)`,
        category: ev.category,
        status: 'COMING SOON',
        capacity: ev.capacity,
        prize_pool_label: ev.prize_pool_label,
        theme: ev.theme,
        requirements: ev.requirements,
        about: ev.about,
        image_url: ev.image_url,
        created_by: adminUserId,
      })
      .select('id')
      .single();
    if (error) setMsg({ kind: 'err', text: error.message });
    else {
      await logAdminAudit(adminUserId, 'event_duplicate', 'events', String(data.id), { source: ev.id });
      setMsg({ kind: 'ok', text: `Duplicated "${ev.title}".` });
      await load();
    }
  };

  const handleQuickStatus = async (ev: EventRow, status: EventRow['status']) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase.from('events').update({ status }).eq('id', ev.id);
    if (error) setMsg({ kind: 'err', text: error.message });
    else {
      await logAdminAudit(adminUserId, 'event_status_change', 'events', ev.id, { status });
      setMsg({ kind: 'ok', text: `"${ev.title}" marked as ${status}.` });
      await load();
    }
  };

  const startEdit = (ev: EventRow) => {
    setEditingId(ev.id);
    setForm({
      slug: ev.slug,
      title: ev.title,
      category: ev.category,
      status: ev.status,
      starts_at: ev.starts_at ? ev.starts_at.slice(0, 16) : '',
      ends_at: ev.ends_at ? ev.ends_at.slice(0, 16) : '',
      registration_deadline: ev.registration_deadline ? ev.registration_deadline.slice(0, 16) : '',
      capacity: ev.capacity ? String(ev.capacity) : '',
      prize_pool_label: ev.prize_pool_label,
      theme: ev.theme ?? '',
      requirements: ev.requirements,
      about: ev.about,
      image_url: ev.image_url ?? '',
    });
    setFormOpen(true);
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <ChamferBox accent="both-bevel">
      <div className={styles.panel}>
        {msg && <div className={msg.kind === 'ok' ? styles.bannerOk : styles.bannerErr}>{msg.text}</div>}

        <div className={styles.sectionCardHead}>
          <span className={styles.label}>ALL EVENTS ({events.length})</span>
          <button
            type="button"
            className={formOpen ? styles.btnSecondary : styles.btnPrimary}
            onClick={() => {
              if (formOpen) {
                setFormOpen(false);
                setEditingId(null);
                setForm(EMPTY_EVENT);
              } else {
                setEditingId(null);
                setForm(EMPTY_EVENT);
                setFormOpen(true);
              }
            }}
          >
            {formOpen ? '✕ CLOSE FORM' : '+ CREATE NEW EVENT'}
          </button>
        </div>

        {formOpen && (
          <div className={styles.sectionCard}>
            <span className={styles.label}>
              {editingId ? `EDITING: ${form.title || 'EVENT'}` : 'CREATE NEW EVENT'}
            </span>
            <form className={styles.formGrid} onSubmit={handleSubmit}>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="ev-title">Event Name *</label>
                <input
                  id="ev-title"
                  className={styles.input}
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Nova Blaze Summer Cup"
                />
              </div>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="ev-prize">Prize Pool</label>
                <input
                  id="ev-prize"
                  className={styles.input}
                  value={form.prize_pool_label}
                  onChange={(e) => setForm({ ...form, prize_pool_label: e.target.value })}
                  placeholder="25,000 PIPS + Exclusive Frame"
                />
              </div>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="ev-cat">Event Type</label>
                <select
                  id="ev-cat"
                  className={styles.select}
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value as 'bday' | 'themed' })}
                >
                  <option value="themed">Themed Tournament</option>
                  <option value="bday">Birthday Bash</option>
                </select>
              </div>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="ev-status">Status</label>
                <select
                  id="ev-status"
                  className={styles.select}
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as EventRow['status'] })}
                >
                  <option value="COMING SOON">COMING SOON (Teaser)</option>
                  <option value="UPCOMING">UPCOMING (Registration Open)</option>
                  <option value="LIVE">LIVE (Happening Now)</option>
                  <option value="OVER">OVER (Completed)</option>
                </select>
              </div>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="ev-start">Start Date &amp; Time</label>
                <input
                  id="ev-start"
                  type="datetime-local"
                  className={styles.input}
                  value={form.starts_at}
                  onChange={(e) => setForm({ ...form, starts_at: e.target.value })}
                />
              </div>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="ev-deadline">Sign-up Deadline</label>
                <input
                  id="ev-deadline"
                  type="datetime-local"
                  className={styles.input}
                  value={form.registration_deadline}
                  onChange={(e) => setForm({ ...form, registration_deadline: e.target.value })}
                />
              </div>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="ev-theme">Game / Format</label>
                <input
                  id="ev-theme"
                  className={styles.input}
                  value={form.theme}
                  onChange={(e) => setForm({ ...form, theme: e.target.value })}
                  placeholder="8-Ball · Single Elimination"
                />
              </div>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="ev-cap">Max Players (Optional)</label>
                <input
                  id="ev-cap"
                  type="number"
                  min={1}
                  className={styles.input}
                  value={form.capacity}
                  onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                  placeholder="64"
                />
              </div>
              <div className={`${styles.field} ${styles.fieldFull}`}>
                <AdminImageUploader
                  label="Event Poster / Banner Image"
                  hint="Upload a poster from your phone or PC — auto-converted to lightweight WebP."
                  value={form.image_url}
                  onChange={(url) => setForm({ ...form, image_url: url })}
                  adminUserId={adminUserId}
                  category="events"
                  titleHint={form.title || 'event-poster'}
                  disabled={saving}
                  aspect="banner"
                />
              </div>
              <div className={`${styles.field} ${styles.fieldFull}`}>
                <label className={styles.label} htmlFor="ev-req">Who Can Join &amp; Rules</label>
                <textarea
                  id="ev-req"
                  className={styles.textarea}
                  value={form.requirements}
                  onChange={(e) => setForm({ ...form, requirements: e.target.value })}
                  placeholder="Open to Nova Blaze Plato members..."
                />
              </div>
              <div className={`${styles.field} ${styles.fieldFull}`}>
                <label className={styles.label} htmlFor="ev-about">About This Event</label>
                <textarea
                  id="ev-about"
                  className={styles.textarea}
                  value={form.about}
                  onChange={(e) => setForm({ ...form, about: e.target.value })}
                />
              </div>
              <div className={`${styles.field} ${styles.fieldFull}`}>
                <label className={styles.label} htmlFor="ev-slug">Short Link Name (Optional — auto-filled from Event Name)</label>
                <input
                  id="ev-slug"
                  className={styles.input}
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="summer-cup-2026"
                />
              </div>
              <div className={`${styles.btnRow} ${styles.fieldFull}`}>
                <button type="submit" className={styles.btnPrimary} disabled={saving}>
                  {saving ? 'SAVING...' : editingId ? 'SAVE CHANGES' : 'PUBLISH EVENT'}
                </button>
                <button
                  type="button"
                  className={styles.btnSecondary}
                  onClick={() => {
                    setEditingId(null);
                    setForm(EMPTY_EVENT);
                    setFormOpen(false);
                  }}
                >
                  CANCEL
                </button>
              </div>
            </form>
          </div>
        )}

        {loading ? (
          <p className={styles.moduleDesc}>Loading events...</p>
        ) : events.length === 0 ? (
          <div className={styles.bannerInfo}>
            No custom events saved yet. Tap <strong>+ CREATE NEW EVENT</strong> above to add one with a WebP poster.
          </div>
        ) : (
          <div className={styles.itemCardList}>
            {events.map((ev) => (
              <div key={ev.id} className={styles.itemCard}>
                <div className={styles.itemCardMain}>
                  {ev.image_url ? (
                    <img src={ev.image_url} alt={ev.title} className={styles.itemCardThumb} loading="lazy" />
                  ) : (
                    <div
                      className={styles.itemCardThumb}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#74aef8',
                        fontSize: 18,
                      }}
                    >
                      ★
                    </div>
                  )}
                  <div className={styles.itemCardMeta}>
                    <div className={styles.btnRow} style={{ gap: 6 }}>
                      <strong style={{ fontSize: 15 }}>{ev.title}</strong>
                      <span className={styles.badge}>{ev.status}</span>
                    </div>
                    <span className={styles.fieldHint}>
                      {ev.prize_pool_label || 'No prize set'} · /{ev.slug}
                    </span>
                  </div>
                </div>
                <div className={styles.btnRow}>
                  <button type="button" className={styles.btnSecondary} onClick={() => startEdit(ev)}>
                    EDIT
                  </button>
                  <button type="button" className={styles.btnSecondary} onClick={() => void handleDuplicate(ev)}>
                    COPY
                  </button>
                  {ev.status !== 'LIVE' && (
                    <button
                      type="button"
                      className={styles.btnPrimary}
                      onClick={() => void handleQuickStatus(ev, 'LIVE')}
                    >
                      GO LIVE
                    </button>
                  )}
                  {ev.status !== 'OVER' && (
                    <button
                      type="button"
                      className={styles.btnDanger}
                      onClick={() => void handleQuickStatus(ev, 'OVER')}
                    >
                      END EVENT
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </ChamferBox>
  );
}

interface ContestRow {
  id: string;
  slug: string;
  title: string;
  description: string;
  prize_label: string;
  is_open: boolean;
}

interface ContestEntryRow {
  id: string;
  contest_id: string;
  user_id: string;
  caption: string;
  is_judge_pick: boolean;
  is_hidden: boolean;
}

export function ContestsModule({ adminUserId }: AdminModuleProps) {
  const [contests, setContests] = useState<ContestRow[]>([]);
  const [selectedContestId, setSelectedContestId] = useState<string>('');
  const [entries, setEntries] = useState<ContestEntryRow[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [prizeLabel, setPrizeLabel] = useState('');
  const [description, setDescription] = useState('');
  const [isOpen, setIsOpen] = useState(true);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const load = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { data, error } = await supabase
      .from('contests')
      .select('id, slug, title, description, prize_label, is_open')
      .order('created_at', { ascending: false });
    if (error) setMsg({ kind: 'err', text: error.message });
    else {
      const list = (data as ContestRow[]) ?? [];
      setContests(list);
      if (!selectedContestId && list[0]) setSelectedContestId(list[0].id);
    }
  }, [selectedContestId]);

  const loadEntries = useCallback(async (cid: string) => {
    const supabase = getSupabaseClient();
    if (!supabase || !cid) {
      setEntries([]);
      return;
    }
    const { data } = await supabase
      .from('contest_entries')
      .select('id, contest_id, user_id, caption, is_judge_pick, is_hidden')
      .eq('contest_id', cid)
      .order('created_at', { ascending: false });
    setEntries((data as ContestEntryRow[]) ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (selectedContestId) void loadEntries(selectedContestId);
  }, [selectedContestId, loadEntries]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase || !title.trim()) return;
    const slug = `${title.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-')}-${Date.now().toString().slice(-4)}`;
    const { data, error } = await supabase
      .from('contests')
      .insert({
        slug,
        title: title.trim(),
        description: description.trim(),
        prize_label: prizeLabel.trim(),
        is_open: isOpen,
        created_by: adminUserId,
      })
      .select('id')
      .single();
    if (error) setMsg({ kind: 'err', text: error.message });
    else {
      await logAdminAudit(adminUserId, 'contest_create', 'contests', String(data.id), { title: title.trim() });
      setTitle('');
      setPrizeLabel('');
      setDescription('');
      setFormOpen(false);
      setMsg({ kind: 'ok', text: 'Creative contest created.' });
      await load();
    }
  };

  const handleToggleOpen = async (c: ContestRow) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase.from('contests').update({ is_open: !c.is_open }).eq('id', c.id);
    if (error) setMsg({ kind: 'err', text: error.message });
    else {
      await logAdminAudit(adminUserId, 'contest_toggle_open', 'contests', c.id, { is_open: !c.is_open });
      await load();
    }
  };

  const handleSetJudgePick = async (entry: ContestEntryRow) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    await supabase
      .from('contest_entries')
      .update({ is_judge_pick: false })
      .eq('contest_id', entry.contest_id);
    const { error } = await supabase
      .from('contest_entries')
      .update({ is_judge_pick: true })
      .eq('id', entry.id);
    if (error) {
      setMsg({ kind: 'err', text: error.message });
      return;
    }
    await supabase.from('contest_judge_decisions').upsert(
      {
        contest_id: entry.contest_id,
        entry_id: entry.id,
        judge_id: adminUserId,
        note: 'Official Judge Pick selected via Admin Studio',
      },
      { onConflict: 'contest_id' },
    );
    await logAdminAudit(adminUserId, 'contest_judge_pick', 'contest_entries', entry.id, {
      contest_id: entry.contest_id,
    });
    setMsg({ kind: 'ok', text: 'Official Judge Pick recorded.' });
    await loadEntries(entry.contest_id);
  };

  const handleHideEntry = async (entry: ContestEntryRow) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    await supabase.from('contest_entries').update({ is_hidden: !entry.is_hidden }).eq('id', entry.id);
    await logAdminAudit(adminUserId, 'contest_moderate_entry', 'contest_entries', entry.id, {
      is_hidden: !entry.is_hidden,
    });
    await loadEntries(entry.contest_id);
  };

  return (
    <ChamferBox accent="both-bevel">
      <div className={styles.panel}>
        {msg && <div className={msg.kind === 'ok' ? styles.bannerOk : styles.bannerErr}>{msg.text}</div>}

        <div className={styles.sectionCardHead}>
          <span className={styles.label}>CREATIVE CONTESTS ({contests.length})</span>
          <button
            type="button"
            className={formOpen ? styles.btnSecondary : styles.btnPrimary}
            onClick={() => setFormOpen((v) => !v)}
          >
            {formOpen ? '✕ CLOSE FORM' : '+ NEW CONTEST'}
          </button>
        </div>

        {formOpen && (
          <div className={styles.sectionCard}>
            <form className={styles.formGrid} onSubmit={handleCreate}>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="ct-title">Contest Name *</label>
                <input
                  id="ct-title"
                  className={styles.input}
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Best Profile Frame Design"
                />
              </div>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="ct-prize">Prize</label>
                <input
                  id="ct-prize"
                  className={styles.input}
                  value={prizeLabel}
                  onChange={(e) => setPrizeLabel(e.target.value)}
                  placeholder="5,000 PIPS"
                />
              </div>
              <div className={`${styles.field} ${styles.fieldFull}`}>
                <label className={styles.label} htmlFor="ct-desc">Contest Rules &amp; Details</label>
                <textarea
                  id="ct-desc"
                  className={styles.textarea}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <label className={`${styles.toggleRow} ${styles.fieldFull}`}>
                <input type="checkbox" checked={isOpen} onChange={(e) => setIsOpen(e.target.checked)} />
                <span>Allow players to submit entries right away</span>
              </label>
              <div className={`${styles.btnRow} ${styles.fieldFull}`}>
                <button type="submit" className={styles.btnPrimary}>CREATE CONTEST</button>
              </div>
            </form>
          </div>
        )}

        <div className={styles.itemCardList}>
          {contests.map((c) => (
            <div key={c.id} className={styles.itemCard}>
              <div className={styles.itemCardMeta}>
                <div className={styles.btnRow} style={{ gap: 6 }}>
                  <strong style={{ fontSize: 15 }}>{c.title}</strong>
                  <span className={styles.badge}>{c.is_open ? 'OPEN' : 'CLOSED'}</span>
                </div>
                <span className={styles.fieldHint}>{c.prize_label || 'Community Contest'}</span>
              </div>
              <div className={styles.btnRow}>
                <button
                  type="button"
                  className={selectedContestId === c.id ? styles.btnPrimary : styles.btnSecondary}
                  onClick={() => setSelectedContestId(c.id)}
                >
                  VIEW ENTRIES
                </button>
                <button
                  type="button"
                  className={styles.btnSecondary}
                  onClick={() => void handleToggleOpen(c)}
                >
                  {c.is_open ? 'CLOSE' : 'REOPEN'}
                </button>
              </div>
            </div>
          ))}
        </div>

        {selectedContestId && (
          <div className={styles.sectionCard}>
            <span className={styles.label}>ENTRIES &amp; JUDGE PICK ({entries.length})</span>
            {entries.length === 0 ? (
              <p className={styles.moduleDesc}>No player submissions in this contest yet.</p>
            ) : (
              <div className={styles.itemCardList}>
                {entries.map((en) => (
                  <div key={en.id} className={styles.itemCard}>
                    <div className={styles.itemCardMeta}>
                      <strong>{en.caption || '(No caption)'}</strong>
                      <div className={styles.btnRow} style={{ gap: 6 }}>
                        {en.is_judge_pick && <span className={styles.badge}>JUDGE PICK</span>}
                        {en.is_hidden && <span className={styles.badge}>HIDDEN</span>}
                      </div>
                    </div>
                    <div className={styles.btnRow}>
                      <button
                        type="button"
                        className={styles.btnPrimary}
                        onClick={() => void handleSetJudgePick(en)}
                      >
                        SET JUDGE PICK
                      </button>
                      <button
                        type="button"
                        className={styles.btnDanger}
                        onClick={() => void handleHideEntry(en)}
                      >
                        {en.is_hidden ? 'UNHIDE' : 'HIDE'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </ChamferBox>
  );
}
