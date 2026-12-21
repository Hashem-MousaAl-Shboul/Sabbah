import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Minus, RotateCcw, Vibrate, VibrateOff } from 'lucide-react';
import { useTheme } from '@/theme/useTheme';
import type { TasbihCharacterId } from '@/constants/tasbihCharacters';
import type { Dhikr } from '@/types';

interface TasbihSceneCanvasProps {
  dhikr: Dhikr;
  onTap: () => void;
  onSelectTargetCount?: (targetCount: number) => void;
  showTransliteration: boolean;
  showTranslation: boolean;
  isArabic: boolean;
  characterId?: TasbihCharacterId;
  vibrationEnabled?: boolean;
  onToggleVibration?: () => void;
  onDecrement?: () => void;
  onReset?: () => void;
}

const TARGET_PRESETS = [33, 99, 100] as const;

interface PebbleSlot {
  cx: number;
  cy: number;
  r: number;
}

interface PopEffect {
  id: number;
  cx: number;
  cy: number;
  r: number;
}

interface FallingBead {
  id: number;
  startAt: number;
  duration: number;
  startX: number;
  startY: number;
  ctrlX: number;
  ctrlY: number;
  landX: number;
  landY: number;
}

// Upper-left diagonal coral-peach pearl strand matching the exact screenshot (8 glossy beads)
const ROSARY_BEADS = Array.from({ length: 8 }, (_, i) => {
  const t = 0.045 + (i / 8) * 0.855;
  const inv = 1 - t;
  return {
    x: inv * inv * -10 + 2 * inv * t * 94 + t * t * 184,
    y: inv * inv * 12 + 2 * inv * t * 38 + t * t * 52,
    r: 10.6,
  };
});

/**
 * Generates a full symmetrical rounded dome mound of glossy black pebbles sitting snugly
 * inside the wooden bowl rim (y=118 in the figure SVG viewBox 0 0 420 260).
 * Ordered bottom-to-top so crown pebbles knock away first on every tap.
 */
function buildDynamicBowlPebbles(total: number): PebbleSlot[] {
  const count = Math.max(1, Math.min(100, Math.round(total)));
  // Match exact visual packing of ~100 shiny rounded black spheres in a proud dome
  const rows =
    count === 100
      ? [15, 14, 13, 13, 12, 10, 9, 8, 6] // sums to 100 — exact screenshot mound silhouette
      : (() => {
          const cap0 = Math.min(15, Math.max(4, Math.ceil(Math.sqrt(count * 2.25))));
          const arr: number[] = [];
          let assigned = 0;
          let rowIdx = 0;
          while (assigned < count) {
            const take = Math.min(Math.max(1, Math.round(cap0 - rowIdx * 1.15)), count - assigned);
            arr.push(take);
            assigned += take;
            rowIdx += 1;
          }
          return arr;
        })();

  const r = count <= 35 ? 6.6 : count <= 65 ? 5.9 : 5.35;
  const dx = r * 1.88;
  const dy = r * 1.56;
  const baseY = 112;
  const centerX = 204;

  const slots: PebbleSlot[] = [];
  rows.forEach((rowCount, rIdx) => {
    const y = baseY - rIdx * dy;
    const rowWidth = (rowCount - 1) * dx;
    const startX = centerX - rowWidth / 2;
    for (let i = 0; i < rowCount; i++) {
      const jitterX = (((i * 7 + rIdx * 13) % 5) - 2) * 0.25;
      const jitterY = (((i * 11 + rIdx * 5) % 3) - 1) * 0.25;
      slots.push({ cx: startX + i * dx + jitterX, cy: y + jitterY, r });
    }
  });

  return slots;
}

function getCategoryLabel(dhikr: Dhikr): string {
  const tr = dhikr.transliteration.toLowerCase();
  if (tr.includes('astaghfir') || dhikr.arabicText.includes('أستغفر')) return 'ISTIGHFAR';
  if (tr.includes('subhan') || dhikr.arabicText.includes('سبحان')) return 'TASBIH';
  if (tr.includes('alhamd') || dhikr.arabicText.includes('الحمد')) return 'TAHMID';
  if (tr.includes('akbar') || dhikr.arabicText.includes('أكبر')) return 'TAKBIR';
  if (tr.includes('ilaha') || dhikr.arabicText.includes('إله')) return 'TAHLIL';
  return 'DHIKR';
}

