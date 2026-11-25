import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { useTheme } from '@/theme/ThemeProvider';
import type { Dhikr } from '@/types';

interface TasbihSceneCanvasProps {
  dhikr: Dhikr;
  onTap: () => void;
  onSelectTargetCount?: (targetCount: number) => void;
  showTransliteration: boolean;
  showTranslation: boolean;
  isArabic: boolean;
}

const QUICK_TARGET_COUNTS = [33, 99, 100] as const;

interface PebbleSlot {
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

interface PopEffect {
  id: number;
  cx: number;
  cy: number;
  r: number;
}

const ROSARY_BEADS = Array.from({ length: 8 }, (_, i) => {
  const t = 0.04 + (i / 8) * 0.85;
  const inv = 1 - t;
  return {
    x: inv * inv * -8 + 2 * inv * t * 86 + t * t * 188,
    y: inv * inv * 10 + 2 * inv * t * 36 + t * t * 56,
    r: 9.0,
  };
});

/**
 * Generates a symmetrical `total`-pebble dome mound resting right inside the bowl rim (y=265),
 * ordered bottom-to-top so the crown pebbles at the end vanish first on every tap.
 */
function buildDynamicBowlPebbles(total: number): PebbleSlot[] {
  const count = Math.max(1, Math.min(100, Math.round(total)));
  const r = count <= 35 ? 6.0 : count <= 65 ? 5.1 : 4.45;
  const dx = r * 1.94;
  const dy = r * 1.62;
  const baseY = 261;
  const centerX = 210;

  const cap0 = Math.min(17, Math.max(4, Math.ceil(Math.sqrt(count * 2.35))));
  const rows: number[] = [];
  let assigned = 0;
  let rowIdx = 0;

  while (assigned < count) {
    const rawCap = Math.max(1, Math.round(cap0 - rowIdx * 1.45));
    const take = Math.min(rawCap, count - assigned);
    rows.push(take);
    assigned += take;
    rowIdx += 1;
  }

  const slots: PebbleSlot[] = [];
  rows.forEach((rowCount, rIdx) => {
    const y = baseY - rIdx * dy;
    const rowWidth = (rowCount - 1) * dx;
    const startX = centerX - rowWidth / 2;
    for (let i = 0; i < rowCount; i++) {
      const jitterX = (((i * 7 + rIdx * 13) % 5) - 2) * 0.35;
      const jitterY = (((i * 11 + rIdx * 5) % 3) - 1) * 0.35;
      slots.push({
        cx: startX + i * dx + jitterX,
        cy: y + jitterY,
        r,
      });
    }
  });

  return slots;
}

function getCategoryPillLabel(dhikr: Dhikr): string {
  const tr = dhikr.transliteration.toLowerCase();
  if (tr.includes('astaghfir') || dhikr.arabicText.includes('أستغفر')) return 'ISTIGHFAR';
  if (tr.includes('subhan') || dhikr.arabicText.includes('سبحان')) return 'TASBIH';
  if (tr.includes('alhamd') || dhikr.arabicText.includes('الحمد')) return 'TAHMID';
  if (tr.includes('akbar') || dhikr.arabicText.includes('أكبر')) return 'TAKBIR';
  if (tr.includes('ilaha') || dhikr.arabicText.includes('إله')) return 'TAHLIL';
  return 'DHIKR';
}

function getMotivationalLines(
  dhikr: Dhikr,
  isArabic: boolean,
  isComplete: boolean
): { title: string; subtitle: string } {
  const isIstighfar =
    dhikr.transliteration.toLowerCase().includes('astaghfir') ||
    dhikr.arabicText.includes('أستغفر');

  if (isArabic) {
    if (isComplete) {
      return {
        title: 'تقبل الله منا ومنكم',
        subtitle: 'أتممت التسبيح بفضل الله\nوخفّ حِملك مطمئناً',
      };
    }
    return {
      title: 'خفّف حِملك',
      subtitle: isIstighfar
        ? 'كل استغفارٍ\nيحطّ عنك وزراً'
        : 'كل تسبيحةٍ\nتحطّ وزراً وترفع درجة',
    };
  }

  if (isComplete) {
    return {
      title: 'تقبل الله منا ومنكم',
      subtitle: 'May Allah accept from us & you\nYour load is lightened',
    };
  }

  return {
    title: 'Lighten your\nload',
    subtitle: isIstighfar
      ? 'every istighfar\nknocks a sin away'
      : 'every dhikr\nilluminates your heart',
  };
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

const DuneBackdrop = memo(function DuneBackdrop({
  duneBack,
  duneFront,
  duneRidge,
}: {
  duneBack: string;
  duneFront: string;
  duneRidge: string;
}) {
  return (
    <g aria-hidden="true">
      <path
        d="M 0 334 Q 98 311, 198 327 T 420 323 L 420 375 L 0 375 Z"
        fill={duneBack}
        opacity={0.85}
      />
      <path
        d="M 0 334 Q 98 311, 198 327 T 420 323"
        fill="none"
        stroke={duneRidge}
        strokeWidth={1.2}
      />
      <path
        d="M 0 340 Q 130 334, 240 339 T 420 336 L 420 375 L 0 375 Z"
        fill={duneFront}
      />
    </g>
  );
});

const PebbleMoundLayer = memo(function PebbleMoundLayer({
  slots,
  visibleCount,
  pebbleStroke,
}: {
  slots: PebbleSlot[];
  visibleCount: number;
  pebbleStroke: string;
}) {
  return (
    <g>
      {slots.slice(0, visibleCount).map((p, idx) => (
        <circle
          key={idx}
          cx={p.cx}
          cy={p.cy}
          r={p.r}
          fill="url(#obsidianPebble)"
          stroke={pebbleStroke}
          strokeWidth={0.5}
        />
      ))}
    </g>
  );
});

export const TasbihSceneCanvas = memo(function TasbihSceneCanvas({
  dhikr,
  onTap,
  onSelectTargetCount,
  showTransliteration,
  showTranslation,
  isArabic,
}: TasbihSceneCanvasProps) {
  const theme = useTheme();
  const isGolden = theme.isGolden;
  const isDark = theme.mode === 'dark';

  const safeTarget = Math.max(1, dhikr.targetCount || 100);
  const ratio = Math.min(1, dhikr.count / safeTarget);
  const isComplete = dhikr.count >= safeTarget;

  // 1:1 mapping up to 100 pebbles so every tap visibly knocks 1 black pebble away
  const pebbleTotal = safeTarget <= 100 ? safeTarget : 100;
  const pebbleSlots = useMemo(
    () => buildDynamicBowlPebbles(pebbleTotal),
    [pebbleTotal]
  );

  const targetRemaining = useMemo(() => {
    if (dhikr.count >= safeTarget) return 0;
    if (safeTarget <= 100) return Math.max(0, safeTarget - dhikr.count);
    return Math.max(1, Math.round(pebbleTotal * (1 - dhikr.count / safeTarget)));
  }, [dhikr.count, safeTarget, pebbleTotal]);

  const [fallingBeads, setFallingBeads] = useState<FallingBead[]>([]);
  const [inFlightHoldCount, setInFlightHoldCount] = useState(0);
  const [popEffects, setPopEffects] = useState<PopEffect[]>([]);

  const prevDhikrIdRef = useRef<string>(dhikr.id);
  const prevCountRef = useRef<number>(dhikr.count);
  const nextBeadIdRef = useRef<number>(1);
  const rafRef = useRef<number | null>(null);
  const timeoutsRef = useRef<Set<number>>(new Set());
  const fallingBeadsRef = useRef<FallingBead[]>([]);
  fallingBeadsRef.current = fallingBeads;
  const beadNodeRefs = useRef<
    Map<number, { main: SVGGElement | null; trail: SVGGElement | null }>
  >(new Map());
  const bowlLiftYRef = useRef<number>(0);

  // GPU-composited zero-re-render animation targets
  const heroTitleRef = useRef<HTMLHeadingElement | null>(null);
  const counterRingRef = useRef<HTMLDivElement | null>(null);
  const cordBeadsGroupRef = useRef<SVGGElement | null>(null);
  const upperRigRef = useRef<SVGGElement | null>(null);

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

  const triggerCordSlide = () => {
    if (prefersReducedMotion() || !cordBeadsGroupRef.current?.animate) return;
    cordBeadsGroupRef.current.animate(
      [
        { transform: 'translate(0px, 0px)' },
        { transform: 'translate(10px, 2.1px)' },
        { transform: 'translate(0px, 0px)' },
      ],
      {
        duration: 210,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
      }
    );
  };

  const triggerTactileCushion = () => {
    if (prefersReducedMotion()) return;
    heroTitleRef.current?.animate?.(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(0.985)' },
        { transform: 'scale(1)' },
      ],
      { duration: 150, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );
    counterRingRef.current?.animate?.(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(0.92)' },
        { transform: 'scale(1.02)' },
        { transform: 'scale(1)' },
      ],
      { duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );
    upperRigRef.current?.animate?.(
      [
        { transform: 'translateY(0px)' },
        { transform: 'translateY(2.2px)' },
        { transform: 'translateY(-0.5px)' },
        { transform: 'translateY(0px)' },
      ],
      { duration: 240, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );
  };

  const triggerBowlLandSettle = () => {
    if (prefersReducedMotion() || !upperRigRef.current?.animate) return;
    upperRigRef.current.animate(
      [
        { transform: 'translateY(0px)' },
        { transform: 'translateY(1.4px)' },
        { transform: 'translateY(0px)' },
      ],
      { duration: 190, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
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

    triggerCordSlide();

    const delta = Math.min(5, dhikr.count - prevCount);
    const dropDuration = 410;
    const now = performance.now();

    for (let step = 0; step < delta; step++) {
      const slotIdx = Math.min(
        pebbleSlots.length - 1,
        Math.max(0, targetRemaining + step)
      );
      const targetSlot = pebbleSlots[slotIdx] ?? { cx: 210, cy: 250, r: 4.5 };

      const id = nextBeadIdRef.current++;
      const startX = 186;
      const startY = 56;
      const landX = targetSlot.cx;
      const landY = targetSlot.cy;
      const ctrlX = (startX + landX) / 2 - 20;
      const ctrlY = startY + 52;

      const newBead: FallingBead = {
        id,
        startAt: now + step * 50,
        duration: dropDuration,
        startX,
        startY,
        ctrlX,
        ctrlY,
        landX,
        landY,
      };

      setFallingBeads((prev) => [...prev.slice(-10), newBead]);
      setInFlightHoldCount((c) => c + 1);

      scheduleTimeout(() => {
        setFallingBeads((prev) => prev.filter((b) => b.id !== id));
        setInFlightHoldCount((c) => Math.max(0, c - 1));
        if (step === 0) triggerBowlLandSettle();

        const popId = id * 1000;
        setPopEffects((prev) => [
          ...prev.slice(-7),
          { id: popId, cx: landX, cy: landY, r: targetSlot.r },
        ]);

        scheduleTimeout(() => {
          setPopEffects((prev) => prev.filter((p) => p.id !== popId));
        }, 420);
      }, dropDuration + step * 50);
    }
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
      const liftY = bowlLiftYRef.current;

      for (const bead of fallingBeadsRef.current) {
        const nodes = beadNodeRefs.current.get(bead.id);
        if (!nodes?.main) continue;

        const rawProgress = (now - bead.startAt) / bead.duration;
        if (rawProgress < 0 || rawProgress > 1) {
          nodes.main.setAttribute('opacity', '0');
          if (nodes.trail) nodes.trail.setAttribute('opacity', '0');
          continue;
        }

        const t = rawProgress * rawProgress * (1.25 - 0.25 * rawProgress);
        const clampedT = Math.min(1, Math.max(0, t));
        const adjustedLandY = bead.landY + liftY;
        const x = evalQuadBezier(bead.startX, bead.ctrlX, bead.landX, clampedT);
        const y = evalQuadBezier(bead.startY, bead.ctrlY, adjustedLandY, clampedT);
        const scale = 1 - clampedT * 0.24;

        nodes.main.setAttribute('opacity', '0.98');
        nodes.main.setAttribute(
          'transform',
          `translate(${x.toFixed(2)}, ${y.toFixed(2)}) scale(${scale.toFixed(3)})`
        );

        if (nodes.trail) {
          if (clampedT > 0.08) {
            const trailT = Math.max(0, clampedT - 0.08);
            const tx = evalQuadBezier(bead.startX, bead.ctrlX, bead.landX, trailT);
            const ty = evalQuadBezier(bead.startY, bead.ctrlY, adjustedLandY, trailT);
            nodes.trail.setAttribute('opacity', '0.32');
            nodes.trail.setAttribute(
              'transform',
              `translate(${tx.toFixed(2)}, ${ty.toFixed(2)}) scale(${scale.toFixed(3)})`
            );
          } else {
            nodes.trail.setAttribute('opacity', '0');
          }
        }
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

  // Sculpted carrier anatomy & progressive back-straightening geometry
  const posture = useMemo(() => {
    const progress = isComplete ? 1 : ratio;
    const bend = 1 - progress * 0.34;
    const relief = 1 - bend; // 0 -> 0.34

    // Shared pelvis + grounded carrying stance on desert dune (y = 339)
    const frontHipX = 188 + relief * 10;
    const frontHipY = 297 - relief * 8;
    const frontKneeX = 218 - relief * 10;
    const frontKneeY = 315 - relief * 4;
    const frontAnkleX = 202;
    const frontAnkleY = 339;

    const backHipX = frontHipX - 7;
    const backHipY = frontHipY + 0.5;
    const backKneeX = frontKneeX - 16;
    const backKneeY = frontKneeY - 1;
    const backAnkleX = 182;
    const backAnkleY = 338;

    const shoulderX = 252 - relief * 7;
    const shoulderY = 281 - relief * 11;

    const backSpineCtrlX = (frontHipX + shoulderX) / 2 - 4;
    const backSpineCtrlY = (frontHipY + shoulderY) / 2 - 9;
    const chestCtrlX = (frontHipX + shoulderX) / 2 + 6;
    const chestCtrlY = (frontHipY + shoulderY) / 2 + 8;

    const shadowShoulderX = shoulderX - 11;
    const shadowShoulderY = shoulderY + 2;

    const neckBaseX = shoulderX + 4;
    const neckBaseY = shoulderY + 4;
    const headX = shoulderX + 29 - relief * 2;
    const headY = shoulderY + 11.5 * bend;

    const bowlLiftY = shoulderY - 281;

    const elbowX = shoulderX - 17;
    const elbowY = shoulderY + 13;
    const handX = 218;
    const handY = 282 + bowlLiftY;

    const farElbowX = shadowShoulderX - 16;
    const farElbowY = shadowShoulderY + 11;
    const farHandX = 200;
    const farHandY = 281 + bowlLiftY;

    const buildAnatomicalLegPath = (
      hx: number,
      hy: number,
      kx: number,
      ky: number,
      ax: number,
      ay: number,
      footDir = 1
    ) => {
      const segNormal = (x1: number, y1: number, x2: number, y2: number) => {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.hypot(dx, dy) || 1;
        let nx = dy / len;
        let ny = -dx / len;
        if (nx < 0) {
          nx = -nx;
          ny = -ny;
        }
        return { nx, ny };
      };

      const nThigh = segNormal(hx, hy, kx, ky);
      const nShin = segNormal(kx, ky, ax, ay);

      const sumNx = nThigh.nx + nShin.nx;
      const sumNy = nThigh.ny + nShin.ny;
      const sumLen = Math.hypot(sumNx, sumNy) || 1;
      const kneeNx = sumNx / sumLen;
      const kneeNy = sumNy / sumLen;

      const hipFrontX = hx + nThigh.nx * 6.1;
      const hipFrontY = hy + nThigh.ny * 6.1;
      const hipBackX = hx - nThigh.nx * 6.1;
      const hipBackY = hy - nThigh.ny * 6.1;

      const kneeFrontX = kx + kneeNx * 5.0;
      const kneeFrontY = ky + kneeNy * 5.0;
      const kneeBackX = kx - kneeNx * 4.6;
      const kneeBackY = ky - kneeNy * 4.6;

      const ankleFrontX = ax + footDir * 3.2;
      const ankleFrontY = ay - 0.8;
      const ankleBackX = ax - footDir * 3.2;
      const ankleBackY = ay - 0.8;

      const toeX = ax + footDir * 13.0;
      const heelX = ax - footDir * 4.2;
      const soleY = ay + 2.6;

      return [
        `M ${hipBackX.toFixed(1)} ${hipBackY.toFixed(1)}`,
        `Q ${((hipBackX + kneeBackX) / 2 - nThigh.nx * 1.3).toFixed(1)} ${((hipBackY + kneeBackY) / 2 - nThigh.ny * 1.3).toFixed(1)}, ${kneeBackX.toFixed(1)} ${kneeBackY.toFixed(1)}`,
        `Q ${((kneeBackX + ankleBackX) / 2 - nShin.nx * 1.4).toFixed(1)} ${((kneeBackY + ankleBackY) / 2 - nShin.ny * 1.4).toFixed(1)}, ${ankleBackX.toFixed(1)} ${ankleBackY.toFixed(1)}`,
        `L ${heelX.toFixed(1)} ${soleY.toFixed(1)}`,
        `L ${toeX.toFixed(1)} ${soleY.toFixed(1)}`,
        `Q ${(toeX + footDir * 2.4).toFixed(1)} ${(ay - 0.6).toFixed(1)}, ${(ax + footDir * 6.8).toFixed(1)} ${(ay - 1.4).toFixed(1)}`,
        `L ${ankleFrontX.toFixed(1)} ${ankleFrontY.toFixed(1)}`,
        `Q ${((ankleFrontX + kneeFrontX) / 2 + nShin.nx * 1.0).toFixed(1)} ${((ankleFrontY + kneeFrontY) / 2 + nShin.ny * 1.0).toFixed(1)}, ${kneeFrontX.toFixed(1)} ${kneeFrontY.toFixed(1)}`,
        `Q ${((kneeFrontX + hipFrontX) / 2 + nThigh.nx * 1.3).toFixed(1)} ${((kneeFrontY + hipFrontY) / 2 + nThigh.ny * 1.3).toFixed(1)}, ${hipFrontX.toFixed(1)} ${hipFrontY.toFixed(1)}`,
        `Q ${hx.toFixed(1)} ${(hy - 6.2).toFixed(1)}, ${hipBackX.toFixed(1)} ${hipBackY.toFixed(1)} Z`,
      ].join(' ');
    };

    const frontLegPath = buildAnatomicalLegPath(
      frontHipX,
      frontHipY,
      frontKneeX,
      frontKneeY,
      frontAnkleX,
      frontAnkleY
    );
    const backLegPath = buildAnatomicalLegPath(
      backHipX,
      backHipY,
      backKneeX,
      backKneeY,
      backAnkleX,
      backAnkleY
    );

    const celebrationFrontLegPath = buildAnatomicalLegPath(281, 290, 293, 309, 286, 330, 1);
    const celebrationBackLegPath = buildAnatomicalLegPath(273, 290, 261, 309, 258, 329, 1);

    const sashTopX = frontHipX * 0.66 + shoulderX * 0.34 - 3;
    const sashTopY = frontHipY * 0.66 + shoulderY * 0.34 - 5;
    const sashBotX = frontHipX * 0.66 + shoulderX * 0.34 + 4;
    const sashBotY = frontHipY * 0.66 + shoulderY * 0.34 + 6;

    return {
      progress,
      bend,
      frontHipX,
      frontHipY,
      frontAnkleX,
      frontAnkleY,
      backAnkleX,
      backAnkleY,
      shoulderX,
      shoulderY,
      backSpineCtrlX,
      backSpineCtrlY,
      chestCtrlX,
      chestCtrlY,
      shadowShoulderX,
      shadowShoulderY,
      neckBaseX,
      neckBaseY,
      headX,
      headY,
      elbowX,
      elbowY,
      handX,
      handY,
      farElbowX,
      farElbowY,
      farHandX,
      farHandY,
      sashTopX,
      sashTopY,
      sashBotX,
      sashBotY,
      bowlLiftY,
      frontLegPath,
      backLegPath,
      celebrationFrontLegPath,
      celebrationBackLegPath,
    };
  }, [isComplete, ratio]);

  bowlLiftYRef.current = posture.bowlLiftY;

  const palette = isGolden
    ? {
        pillBg: 'rgba(26, 22, 12, 0.78)',
        pillBorder: 'rgba(245, 196, 81, 0.58)',
        pillText: '#E6D39A',
        pillCount: '#FFD166',
        heroInk: '#FFF7DF',
        translitInk: '#F5C451',
        subInk: '#D9C89C',
        accentInk: '#FFD166',
        dividerLine: 'rgba(245, 196, 81, 0.35)',
        moonFill: '#FFE29A',
        moonGlow: 'rgba(255, 209, 102, 0.28)',
        counterBg: '#1A160C',
        counterOuterBorder: 'rgba(245, 196, 81, 0.58)',
        counterRingTrack: 'rgba(245, 196, 81, 0.2)',
        counterRingFill: '#F5C451',
        counterText: '#FFF7DF',
        counterSubText: '#D4A853',
        copyTitle: '#FFF7DF',
        copySub: '#D6C494',
        duneBack: '#2D210B',
        duneFront: '#3C2B0E',
        duneRidge: 'rgba(245, 196, 81, 0.24)',
        skinHighlight: '#F7D399',
        skinBase: '#DDA963',
        skinShadow: '#9B6F32',
        robeHighlight: '#FFF3D1',
        robeBase: '#E9C97B',
        robeShadow: '#A27B2E',
        robeRim: 'rgba(255, 248, 220, 0.58)',
        sashFill: '#8F5B14',
        sashTrim: '#FFD166',
        kufiBase: '#FFF7DF',
        kufiShadow: '#D4AE5E',
        kufiBand: '#B87A1E',
        trouserBase: '#3E2D13',
        trouserShadow: '#261B0A',
        sandalFill: '#8F5B14',
        eyeInk: '#1A140B',
        cheekTint: 'rgba(232, 120, 82, 0.36)',
        sweatFill: '#BFE9FF',
        bowlRimTop: '#F5C96B',
        bowlFill: '#6B4815',
        bowlDark: '#3F2809',
        bowlPattern: 'rgba(255, 226, 154, 0.35)',
        beadTop: '#FFF0C2',
        beadMid: '#E3A73E',
        beadBot: '#946718',
        cordStroke: 'rgba(245, 196, 81, 0.6)',
        pebbleStroke: 'rgba(255, 232, 163, 0.22)',
        moundGlow: 'rgba(245, 196, 81, 0.14)',
        auraColor: 'rgba(255, 209, 102, 0.34)',
        impactColor: '#FFD166',
      }
    : isDark
      ? {
          pillBg: 'rgba(27, 31, 46, 0.78)',
          pillBorder: 'rgba(212, 168, 83, 0.45)',
          pillText: '#CBD5E1',
          pillCount: '#F5C451',
          heroInk: '#FFF9F0',
          translitInk: '#F4DFC8',
          subInk: '#B9C3BD',
          accentInk: '#E89B6C',
          dividerLine: 'rgba(212, 168, 83, 0.35)',
          moonFill: '#FBE6BE',
          moonGlow: 'rgba(251, 230, 190, 0.2)',
          counterBg: '#232838',
          counterOuterBorder: 'rgba(212, 168, 83, 0.48)',
          counterRingTrack: 'rgba(212, 168, 83, 0.2)',
          counterRingFill: '#D4A853',
          counterText: '#FFFFFF',
          counterSubText: '#B9C3BD',
          copyTitle: '#FFF7EE',
          copySub: '#CBD5E1',
          duneBack: '#3D2B22',
          duneFront: '#4F3628',
          duneRidge: 'rgba(251, 230, 190, 0.2)',
          skinHighlight: '#F6CCA8',
          skinBase: '#DFAA82',
          skinShadow: '#9B6B4D',
          robeHighlight: '#F7EFE4',
          robeBase: '#D9CBB9',
          robeShadow: '#8B7D6D',
          robeRim: 'rgba(255, 249, 240, 0.52)',
          sashFill: '#9B5636',
          sashTrim: '#E89B6C',
          kufiBase: '#FFF7EE',
          kufiShadow: '#B8A896',
          kufiBand: '#D4A853',
          trouserBase: '#3B2B25',
          trouserShadow: '#231915',
          sandalFill: '#8C5237',
          eyeInk: '#1A130F',
          cheekTint: 'rgba(232, 118, 96, 0.34)',
          sweatFill: '#AEE4FF',
          bowlRimTop: '#C98563',
          bowlFill: '#7A4630',
          bowlDark: '#472517',
          bowlPattern: 'rgba(244, 223, 200, 0.3)',
          beadTop: '#FAD4B4',
          beadMid: '#DE905E',
          beadBot: '#9C5128',
          cordStroke: 'rgba(232, 155, 108, 0.58)',
          pebbleStroke: 'rgba(255, 255, 255, 0.18)',
          moundGlow: 'rgba(244, 223, 200, 0.12)',
          auraColor: 'rgba(244, 223, 200, 0.26)',
          impactColor: '#F5C451',
        }
      : {
          pillBg: 'rgba(255, 252, 247, 0.68)',
          pillBorder: 'rgba(130, 88, 58, 0.36)',
          pillText: '#5E4536',
          pillCount: '#B95729',
          heroInk: '#28140C',
          translitInk: '#2F1910',
          subInk: '#6A4D3D',
          accentInk: '#B95729',
          dividerLine: 'rgba(155, 98, 62, 0.34)',
          moonFill: '#FAECDA',
          moonGlow: 'rgba(255, 249, 240, 0.92)',
          counterBg: '#FFFDF9',
          counterOuterBorder: '#C78F6A',
          counterRingTrack: 'rgba(185, 87, 41, 0.14)',
          counterRingFill: '#B95729',
          counterText: '#2A160E',
          counterSubText: '#7D604E',
          copyTitle: '#28140C',
          copySub: '#5A3E30',
          duneBack: '#E49B65',
          duneFront: '#D88B53',
          duneRidge: 'rgba(255, 248, 236, 0.48)',
          skinHighlight: '#E7B18A',
          skinBase: '#C88B61',
          skinShadow: '#8B5434',
          robeHighlight: '#FFF9F0',
          robeBase: '#EFE0CC',
          robeShadow: '#B99979',
          robeRim: 'rgba(255, 255, 255, 0.72)',
          sashFill: '#9B4621',
          sashTrim: '#D4A853',
          kufiBase: '#FFFBF4',
          kufiShadow: '#D7C2A8',
          kufiBand: '#B95729',
          trouserBase: '#3A1F14',
          trouserShadow: '#24120B',
          sandalFill: '#783B1F',
          eyeInk: '#24120B',
          cheekTint: 'rgba(217, 95, 67, 0.3)',
          sweatFill: '#9CDCF9',
          bowlRimTop: '#B57153',
          bowlFill: '#6A3A27',
          bowlDark: '#3E1E12',
          bowlPattern: 'rgba(255, 232, 205, 0.35)',
          beadTop: '#FDE0C6',
          beadMid: '#E69A6A',
          beadBot: '#B46032',
          cordStroke: '#B57B52',
          pebbleStroke: 'rgba(255, 255, 255, 0.08)',
          moundGlow: 'transparent',
          auraColor: 'rgba(255, 236, 194, 0.5)',
          impactColor: '#B95729',
        };

  const categoryLabel = getCategoryPillLabel(dhikr);
  const motivation = getMotivationalLines(dhikr, isArabic, showCelebration);

  const translationParts = useMemo(() => {
    const text = dhikr.translation?.trim() || '';
    if (!text) return null;
    const words = text.split(' ');
    if (words.length <= 1) return { prefix: '', highlight: text };
    const highlight = words.pop() ?? '';
    return { prefix: `${words.join(' ')} `, highlight };
  }, [dhikr.translation]);

  const ringRadius = 46;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - ratio);

  const handleCanvasTap = () => {
    triggerTactileCushion();
    onTap();
  };

  // Progressive serenity halo as pebbles lighten
  const auraOpacity = showCelebration
    ? 0.9
    : posture.progress >= 0.45
      ? Math.min(0.75, (posture.progress - 0.4) * 1.15)
      : 0;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleCanvasTap}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          handleCanvasTap();
        }
      }}
      style={{ touchAction: 'manipulation' }}
      aria-label={`${dhikr.arabicText} - ${dhikr.count} / ${safeTarget}`}
      className="relative flex-1 flex flex-col justify-between select-none cursor-pointer overflow-hidden"
    >
      {/* Top-Right Glowing Crescent Moon */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1 right-4 sm:right-12 w-28 h-28 flex items-center justify-center"
      >
        <div
          className="absolute inset-0 rounded-full blur-xl"
          style={{
            background: `radial-gradient(circle, ${palette.moonGlow} 0%, transparent 72%)`,
          }}
        />
        <svg width={52} height={52} viewBox="0 0 64 64" className="relative opacity-95">
          <path
            d="M42 12 C28 14, 18 26, 20 40 C22 50, 31 56, 42 54 C31 50, 26 39, 28 28 C30 20, 35 15, 42 12 Z"
            fill={palette.moonFill}
          />
        </svg>
      </div>

      {/* Hero Calligraphy Header */}
      <div className="relative z-10 w-full max-w-[520px] mx-auto px-5 pt-1 flex flex-col items-center">
        <div
          className="inline-flex items-center gap-2.5 px-3 py-1 text-[11px] font-bold tracking-[0.2em] uppercase tabular-nums border-b"
          style={{
            borderColor: palette.dividerLine,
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

        <h2
          ref={heroTitleRef}
          dir="rtl"
          className="font-quran text-[38px] sm:text-[48px] font-bold leading-[1.36] text-center mt-2.5 px-2 will-change-transform"
          style={{ color: palette.heroInk }}
        >
          {dhikr.arabicText}
        </h2>

        <div className="w-full max-w-[195px] flex items-center gap-2.5 my-1.5">
          <div className="h-px flex-1" style={{ backgroundColor: palette.dividerLine }} />
          <span
            aria-hidden="true"
            className="w-2 h-2 rotate-45 shrink-0"
            style={{ backgroundColor: palette.accentInk }}
          />
          <div className="h-px flex-1" style={{ backgroundColor: palette.dividerLine }} />
        </div>

        {showTransliteration && dhikr.transliteration && (
          <p
            dir="ltr"
            className="text-[22px] sm:text-[26px] font-extrabold tracking-tight text-center leading-tight"
            style={{ color: palette.translitInk }}
          >
            {dhikr.transliteration}
          </p>
        )}

        {showTranslation && translationParts && (
          <p
            dir="ltr"
            className="text-xs sm:text-sm font-medium text-center mt-0.5"
            style={{ color: palette.subInk }}
          >
            <span>{translationParts.prefix}</span>
            <strong style={{ color: palette.accentInk, fontWeight: 700 }}>
              {translationParts.highlight}
            </strong>
          </p>
        )}
      </div>

      {/* Unified Interactive Scenic Stage */}
      <div className="relative w-full max-w-[480px] mx-auto flex-1 flex flex-col justify-end mt-1">
        <div className="relative w-full">
          {/* Mid-Section: Motivational Copy (Left) + Circular Ring Tap Counter & Quick Presets (Right) */}
          <div
            dir="ltr"
            className="pointer-events-none absolute inset-x-0 top-[14%] z-20 px-5 sm:px-6 flex items-start justify-between gap-3"
          >
            <div
              dir={isArabic ? 'rtl' : 'ltr'}
              className={`max-w-[52%] pt-2 ${isArabic ? 'text-right' : 'text-left'}`}
            >
              <p
                dir={showCelebration || isArabic ? 'rtl' : 'ltr'}
                className={`${
                  showCelebration
                    ? 'font-quran text-[23px] sm:text-[27px] leading-[1.35]'
                    : 'text-[19px] sm:text-[22px] leading-[1.2]'
                } font-extrabold whitespace-pre-line transition-colors duration-200`}
                style={{ color: showCelebration ? palette.accentInk : palette.copyTitle }}
              >
                {motivation.title}
              </p>
              <p
                className="text-[11px] sm:text-xs font-medium leading-relaxed mt-1 whitespace-pre-line"
                style={{ color: palette.copySub }}
              >
                {motivation.subtitle}
              </p>
            </div>

            <div className="flex flex-col items-center gap-2 shrink-0">
              <div
                ref={counterRingRef}
                className="relative w-[102px] h-[102px] sm:w-[112px] sm:h-[112px] rounded-full flex items-center justify-center shrink-0 will-change-transform"
              >
                <div
                  className="absolute inset-0 rounded-full border-2"
                  style={{ borderColor: palette.counterOuterBorder }}
                />
                <svg viewBox="0 0 112 112" className="w-full h-full -rotate-90">
                  <circle
                    cx={56}
                    cy={56}
                    r={ringRadius}
                    fill="none"
                    stroke={palette.counterRingTrack}
                    strokeWidth={3.6}
                  />
                  <circle
                    cx={56}
                    cy={56}
                    r={ringRadius}
                    fill="none"
                    stroke={palette.counterRingFill}
                    strokeWidth={3.6}
                    strokeLinecap="round"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={ringOffset}
                    className="transition-[stroke-dashoffset] duration-200 ease-out"
                  />
                </svg>
                <div
                  className="absolute w-[76px] h-[76px] sm:w-[84px] sm:h-[84px] rounded-full flex flex-col items-center justify-center shadow-sm"
                  style={{ backgroundColor: palette.counterBg }}
                >
                  <span
                    className="text-[26px] sm:text-[28px] font-extrabold leading-none tabular-nums"
                    style={{ color: palette.counterText }}
                  >
                    {dhikr.count}
                  </span>
                  <span
                    className="text-[10px] sm:text-[11px] font-bold mt-1 tabular-nums"
                    style={{ color: palette.counterSubText }}
                  >
                    / {safeTarget}
                  </span>
                </div>
              </div>

              {onSelectTargetCount && (
                <div
                  role="group"
                  aria-label={isArabic ? 'اختيار سريع لعدد التسبيحات' : 'Quick target count presets'}
                  onClick={(e) => e.stopPropagation()}
                  onKeyDown={(e) => e.stopPropagation()}
                  className="pointer-events-auto flex items-center gap-1.5"
                >
                  {QUICK_TARGET_COUNTS.map((preset) => {
                    const isActive = safeTarget === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectTargetCount(preset);
                        }}
                        aria-pressed={isActive}
                        aria-label={
                          isArabic
                            ? `تعيين العدد إلى ${preset} وتصفير العداد`
                            : `Set count target to ${preset} and reset`
                        }
                        className="min-w-[36px] h-[30px] px-2 rounded-lg border text-[11px] font-extrabold tabular-nums transition-all duration-150 active:scale-95 cursor-pointer backdrop-blur-md shadow-xs"
                        style={
                          isActive
                            ? {
                                backgroundColor: palette.counterRingFill,
                                borderColor: palette.counterRingFill,
                                color: isGolden || isDark ? '#0B0A07' : '#FFFDF9',
                              }
                            : {
                                backgroundColor: palette.pillBg,
                                borderColor: palette.pillBorder,
                                color: palette.pillText,
                              }
                        }
                      >
                        {preset}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Unified GPU-Composited SVG Canvas */}
          <svg
            viewBox="0 0 420 375"
            className="w-full block overflow-visible"
            preserveAspectRatio="xMidYMax meet"
          >
            <defs>
              <radialGradient id="rosaryBeadGrad" cx="34%" cy="28%" r="68%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
                <stop offset="18%" stopColor={palette.beadTop} />
                <stop offset="56%" stopColor={palette.beadMid} />
                <stop offset="100%" stopColor={palette.beadBot} />
              </radialGradient>

              <radialGradient id="obsidianPebble" cx="34%" cy="28%" r="68%">
                <stop offset="0%" stopColor="#8F8D9C" />
                <stop offset="28%" stopColor="#2A2732" />
                <stop offset="100%" stopColor="#07060A" />
              </radialGradient>

              <linearGradient id="bowlBodyGrad" x1="15%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor={palette.bowlRimTop} />
                <stop offset="38%" stopColor={palette.bowlFill} />
                <stop offset="100%" stopColor={palette.bowlDark} />
              </linearGradient>
              <linearGradient id="bowlRimGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={palette.bowlFill} />
                <stop offset="48%" stopColor={palette.bowlRimTop} />
                <stop offset="100%" stopColor={palette.bowlFill} />
              </linearGradient>

              <radialGradient id="charSkinGrad" cx="62%" cy="32%" r="72%">
                <stop offset="0%" stopColor={palette.skinHighlight} />
                <stop offset="55%" stopColor={palette.skinBase} />
                <stop offset="100%" stopColor={palette.skinShadow} />
              </radialGradient>

              <linearGradient id="charRobeGrad" x1="80%" y1="5%" x2="15%" y2="95%">
                <stop offset="0%" stopColor={palette.robeHighlight} />
                <stop offset="48%" stopColor={palette.robeBase} />
                <stop offset="100%" stopColor={palette.robeShadow} />
              </linearGradient>

              <linearGradient id="charSleeveShadowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={palette.robeBase} />
                <stop offset="100%" stopColor={palette.robeShadow} />
              </linearGradient>

              <linearGradient id="charTrouserGrad" x1="65%" y1="0%" x2="25%" y2="100%">
                <stop offset="0%" stopColor={palette.trouserBase} />
                <stop offset="100%" stopColor={palette.trouserShadow} />
              </linearGradient>

              <linearGradient id="charKufiGrad" x1="75%" y1="0%" x2="15%" y2="100%">
                <stop offset="0%" stopColor={palette.kufiBase} />
                <stop offset="100%" stopColor={palette.kufiShadow} />
              </linearGradient>

              <radialGradient id="moundBackdropGlow" cx="50%" cy="60%" r="55%">
                <stop offset="0%" stopColor={palette.moundGlow} />
                <stop offset="100%" stopColor="transparent" />
              </radialGradient>

              <radialGradient id="serenityAuraGrad" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={palette.auraColor} />
                <stop offset="65%" stopColor={palette.auraColor} stopOpacity="0.22" />
                <stop offset="100%" stopColor="transparent" />
              </radialGradient>
            </defs>

            {/* 1. Upper-Left Curved Misbaha Cord & WAAPI-Animated Sliding Beads */}
            <g aria-hidden="true">
              <path
                d="M -8 10 Q 86 36, 188 56"
                fill="none"
                stroke={palette.cordStroke}
                strokeWidth={1.6}
              />
              <circle cx={189} cy={56} r={3.6} fill={palette.accentInk} />
              <g ref={cordBeadsGroupRef}>
                {ROSARY_BEADS.map((bead, idx) => (
                  <g key={idx}>
                    <circle
                      cx={bead.x}
                      cy={bead.y + 2.4}
                      r={bead.r * 0.94}
                      fill="#3B1A0B"
                      opacity={0.14}
                    />
                    <circle
                      cx={bead.x}
                      cy={bead.y}
                      r={bead.r}
                      fill="url(#rosaryBeadGrad)"
                    />
                  </g>
                ))}
              </g>
            </g>

            {palette.moundGlow !== 'transparent' && (
              <ellipse cx={210} cy={240} rx={92} ry={46} fill="url(#moundBackdropGlow)" />
            )}

            {/* 2. Memoized Desert Dunes */}
            <DuneBackdrop
              duneBack={palette.duneBack}
              duneFront={palette.duneFront}
              duneRidge={palette.duneRidge}
            />

            {/* 3. Coordinated Character Rig + Bowl OR Graceful Joyful Celebration */}
            {showCelebration ? (
              <g className="animate-tasbih-celebrate-enter">
                <circle
                  cx={277}
                  cy={268}
                  r={58}
                  fill="url(#serenityAuraGrad)"
                  className="animate-tasbih-aura-pulse"
                />

                {/* Empty Artisan Bowl resting lightly & tilted on the left dune */}
                <g transform="translate(148, 326) rotate(-7)">
                  <ellipse cx={0} cy={12} rx={52} ry={5} fill="#000000" opacity={0.16} />
                  <path
                    d="M -68 -14 C -68 10, 68 10, 68 -14 Z"
                    fill="url(#bowlBodyGrad)"
                  />
                  <path
                    d="M -59 -8 Q 0 -3, 59 -8"
                    fill="none"
                    stroke={palette.bowlPattern}
                    strokeWidth={1.6}
                    strokeDasharray="4 4"
                  />
                  <ellipse cx={0} cy={-14} rx={68} ry={4.4} fill="url(#bowlRimGrad)" />
                </g>

                {/* Sparkling Celebration Stars around rejoicing figure */}
                {[
                  { x: 226, y: 232, s: 1.0, delay: '0ms' },
                  { x: 326, y: 230, s: 0.94, delay: '220ms' },
                  { x: 277, y: 202, s: 1.18, delay: '420ms' },
                  { x: 218, y: 272, s: 0.72, delay: '600ms' },
                  { x: 334, y: 268, s: 0.8, delay: '320ms' },
                ].map((star, idx) => (
                  <g
                    key={idx}
                    transform={`translate(${star.x}, ${star.y}) scale(${star.s})`}
                  >
                    <path
                      d="M 0 -7 L 1.8 -1.8 L 7 0 L 1.8 1.8 L 0 7 L -1.8 1.8 L -7 0 L -1.8 -1.8 Z"
                      fill={palette.impactColor}
                      className="animate-tasbih-sparkle"
                      style={{ animationDelay: star.delay }}
                    />
                  </g>
                ))}

                {/* Graceful Joyfully Rejoicing Character */}
                <g className="animate-tasbih-joy-bounce">
                  <path d={posture.celebrationBackLegPath} fill={palette.trouserShadow} />
                  <path d={posture.celebrationFrontLegPath} fill="url(#charTrouserGrad)" />
                  <path d="M 255 329 L 270 331 L 269 333 L 254 331 Z" fill={palette.sandalFill} />
                  <path d="M 283 330 L 299 332 L 298 334 L 282 332 Z" fill={palette.sandalFill} />

                  <path
                    d="M 267 259 Q 254 248, 245 234"
                    fill="none"
                    stroke="url(#charSkinGrad)"
                    strokeWidth={5.2}
                    strokeLinecap="round"
                  />
                  <path
                    d="M 268 256 L 254 247 L 258 242 L 271 251 Z"
                    fill="url(#charSleeveShadowGrad)"
                  />
                  <circle cx={244} cy={232} r={3.8} fill="url(#charSkinGrad)" />

                  <path
                    d="M 264 303 Q 266 280, 265 259 Q 266 252, 277 252 Q 288 252, 289 259 Q 288 280, 291 303 Q 277 306, 264 303 Z"
                    fill="url(#charRobeGrad)"
                  />
                  <path
                    d="M 288 258 Q 288 279, 290 301"
                    fill="none"
                    stroke={palette.robeRim}
                    strokeWidth={1.3}
                    strokeLinecap="round"
                  />
                  <path
                    d="M 266 283 Q 277 286, 288 283 L 288 288 Q 277 291, 266 288 Z"
                    fill={palette.sashFill}
                  />
                  <path
                    d="M 267 284.2 Q 277 287, 287 284.2"
                    fill="none"
                    stroke={palette.sashTrim}
                    strokeWidth={0.9}
                  />
                  <path
                    d="M 272 252 L 277 262 L 282 252"
                    fill="none"
                    stroke={palette.kufiBand}
                    strokeWidth={1.4}
                    strokeLinejoin="round"
                  />

                  <path
                    d="M 287 259 Q 299 248, 308 234"
                    fill="none"
                    stroke="url(#charSkinGrad)"
                    strokeWidth={5.4}
                    strokeLinecap="round"
                  />
                  <path
                    d="M 286 256 L 299 247 L 295 242 L 283 251 Z"
                    fill="url(#charRobeGrad)"
                  />
                  <circle cx={309} cy={232} r={3.9} fill="url(#charSkinGrad)" />

                  <rect x={273.5} y={243} width={7} height={11} rx={3.5} fill="url(#charSkinGrad)" />

                  <g transform="translate(277, 233)">
                    <circle cx={-12} cy={1} r={2.6} fill={palette.skinShadow} />
                    <circle cx={12} cy={1} r={2.6} fill={palette.skinBase} />
                    <circle cx={0} cy={0} r={12.8} fill="url(#charSkinGrad)" />
                    <ellipse cx={-6.4} cy={2.4} rx={2.5} ry={1.4} fill={palette.cheekTint} />
                    <ellipse cx={6.4} cy={2.4} rx={2.5} ry={1.4} fill={palette.cheekTint} />

                    <path
                      d="M -6.2 -1.8 Q -3.8 -5.2, -1.4 -1.8"
                      fill="none"
                      stroke={palette.eyeInk}
                      strokeWidth={1.7}
                      strokeLinecap="round"
                    />
                    <path
                      d="M 1.4 -1.8 Q 3.8 -5.2, 6.2 -1.8"
                      fill="none"
                      stroke={palette.eyeInk}
                      strokeWidth={1.7}
                      strokeLinecap="round"
                    />
                    <path d="M -5.4 2.4 Q 0 9.0, 5.4 2.4 Z" fill={palette.eyeInk} />
                    <path
                      d="M -2.8 5.4 Q 0 7.2, 2.8 5.4"
                      fill="none"
                      stroke={palette.cheekTint}
                      strokeWidth={1.4}
                    />

                    <path
                      d="M -12.4 -4.6 C -11.5 -14.8, 11.5 -14.8, 12.4 -4.6 Q 0 -7.2, -12.4 -4.6 Z"
                      fill="url(#charKufiGrad)"
                    />
                    <path
                      d="M -12.1 -4.8 Q 0 -7.4, 12.1 -4.8"
                      fill="none"
                      stroke={palette.kufiBand}
                      strokeWidth={2.0}
                      strokeLinecap="round"
                    />
                    <path
                      d="M -5.8 -8.8 L -3 -10.4 L 0 -8.8 L 3 -10.4 L 5.8 -8.8"
                      fill="none"
                      stroke={palette.kufiBand}
                      strokeWidth={0.95}
                      opacity={0.7}
                    />
                  </g>
                </g>
              </g>
            ) : (
              <g>
                {/* Grounded Trousers & Sandals */}
                <path d={posture.backLegPath} fill={palette.trouserShadow} />
                <path
                  d={`M ${(posture.backAnkleX - 4).toFixed(1)} ${(posture.backAnkleY + 0.8).toFixed(1)} L ${(posture.backAnkleX + 13).toFixed(1)} ${(posture.backAnkleY + 1.1).toFixed(1)} L ${(posture.backAnkleX + 12.5).toFixed(1)} ${(posture.backAnkleY + 3.2).toFixed(1)} L ${(posture.backAnkleX - 4.2).toFixed(1)} ${(posture.backAnkleY + 3.0).toFixed(1)} Z`}
                  fill={palette.sandalFill}
                  opacity={0.82}
                />
                <path d={posture.frontLegPath} fill="url(#charTrouserGrad)" />
                <path
                  d={`M ${(posture.frontAnkleX - 4).toFixed(1)} ${(posture.frontAnkleY + 0.8).toFixed(1)} L ${(posture.frontAnkleX + 13.5).toFixed(1)} ${(posture.frontAnkleY + 1.0).toFixed(1)} L ${(posture.frontAnkleX + 12.8).toFixed(1)} ${(posture.frontAnkleY + 3.3).toFixed(1)} L ${(posture.frontAnkleX - 4.2).toFixed(1)} ${(posture.frontAnkleY + 3.1).toFixed(1)} Z`}
                  fill={palette.sandalFill}
                />
                <path
                  d={`M ${(posture.frontAnkleX + 1).toFixed(1)} ${(posture.frontAnkleY - 0.5).toFixed(1)} Q ${(posture.frontAnkleX + 6).toFixed(1)} ${(posture.frontAnkleY + 1.8).toFixed(1)}, ${(posture.frontAnkleX + 8.5).toFixed(1)} ${(posture.frontAnkleY + 0.6).toFixed(1)}`}
                  fill="none"
                  stroke={palette.sashTrim}
                  strokeWidth={1.1}
                  strokeLinecap="round"
                />

                {/* Unified Breathing & Spring-Cushioned Upper Rig (Torso + Bowl + Arms + Head move in harmony) */}
                <g ref={upperRigRef} className="animate-tasbih-char-breathe">
                  {auraOpacity > 0 && (
                    <ellipse
                      cx={(posture.frontHipX + posture.headX) / 2 - 6}
                      cy={posture.shoulderY - 4}
                      rx={68}
                      ry={54}
                      fill="url(#serenityAuraGrad)"
                      opacity={auraOpacity}
                      className="animate-tasbih-aura-pulse"
                    />
                  )}

                  {/* Far Bracing Arm & Sleeve */}
                  <g>
                    <path
                      d={`M ${posture.shadowShoulderX} ${posture.shadowShoulderY + 3} L ${posture.farElbowX} ${posture.farElbowY}`}
                      fill="none"
                      stroke="url(#charSleeveShadowGrad)"
                      strokeWidth={7.4}
                      strokeLinecap="round"
                    />
                    <path
                      d={`M ${posture.farElbowX} ${posture.farElbowY} L ${posture.farHandX} ${posture.farHandY}`}
                      fill="none"
                      stroke={palette.skinShadow}
                      strokeWidth={4.8}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle
                      cx={posture.farHandX}
                      cy={posture.farHandY}
                      r={3.3}
                      fill={palette.skinShadow}
                    />
                  </g>

                  {/* Sculpted Thobe / Tunic Torso + Sash + Neck */}
                  <g>
                    <path
                      d={`M ${posture.frontHipX - 7} ${posture.frontHipY + 6} Q ${posture.backSpineCtrlX} ${posture.backSpineCtrlY - 1.5}, ${
                        posture.shoulderX - 4
                      } ${posture.shoulderY - 4} Q ${posture.shoulderX + 8} ${
                        posture.shoulderY - 3
                      }, ${posture.shoulderX + 7} ${posture.shoulderY + 9} Q ${
                        posture.chestCtrlX
                      } ${posture.chestCtrlY + 1}, ${posture.frontHipX + 6} ${
                        posture.frontHipY + 8
                      } Z`}
                      fill="url(#charRobeGrad)"
                    />
                    <path
                      d={`M ${posture.frontHipX - 5} ${posture.frontHipY + 3} Q ${posture.backSpineCtrlX + 1} ${posture.backSpineCtrlY}, ${posture.shoulderX - 2} ${posture.shoulderY - 2.5}`}
                      fill="none"
                      stroke={palette.robeRim}
                      strokeWidth={1.4}
                      strokeLinecap="round"
                    />
                    <path
                      d={`M ${posture.sashTopX - 3.5} ${posture.sashTopY - 2.5} L ${posture.sashBotX + 3.5} ${posture.sashBotY + 3.5}`}
                      fill="none"
                      stroke={palette.sashFill}
                      strokeWidth={4.6}
                      strokeLinecap="round"
                    />
                    <path
                      d={`M ${posture.sashTopX - 2.5} ${posture.sashTopY - 1.5} L ${posture.sashBotX + 2.5} ${posture.sashBotY + 2.5}`}
                      fill="none"
                      stroke={palette.sashTrim}
                      strokeWidth={1.0}
                      strokeLinecap="round"
                    />
                    <path
                      d={`M ${posture.shoulderX + 2} ${posture.shoulderY + 1} Q ${posture.shoulderX + 7} ${posture.shoulderY + 3}, ${posture.shoulderX + 6} ${posture.shoulderY + 9}`}
                      fill="none"
                      stroke={palette.kufiBand}
                      strokeWidth={1.3}
                      strokeLinecap="round"
                    />
                    <path
                      d={`M ${posture.neckBaseX} ${posture.neckBaseY} Q ${(posture.neckBaseX + posture.headX) / 2} ${posture.neckBaseY + 1}, ${posture.headX - 6} ${posture.headY}`}
                      fill="none"
                      stroke="url(#charSkinGrad)"
                      strokeWidth={6.4}
                      strokeLinecap="round"
                    />
                  </g>

                  {/* Artisan Bowl + Memoized Live Dark Pebbles */}
                  <g transform={`translate(0, ${posture.bowlLiftY})`}>
                    <PebbleMoundLayer
                      slots={pebbleSlots}
                      visibleCount={visibleBlackCount}
                      pebbleStroke={palette.pebbleStroke}
                    />

                    {popEffects.map((pop) => (
                      <g key={pop.id}>
                        <circle
                          cx={pop.cx}
                          cy={pop.cy}
                          r={pop.r * 1.4}
                          fill="none"
                          stroke={palette.impactColor}
                          strokeWidth={1.8}
                          className="animate-tasbih-impact-ring"
                        />
                        <circle
                          cx={pop.cx}
                          cy={pop.cy}
                          r={pop.r}
                          fill="url(#obsidianPebble)"
                          className="animate-tasbih-pebble-vanish"
                        />
                      </g>
                    ))}

                    <path
                      d="M 128 265 C 128 290, 292 290, 292 265 Z"
                      fill="url(#bowlBodyGrad)"
                    />
                    <path
                      d="M 140 272 Q 210 280, 280 272"
                      fill="none"
                      stroke={palette.bowlPattern}
                      strokeWidth={1.5}
                      strokeDasharray="4 4"
                    />
                    <ellipse cx={210} cy={265} rx={82} ry={4.6} fill="url(#bowlRimGrad)" />
                    <path
                      d="M 136 264.6 Q 210 261.2, 284 264.6"
                      fill="none"
                      stroke={palette.robeRim}
                      strokeWidth={1.0}
                      opacity={0.48}
                    />
                  </g>

                  {/* Near Sculpted Sleeve, Forearm & Gripping Hand */}
                  <g>
                    <path
                      d={`M ${posture.shoulderX - 1} ${posture.shoulderY + 2} L ${posture.elbowX} ${posture.elbowY}`}
                      fill="none"
                      stroke="url(#charRobeGrad)"
                      strokeWidth={8.4}
                      strokeLinecap="round"
                    />
                    <circle
                      cx={posture.elbowX}
                      cy={posture.elbowY}
                      r={4.2}
                      fill={palette.kufiShadow}
                    />
                    <path
                      d={`M ${posture.elbowX} ${posture.elbowY} L ${posture.handX} ${posture.handY}`}
                      fill="none"
                      stroke="url(#charSkinGrad)"
                      strokeWidth={5.2}
                      strokeLinecap="round"
                    />
                    <ellipse
                      cx={posture.handX - 1}
                      cy={posture.handY - 1}
                      rx={4.8}
                      ry={3.5}
                      transform={`rotate(-18, ${posture.handX - 1}, ${posture.handY - 1})`}
                      fill="url(#charSkinGrad)"
                    />
                    <circle
                      cx={posture.handX - 4.5}
                      cy={posture.handY - 3.6}
                      r={1.7}
                      fill={palette.skinHighlight}
                    />
                  </g>

                  {/* Expressive Character Head, Kufi Cap & Natural Blinking Eyes */}
                  <g
                    transform={`translate(${posture.headX}, ${posture.headY}) rotate(${
                      10 - posture.progress * 8
                    })`}
                  >
                    <circle cx={-11.2} cy={1.4} r={2.5} fill={palette.skinShadow} />
                    <circle cx={0} cy={0} r={12.4} fill="url(#charSkinGrad)" />
                    {posture.progress >= 0.45 && (
                      <ellipse cx={4.8} cy={2.2} rx={2.5} ry={1.4} fill={palette.cheekTint} />
                    )}

                    {posture.progress < 0.35 && (
                      <path
                        d="M -7.5 -5.0 C -7.5 -5.0, -9.4 -1.4, -7.5 -0.2 C -5.6 -1.4, -7.5 -5.0, -7.5 -5.0 Z"
                        fill={palette.sweatFill}
                        opacity={0.9}
                      />
                    )}

                    {posture.progress < 0.45 && (
                      <>
                        <line
                          x1={-5.4}
                          y1={-5.4}
                          x2={-1.6}
                          y2={-4.1}
                          stroke={palette.eyeInk}
                          strokeWidth={1.35}
                          strokeLinecap="round"
                        />
                        <line
                          x1={5.8}
                          y1={-5.4}
                          x2={1.8}
                          y2={-4.1}
                          stroke={palette.eyeInk}
                          strokeWidth={1.35}
                          strokeLinecap="round"
                        />
                      </>
                    )}

                    {posture.progress >= 0.85 ? (
                      <>
                        <path
                          d="M -5.4 -1.5 Q -3.4 -4.2, -1.4 -1.5"
                          fill="none"
                          stroke={palette.eyeInk}
                          strokeWidth={1.55}
                          strokeLinecap="round"
                        />
                        <path
                          d="M 1.4 -1.5 Q 3.4 -4.2, 5.4 -1.5"
                          fill="none"
                          stroke={palette.eyeInk}
                          strokeWidth={1.55}
                          strokeLinecap="round"
                        />
                      </>
                    ) : (
                      <g className="animate-tasbih-eye-blink">
                        <circle cx={-3.2} cy={-2.0} r={1.65} fill={palette.eyeInk} />
                        <circle cx={3.6} cy={-2.0} r={1.65} fill={palette.eyeInk} />
                        <circle cx={-2.7} cy={-2.5} r={0.55} fill="#FFFFFF" />
                        <circle cx={4.1} cy={-2.5} r={0.55} fill="#FFFFFF" />
                      </g>
                    )}

                    {posture.progress >= 0.72 ? (
                      <path
                        d="M -3.6 2.5 Q 0.4 6.2, 4.4 2.5"
                        fill="none"
                        stroke={palette.eyeInk}
                        strokeWidth={1.65}
                        strokeLinecap="round"
                      />
                    ) : posture.progress >= 0.4 ? (
                      <path
                        d="M -3.0 3.6 Q 0.4 4.1, 3.8 3.5"
                        fill="none"
                        stroke={palette.eyeInk}
                        strokeWidth={1.6}
                        strokeLinecap="round"
                      />
                    ) : (
                      <path
                        d="M -3.2 5.2 Q 0.4 1.8, 4.0 5.2"
                        fill="none"
                        stroke={palette.eyeInk}
                        strokeWidth={1.6}
                        strokeLinecap="round"
                      />
                    )}

                    <path
                      d="M -12.0 -4.8 C -11.2 -14.6, 11.2 -14.6, 12.0 -4.8 Q 0 -7.2, -12.0 -4.8 Z"
                      fill="url(#charKufiGrad)"
                    />
                    <path
                      d="M -11.7 -5.0 Q 0 -7.4, 11.7 -5.0"
                      fill="none"
                      stroke={palette.kufiBand}
                      strokeWidth={1.9}
                      strokeLinecap="round"
                    />
                    <path
                      d="M -5.8 -8.8 L -2.9 -10.3 L 0 -8.8 L 2.9 -10.3 L 5.8 -8.8"
                      fill="none"
                      stroke={palette.kufiBand}
                      strokeWidth={0.9}
                      opacity={0.7}
                    />
                  </g>
                </g>
              </g>
            )}

            {/* 4. Falling Pearl Beads from Misbaha Cord Tip into Bowl (DOM-driven 60fps, zero React re-renders) */}
            {fallingBeads.map((bead) => (
              <g key={bead.id} aria-hidden="true">
                <g
                  ref={(el) => {
                    const entry = beadNodeRefs.current.get(bead.id) ?? {
                      main: null,
                      trail: null,
                    };
                    entry.trail = el;
                    beadNodeRefs.current.set(bead.id, entry);
                  }}
                  opacity={0}
                >
                  <circle cx={0} cy={0} r={4.0} fill={palette.beadMid} />
                </g>
                <g
                  ref={(el) => {
                    const entry = beadNodeRefs.current.get(bead.id) ?? {
                      main: null,
                      trail: null,
                    };
                    entry.main = el;
                    beadNodeRefs.current.set(bead.id, entry);
                  }}
                  opacity={0}
                >
                  <circle cx={0} cy={0} r={8.2} fill="url(#rosaryBeadGrad)" />
                </g>
              </g>
            ))}
          </svg>
        </div>
      </div>
    </div>
  );
});
