import { Link } from 'react-router-dom';
import { ChamferBox } from '../components/ui/ChamferBox';
import { ChamferButton } from '../components/ui/ChamferButton';

export function LegalPage({ kind }: { kind: 'privacy' | 'terms' }) {
  const isPrivacy = kind === 'privacy';
  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#010615',
        color: 'var(--text)',
        padding: '32px 20px 64px',
        display: 'flex',
        justifyContent: 'center',
      }}
    >
      <div style={{ width: 'min(760px, 100%)', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 24, letterSpacing: '0.08em' }}>
            {isPrivacy ? 'PRIVACY POLICY' : 'TERMS OF USE'}
          </h1>
          <Link to="/" style={{ textDecoration: 'none' }}>
            <ChamferButton variant="chip">&lt; BACK</ChamferButton>
          </Link>
        </div>

        <ChamferBox accent="both-bevel">
          <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14, fontFamily: 'var(--font-body)', fontSize: 15, lineHeight: 1.6, color: 'var(--muted)' }}>
            {isPrivacy ? (
              <>
                <p><strong style={{ color: 'var(--text)' }}>1. Data Minimization:</strong> NOVA BLAZE collects only the information needed to authenticate your account (immutable OAuth identifier) and link your verified Plato player identity.</p>
                <p><strong style={{ color: 'var(--text)' }}>2. Private Google Identity:</strong> Your Google display name, email address, and Google profile photo are never displayed publicly. Unlinked users appear strictly as <strong>UNKNOWN (WATCHER)</strong>.</p>
                <p><strong style={{ color: 'var(--text)' }}>3. Expiring Plato Links:</strong> Temporary Plato profile links are validated securely and never stored as login credentials or permanent account identifiers.</p>
                <p><strong style={{ color: 'var(--text)' }}>4. Cookies &amp; Storage:</strong> Only essential authentication session cookies/tokens are used. Optional analytics are disabled unless you explicitly consent.</p>
                <p><strong style={{ color: 'var(--text)' }}>5. Account Rights:</strong> You may unlink your Plato account, request a data export, or request account deletion from Account Management. Security audit logs and financial reward ledgers are retained only as required for anti-fraud integrity.</p>
              </>
            ) : (
              <>
                <p><strong style={{ color: 'var(--text)' }}>1. Community Standards:</strong> NOVA BLAZE is an independent Plato gaming community. Impersonating other players, falsifying match scores, or attempting duplicate prize claims results in account suspension.</p>
                <p><strong style={{ color: 'var(--text)' }}>2. Ownership Verification:</strong> Linking a Plato identity requires proving actual control of that Plato account via Zeno 2.0 challenge-response or staff verification. Never share your Plato password or OTP with anyone.</p>
                <p><strong style={{ color: 'var(--text)' }}>3. Rewards &amp; Claims:</strong> Wallet balances represent verified NOVA BLAZE tournament entitlements only and do not represent your internal Plato account inventory. Prizes are delivered only after server verification and staff confirmation.</p>
                <p><strong style={{ color: 'var(--text)' }}>4. User Content:</strong> Uploaded images in Community Showcase and Frame Studio must follow community guidelines and contain no malicious or copyrighted content.</p>
              </>
            )}
          </div>
        </ChamferBox>
      </div>
    </div>
  );
}
