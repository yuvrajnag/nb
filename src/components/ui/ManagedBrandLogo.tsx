import { useVisualCms } from '../../context/VisualCmsContext';
import { BrandHexLogo, NovaBlazeCrest } from './Icons';

interface ManagedBrandLogoProps {
  className?: string;
  placement?: 'header' | 'mobile' | 'intro';
}

/**
 * Renders the admin-uploaded WebP logo when configured in Branding,
 * or falls back cleanly to the exact original NOVA BLAZE emblem.
 */
export function ManagedBrandLogo({ className, placement = 'header' }: ManagedBrandLogoProps) {
  const { site } = useVisualCms();
  const b = site.branding;

  const customUrl =
    (placement === 'intro' ? b.introLogoUrl : placement === 'mobile' ? b.mobileLogoUrl : b.headerLogoUrl) ||
    b.logoUrl;

  if (customUrl) {
    return (
      <img
        src={customUrl}
        alt={`${b.siteName} logo`}
        className={className}
        style={{ objectFit: 'contain' }}
        draggable={false}
      />
    );
  }

  if (placement === 'intro') {
    return <NovaBlazeCrest variant="metallic" className={className} />;
  }

  return <BrandHexLogo className={className} />;
}