function evalQuadBezier(p0: number, p1: number, p2: number, t: number): number {
  const inv = 1 - t;
  return inv * inv * p0 + 2 * inv * t * p1 + t * t * p2;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

const GROUND_TICKS = Array.from({ length: 19 }, (_, i) => 16 + i * 22);

const NIGHT_STARS = [
  { x: 46, y: 24, r: 1.3, delay: '0s' },
  { x: 112, y: 50, r: 1.1, delay: '0.8s' },
  { x: 170, y: 20, r: 1.2, delay: '1.5s' },
  { x: 256, y: 34, r: 1.0, delay: '2.1s' },
  { x: 312, y: 22, r: 1.4, delay: '0.5s' },
  { x: 368, y: 42, r: 1.2, delay: '1.8s' },
] as const;

export const TasbihSceneCanvas = memo(function TasbihSceneCanvas({
  dhikr,
  onTap,
  onSelectTargetCount,
  showTransliteration,
  showTranslation,
  isArabic,
  vibrationEnabled = true,
  onToggleVibration,
  onDecrement,
  onReset,
}: TasbihSceneCanvasProps) {
  const theme = useTheme();
  const isGolden = theme.isGolden;
  const isDark = theme.mode === 'dark';

  const safeTarget = Math.max(1, dhikr.targetCount || 100);
  const ratio = Math.min(1, dhikr.count / safeTarget);
  const isComplete = dhikr.count >= safeTarget;

  const pebbleTotal = safeTarget <= 100 ? safeTarget : 100;
  const pebbleSlots = useMemo(() => buildDynamicBowlPebbles(pebbleTotal), [pebbleTotal]);

  const targetRemaining = useMemo(() => {
    if (dhikr.count >= safeTarget) return 0;
    if (safeTarget <= 100) return Math.max(0, safeTarget - dhikr.count);
    return Math.max(1, Math.round(pebbleTotal * (1 - dhikr.count / safeTarget)));
  }, [dhikr.count, safeTarget, pebbleTotal]);

  const [popEffects, setPopEffects] = useState<PopEffect[]>([]);
  const [fallingBeads, setFallingBeads] = useState<FallingBead[]>([]);
  const [inFlightHoldCount, setInFlightHoldCount] = useState(0);

  const prevDhikrIdRef = useRef<string>(dhikr.id);
  const prevCountRef = useRef<number>(dhikr.count);
  const nextIdRef = useRef<number>(1);
  const rafRef = useRef<number | null>(null);
  const timeoutsRef = useRef<Set<number>>(new Set());
  const fallingBeadsRef = useRef<FallingBead[]>([]);
  fallingBeadsRef.current = fallingBeads;
  const beadNodeRefs = useRef<Map<number, SVGGElement | null>>(new Map());

  const counterRingRef = useRef<HTMLDivElement | null>(null);
  const cordBeadsGroupRef = useRef<SVGGElement | null>(null);
  const charRigRef = useRef<HTMLDivElement | null>(null);

  const scheduleTimeout = (cb: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timeoutsRef.current.delete(id);
      cb();
    }, ms);
    timeoutsRef.current.add(id);
  };

  useEffect(() => {
    const timers = timeoutsRef.current;
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
    };
  }, []);

  const triggerTapFeedback = () => {
    if (prefersReducedMotion()) return;
    counterRingRef.current?.animate?.(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(0.92)' },
        { transform: 'scale(1.03)' },
        { transform: 'scale(1)' },
      ],
      { duration: 200, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );
    cordBeadsGroupRef.current?.animate?.(
      [
        { transform: 'translate(0px, 0px)' },
        { transform: 'translate(9px, 2px)' },
        { transform: 'translate(0px, 0px)' },
      ],
      { duration: 210, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
    );
    charRigRef.current?.animate?.(
      [
        { transform: 'translateY(0px) scale(1)' },
        { transform: 'translateY(-4px) scale(1.03)' },
        { transform: 'translateY(0px) scale(1)' },
      ],
      { duration: 240, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );
  };

  useEffect(() => {
    if (prevDhikrIdRef.current !== dhikr.id) {
      prevDhikrIdRef.current = dhikr.id;
      prevCountRef.current = dhikr.count;
      setFallingBeads([]);
      setInFlightHoldCount(0);
      setPopEffects([]);
      return;
    }

    const prevCount = prevCountRef.current;
    prevCountRef.current = dhikr.count;
    if (dhikr.count <= prevCount) {
      setFallingBeads([]);
      setInFlightHoldCount(0);
      setPopEffects([]);
      return;
    }

    if (prefersReducedMotion()) return;

    const slotIdx = Math.min(pebbleSlots.length - 1, Math.max(0, targetRemaining));
    const slot = pebbleSlots[slotIdx] ?? { cx: 204, cy: 90, r: 5.35 };
    const id = nextIdRef.current++;

    const landX = 210 + (slot.cx - 204) * 0.56;
    const landY = 128 + (slot.cy - 114) * 0.56;

    const bead: FallingBead = {
      id,
      startAt: performance.now(),
      duration: 340,
      startX: 168,
      startY: -40,
      ctrlX: (168 + landX) / 2 + 10,
      ctrlY: 16,
      landX,
      landY,
    };

    setFallingBeads((prev) => [...prev.slice(-6), bead]);
    setInFlightHoldCount((c) => c + 1);

    scheduleTimeout(() => {
      setFallingBeads((prev) => prev.filter((b) => b.id !== id));
      setInFlightHoldCount((c) => Math.max(0, c - 1));
      const popId = id * 1000;
      setPopEffects((prev) => [
        ...prev.slice(-5),
        { id: popId, cx: slot.cx, cy: slot.cy, r: slot.r },
      ]);
      scheduleTimeout(() => {
        setPopEffects((prev) => prev.filter((p) => p.id !== popId));
      }, 390);
    }, bead.duration);
  }, [dhikr.id, dhikr.count, targetRemaining, pebbleSlots]);

  useEffect(() => {
    if (fallingBeads.length === 0) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }
    let active = true;
    const tick = () => {
      if (!active) return;
      const now = performance.now();
      for (const bead of fallingBeadsRef.current) {
        const el = beadNodeRefs.current.get(bead.id);
        if (!el) continue;
        const p = (now - bead.startAt) / bead.duration;
        if (p < 0 || p > 1) {
          el.setAttribute('opacity', '0');
          continue;
        }
        const t = p * p * (1.2 - 0.2 * p);
        const clamped = Math.min(1, Math.max(0, t));
        const x = evalQuadBezier(bead.startX, bead.ctrlX, bead.landX, clamped);
        const y = evalQuadBezier(bead.startY, bead.ctrlY, bead.landY, clamped);
        const sc = 1 - clamped * 0.34;
        el.setAttribute('opacity', '0.96');
        el.setAttribute('transform', `translate(${x.toFixed(1)}, ${y.toFixed(1)}) scale(${sc.toFixed(2)})`);
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      active = false;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [fallingBeads.length]);

  const showCelebration = isComplete && inFlightHoldCount === 0 && fallingBeads.length === 0;
  const visibleBlackCount = Math.min(
    pebbleSlots.length,
    Math.max(0, targetRemaining + inFlightHoldCount)
  );

  // Wooden crate sits directly on the character's arms/hands covering his misbaha until pebbles finish
  const PEBBLE_DOME_TRANSFORM = 'translate(210, 128) scale(0.56) translate(-204, -114)';

  const palette = isGolden
    ? {
        pillBg: 'rgba(26, 22, 12, 0.68)',
        pillBorder: 'rgba(245, 196, 81, 0.45)',
        pillText: '#E6D39A',
        pillCount: '#FFD166',
        heroInk: '#FFF7DF',
        translitInk: '#F5C451',
        subInk: '#D9C89C',
        accentInk: '#FFD166',
        dividerLine: 'rgba(245, 196, 81, 0.32)',
        moonFill: '#FFE29A',
        moonGlow: 'rgba(255, 209, 102, 0.28)',
        counterBg: '#1E180B',
        counterOuterBorder: 'rgba(245, 196, 81, 0.65)',
        counterRingTrack: 'rgba(245, 196, 81, 0.2)',
        counterRingFill: '#F5C451',
        counterText: '#FFF7DF',
        counterSubText: '#D4A853',
        copyTitle: '#FFF7DF',
        copySub: '#D6C494',
        mtnFarTop: '#352610',
        mtnFarBot: '#1E1508',
        mtnMidTop: '#4A3516',
        mtnMidBot: '#2A1D0B',
        mtnLight: '#B08334',
        mtnShade: '#140D04',
        duneBack: '#3D2B10',
        duneFront: '#241808',
        groundLine: 'rgba(245, 196, 81, 0.26)',
        groundTick: 'rgba(245, 196, 81, 0.34)',
        figNear: '#F2CC79',
        figFar: '#B38834',
        eyeInk: '#1A1308',
        bowlFill: '#6B4815',
        bowlShade: '#3E280A',
        bowlRim: '#8C6226',
        bowlText: '#FFF4D6',
        beadTop: '#FFE7CF',
        beadMid: '#E3A73E',
        beadBot: '#946718',
        cordStroke: 'rgba(245, 196, 81, 0.56)',
        footerText: 'rgba(255, 244, 214, 0.78)',
        dockBg: 'rgba(20, 16, 8, 0.62)',
        dockBorder: 'rgba(245, 196, 81, 0.28)',
      }
    : isDark
      ? {
          pillBg: 'rgba(18, 25, 42, 0.68)',
          pillBorder: 'rgba(212, 168, 83, 0.42)',
          pillText: '#CBD5E1',
          pillCount: '#F5C451',
          heroInk: '#FFF9F0',
          translitInk: '#F4DFC8',
          subInk: '#B9C3BD',
          accentInk: '#E89B6C',
          dividerLine: 'rgba(212, 168, 83, 0.32)',
          moonFill: '#FBE6BE',
          moonGlow: 'rgba(251, 230, 190, 0.24)',
          counterBg: '#192238',
          counterOuterBorder: 'rgba(212, 168, 83, 0.6)',
          counterRingTrack: 'rgba(212, 168, 83, 0.2)',
          counterRingFill: '#D4A853',
          counterText: '#FFFFFF',
          counterSubText: '#B9C3BD',
          copyTitle: '#FFF7EE',
          copySub: '#CBD5E1',
          mtnFarTop: '#1E2D50',
          mtnFarBot: '#141E36',
          mtnMidTop: '#26385E',
          mtnMidBot: '#18243E',
          mtnLight: '#496394',
          mtnShade: '#0D1426',
          duneBack: '#1F2D4B',
          duneFront: '#141D32',
          groundLine: 'rgba(212, 168, 83, 0.24)',
          groundTick: 'rgba(212, 168, 83, 0.32)',
          figNear: '#F2E5D5',
          figFar: '#A89B8B',
          eyeInk: '#12192A',
          bowlFill: '#7A4630',
          bowlShade: '#422215',
          bowlRim: '#9C5C40',
          bowlText: '#FFF3E4',
          beadTop: '#FCE0CE',
          beadMid: '#E3976B',
          beadBot: '#9B4F28',
          cordStroke: 'rgba(232, 155, 108, 0.56)',
          footerText: 'rgba(255, 249, 240, 0.78)',
          dockBg: 'rgba(15, 23, 42, 0.6)',
          dockBorder: 'rgba(212, 168, 83, 0.24)',
        }
      : {
          pillBg: 'rgba(255, 252, 246, 0.5)',
          pillBorder: 'rgba(92, 50, 28, 0.34)',
          pillText: '#583320',
          pillCount: '#B84A27',
          heroInk: '#28130B',
          translitInk: '#28130B',
          subInk: '#5F3E2C',
          accentInk: '#B84A27',
          dividerLine: 'rgba(130, 82, 50, 0.28)',
          moonFill: '#FFF1CF',
          moonGlow: 'rgba(255, 249, 228, 0.85)',
          counterBg: '#FFFBF4',
          counterOuterBorder: '#5A2F19',
          counterRingTrack: 'rgba(92, 50, 28, 0.14)',
          counterRingFill: '#B84A27',
          counterText: '#28130B',
          counterSubText: '#6E4C3A',
          copyTitle: '#28130B',
          copySub: '#513424',
          mtnFarTop: '#EFBB87',
          mtnFarBot: '#F7D8B4',
          mtnMidTop: '#DC955F',
          mtnMidBot: '#EAAC77',
          mtnLight: '#F9D6AD',
          mtnShade: '#B66A3A',
          duneBack: '#D88A4E',
          duneFront: '#C67339',
          groundLine: 'rgba(90, 42, 18, 0.28)',
          groundTick: 'rgba(90, 42, 18, 0.34)',
          figNear: '#32150A',
          figFar: '#7D563B',
          eyeInk: '#FFF9F0',
          bowlFill: '#85583B',
          bowlShade: '#4E311C',
          bowlRim: '#A8744E',
          bowlText: '#FFF8EE',
          beadTop: '#FFE9D8',
          beadMid: '#F1A67E',
          beadBot: '#CA6D40',
          cordStroke: '#B0754E',
          footerText: 'rgba(255, 250, 242, 0.92)',
          dockBg: 'rgba(255, 248, 236, 0.56)',
          dockBorder: 'rgba(92, 50, 28, 0.2)',
        };

  const categoryLabel = getCategoryLabel(dhikr);
  const translationParts = useMemo(() => {
    const text = dhikr.translation?.trim() || '';
    if (!text) return null;
    const words = text.split(' ');
    if (words.length <= 1) return { prefix: '', highlight: text };
    const highlight = words.pop() ?? '';
    return { prefix: `${words.join(' ')} `, highlight };
  }, [dhikr.translation]);

  const isIstighfar =
    dhikr.transliteration.toLowerCase().includes('astaghfir') ||
    dhikr.arabicText.includes('أستغفر');

  const motivationTitle = isArabic
    ? showCelebration
      ? 'تقبل الله منا ومنكم'
      : 'خفّف\nحِملك'
    : showCelebration
      ? 'تقبل الله منا\nومنكم'
      : 'Lighten your\nload';

  const motivationSub = isArabic
    ? showCelebration
      ? 'أتممت الذكر بفضل الله\nوخفّ حِملك مطمئناً'
      : isIstighfar
        ? 'كل استغفارٍ\nيحطّ عنك وزراً'
        : 'كل تسبيحةٍ\nتحطّ عنك وزراً'
    : showCelebration
      ? 'May Allah accept\nYour load is lightened'
      : isIstighfar
        ? 'every istighfar\nknocks a sin away'
        : 'every dhikr\nknocks a sin away';

  const ringRadius = 46;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - ratio);

  const handleTap = () => {
    triggerTapFeedback();
    onTap();
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleTap}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          handleTap();
        }
      }}
      style={{ touchAction: 'manipulation' }}
      aria-label={`${dhikr.arabicText} — ${dhikr.count} / ${safeTarget}`}
      className="relative z-10 flex-1 flex flex-col justify-between w-full min-h-[calc(100dvh-180px)] md:min-h-[calc(100dvh-135px)] select-none cursor-pointer overflow-x-clip"
    >
      {/* Top-Right Glowing Crescent Moon (exact screenshot position) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-9 right-4 sm:right-10 w-20 h-20 flex items-center justify-center z-0"
      >
        <div
          className="absolute inset-0 rounded-full blur-xl"
          style={{
            background: `radial-gradient(circle, ${palette.moonGlow} 0%, transparent 72%)`,
          }}
        />
        <svg width={40} height={40} viewBox="0 0 64 64" className="relative opacity-95">
          <path
            d="M42 12 C27 14, 17 27, 19 41 C21 51, 31 57, 42 55 C30 51, 25 40, 27 28 C29 20, 35 15, 42 12 Z"
            fill={palette.moonFill}
          />
        </svg>
      </div>

      {/* Subtle Night Stars (Dark / Golden modes only) */}
      {(isDark || isGolden) && (
        <svg
          aria-hidden="true"
          viewBox="0 0 420 120"
          preserveAspectRatio="xMidYMin slice"
          className="pointer-events-none fixed top-0 inset-x-0 w-full h-[34vh] opacity-80 z-0"
        >
          {NIGHT_STARS.map((star, idx) => (
            <circle
              key={idx}
              cx={star.x}
              cy={star.y}
              r={star.r}
              fill={palette.moonFill}
              className="animate-tasbih-star-twinkle"
              style={{ animationDelay: star.delay }}
            />
          ))}
        </svg>
      )}

      {/* 1. Top Sacred Calligraphy Block matching Screenshot */}
      <div className="relative z-10 w-full max-w-md mx-auto px-4 pt-1 sm:pt-2 flex flex-col items-center">
        {/* Capsule Pill: ISTIGHFAR · 0 / 100 */}
        <div
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[10px] font-bold tracking-[0.15em] uppercase tabular-nums backdrop-blur-xs"
          style={{
            backgroundColor: palette.pillBg,
            borderColor: palette.pillBorder,
            color: palette.pillText,
          }}
        >
          <span>{categoryLabel}</span>
          <span aria-hidden="true">·</span>
          <span>
            <strong style={{ color: palette.pillCount, fontWeight: 800 }}>
              {dhikr.count}
            </strong>{' '}
            / {safeTarget}
          </span>
        </div>

        {/* Monumental Arabic Dhikr */}
        <h2
          dir="rtl"
          className="font-quran text-[32px] sm:text-[38px] font-bold leading-[1.18] text-center mt-1.5 px-2 heading-balance"
          style={{
            color: palette.heroInk,
            textShadow:
              isDark || isGolden
                ? '0 4px 18px rgba(0, 0, 0, 0.4)'
                : '0 2px 12px rgba(255, 250, 240, 0.72)',
          }}
        >
          {dhikr.arabicText}
        </h2>

        {/* Thin Hairline Divider + Terracotta Diamond */}
        <div className="w-full max-w-[164px] flex items-center gap-2 my-1.5">
          <div className="h-px flex-1" style={{ backgroundColor: palette.dividerLine }} />
          <span
            aria-hidden="true"
            className="w-1.5 h-1.5 rotate-45 shrink-0"
            style={{ backgroundColor: palette.accentInk }}
          />
          <div className="h-px flex-1" style={{ backgroundColor: palette.dividerLine }} />
        </div>

        {showTransliteration && dhikr.transliteration && (
          <p
            dir="ltr"
            className="text-[18px] sm:text-[21px] font-extrabold tracking-tight text-center leading-tight"
            style={{ color: palette.translitInk }}
          >
            {dhikr.transliteration}
          </p>
        )}

        {showTranslation && translationParts && (
          <p
            dir="ltr"
            className="text-[11.5px] sm:text-[12.5px] font-medium text-center mt-0.5"
            style={{ color: palette.subInk }}
          >
            <span>{translationParts.prefix}</span>
            <strong style={{ color: palette.accentInk, fontWeight: 800 }}>
              {translationParts.highlight}
            </strong>
          </p>
        )}
      </div>

      {/* 2. Upper-Left Diagonal Coral-Peach Pearl Strand (separate clean band — zero text collision!) */}
      <div className="relative z-10 w-full max-w-[390px] mx-auto -mt-0.5 overflow-visible">
        <svg
          viewBox="0 0 420 74"
          aria-hidden="true"
          className="pointer-events-none w-full h-auto max-h-[48px] block overflow-visible"
        >
          <defs>
            <radialGradient id="ssPearlBead" cx="34%" cy="28%" r="68%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
              <stop offset="22%" stopColor={palette.beadTop} />
              <stop offset="56%" stopColor={palette.beadMid} />
              <stop offset="100%" stopColor={palette.beadBot} />
            </radialGradient>
          </defs>
          <path
            d="M -10 12 Q 94 38, 186 52"
            fill="none"
            stroke={palette.cordStroke}
            strokeWidth={1.6}
          />
          <circle cx={188} cy={52} r={3.6} fill="#C8A028" />
          <g ref={cordBeadsGroupRef}>
            {ROSARY_BEADS.map((bead, idx) => (
              <g key={idx}>
                <circle cx={bead.x} cy={bead.y + 3.2} r={bead.r * 0.9} fill="#5C2D14" opacity={0.14} />
                <circle cx={bead.x} cy={bead.y} r={bead.r} fill="url(#ssPearlBead)" />
              </g>
            ))}
          </g>
        </svg>
      </div>

      {/* 3. Mid-Row Two-Column Split matching Screenshot: Left Copy + Right White Counter Ring */}
      <div
        dir="ltr"
        className="relative z-10 w-full max-w-[390px] mx-auto px-5 sm:px-6 flex items-center justify-between gap-3 my-0.5"
      >
        <div
          dir={isArabic ? 'rtl' : 'ltr'}
          className={`max-w-[58%] ${isArabic ? 'text-right' : 'text-left'}`}
        >
          <p
            dir={showCelebration || isArabic ? 'rtl' : 'ltr'}
            className={`${
              showCelebration
                ? 'font-quran text-[19px] sm:text-[21px] leading-[1.2]'
                : 'text-[17px] sm:text-[19px] leading-[1.16]'
            } font-extrabold whitespace-pre-line`}
            style={{ color: showCelebration ? palette.accentInk : palette.copyTitle }}
          >
            {motivationTitle}
          </p>
          <p
            className="text-[11px] sm:text-[12px] font-medium leading-[1.35] mt-1 whitespace-pre-line"
            style={{ color: palette.copySub }}
          >
            {motivationSub}
          </p>
        </div>

        <div
          ref={counterRingRef}
          className="relative w-[76px] h-[76px] sm:w-[84px] sm:h-[84px] rounded-full flex items-center justify-center shrink-0 will-change-transform"
          style={{
            filter:
              isDark || isGolden
                ? 'drop-shadow(0 8px 18px rgba(0, 0, 0, 0.42))'
                : 'drop-shadow(0 8px 18px rgba(74, 36, 19, 0.16))',
          }}
        >
          <div
            className="absolute inset-0 rounded-full border-[2px]"
            style={{ borderColor: palette.counterOuterBorder }}
          />
          <svg viewBox="0 0 112 112" className="w-full h-full -rotate-90">
            <circle
              cx={56}
              cy={56}
              r={ringRadius}
              fill="none"
              stroke={palette.counterRingTrack}
              strokeWidth={4}
            />
            <circle
              cx={56}
              cy={56}
              r={ringRadius}
              fill="none"
              stroke={palette.counterRingFill}
              strokeWidth={4}
              strokeLinecap="round"
              strokeDasharray={ringCirc}
              strokeDashoffset={ringOffset}
              className="transition-[stroke-dashoffset] duration-200 ease-out"
            />
          </svg>
          <div
            className="absolute w-[64px] h-[64px] sm:w-[70px] sm:h-[70px] rounded-full flex flex-col items-center justify-center border"
            style={{
              backgroundColor: palette.counterBg,
              borderColor: palette.dividerLine,
            }}
          >
            <span
              className="text-[24px] sm:text-[26px] font-extrabold leading-none tabular-nums"
              style={{ color: palette.counterText }}
            >
              {dhikr.count}
            </span>
            <span
              className="text-[9.5px] font-bold mt-0.5 tabular-nums"
              style={{ color: palette.counterSubText }}
            >
              / {safeTarget}
            </span>
          </div>
        </div>
      </div>

      {/* 4. Bottom Symbolic Stage: Grounded Figure + Locked Desert Dunes & Sand Floor */}
      <div className="relative z-10 w-full mt-auto flex flex-col items-center">
        {/* Horizon Band: sculpted layered desert mountains framing the character; feet rest flush on bottom seam */}
        <div className="relative w-full flex flex-col items-center">
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 150"
            preserveAspectRatio="xMidYMax slice"
            className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 w-screen lg:left-auto lg:translate-x-0 lg:start-0 lg:w-[156%] h-[116px] sm:h-[138px] lg:h-[156px] z-0"
          >
            <defs>
              <linearGradient id="ssMtnFarGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={palette.mtnFarTop} stopOpacity="0.9" />
                <stop offset="100%" stopColor={palette.mtnFarBot} stopOpacity="0.48" />
              </linearGradient>
              <linearGradient id="ssMtnMidGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={palette.mtnMidTop} />
                <stop offset="100%" stopColor={palette.mtnMidBot} />
              </linearGradient>
              <linearGradient id="ssMtnMist" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={palette.mtnFarBot} stopOpacity="0" />
                <stop offset="100%" stopColor={palette.mtnFarBot} stopOpacity="0.44" />
              </linearGradient>
            </defs>

            {/* Layer 1: Far atmospheric mountain range with peaks framing both mobile & desktop */}
            <path
              d="M 0 150 L 0 74 L 118 32 L 228 68 L 320 44 L 420 26 L 494 74 L 560 98 L 636 102 L 704 72 L 778 20 L 866 64 L 962 34 L 1078 66 L 1200 42 L 1200 150 Z"
              fill="url(#ssMtnFarGrad)"
            />

            {/* Soft desert valley mist separating far and mid peaks */}
            <rect x={0} y={84} width={1200} height={66} fill="url(#ssMtnMist)" />

            {/* Layer 2: Mid sculpted desert peaks visible cleanly on mobile & desktop */}
            <path
              d="M 0 150 L 0 108 L 154 66 L 266 102 L 368 78 L 456 54 L 526 106 L 600 120 L 680 106 L 748 56 L 836 96 L 938 64 L 1054 100 L 1200 76 L 1200 150 Z"
              fill="url(#ssMtnMidGrad)"
            />

            {/* Sunlit moon-facing right ridge facets */}
            <polygon points="154,66 192,126 266,102" fill={palette.mtnLight} opacity={0.44} />
            <polygon points="456,54 486,126 526,106" fill={palette.mtnLight} opacity={0.48} />
            <polygon points="748,56 786,126 836,96" fill={palette.mtnLight} opacity={0.5} />
            <polygon points="938,64 982,126 1054,100" fill={palette.mtnLight} opacity={0.46} />

            {/* Soft shaded left ridge slopes for sculptural depth */}
            <polygon points="154,66 192,126 104,130" fill={palette.mtnShade} opacity={0.22} />
            <polygon points="456,54 486,126 404,130" fill={palette.mtnShade} opacity={0.22} />
            <polygon points="748,56 786,126 694,130" fill={palette.mtnShade} opacity={0.2} />
            <polygon points="938,64 982,126 882,130" fill={palette.mtnShade} opacity={0.2} />

            {/* Layer 3: Rolling near foothill dune anchoring cleanly into foreground sand */}
            <path
              d="M 0 128 Q 185 112, 390 126 Q 615 140, 860 118 Q 1055 104, 1200 122 L 1200 150 L 0 150 Z"
              fill={palette.duneBack}
            />
          </svg>

          <div className="relative z-10 w-full max-w-[380px] mx-auto px-2">
            {/* Layer A (z-0): Ground grass ticks + dynamic contact shadows directly under sandals */}
            <svg
              viewBox="0 0 420 220"
              preserveAspectRatio="xMidYMax meet"
              aria-hidden="true"
              className="pointer-events-none relative z-0 w-full h-auto max-h-[196px] sm:max-h-[218px] block overflow-visible"
            >
              {GROUND_TICKS.map((x, idx) => (
                <line
                  key={x}
                  x1={x}
                  y1={220}
                  x2={x + (idx % 2 === 0 ? 2.5 : -2)}
                  y2={idx % 3 === 0 ? 212 : 214.5}
                  stroke={palette.groundTick}
                  strokeWidth={1.1}
                  strokeLinecap="round"
                />
              ))}
              {showCelebration && (
                <ellipse cx={98} cy={220} rx={38} ry={3.4} fill="#000000" opacity={0.16} />
              )}
              <ellipse
                cx={210}
                cy={220}
                rx={44}
                ry={4.2}
                fill="#000000"
                opacity={0.24}
                className={showCelebration ? 'animate-tasbih-shadow-jump' : undefined}
              />
            </svg>

            {/* Layer B (z-10): Extracted Muslim Male Character dead-center holding his misbaha */}
            <div
              ref={charRigRef}
              className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 z-10 will-change-transform flex flex-col items-center"
            >
              <img
                src="/assets/characters/male_dhikr.png"
                alt={isArabic ? 'شخصية الذكر' : 'Dhikr character'}
                draggable={false}
                className={`h-[196px] sm:h-[218px] w-auto max-w-none object-contain select-none origin-bottom ${
                  showCelebration ? 'animate-tasbih-char-jump' : 'animate-tasbih-char-breathe'
                }`}
                style={{
                  filter:
                    isDark || isGolden
                      ? 'drop-shadow(0 8px 18px rgba(0, 0, 0, 0.45))'
                      : 'drop-shadow(0 6px 14px rgba(56, 24, 10, 0.2))',
                }}
              />
            </div>

            {/* Layer C (z-20): Wooden SINS Box + 100 black pebbles ON the character while counting; drops aside empty on completion */}
            <svg
              viewBox="0 0 420 220"
              preserveAspectRatio="xMidYMax meet"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 w-full h-full block overflow-visible"
            >
              <defs>
                <radialGradient id="ssObsidianPebble" cx="34%" cy="26%" r="68%">
                  <stop offset="0%" stopColor="#A6A4B4" />
                  <stop offset="28%" stopColor="#2A2733" />
                  <stop offset="100%" stopColor="#060509" />
                </radialGradient>
                <linearGradient id="ssBoxGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor={palette.bowlRim} />
                  <stop offset="28%" stopColor={palette.bowlFill} />
                  <stop offset="100%" stopColor={palette.bowlShade} />
                </linearGradient>
                <radialGradient id="ssDropPearl" cx="34%" cy="28%" r="68%">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
                  <stop offset="24%" stopColor={palette.beadTop} />
                  <stop offset="56%" stopColor={palette.beadMid} />
                  <stop offset="100%" stopColor={palette.beadBot} />
                </radialGradient>
              </defs>

              {showCelebration ? (
                <g>
                  {/* Empty wooden box dropped playfully aside onto the sand, revealing his misbaha! */}
                  <g className="animate-tasbih-box-drop">
                    <rect
                      x={-52}
                      y={-18}
                      width={104}
                      height={42}
                      rx={5}
                      fill="url(#ssBoxGrad)"
                      stroke={palette.bowlShade}
                      strokeWidth={1.6}
                    />
                    <line x1={-50} y1={-4} x2={50} y2={-4} stroke={palette.bowlShade} strokeWidth={1} opacity={0.35} />
                    <line x1={-50} y1={10} x2={50} y2={10} stroke={palette.bowlShade} strokeWidth={1} opacity={0.35} />
                    <rect x={-55} y={-23} width={110} height={8} rx={3} fill={palette.bowlRim} />
                    <circle cx={-45} cy={-12} r={1.8} fill={palette.bowlShade} opacity={0.55} />
                    <circle cx={45} cy={-12} r={1.8} fill={palette.bowlShade} opacity={0.55} />
                    <circle cx={-45} cy={17} r={1.8} fill={palette.bowlShade} opacity={0.55} />
                    <circle cx={45} cy={17} r={1.8} fill={palette.bowlShade} opacity={0.55} />
                    <text
                      x={0}
                      y={8}
                      textAnchor="middle"
                      fill={palette.bowlText}
                      fontSize={isArabic ? 13 : 12}
                      fontWeight={800}
                      letterSpacing={isArabic ? 0 : 3.6}
                      opacity={0.9}
                    >
                      {isArabic ? 'الذنوب' : 'SINS'}
                    </text>
                  </g>

                  {/* Joyful golden sparkles around the jumping character holding his misbaha */}
                  {[
                    { x: 146, y: 42, s: 1.0, delay: '0ms' },
                    { x: 276, y: 38, s: 0.95, delay: '180ms' },
                    { x: 210, y: -4, s: 1.18, delay: '320ms' },
                    { x: 162, y: 112, s: 0.85, delay: '440ms' },
                    { x: 260, y: 116, s: 0.85, delay: '520ms' },
                  ].map((star, idx) => (
                    <g key={idx} transform={`translate(${star.x}, ${star.y}) scale(${star.s})`}>
                      <path
                        d="M 0 -7 L 1.8 -1.8 L 7 0 L 1.8 1.8 L 0 7 L -1.8 1.8 L -7 0 L -1.8 -1.8 Z"
                        fill={palette.accentInk}
                        className="animate-tasbih-sparkle"
                        style={{ animationDelay: star.delay }}
                      />
                    </g>
                  ))}
                </g>
              ) : (
                <g>
                  {/* Glossy black pebble dome sitting cleanly on top of the box below his beard */}
                  <g transform={PEBBLE_DOME_TRANSFORM}>
                    {pebbleSlots.slice(0, visibleBlackCount).map((p, idx) => (
                      <circle
                        key={idx}
                        cx={p.cx}
                        cy={p.cy}
                        r={p.r}
                        fill="url(#ssObsidianPebble)"
                        stroke="rgba(255,255,255,0.08)"
                        strokeWidth={0.45}
                      />
                    ))}

                    {popEffects.map((pop) => (
                      <g key={pop.id}>
                        <circle
                          cx={pop.cx}
                          cy={pop.cy}
                          r={pop.r * 1.45}
                          fill="none"
                          stroke={palette.accentInk}
                          strokeWidth={2}
                          className="animate-tasbih-impact-ring"
                        />
                        <circle
                          cx={pop.cx}
                          cy={pop.cy}
                          r={pop.r}
                          fill="url(#ssObsidianPebble)"
                          className="animate-tasbih-pebble-vanish"
                        />
                      </g>
                    ))}
                  </g>

                  {/* Sculpted wooden crate/box carried ON the character over his hands & misbaha */}
                  <g transform="translate(210, 146)">
                    {/* Subtle shadow cast onto his white thobe underneath */}
                    <rect x={-50} y={24} width={100} height={7} rx={3.5} fill="#000000" opacity={0.14} />
                    <rect
                      x={-52}
                      y={-18}
                      width={104}
                      height={42}
                      rx={5}
                      fill="url(#ssBoxGrad)"
                      stroke={palette.bowlShade}
                      strokeWidth={1.6}
                    />
                    <line x1={-50} y1={-4} x2={50} y2={-4} stroke={palette.bowlShade} strokeWidth={1} opacity={0.35} />
                    <line x1={-50} y1={10} x2={50} y2={10} stroke={palette.bowlShade} strokeWidth={1} opacity={0.35} />
                    {/* Beveled top rim */}
                    <rect x={-55} y={-23} width={110} height={8} rx={3} fill={palette.bowlRim} />
                    {/* Corner nails */}
                    <circle cx={-45} cy={-12} r={1.8} fill={palette.bowlShade} opacity={0.55} />
                    <circle cx={45} cy={-12} r={1.8} fill={palette.bowlShade} opacity={0.55} />
                    <circle cx={-45} cy={17} r={1.8} fill={palette.bowlShade} opacity={0.55} />
                    <circle cx={45} cy={17} r={1.8} fill={palette.bowlShade} opacity={0.55} />
                    <text
                      x={0}
                      y={8}
                      textAnchor="middle"
                      fill={palette.bowlText}
                      fontSize={isArabic ? 13 : 12}
                      fontWeight={800}
                      letterSpacing={isArabic ? 0 : 3.6}
                      opacity={0.96}
                    >
                      {isArabic ? 'الذنوب' : 'SINS'}
                    </text>
                  </g>
                </g>
              )}

          {/* Falling coral pearl beads dropping smoothly into the pebble dome */}
          {fallingBeads.map((bead) => (
            <g
              key={bead.id}
              ref={(el) => {
                beadNodeRefs.current.set(bead.id, el);
              }}
              opacity={0}
            >
              <circle cx={0} cy={0} r={9.2} fill="url(#ssDropPearl)" />
            </g>
          ))}
        </svg>
          </div>
        </div>

        {/* Continuous Front Sand Floor spanning edge-to-edge flush beneath the feet seam */}
        <div className="relative w-full -mt-px">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-screen lg:left-auto lg:translate-x-0 lg:start-0 lg:w-[156%] z-0"
            style={{
              backgroundColor: palette.duneFront,
              borderTop: `1px solid ${palette.groundLine}`,
            }}
          />

          <div className="relative z-10 w-full max-w-[360px] mx-auto px-2 pt-2.5 pb-[72px] md:pb-4 flex flex-col items-center">
            {/* Quiet 'road to jannah' signature caption matching screenshot */}
            <p
              aria-hidden="true"
              className="pointer-events-none text-center text-[9.5px] font-bold tracking-[0.32em] lowercase"
              style={{ color: palette.footerText }}
            >
              road to jannah
            </p>

        {/* Ultra-discreet minimal utility row tucked neatly beneath caption (zero interference with scene) */}
        {(onSelectTargetCount || onToggleVibration || onDecrement || onReset) && (
          <div
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
            className="mt-1.5 inline-flex items-center gap-0.5 px-1 py-0.5 rounded-full border backdrop-blur-sm"
            style={{ backgroundColor: palette.dockBg, borderColor: palette.dockBorder }}
          >
            {onSelectTargetCount &&
              TARGET_PRESETS.map((preset) => {
                const active = safeTarget === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onSelectTargetCount(preset)}
                    aria-pressed={active}
                    className="min-w-[26px] h-[24px] px-1.5 rounded-full text-[10px] font-bold tabular-nums transition-colors cursor-pointer"
                    style={
                      active
                        ? {
                            backgroundColor: palette.counterRingFill,
                            color: isGolden || isDark ? '#0B0A07' : '#FFFDF9',
                          }
                        : { color: palette.pillText }
                    }
                  >
                    {preset}
                  </button>
                );
              })}

            {(onToggleVibration || onDecrement || onReset) && (
              <span
                aria-hidden="true"
                className="w-px h-3 mx-0.5 opacity-25"
                style={{ backgroundColor: palette.pillText }}
              />
            )}

            {onToggleVibration && (
              <button
                type="button"
                onClick={onToggleVibration}
                className="w-[26px] h-[24px] rounded-full inline-flex items-center justify-center cursor-pointer"
                style={{ color: vibrationEnabled ? palette.accentInk : palette.pillText, opacity: vibrationEnabled ? 1 : 0.5 }}
                aria-label={isArabic ? 'الاهتزاز' : 'Vibration'}
                title={isArabic ? 'الاهتزاز' : 'Vibration'}
              >
                {vibrationEnabled ? <Vibrate size={13} /> : <VibrateOff size={13} />}
              </button>
            )}

            {onDecrement && (
              <button
                type="button"
                onClick={onDecrement}
                disabled={dhikr.count <= 0}
                className="w-[26px] h-[24px] rounded-full inline-flex items-center justify-center disabled:opacity-30 cursor-pointer"
                style={{ color: palette.heroInk }}
                aria-label={isArabic ? 'تراجع' : 'Undo'}
                title={isArabic ? 'تراجع' : 'Undo'}
              >
                <Minus size={13} />
              </button>
            )}

            {onReset && (
              <button
                type="button"
                onClick={onReset}
                disabled={dhikr.count <= 0}
                className="w-[26px] h-[24px] rounded-full inline-flex items-center justify-center disabled:opacity-30 cursor-pointer"
                style={{ color: palette.heroInk }}
                aria-label={isArabic ? 'تصفير' : 'Reset'}
                title={isArabic ? 'تصفير' : 'Reset'}
              >
                <RotateCcw size={12} />
              </button>
            )}
          </div>
        )}
          </div>
        </div>
      </div>
    </div>
  );
});
