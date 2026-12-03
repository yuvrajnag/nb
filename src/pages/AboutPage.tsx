import { useCallback, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { AboutHeroSection } from '../components/about/AboutHeroSection';
import { CommunityFormsSection } from '../components/about/CommunityFormsSection';
import { StaffDirectorySection } from '../components/about/StaffDirectorySection';
import { useIsDesktop } from '../hooks/useIsDesktop';
import type { CommunityFormType } from '../types/arena';

function parseFormParam(search: string): CommunityFormType {
  const params = new URLSearchParams(search);
  const raw = params.get('form');
  if (
    raw === 'sponsor' ||
    raw === 'suggestion' ||
    raw === 'staff' ||
    raw === 'support'
  ) {
    return raw;
  }
  return 'staff';
}

export function AboutPage() {
  const isDesktop = useIsDesktop();
  const location = useLocation();
  const initialFormType = parseFormParam(location.search);

  const jumpToSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  useEffect(() => {
    if (!location.hash) return;
    const targetId = location.hash.replace(/^#/, '');
    const timer = window.setTimeout(() => {
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
    return () => window.clearTimeout(timer);
  }, [location.hash, location.search]);

  return (
    <>
      <AboutHeroSection isDesktop={isDesktop} onJumpTo={jumpToSection} />
      <StaffDirectorySection isDesktop={isDesktop} />
      <CommunityFormsSection
        isDesktop={isDesktop}
        initialFormType={initialFormType}
      />
    </>
  );
}
