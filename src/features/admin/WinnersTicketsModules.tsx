import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { getSupabaseClient } from '../../lib/supabase';
import { ChamferBox } from '../../components/ui/ChamferBox';
import styles from '../../pages/AdminPage.module.css';
import { logAdminAudit, type AdminModuleProps } from './adminTypes';

interface WinnerRow {
  id: string;
  event_slug: string;
  winner_handle: string;
  placement_label: string;
  reward_amount: number;
  reward_currency: 'PIPS' | 'COINS';
  reconciliation_status: string;
  published_at: string;
}

export function WinnersModule({ adminUserId }: AdminModuleProps) {
  const [winners, setWinners] = useState<WinnerRow[]>([]);
  const [eventSlug, setEventSlug] = useState('');
  const [handle, setHandle] = useState('');
  const [placement, setPlacement] = useState('1ST PLACE');
  const [amount, setAmount] = useState('1000');
  const [currency, setCurrency] = useState<'PIPS' | 'COINS'>('PIPS');
  const [bulkText, setBulkText] = useState('');
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const load = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { data, error } = await supabase
      .from('event_winners')
      .select('id, event_slug, winner_handle, placement_label, reward_amount, reward_currency, reconciliation_status, published_at')
      .order('published_at', { ascending: false })
      .limit(50);
    if (error) setMsg({ kind: 'err', text: error.message });
    else setWinners((data as WinnerRow[]) ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handlePublishOne = async (e: FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const amt = Math.max(1, Number(amount) || 0);
    const cleanHandle = handle.trim().replace(/^@/, '');
    if (!eventSlug.trim() || !cleanHandle || amt <= 0) {
      setMsg({ kind: 'err', text: 'Provide event slug, winner Plato handle, and positive reward amount.' });
      return;
    }

    // Look up verified Plato identity if already bound
    const { data: identity } = await supabase
      .from('plato_identities')
      .select('id, user_id')
      .eq('plato_handle_normalized', cleanHandle.toLowerCase())
      .maybeSingle();

    const { data: winner, error } = await supabase
      .from('event_winners')
      .insert({
        event_slug: eventSlug.trim().toLowerCase(),
        winner_handle: cleanHandle,
        winner_handle_normalized: cleanHandle.toLowerCase(),
        plato_identity_id: identity?.id ?? null,
        placement_label: placement.trim(),
        reward_amount: amt,
        reward_currency: currency,
        reconciliation_status: identity ? 'VERIFIED' : 'PENDING_RECONCILIATION',
        published_by: adminUserId,
      })
      .select('id')
      .single();

    if (error) {
      setMsg({ kind: 'err', text: error.message });
      return;
    }

    // Create single reward entitlement in exact winning currency (NEVER double-credit Coin equivalents)
    await supabase.from('reward_entitlements').insert({
      winner_record_id: winner.id,
      user_id: identity?.user_id ?? null,
      plato_identity_id: identity?.id ?? null,
      source_label: `${eventSlug.trim()} · ${placement.trim()}`,
      amount: amt,
      currency,
      lifecycle_status: 'ELIGIBLE',
    });

    await logAdminAudit(adminUserId, 'winner_publish', 'event_winners', String(winner.id), {
      winner_handle: cleanHandle,
      amount: amt,
      currency,
    });

    setHandle('');
    setMsg({
      kind: 'ok',
      text: `Published winner @${cleanHandle} (${amt.toLocaleString()} ${currency}). No duplicate Coin equivalent credited.`,
    });
    await load();
  };

  const handleBulkImport = async () => {
    const supabase = getSupabaseClient();
    if (!supabase || !bulkText.trim()) return;
    const lines = bulkText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    let okCount = 0;
    for (const line of lines) {
      const [slug, who, place, amtRaw, currRaw] = line.split(',').map((s) => s.trim());
      const amt = Number(amtRaw);
      const curr = currRaw?.toUpperCase() === 'COINS' ? 'COINS' : 'PIPS';
      if (!slug || !who || !place || !Number.isFinite(amt) || amt <= 0) continue;
      const clean = who.replace(/^@/, '');
      const { error } = await supabase.from('event_winners').insert({
        event_slug: slug.toLowerCase(),
        winner_handle: clean,
        winner_handle_normalized: clean.toLowerCase(),
        placement_label: place,
        reward_amount: Math.round(amt),
        reward_currency: curr,
        reconciliation_status: 'PENDING_RECONCILIATION',
        published_by: adminUserId,
      });
      if (!error) okCount += 1;
    }
    await logAdminAudit(adminUserId, 'winners_bulk_import', 'event_winners', 'bulk', { imported: okCount });
    setBulkText('');
    setMsg({ kind: 'ok', text: `Imported ${okCount} winner records.` });
    await load();
  };

  return (
    <ChamferBox accent="both-bevel">
      <div className={styles.panel}>
        <div className={styles.bannerInfo}>
          Currency integrity policy: Rewards are credited in their exact prize currency (<strong>PIPS</strong> or{' '}
          <strong>COINS</strong>) only. Pips prizes are never auto-converted or double-credited as Coins.
        </div>
        {msg && <div className={msg.kind === 'ok' ? styles.bannerOk : styles.bannerErr}>{msg.text}</div>}

        <form className={styles.formGrid} onSubmit={handlePublishOne}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="win-slug">Event Slug</label>
            <input
              id="win-slug"
              className={styles.input}
              required
              value={eventSlug}
              onChange={(e) => setEventSlug(e.target.value)}
              placeholder="dice-bday-bash-2026"
            />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="win-handle">Winner Plato Handle</label>
            <input
              id="win-handle"
              className={styles.input}
              required
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              placeholder="myjuice"
            />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="win-place">Placement</label>
            <input
              id="win-place"
              className={styles.input}
              value={placement}
              onChange={(e) => setPlacement(e.target.value)}
            />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="win-amt">Reward Amount</label>
            <input
              id="win-amt"
              type="number"
              min={1}
              className={styles.input}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="win-curr">Currency</label>
            <select
              id="win-curr"
              className={styles.select}
              value={currency}
              onChange={(e) => setCurrency(e.target.value as 'PIPS' | 'COINS')}
            >
              <option value="PIPS">PIPS</option>
              <option value="COINS">COINS</option>
            </select>
          </div>
          <div className={styles.field} style={{ justifyContent: 'flex-end' }}>
            <button type="submit" className={styles.btnPrimary}>PUBLISH WINNER &amp; ENTITLEMENT</button>
          </div>
        </form>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="win-bulk">
            CSV Bulk Import (event_slug, plato_handle, placement, amount, PIPS|COINS)
          </label>
          <textarea
            id="win-bulk"
            className={styles.textarea}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder="summer-cup, myjuice, 1ST PLACE, 2500, PIPS"
          />
          <div className={styles.btnRow}>
            <button type="button" className={styles.btnSecondary} onClick={() => void handleBulkImport()}>
              IMPORT CSV ROWS
            </button>
          </div>
        </div>

        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Event</th>
                <th>Winner</th>
                <th>Placement</th>
                <th>Reward</th>
                <th>Reconciliation</th>
              </tr>
            </thead>
            <tbody>
              {winners.map((w) => (
                <tr key={w.id}>
                  <td>{w.event_slug}</td>
                  <td>@{w.winner_handle}</td>
                  <td>{w.placement_label}</td>
                  <td>{w.reward_amount.toLocaleString()} {w.reward_currency}</td>
                  <td><span className={styles.badge}>{w.reconciliation_status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </ChamferBox>
  );
}

interface AdminTicketRow {
  id: string;
  ticket_code: string;
  category_slug: string;
  subject: string;
  status: string;
  priority: string;
  created_at: string;
  form_answers: Record<string, unknown>;
}

interface TicketCategoryRow {
  slug: string;
  label: string;
  description: string;
  requires_member: boolean;
  requires_verified: boolean;
  is_enabled: boolean;
}

export function TicketsAdminModule({ adminUserId }: AdminModuleProps) {
  const [subTab, setSubTab] = useState<'inbox' | 'builder'>('inbox');
  const [tickets, setTickets] = useState<AdminTicketRow[]>([]);
  const [categories, setCategories] = useState<TicketCategoryRow[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [internalNote, setInternalNote] = useState('');
  const [notes, setNotes] = useState<Array<{ id: string; note: string; created_at: string }>>([]);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const load = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const [tRes, cRes] = await Promise.all([
      supabase
        .from('tickets')
        .select('id, ticket_code, category_slug, subject, status, priority, created_at, form_answers')
        .order('created_at', { ascending: false })
        .limit(80),
      supabase.from('ticket_categories').select('*').order('sort_order', { ascending: true }),
    ]);
    setTickets((tRes.data as AdminTicketRow[]) ?? []);
    setCategories((cRes.data as TicketCategoryRow[]) ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase || !selectedId) {
      setNotes([]);
      return;
    }
    void supabase
      .from('ticket_internal_notes')
      .select('id, note, created_at')
      .eq('ticket_id', selectedId)
      .order('created_at', { ascending: false })
      .then(({ data }) => setNotes((data as Array<{ id: string; note: string; created_at: string }>) ?? []));
  }, [selectedId]);

  const filteredTickets =
    statusFilter === 'ALL' ? tickets : tickets.filter((t) => t.status === statusFilter);
  const selected = tickets.find((t) => t.id === selectedId) ?? null;

  const handleUpdateTicketStatus = async (ticketId: string, nextStatus: string) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase
      .from('tickets')
      .update({ status: nextStatus, updated_at: new Date().toISOString() })
      .eq('id', ticketId);
    if (error) setMsg({ kind: 'err', text: error.message });
    else {
      await logAdminAudit(adminUserId, 'ticket_status_update', 'tickets', ticketId, { status: nextStatus });
      setMsg({ kind: 'ok', text: `Ticket status updated to ${nextStatus}.` });
      await load();
    }
  };

  const handleStaffReply = async (e: FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase || !selected || !replyText.trim()) return;
    const { error } = await supabase.from('ticket_messages').insert({
      ticket_id: selected.id,
      sender_id: adminUserId,
      is_staff_reply: true,
      body: replyText.trim(),
    });
    if (error) setMsg({ kind: 'err', text: error.message });
    else {
      await supabase
        .from('tickets')
        .update({ status: 'AWAITING_USER', updated_at: new Date().toISOString() })
        .eq('id', selected.id);
      setReplyText('');
      setMsg({ kind: 'ok', text: 'Staff reply sent to member.' });
      await load();
    }
  };

  const handleAddInternalNote = async (e: FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase || !selected || !internalNote.trim()) return;
    const { error } = await supabase.from('ticket_internal_notes').insert({
      ticket_id: selected.id,
      author_id: adminUserId,
      note: internalNote.trim(),
    });
    if (error) setMsg({ kind: 'err', text: error.message });
    else {
      setInternalNote('');
      setMsg({ kind: 'ok', text: 'Private staff-only note recorded (never visible to members).' });
      const { data } = await supabase
        .from('ticket_internal_notes')
        .select('id, note, created_at')
        .eq('ticket_id', selected.id)
        .order('created_at', { ascending: false });
      setNotes((data as Array<{ id: string; note: string; created_at: string }>) ?? []);
    }
  };

  const handleToggleCategory = async (cat: TicketCategoryRow) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    await supabase
      .from('ticket_categories')
      .update({ is_enabled: !cat.is_enabled })
      .eq('slug', cat.slug);
    await logAdminAudit(adminUserId, 'ticket_category_toggle', 'ticket_categories', cat.slug, {
      is_enabled: !cat.is_enabled,
    });
    await load();
  };

  return (
    <ChamferBox accent="both-bevel">
      <div className={styles.panel}>
        <div className={styles.btnRow}>
          <button
            type="button"
            className={subTab === 'inbox' ? styles.btnPrimary : styles.btnSecondary}
            onClick={() => setSubTab('inbox')}
          >
            TICKET INBOX ({tickets.length})
          </button>
          <button
            type="button"
            className={subTab === 'builder' ? styles.btnPrimary : styles.btnSecondary}
            onClick={() => setSubTab('builder')}
          >
            NO-CODE TICKET BUILDER ({categories.length})
          </button>
        </div>

        {msg && <div className={msg.kind === 'ok' ? styles.bannerOk : styles.bannerErr}>{msg.text}</div>}

        {subTab === 'inbox' ? (
          <>
            <div className={styles.btnRow}>
              {['ALL', 'OPEN', 'IN_REVIEW', 'AWAITING_USER', 'AWAITING_STAFF', 'RESOLVED', 'CLOSED'].map((st) => (
                <button
                  key={st}
                  type="button"
                  className={statusFilter === st ? styles.btnPrimary : styles.btnSecondary}
                  onClick={() => setStatusFilter(st)}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Category</th>
                    <th>Subject</th>
                    <th>Status</th>
                    <th>Inspect</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTickets.map((t) => (
                    <tr key={t.id}>
                      <td><code>{t.ticket_code}</code></td>
                      <td>{t.category_slug}</td>
                      <td>{t.subject}</td>
                      <td><span className={styles.badge}>{t.status}</span></td>
                      <td>
                        <button
                          type="button"
                          className={selectedId === t.id ? styles.btnPrimary : styles.btnSecondary}
                          onClick={() => setSelectedId(t.id)}
                        >
                          OPEN
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {selected && (
              <div className={styles.splitTwo}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <span className={styles.label}>TICKET {selected.ticket_code} · PUBLIC REPLY</span>
                  <div className={styles.btnRow}>
                    {['IN_REVIEW', 'RESOLVED', 'CLOSED'].map((st) => (
                      <button
                        key={st}
                        type="button"
                        className={styles.btnSecondary}
                        onClick={() => void handleUpdateTicketStatus(selected.id, st)}
                      >
                        MARK {st}
                      </button>
                    ))}
                  </div>
                  <form onSubmit={handleStaffReply} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <textarea
                      className={styles.textarea}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write a reply visible to the member..."
                    />
                    <button type="submit" className={styles.btnPrimary}>SEND STAFF REPLY</button>
                  </form>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <span className={styles.label}>ADMIN-ONLY INTERNAL NOTES (PRIVATE)</span>
                  <form onSubmit={handleAddInternalNote} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <textarea
                      className={styles.textarea}
                      value={internalNote}
                      onChange={(e) => setInternalNote(e.target.value)}
                      placeholder="Internal staff investigation note..."
                    />
                    <button type="submit" className={styles.btnSecondary}>SAVE INTERNAL NOTE</button>
                  </form>
                  {notes.map((n) => (
                    <div key={n.id} className={styles.bannerInfo}>
                      {n.note}
                      <div style={{ fontSize: 11, opacity: 0.7 }}>{new Date(n.created_at).toLocaleString()}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Access Rule</th>
                  <th>Status</th>
                  <th>Toggle</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((c) => (
                  <tr key={c.slug}>
                    <td>
                      <strong>{c.label}</strong>
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>{c.description}</div>
                    </td>
                    <td>
                      {c.requires_verified
                        ? 'VERIFIED PLATO ONLY'
                        : c.requires_member
                          ? 'LINKED MEMBER'
                          : 'ALL SIGNED-IN USERS'}
                    </td>
                    <td><span className={styles.badge}>{c.is_enabled ? 'ENABLED' : 'DISABLED'}</span></td>
                    <td>
                      <button
                        type="button"
                        className={styles.btnSecondary}
                        onClick={() => void handleToggleCategory(c)}
                      >
                        {c.is_enabled ? 'DISABLE' : 'ENABLE'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </ChamferBox>
  );
}
