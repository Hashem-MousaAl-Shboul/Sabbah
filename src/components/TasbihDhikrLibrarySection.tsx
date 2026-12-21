import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookmarkCheck,
  BookmarkPlus,
  Check,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  COMMON_DHIKR_PRESETS,
  DHIKR_LIBRARY_CATEGORIES,
  type DhikrLibraryCategoryId,
  type DhikrPresetItem,
} from '@/constants/dhikr';
import { useTheme } from '@/theme/useTheme';
import { hapticService } from '@/utils/hapticService';
import type { Dhikr } from '@/types';

interface TasbihDhikrLibrarySectionProps {
  dhikrList: Dhikr[];
  activeDhikrIndex: number;
  isArabic: boolean;
  vibrationEnabled: boolean;
  onSwitchToDhikr: (index: number) => void;
  onSavePreset: (
    preset: Omit<Dhikr, 'id' | 'count'>,
    activate: boolean
  ) => { dhikr: Dhikr; index: number; alreadyExists: boolean };
  onUpdateTarget: (id: string, targetCount: number) => void;
  onDeleteSavedDhikr: (id: string) => void;
  onOpenAddCustomModal: () => void;
  onPresetSavedToast: (message: string) => void;
}

const QUICK_SAVED_TARGETS = [33, 99, 100] as const;

