import { ShieldCheck } from 'lucide-react';
import { UnifiedHeader } from '@/components/UnifiedHeader';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useTheme } from '@/theme/useTheme';

interface PrivacyPolicyPageProps {
  onBack: () => void;
}

export function PrivacyPolicyPage({ onBack }: PrivacyPolicyPageProps) {
  const { t } = useLanguageStore();
  const theme = useTheme();

  const sections = [
    { title: t('privacyIntroTitle'), text: t('privacyIntroText') },
    {
      title: t('privacyInfoTitle'),
      text: `${t('privacyInfoLocalData')}\n${t('privacyInfoNoPersonal')}\n${t('privacyInfoNoLocation')}\n${t('privacyInfoNoTracking')}`,
    },
    { title: t('privacyUseTitle'), text: t('privacyUseText') },
    { title: t('privacyStorageTitle'), text: t('privacyStorageText') },
    { title: t('privacySharingTitle'), text: t('privacySharingText') },
    { title: t('privacyChildrenTitle'), text: t('privacyChildrenText') },
    { title: t('privacyChangesTitle'), text: t('privacyChangesText') },
    { title: t('privacyContactTitle'), text: t('privacyContactText') },
  ];

  const headingColor = theme.isGolden ? theme.accent : theme.text;
  const bodyColor = theme.isGolden
    ? '#EFE5C8'
    : theme.isDarkLike
      ? '#CBD5CE'
      : '#46574F';

  return (
    <div className="flex-1 flex flex-col pb-10">
      <UnifiedHeader title={t('privacy') || 'سياسة الخصوصية'} onBack={onBack} />
      <main className="w-full max-w-3xl mx-auto px-3 sm:px-6 flex-1 flex flex-col gap-2">
        <div
          className="rounded-2xl border p-3 shadow-sm"
          style={{
            backgroundColor: theme.card,
            borderColor: theme.border,
            color: theme.text,
          }}
        >
          <div
            className="flex items-center gap-2 mb-3 pb-2.5 border-b"
            style={{ borderColor: theme.border }}
          >
            <ShieldCheck
              size={18}
              style={{ color: theme.isGolden ? theme.accent : '#2D8B6F' }}
            />
            <div>
              <h2 className="text-sm font-extrabold">{t('privacy') || 'سياسة الخصوصية'}</h2>
              <p className="text-[11px]" style={{ color: theme.textSecondary }}>
                {t('lastUpdated') || 'آخر تحديث: 2025'}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {sections.map((sec, idx) => (
              <div key={idx}>
                <h3 className="text-sm font-extrabold mb-1" style={{ color: headingColor }}>
                  {sec.title}
                </h3>
                <p
                  className="text-xs leading-relaxed whitespace-pre-line"
                  style={{ color: bodyColor }}
                >
                  {sec.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
