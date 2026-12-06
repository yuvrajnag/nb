import { ChamferBox } from '../components/ui/ChamferBox';
import { ChamferButton } from '../components/ui/ChamferButton';

export function StatusPage({
  code,
  title,
  message,
}: {
  code: '403' | '404' | '503';
  title: string;
  message: string;
}) {
  return (
    <div style={{ padding: '40px 16px', display: 'flex', justifyContent: 'center' }}>
      <ChamferBox accent="both-bevel" style={{ width: 'min(520px, 100%)' }}>
        <div style={{ padding: 28, display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-start' }}>
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 12, letterSpacing: '0.2em', color: '#74AEF8' }}>
            ERROR // {code}
          </span>
          <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 24, color: 'var(--text)' }}>
            {title}
          </h1>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: 15, lineHeight: 1.55, color: 'var(--muted)' }}>
            {message}
          </p>
          <ChamferButton variant="primary" to="/">
            RETURN HOME
          </ChamferButton>
        </div>
      </ChamferBox>
    </div>
  );
}