export function TasbihDhikrLibrarySection({
  dhikrList,
  activeDhikrIndex,
  isArabic,
  vibrationEnabled,
  onSwitchToDhikr,
  onSavePreset,
  onUpdateTarget,
  onDeleteSavedDhikr,
  onOpenAddCustomModal,
  onPresetSavedToast,
}: TasbihDhikrLibrarySectionProps) {
  const theme = useTheme();
  const isGolden = theme.isGolden;
  const isDark = theme.mode === 'dark';

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] =
    useState<DhikrLibraryCategoryId>('all');
  const [presetTargets, setPresetTargets] = useState<Record<string, number>>({});

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const surfaceStyle: React.CSSProperties = isGolden
    ? {
        backgroundColor: 'rgba(22, 18, 10, 0.88)',
        borderColor: 'rgba(245, 196, 81, 0.28)',
        color: '#FFF7DF',
      }
    : isDark
      ? {
          backgroundColor: 'rgba(29, 34, 52, 0.88)',
          borderColor: 'rgba(212, 168, 83, 0.22)',
          color: '#FFFFFF',
        }
      : {
          backgroundColor: 'rgba(255, 252, 247, 0.92)',
          borderColor: 'rgba(130, 88, 58, 0.2)',
          color: '#2A160E',
        };

  const mutedTextColor = isGolden
    ? '#D9C89C'
    : isDark
      ? '#B9C3BD'
      : '#6A4D3D';

  const accentColor = isGolden ? '#F5C451' : isDark ? '#D4A853' : '#B95729';
  const activeButtonText = isGolden || isDark ? '#0B0A07' : '#FFFDF9';

  const filteredSavedList = useMemo(() => {
    return dhikrList
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => {
        if (!normalizedQuery) return true;
        return (
          item.arabicText.toLowerCase().includes(normalizedQuery) ||
          item.transliteration.toLowerCase().includes(normalizedQuery) ||
          item.translation.toLowerCase().includes(normalizedQuery)
        );
      });
  }, [dhikrList, normalizedQuery]);

  const filteredPresets = useMemo(() => {
    return COMMON_DHIKR_PRESETS.filter((preset) => {
      if (selectedCategory !== 'all' && preset.category !== selectedCategory) {
        return false;
      }
      if (!normalizedQuery) return true;
      return (
        preset.arabicText.toLowerCase().includes(normalizedQuery) ||
        preset.transliteration.toLowerCase().includes(normalizedQuery) ||
        preset.translation.toLowerCase().includes(normalizedQuery) ||
        preset.referenceAr.toLowerCase().includes(normalizedQuery) ||
        preset.referenceEn.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [selectedCategory, normalizedQuery]);

  const getChosenTarget = (preset: DhikrPresetItem) =>
    presetTargets[preset.id] ?? preset.targetCount;

  const findSavedMatchIndex = (arabicText: string, targetCount: number) =>
    dhikrList.findIndex(
      (item) =>
        item.arabicText.trim() === arabicText.trim() &&
        item.targetCount === targetCount
    );

  const handleSaveOnly = (preset: DhikrPresetItem) => {
    const targetCount = getChosenTarget(preset);
    const result = onSavePreset(
      {
        arabicText: preset.arabicText,
        transliteration: preset.transliteration,
        translation: preset.translation,
        category: preset.category,
        targetCount,
        color: preset.color,
      },
      false
    );
    if (result.alreadyExists) {
      onPresetSavedToast(
        isArabic
          ? `الذكر محفوظ بالفعل بهدف ${targetCount}`
          : `Already saved with target ${targetCount}`
      );
    } else {
      onPresetSavedToast(
        isArabic
          ? `تم حفظ "${preset.arabicText}" (${targetCount})`
          : `Saved "${preset.transliteration}" (${targetCount})`
      );
    }
  };

  const handleUsePresetNow = (preset: DhikrPresetItem) => {
    const targetCount = getChosenTarget(preset);
    onSavePreset(
      {
        arabicText: preset.arabicText,
        transliteration: preset.transliteration,
        translation: preset.translation,
        category: preset.category,
        targetCount,
        color: preset.color,
      },
      true
    );
  };

  return (
    <section
      aria-label={isArabic ? 'مكتبة الأذكار' : 'Dhikr Library'}
      className="w-full px-3 sm:px-5 lg:px-7 pt-2 pb-6 md:pb-5 flex-1 flex flex-col gap-3"
    >
      {/* Library Title + Search + Custom Preset Trigger */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <h1
              className="text-lg sm:text-xl font-extrabold tracking-tight"
              style={{ color: surfaceStyle.color }}
            >
              {isArabic ? 'مكتبة الأذكار' : 'Dhikr Library'}
            </h1>
            <p
              className="text-[11px] sm:text-xs mt-0.5 tabular-nums"
              style={{ color: mutedTextColor }}
            >
              {isArabic
                ? `${dhikrList.length} ذكر محفوظ · ${COMMON_DHIKR_PRESETS.length} صيغة شائعة بأهداف جاهزة`
                : `${dhikrList.length} saved · ${COMMON_DHIKR_PRESETS.length} common presets with target counts`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              if (vibrationEnabled) hapticService.trigger('select');
              onOpenAddCustomModal();
            }}
            className="min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-transform duration-150 active:scale-95 cursor-pointer"
            style={{
              backgroundColor: accentColor,
              color: activeButtonText,
            }}
          >
            <Plus size={14} strokeWidth={2.5} />
            <span>{isArabic ? 'ذكر مخصص' : 'Custom Dhikr'}</span>
          </button>
        </div>

        {/* Search Input */}
        <div
          className="relative flex items-center rounded-xl border backdrop-blur-md"
          style={surfaceStyle}
        >
          <Search
            size={15}
            className="ms-3 shrink-0"
            style={{ color: mutedTextColor }}
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isArabic
                ? 'ابحث في الأذكار المحفوظة أو الصيغ الشائعة...'
                : 'Search saved dhikr or presets...'
            }
            aria-label={isArabic ? 'بحث في مكتبة الأذكار' : 'Search Dhikr Library'}
            className="w-full min-h-[36px] px-2.5 py-1.5 bg-transparent text-xs focus:outline-none"
            style={{ color: surfaceStyle.color }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="min-w-[36px] min-h-[36px] flex items-center justify-center cursor-pointer shrink-0"
              style={{ color: mutedTextColor }}
              aria-label={isArabic ? 'مسح البحث' : 'Clear search'}
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Section 1: Saved Dhikrs (Active List) */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <h2
            className="text-xs sm:text-sm font-extrabold"
            style={{ color: surfaceStyle.color }}
          >
            {isArabic ? 'قائمتي المحفوظة' : 'Saved Presets'}
          </h2>
          <span
            className="text-[11px] font-semibold tabular-nums"
            style={{ color: mutedTextColor }}
          >
            {isArabic
              ? `${filteredSavedList.length} من ${dhikrList.length}`
              : `${filteredSavedList.length} of ${dhikrList.length}`}
          </span>
        </div>

        {filteredSavedList.length === 0 ? (
          <div
            className="rounded-2xl border p-4 text-center text-xs"
            style={{ ...surfaceStyle, color: mutedTextColor }}
          >
            {isArabic
              ? 'لا توجد أذكار محفوظة مطابقة لبحثك'
              : 'No saved dhikr matches your search'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
            {filteredSavedList.map(({ item, idx }) => {
              const isActive = idx === activeDhikrIndex;
              const safeTarget = Math.max(1, item.targetCount || 33);
              const pct = Math.min(100, Math.round((item.count / safeTarget) * 100));

              return (
                <article
                  key={item.id}
                  className="rounded-2xl border p-3 flex flex-col justify-between gap-2.5 transition-colors duration-150"
                  style={{
                    ...surfaceStyle,
                    borderColor: isActive ? accentColor : surfaceStyle.borderColor,
                  }}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                      <p
                        dir="rtl"
                        className="font-quran text-lg font-bold leading-relaxed"
                        style={{ color: surfaceStyle.color }}
                      >
                        {item.arabicText}
                      </p>
                      {item.transliteration && (
                        <p
                          dir="ltr"
                          className="text-[11px] font-bold mt-0.5 truncate"
                          style={{ color: accentColor }}
                        >
                          {item.transliteration}
                        </p>
                      )}
                      <p
                        className="text-[11px] mt-0.5 tabular-nums"
                        style={{ color: mutedTextColor }}
                      >
                        {isArabic
                          ? `العدّ الحالي ${item.count} / ${safeTarget} (${pct}%)`
                          : `Progress ${item.count} / ${safeTarget} (${pct}%)`}
                      </p>
                    </div>

                    {dhikrList.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteSavedDhikr(item.id)}
                        className="min-w-[36px] min-h-[36px] -me-1.5 -mt-1.5 rounded-xl flex items-center justify-center opacity-70 hover:opacity-100 transition-opacity cursor-pointer shrink-0"
                        style={{ color: mutedTextColor }}
                        aria-label={
                          isArabic
                            ? `حذف ${item.arabicText}`
                            : `Remove ${item.transliteration || item.arabicText}`
                        }
                        title={isArabic ? 'حذف من المحفوظات' : 'Remove from saved'}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>

                  {/* Subtle progress bar */}
                  <div
                    className="h-1.5 w-full rounded-full overflow-hidden"
                    style={{ backgroundColor: 'rgba(148, 163, 184, 0.18)' }}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-200"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: accentColor,
                      }}
                    />
                  </div>

                  {/* Target quick selector + Switch button */}
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <div
                      role="group"
                      aria-label={isArabic ? 'تعديل الهدف' : 'Adjust target count'}
                      className="flex items-center gap-1"
                    >
                      {QUICK_SAVED_TARGETS.map((targetOpt) => {
                        const selectedTarget = item.targetCount === targetOpt;
                        return (
                          <button
                            key={targetOpt}
                            type="button"
                            onClick={() => onUpdateTarget(item.id, targetOpt)}
                            aria-pressed={selectedTarget}
                            className="min-w-[34px] min-h-[30px] px-2 rounded-lg border text-[11px] font-extrabold tabular-nums transition-colors cursor-pointer whitespace-nowrap shrink-0"
                            style={
                              selectedTarget
                                ? {
                                    backgroundColor: accentColor,
                                    borderColor: accentColor,
                                    color: activeButtonText,
                                  }
                                : {
                                    borderColor: surfaceStyle.borderColor,
                                    color: mutedTextColor,
                                  }
                            }
                          >
                            {targetOpt}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => onSwitchToDhikr(idx)}
                      className="min-h-[34px] px-3 py-1.5 rounded-xl border text-[11px] font-extrabold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-transform duration-150 active:scale-95 cursor-pointer"
                      style={
                        isActive
                          ? {
                              backgroundColor: accentColor,
                              borderColor: accentColor,
                              color: activeButtonText,
                            }
                          : {
                              borderColor: accentColor,
                              color: accentColor,
                            }
                      }
                    >
                      {isActive ? (
                        <>
                          <Check size={13} strokeWidth={2.8} />
                          <span>{isArabic ? 'نشط · فتح العدّاد' : 'Active · Open'}</span>
                        </>
                      ) : (
                        <>
                          <ArrowRight size={13} className={isArabic ? 'rotate-180' : ''} />
                          <span>{isArabic ? 'تفعيل الآن' : 'Switch'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Hairline section separator */}
      <div
        className="h-px w-full"
        style={{ backgroundColor: surfaceStyle.borderColor }}
      />

      {/* Section 2: Common Dhikr Presets Catalog */}
      <div className="flex flex-col gap-2.5">
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2">
            <h2
              className="text-xs sm:text-sm font-extrabold"
              style={{ color: surfaceStyle.color }}
            >
              {isArabic ? 'الأذكار الشائعة والمأثورة' : 'Common Dhikr Presets'}
            </h2>
            <span
              className="text-[11px] font-semibold tabular-nums"
              style={{ color: mutedTextColor }}
            >
              {filteredPresets.length}
            </span>
          </div>

          {/* Interactive Category Filter Controls */}
          <div
            role="tablist"
            aria-label={isArabic ? 'تصنيف الأذكار' : 'Dhikr categories'}
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
          >
            {DHIKR_LIBRARY_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    if (vibrationEnabled) hapticService.trigger('select');
                    setSelectedCategory(cat.id);
                  }}
                  className="min-h-[34px] px-3 py-1.5 rounded-lg border text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer"
                  style={
                    active
                      ? {
                          backgroundColor: accentColor,
                          borderColor: accentColor,
                          color: activeButtonText,
                        }
                      : {
                          backgroundColor: surfaceStyle.backgroundColor,
                          borderColor: surfaceStyle.borderColor,
                          color: mutedTextColor,
                        }
                  }
                >
                  {isArabic ? cat.nameAr : cat.nameEn}
                </button>
              );
            })}
          </div>
        </div>

        {filteredPresets.length === 0 ? (
          <div
            className="rounded-2xl border p-5 text-center text-xs"
            style={{ ...surfaceStyle, color: mutedTextColor }}
          >
            {isArabic
              ? 'لا توجد صيغ مطابقة لبحثك في هذا التصنيف'
              : 'No common presets match your filter'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
            {filteredPresets.map((preset) => {
              const chosenTarget = getChosenTarget(preset);
              const savedIdx = findSavedMatchIndex(preset.arabicText, chosenTarget);
              const isSaved = savedIdx !== -1;
              const isCurrentlyActive = isSaved && savedIdx === activeDhikrIndex;

              return (
                <article
                  key={preset.id}
                  className="rounded-2xl border p-3 flex flex-col justify-between gap-2.5"
                  style={surfaceStyle}
                >
                  <div>
                    <div
                      className="text-[11px] font-semibold mb-1 flex items-center gap-1.5 flex-wrap"
                      style={{ color: mutedTextColor }}
                    >
                      <span>{isArabic ? preset.categoryLabelAr : preset.categoryLabelEn}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {isArabic ? `الهدف ${chosenTarget}` : `${chosenTarget} target`}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{isArabic ? preset.referenceAr : preset.referenceEn}</span>
                    </div>

                    <h3
                      dir="rtl"
                      className="font-quran text-lg font-bold leading-relaxed"
                      style={{ color: surfaceStyle.color }}
                    >
                      {preset.arabicText}
                    </h3>

                    <p
                      dir="ltr"
                      className="text-[11px] font-bold mt-0.5"
                      style={{ color: accentColor }}
                    >
                      {preset.transliteration}
                    </p>
                    <p
                      dir="ltr"
                      className="text-[11px] mt-0.5 leading-snug"
                      style={{ color: mutedTextColor }}
                    >
                      {preset.translation}
                    </p>
                  </div>

                  {/* Pre-set target options & Save / Switch actions */}
                  <div className="flex flex-col gap-2 pt-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-[11px] font-semibold"
                        style={{ color: mutedTextColor }}
                      >
                        {isArabic ? 'العدد المستهدف:' : 'Preset target:'}
                      </span>
                      <div
                        role="group"
                        aria-label={isArabic ? 'اختيار العدد المستهدف' : 'Select preset target'}
                        className="flex items-center gap-1"
                      >
                        {preset.targetOptions.map((opt) => {
                          const isTargetChosen = chosenTarget === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => {
                                if (vibrationEnabled) hapticService.trigger('select');
                                setPresetTargets((prev) => ({
                                  ...prev,
                                  [preset.id]: opt,
                                }));
                              }}
                              aria-pressed={isTargetChosen}
                              className="min-w-[34px] min-h-[30px] px-2 rounded-lg border text-[11px] font-extrabold tabular-nums transition-colors cursor-pointer whitespace-nowrap shrink-0"
                              style={
                                isTargetChosen
                                  ? {
                                      backgroundColor: accentColor,
                                      borderColor: accentColor,
                                      color: activeButtonText,
                                    }
                                  : {
                                      borderColor: surfaceStyle.borderColor,
                                      color: mutedTextColor,
                                    }
                              }
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveOnly(preset)}
                        className="flex-1 min-h-[36px] px-2.5 py-1.5 rounded-xl border text-[11px] font-extrabold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                        style={{
                          borderColor: isSaved ? accentColor : surfaceStyle.borderColor,
                          color: isSaved ? accentColor : surfaceStyle.color,
                        }}
                      >
                        {isSaved ? (
                          <>
                            <BookmarkCheck size={14} />
                            <span>{isArabic ? 'محفوظ' : 'Saved'}</span>
                          </>
                        ) : (
                          <>
                            <BookmarkPlus size={14} />
                            <span>{isArabic ? 'حفظ' : 'Save'}</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleUsePresetNow(preset)}
                        className="flex-1 min-h-[36px] px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold flex items-center justify-center gap-1.5 whitespace-nowrap transition-transform duration-150 active:scale-95 cursor-pointer"
                        style={{
                          backgroundColor: accentColor,
                          color: activeButtonText,
                        }}
                      >
                        {isCurrentlyActive ? (
                          <>
                            <Check size={14} strokeWidth={2.8} />
                            <span>{isArabic ? 'فتح العدّاد' : 'Open Counter'}</span>
                          </>
                        ) : (
                          <>
                            <ArrowRight
                              size={14}
                              className={isArabic ? 'rotate-180' : ''}
                            />
                            <span>
                              {isSaved
                                ? isArabic
                                  ? 'تفعيل'
                                  : 'Switch'
                                : isArabic
                                  ? 'حفظ وتفعيل'
                                  : 'Save & Use'}
                            </span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
