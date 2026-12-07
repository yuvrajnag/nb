import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useArena } from '../context/ArenaContext';
import { useAuth } from '../context/AuthContext';
import { useIsDesktop } from '../hooks/useIsDesktop';
import { getSupabaseClient } from '../lib/supabase';
import { ChamferBox } from '../components/ui/ChamferBox';
import { ChamferButton } from '../components/ui/ChamferButton';
import { SectionHeader } from '../components/ui/SectionHeader';

interface TicketCategory {
  slug: string;
  label: string;
  description: string;
  requiresMember: boolean;
  requiresVerified: boolean;
}

interface TicketRow {
  id: string;
  ticket_code: string;
  category_slug: string;
  subject: string;
  status: string;
  created_at: string;
  updated_at: string;
}

interface TicketMessage {
  id: string;
  body: string;
  is_staff_reply: boolean;
  created_at: string;
}

const DEFAULT_CATEGORIES: TicketCategory[] = [
  { slug: 'prize-claim', label: 'Prize Claim', description: 'Claim verified official tournament rewards', requiresMember: true, requiresVerified: true },
  { slug: 'staff-application', label: 'Staff Application', description: 'Apply to join the NOVA BLAZE staff team', requiresMember: true, requiresVerified: false },
  { slug: 'sponsorship', label: 'Sponsorship', description: 'Sponsor an upcoming NOVA BLAZE event', requiresMember: true, requiresVerified: false },
  { slug: 'suggestions', label: 'Ideas & Suggestions', description: 'Share ideas to improve NOVA BLAZE', requiresMember: true, requiresVerified: false },
  { slug: 'player-report', label: 'Player Report', description: 'Report rule violations or misconduct', requiresMember: true, requiresVerified: false },
  { slug: 'general-support', label: 'General Support', description: 'Get help with community features', requiresMember: true, requiresVerified: false },
  { slug: 'account-help', label: 'Account Help', description: 'Account linking, recovery, or security support', requiresMember: false, requiresVerified: false },
  { slug: 'appeal', label: 'Appeal', description: 'Appeal a moderation or restriction decision', requiresMember: false, requiresVerified: false },
  { slug: 'bug-report', label: 'Bug Report', description: 'Report a website or tool issue', requiresMember: false, requiresVerified: false },
];

