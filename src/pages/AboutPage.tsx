import { useCallback, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { AboutHeroSection } from '../components/about/AboutHeroSection';
import { CommunityFormsSection } from '../components/about/CommunityFormsSection';
import { StaffDirectorySection } from '../components/about/StaffDirectorySection';
import { ChamferBox } from '../components/ui/ChamferBox';
import { SectionHeader } from '../components/ui/SectionHeader';
import { useVisualCms } from '../context/VisualCmsContext';
import { CustomSectionRenderer, EditableSection } from '../features/cms/EditableRegion';
import type { PageSectionConfig } from '../features/cms/siteModel';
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
  const { site, isEditMode, isPreviewMode, openSheet } = useVisualCms();
  const initialFormType = parseFormParam(location.search);
  const sections = site.pageSections.about ?? [];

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

  const visibleSponsors = site.sponsors.filter((s) => !s.hidden);

  const renderSection = (sec: PageSectionConfig) => {
    switch (sec.type) {
      case 'about-hero':
        return <AboutHeroSection isDesktop={isDesktop} onJumpTo={jumpToSection} />;
      case 'about-staff':
        return <StaffDirectorySection isDesktop={isDesktop} />;
      case 'about-sponsors':
        if (visibleSponsors.length === 0 && !(isEditMode && !isPreviewMode)) return null;
        return (
          <section id="sponsors" style={{ margin: '24px 0' }} aria-label="Sponsors and Partners">
            <SectionHeader title="SPONSORS & PARTNERS" isDesktop={isDesktop} />
            {visibleSponsors.length === 0 ? (
              <ChamferBox>
                <div style={{ padding: 20, textAlign: 'center', color: 'var(--muted)', fontSize: 14 }}>
                  No sponsors added yet — tap Edit above to add Sponsor cards.
                </div>
              </ChamferBox>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
                {visibleSponsors.map((sp) => (
                  <ChamferBox key={sp.id} accent="top-left">
                    <div style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
                      {sp.logoUrl && (
                        <img
                          src={sp.logoUrl}
                          alt={sp.name}
                          style={{ width: 48, height: 48, objectFit: 'contain', borderRadius: 8 }}
                        />
                      )}
                      <div>
                        <strong style={{ fontFamily: 'var(--font-display)', fontSize: 14, display: 'block' }}>{sp.name}</strong>
                        <span style={{ color: 'var(--muted)', fontSize: 13 }}>{sp.subtitle}</span>
                      </div>
                    </div>
                  </ChamferBox>
                ))}
              </div>
            )}
          </section>
        );
      case 'about-forms':
        return (
          <CommunityFormsSection
            isDesktop={isDesktop}
            initialFormType={initialFormType}
          />
        );
      default:
        return <CustomSectionRenderer section={sec} isDesktop={isDesktop} />;
    }
  };

  const handleEdit = (sec: PageSectionConfig) => {
    if (sec.type === 'about-hero') openSheet({ kind: 'about-hero', pageKey: 'about', label: 'Edit Community Intro' });
    else if (sec.type === 'about-staff') openSheet({ kind: 'staff', pageKey: 'about', label: 'Edit Staff Directory' });
    else if (sec.type === 'about-sponsors') openSheet({ kind: 'sponsor', pageKey: 'about', label: 'Edit Sponsors' });
    else if (sec.type === 'about-forms') openSheet({ kind: 'forms', pageKey: 'about', label: 'Edit Community Forms' });
    else openSheet({ kind: 'custom-section', pageKey: 'about', id: sec.id, label: `Edit ${sec.label}` });
  };

  return (
    <>
      {sections.map((sec, idx) => (
        <EditableSection
          key={sec.id}
          pageKey="about"
          section={sec}
          index={idx}
          total={sections.length}
          isDesktop={isDesktop}
          onEdit={() => handleEdit(sec)}
        >
          {renderSection(sec)}
        </EditableSection>
      ))}
    </>
  );
}