export function TicketsPage() {
  const isDesktop = useIsDesktop();
  const [searchParams] = useSearchParams();
  const { data, generateClaimTicket } = useArena();
  const { user, requireMemberAccess } = useAuth();

  const initialCat = searchParams.get('category') || 'prize-claim';
  const [selectedCategory, setSelectedCategory] = useState<string>(
    DEFAULT_CATEGORIES.some((c) => c.slug === initialCat) ? initialCat : 'prize-claim',
  );
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [selectedEntitlementId, setSelectedEntitlementId] = useState('');
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const [messages, setMessages] = useState<TicketMessage[]>([]);
  const [replyText, setReplyText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OPEN' | 'RESOLVED'>('ALL');

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSec((s) => (s > 1 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSec]);

  const openTicketInCategory = tickets.find(
    (t) =>
      t.category_slug === selectedCategory &&
      (t.status === 'OPEN' || t.status === 'IN_REVIEW' || t.status === 'AWAITING_STAFF'),
  );

  const filteredTickets = tickets.filter((t) => {
    if (statusFilter === 'ALL') return true;
    if (statusFilter === 'OPEN') {
      return t.status === 'OPEN' || t.status === 'IN_REVIEW' || t.status === 'AWAITING_STAFF' || t.status === 'AWAITING_USER';
    }
    return t.status === 'RESOLVED' || t.status === 'CLOSED';
  });

  const eligibleEntitlements = data.wallet.entitlements.filter(
    (e) => e.status === 'ELIGIBLE',
  );
  const activeCategory =
    DEFAULT_CATEGORIES.find((c) => c.slug === selectedCategory) ?? DEFAULT_CATEGORIES[0];

  const loadTickets = async () => {
    const supabase = getSupabaseClient();
    if (!supabase || !user?.id) return;
    const { data: rows } = await supabase
      .from('tickets')
      .select('id, ticket_code, category_slug, subject, status, created_at, updated_at')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false });
    if (rows) setTickets(rows as TicketRow[]);
  };

  useEffect(() => {
    void loadTickets();
  }, [user?.id]);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase || !activeTicketId) {
      setMessages([]);
      return;
    }
    void supabase
      .from('ticket_messages')
      .select('id, body, is_staff_reply, created_at')
      .eq('ticket_id', activeTicketId)
      .order('created_at', { ascending: true })
      .then(({ data: rows }) => {
        if (rows) setMessages(rows as TicketMessage[]);
      });
  }, [activeTicketId]);

  const handleSubmitTicket = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!user) return;
    if (cooldownSec > 0) {
      setError(`Please wait ${cooldownSec}s before creating another ticket.`);
      return;
    }
    if (openTicketInCategory) {
      setActiveTicketId(openTicketInCategory.id);
      setError(
        `You already have an open ${activeCategory.label} ticket (${openTicketInCategory.ticket_code}). Reply inside it instead of opening a duplicate.`,
      );
      return;
    }
    if (activeCategory.requiresMember && !requireMemberAccess(() => undefined)) {
      return;
    }
    if (activeCategory.requiresVerified && !user.isVerifiedPlato) {
      setError('Verified Plato ownership is required before submitting official Prize Claims.');
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      setError('Unable to reach the ticket service right now. Please try again later.');
      return;
    }

    setSubmitting(true);
    try {
      if (selectedCategory === 'prize-claim') {
        const ent = eligibleEntitlements.find((x) => x.id === selectedEntitlementId) ?? eligibleEntitlements[0];
        if (!ent) {
          setError('No eligible official rewards are currently available to claim on your account.');
          return;
        }
        const claimTicket = await generateClaimTicket(ent.sourceLabel, ent.amount, ent.id);
        const { error: tkErr } = await supabase.from('tickets').insert({
          ticket_code: claimTicket.ticketCode,
          category_slug: 'prize-claim',
          user_id: user.id,
          subject: `Prize Claim: ${ent.sourceLabel} (${ent.amount} ${ent.currency})`,
          entitlement_id: ent.id,
          form_answers: {
            source: ent.sourceLabel,
            amount: ent.amount,
            currency: ent.currency,
            claimHost: ent.claimHost ?? 'Authorized Staff',
            notes: details.trim(),
          },
          status: 'OPEN',
        });
        if (tkErr) throw new Error(tkErr.message);
        setNotice(`Prize Claim ticket ${claimTicket.ticketCode} submitted for staff review.`);
      } else {
        if (!subject.trim() || !details.trim()) {
          setError('Please enter both a subject and details.');
          return;
        }
        const code = `NB-TKT-${Math.floor(10000 + Math.random() * 90000)}`;
        const { data: created, error: tkErr } = await supabase
          .from('tickets')
          .insert({
            ticket_code: code,
            category_slug: selectedCategory,
            user_id: user.id,
            subject: subject.trim(),
            form_answers: { details: details.trim(), player: user.publicDisplayName },
            status: 'OPEN',
          })
          .select('id')
          .single();
        if (tkErr || !created) throw new Error(tkErr?.message || 'Could not submit ticket.');

        await supabase.from('ticket_messages').insert({
          ticket_id: created.id,
          sender_id: user.id,
          is_staff_reply: false,
          body: details.trim(),
        });

        setNotice(`Ticket ${code} created successfully.`);
        setSubject('');
        setDetails('');
      }
      setCooldownSec(60);
      await loadTickets();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit ticket.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendReply = async (e: FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !activeTicketId || !user) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { error: msgErr } = await supabase.from('ticket_messages').insert({
      ticket_id: activeTicketId,
      sender_id: user.id,
      is_staff_reply: false,
      body: replyText.trim(),
    });
    if (!msgErr) {
      setMessages((prev) => [
        ...prev,
        { id: `local-${Date.now()}`, body: replyText.trim(), is_staff_reply: false, created_at: new Date().toISOString() },
      ]);
      setReplyText('');
    }
  };

  return (
    <div style={{ paddingBottom: 56, display: 'flex', flexDirection: 'column', gap: 22 }} data-page="tickets">
      <SectionHeader title="MY TICKETS & PRIZE CLAIMS" isDesktop={isDesktop} />

      <div style={{ display: 'grid', gap: 20, gridTemplateColumns: isDesktop ? '1.15fr 0.85fr' : '1fr' }}>
        {/* Left: Create Ticket / Dedicated Prize Claim Form */}
        <ChamferBox accent="both-bevel">
          <form onSubmit={(e) => void handleSubmitTicket(e)} style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 12, color: 'var(--gold)' }}>
              NEW SUBMISSION · 9 CATEGORIES
            </span>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {DEFAULT_CATEGORIES.map((cat) => (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.slug);
                    setError(null);
                    setNotice(null);
                  }}
                  style={{
                    padding: '6px 10px',
                    border: '1px solid rgba(var(--accent-rgb), 0.45)',
                    background: selectedCategory === cat.slug ? '#3474F7' : 'rgba(5,11,47,0.85)',
                    color: selectedCategory === cat.slug ? '#010615' : '#C4C9FB',
                    fontFamily: 'var(--font-display)',
                    fontWeight: 700,
                    fontSize: 10.5,
                    cursor: 'pointer',
                  }}
                >
                  {cat.label.toUpperCase()}
                </button>
              ))}
            </div>

            <p style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--muted)' }}>
              {activeCategory.description}
            </p>

            {selectedCategory === 'prize-claim' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {eligibleEntitlements.length === 0 ? (
                  <p style={{ padding: 12, border: '1px solid rgba(var(--accent-rgb), 0.3)', color: 'var(--muted)', fontSize: 14 }}>
                    No eligible official rewards found on your verified account yet. Reward amounts are server-controlled and cannot be manually typed.
                  </p>
                ) : (
                  <>
                    <label htmlFor="claim-entitlement" style={{ fontFamily: 'var(--font-display)', fontSize: 11, color: 'var(--gold)' }}>
                      SELECT ELIGIBLE REWARD (READ-ONLY SERVER AMOUNT)
                    </label>
                    <select
                      id="claim-entitlement"
                      value={selectedEntitlementId || eligibleEntitlements[0].id}
                      onChange={(e) => setSelectedEntitlementId(e.target.value)}
                      style={{ height: 42, padding: '0 10px', background: 'var(--hud-outer)', color: '#F4F6FF', border: '1px solid var(--accent)' }}
                    >
                      {eligibleEntitlements.map((ent) => (
                        <option key={ent.id} value={ent.id}>
                          {ent.sourceLabel} — {ent.amount} {ent.currency} ({ent.claimHost || 'NOVA BLAZE'})
                        </option>
                      ))}
                    </select>
                  </>
                )}
              </div>
            ) : (
              <>
                <input
                  type="text"
                  placeholder="Subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  style={{ height: 42, padding: '0 12px', background: 'var(--hud-outer)', color: '#F4F6FF', border: '1px solid rgba(var(--accent-rgb), 0.45)' }}
                />
              </>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <textarea
                rows={4}
                maxLength={2000}
                placeholder="Add details or notes..."
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                style={{ padding: 12, background: 'var(--hud-outer)', color: '#F4F6FF', border: '1px solid rgba(var(--accent-rgb), 0.45)', fontFamily: 'var(--font-body)' }}
              />
              <span style={{ alignSelf: 'flex-end', fontSize: 11, color: 'var(--muted)', fontFamily: 'var(--font-display)' }}>
                {details.length} / 2000
              </span>
            </div>

            {openTicketInCategory && (
              <div style={{ padding: '10px 12px', border: '1px solid rgba(var(--highlight-rgb), 0.45)', background: 'rgba(var(--accent-rgb), 0.12)', fontSize: 13, color: 'var(--accent-bright)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span>Active ticket in this category: <strong>{openTicketInCategory.ticket_code}</strong></span>
                <button
                  type="button"
                  onClick={() => setActiveTicketId(openTicketInCategory.id)}
                  style={{ color: 'var(--gold)', fontFamily: 'var(--font-display)', fontSize: 10.5, fontWeight: 700, cursor: 'pointer' }}
                >
                  OPEN THREAD →
                </button>
              </div>
            )}

            {error && <p style={{ color: '#ff9a9a', fontSize: 13.5 }} role="alert">{error}</p>}
            {notice && <p style={{ color: 'var(--gold)', fontSize: 13.5 }} role="status">{notice}</p>}

            <ChamferButton
              type="submit"
              variant="primary"
              disabled={submitting || cooldownSec > 0 || Boolean(openTicketInCategory)}
            >
              {submitting
                ? 'SUBMITTING...'
                : cooldownSec > 0
                  ? `WAIT ${cooldownSec}S`
                  : openTicketInCategory
                    ? 'EXISTING TICKET OPEN'
                    : `SUBMIT ${activeCategory.label.toUpperCase()}`}
            </ChamferButton>
          </form>
        </ChamferBox>

        {/* Right: Private Ticket Inbox & Conversation */}
        <ChamferBox accent="top-left">
          <div style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 12, color: 'var(--gold)' }}>
                YOUR PRIVATE TICKETS ({filteredTickets.length})
              </span>
              <div style={{ display: 'flex', gap: 4 }}>
                {(['ALL', 'OPEN', 'RESOLVED'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setStatusFilter(f)}
                    style={{
                      padding: '4px 8px',
                      border: '1px solid rgba(var(--accent-rgb), 0.45)',
                      background: statusFilter === f ? '#3474F7' : 'transparent',
                      color: statusFilter === f ? '#010615' : '#C4C9FB',
                      fontFamily: 'var(--font-display)',
                      fontSize: 9.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {filteredTickets.length === 0 ? (
              <p style={{ color: 'var(--muted)', fontSize: 14 }}>
                {tickets.length === 0
                  ? 'No tickets yet. Your private conversations with NOVA BLAZE staff will appear here.'
                  : 'No tickets match this filter.'}
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {filteredTickets.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTicketId(t.id)}
                    style={{
                      textAlign: 'left',
                      padding: '10px 12px',
                      border: `1px solid ${activeTicketId === t.id ? '#74AEF8' : 'rgba(52,116,247,0.3)'}`,
                      background: activeTicketId === t.id ? 'rgba(52,116,247,0.16)' : 'rgba(2,7,29,0.75)',
                      color: 'var(--text)',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontFamily: 'var(--font-display)', color: 'var(--gold)' }}>
                      <span>{t.ticket_code}</span>
                      <span>{t.status}</span>
                    </div>
                    <div style={{ fontWeight: 600, fontSize: 14, marginTop: 4 }}>{t.subject}</div>
                  </button>
                ))}
              </div>
            )}

            {activeTicketId && (
              <div style={{ marginTop: 8, paddingTop: 12, borderTop: '1px solid rgba(52,116,247,0.3)', display: 'flex', flexDirection: 'column', gap: 10 }}>
                {messages.map((m) => (
                  <div
                    key={m.id}
                    style={{
                      padding: '8px 10px',
                      background: m.is_staff_reply ? 'rgba(52,116,247,0.18)' : 'rgba(9,18,77,0.55)',
                      borderLeft: `3px solid ${m.is_staff_reply ? '#74AEF8' : '#3474F7'}`,
                      fontSize: 13.5,
                    }}
                  >
                    <strong style={{ fontSize: 10, fontFamily: 'var(--font-display)', color: 'var(--gold)' }}>
                      {m.is_staff_reply ? 'NOVA BLAZE STAFF' : 'YOU'}
                    </strong>
                    <p style={{ marginTop: 4 }}>{m.body}</p>
                  </div>
                ))}
                <form onSubmit={(e) => void handleSendReply(e)} style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="text"
                    placeholder="Write a reply..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    style={{ flex: 1, height: 38, padding: '0 10px', background: 'var(--hud-outer)', color: '#F4F6FF', border: '1px solid rgba(var(--accent-rgb), 0.45)' }}
                  />
                  <ChamferButton type="submit" variant="chip">SEND</ChamferButton>
                </form>
              </div>
            )}
          </div>
        </ChamferBox>
      </div>
    </div>
  );
}
