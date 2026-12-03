import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  Clock,
  Gift,
  GraduationCap,
  Play,
  Share2,
  Sparkles,
  Star,
  Trophy,
  CheckCircle2,
  Volume2,
  Loader2,
} from 'lucide-react';
import { CourseDefinition, WatchAndWinVideoItem } from '../data/courses';
import {
  WatchAndWinLeaderboardEntry,
  clearPreviousDaysWatchedFirestore,
  collectWatchAndWinPointsFirestore,
  getLocalYYYYMMDD,
  getOrCreateUserMixFirestore,
  getRandomMixForUser,
  getWatchedVideosFirestore,
  markVideoWatchedFirestore,
  recordDailyPointsFirestore,
  recordWatchAndWinVideoViewFirestore,
  redeemWatchAndWinPointsFirestore,
  resolveWatchAndWinVideoUrl,
  subscribeToStudentTotalPoints,
  subscribeToWatchAndWinLeaderboard,
} from '../lib/firebase';
import { playSound } from '../lib/sound';

interface WatchAndWinPageProps {
  onBack: () => void;
  onOpenRefer: () => void;
  watchAndWinCourse?: CourseDefinition;
  userUid: string;
  studentId: string;
  watchAndWinPoints: number;
  mainCoins: number;
  onUpdateCoins: (newCoins: number) => void;
}

const DEFAULT_WATCH_SECONDS = 28;

function extractYouTubeId(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  const regExp =
    /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/i;
  const match = trimmed.match(regExp);
  return match ? match[1] : null;
}

function isDirectVideoFile(url: string): boolean {
  const lower = url.trim().toLowerCase();
  if (!lower) return false;
  return (
    /\.(mp4|webm|ogg|mov|m4v)(\?|$)/i.test(lower) ||
    lower.startsWith('blob:') ||
    lower.startsWith('data:video/')
  );
}

function cleanupStaleWatchedStorage(studentKey: string, today: string) {
  try {
    const prefix = `ww_watched_${studentKey}_`;
    const todayKey = `${prefix}${today}`;
    const toRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(prefix) && k !== todayKey) {
        toRemove.push(k);
      }
    }
    toRemove.forEach((k) => localStorage.removeItem(k));
  } catch {}
}

interface FireworkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  color: string;
  size: number;
}

const FIREWORK_COLORS = [
  '#ffd166',
  '#ff6b6b',
  '#4ecdc4',
  '#a5b4fc',
  '#f472b6',
  '#fbbf24',
  '#38bdf8',
];

const FireworksCanvasPlayer: React.FC<{ isPlaying: boolean }> = ({ isPlaying }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<FireworkParticle[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 640;
    const height = 360;
    canvas.width = width;
    canvas.height = height;

    const spawnBurst = (cx: number, cy: number, count: number, paletteIdx?: number) => {
      const baseColor =
        FIREWORK_COLORS[
          (paletteIdx ?? Math.floor(Math.random() * FIREWORK_COLORS.length)) %
            FIREWORK_COLORS.length
        ];
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.18;
        const speed = 1.2 + Math.random() * 3.6;
        particlesRef.current.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: isPlaying ? 0.012 + Math.random() * 0.012 : 0,
          color: i % 3 === 0 ? '#fff6cc' : baseColor,
          size: 1.5 + Math.random() * 2,
        });
      }
    };

    const drawStaticShowcase = () => {
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, '#070b1a');
      grad.addColorStop(0.65, '#0f172a');
      grad.addColorStop(1, '#1b1429');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      for (let s = 0; s < 36; s++) {
        const sx = ((s * 97) % (width - 20)) + 10;
        const sy = ((s * 53) % (height - 80)) + 10;
        ctx.fillStyle = `rgba(255,255,255,${0.25 + (s % 4) * 0.15})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 1, 0, Math.PI * 2);
        ctx.fill();
      }

      const bursts = [
        { cx: 185, cy: 135, r: 95, rays: 38, color: '#60a5fa', core: '#fef08a' },
        { cx: 455, cy: 120, r: 108, rays: 42, color: '#fbbf24', core: '#fffbeb' },
        { cx: 295, cy: 235, r: 58, rays: 26, color: '#f472b6', core: '#fde047' },
        { cx: 115, cy: 245, r: 54, rays: 24, color: '#fb923c', core: '#fef08a' },
        { cx: 445, cy: 255, r: 50, rays: 24, color: '#facc15', core: '#ffffff' },
      ];

      bursts.forEach((b) => {
        const glow = ctx.createRadialGradient(b.cx, b.cy, 2, b.cx, b.cy, b.r);
        glow.addColorStop(0, 'rgba(255,245,200,0.45)');
        glow.addColorStop(0.35, 'rgba(255,200,100,0.12)');
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(b.cx, b.cy, b.r, 0, Math.PI * 2);
        ctx.fill();

        for (let i = 0; i < b.rays; i++) {
          const angle = (Math.PI * 2 * i) / b.rays;
          const len = b.r * (0.68 + ((i * 17) % 10) * 0.032);
          const ex = b.cx + Math.cos(angle) * len;
          const ey = b.cy + Math.sin(angle) * len + 6;
          const lineGrad = ctx.createLinearGradient(b.cx, b.cy, ex, ey);
          lineGrad.addColorStop(0, b.core);
          lineGrad.addColorStop(0.6, b.color);
          lineGrad.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.strokeStyle = lineGrad;
          ctx.lineWidth = i % 2 === 0 ? 1.8 : 1.1;
          ctx.beginPath();
          ctx.moveTo(b.cx, b.cy);
          ctx.quadraticCurveTo(
            b.cx + Math.cos(angle) * len * 0.55,
            b.cy + Math.sin(angle) * len * 0.55 - 4,
            ex,
            ey
          );
          ctx.stroke();

          ctx.fillStyle = b.core;
          ctx.beginPath();
          ctx.arc(ex, ey, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    };

    if (!isPlaying) {
      particlesRef.current = [];
      drawStaticShowcase();
      return;
    }

    drawStaticShowcase();
    spawnBurst(180, 120, 48, 2);
    spawnBurst(450, 115, 56, 0);

    let rafId = 0;
    let tick = 0;

    const animate = () => {
      tick += 1;
      ctx.fillStyle = 'rgba(7, 11, 26, 0.22)';
      ctx.fillRect(0, 0, width, height);

      if (tick % 32 === 0) {
        const rx = 90 + Math.random() * (width - 180);
        const ry = 65 + Math.random() * (height * 0.55);
        spawnBurst(rx, ry, 42 + Math.floor(Math.random() * 20));
      }

      const alive: FireworkParticle[] = [];
      for (const p of particlesRef.current) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.035;
        p.vx *= 0.985;
        p.alpha -= p.decay;

        if (p.alpha > 0.03) {
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          alive.push(p);
        }
      }
      ctx.globalAlpha = 1;
      particlesRef.current = alive;
      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [isPlaying]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full object-cover block select-none"
      aria-label="Watch and Win fireworks video showcase"
    />
  );
};

const MedalBadge: React.FC<{ rank: 1 | 2 | 3 }> = ({ rank }) => {
  const palette =
    rank === 1
      ? {
          ribbonLeft: '#f59e0b',
          ribbonRight: '#d97706',
          rim: '#d97706',
          face: '#fde047',
          text: '#92400e',
        }
      : rank === 2
      ? {
          ribbonLeft: '#94a3b8',
          ribbonRight: '#64748b',
          rim: '#94a3b8',
          face: '#e2e8f0',
          text: '#475569',
        }
      : {
          ribbonLeft: '#d97706',
          ribbonRight: '#9a3412',
          rim: '#b45309',
          face: '#fdba74',
          text: '#7c2d12',
        };

  return (
    <div className="flex flex-col items-center justify-center shrink-0 w-9">
      <div className="flex gap-0.5 -mb-1">
        <span
          className="w-2 h-2.5 rounded-t-xs -rotate-12"
          style={{ backgroundColor: palette.ribbonLeft }}
        />
        <span
          className="w-2 h-2.5 rounded-t-xs rotate-12"
          style={{ backgroundColor: palette.ribbonRight }}
        />
      </div>
      <div
        className="w-6 h-6 rounded-full border-2 flex items-center justify-center text-[11px] font-black shadow-xs"
        style={{
          backgroundColor: palette.face,
          borderColor: palette.rim,
          color: palette.text,
        }}
      >
        {rank}
      </div>
    </div>
  );
};

export const WatchAndWinPage: React.FC<WatchAndWinPageProps> = ({
  onBack,
  onOpenRefer,
  watchAndWinCourse,
  userUid,
  studentId,
  watchAndWinPoints,
  mainCoins,
  onUpdateCoins,
}) => {
  const fallbackPointsPerVideo = Math.max(1, Number(watchAndWinCourse?.pointsPerVideo) || 10);
  const minRedeem = Math.max(10, Number(watchAndWinCourse?.minRedeemPoints) || 5000);
  const configuredVideoUrl = (watchAndWinCourse?.videoUrl || '').trim();
  const dailyCount = Math.max(1, Number(watchAndWinCourse?.dailyVideoCount) || 7);
  const allUploadedVideos = useMemo<WatchAndWinVideoItem[]>(
    () => (Array.isArray(watchAndWinCourse?.watchWinVideos) ? watchAndWinCourse.watchWinVideos : []),
    [watchAndWinCourse?.watchWinVideos]
  );

  const effectiveVideos = useMemo<WatchAndWinVideoItem[]>(() => {
    if (allUploadedVideos.length > 0) return allUploadedVideos;
    return [
      { id: 'demo_video_1', name: 'Showcase Video 1', url: configuredVideoUrl || '', sizeBytes: 0, durationSeconds: DEFAULT_WATCH_SECONDS, uploadedAt: '' },
      { id: 'demo_video_2', name: 'Showcase Video 2', url: configuredVideoUrl || '', sizeBytes: 0, durationSeconds: DEFAULT_WATCH_SECONDS, uploadedAt: '' },
      { id: 'demo_video_3', name: 'Showcase Video 3', url: configuredVideoUrl || '', sizeBytes: 0, durationSeconds: DEFAULT_WATCH_SECONDS, uploadedAt: '' },
    ];
  }, [allUploadedVideos, configuredVideoUrl]);

  // Normalized Student ID key (e.g. STU-00003) so watched list persists across page refresh, app close, and logout/login
  const effectiveStudentKey = (studentId || userUid || 'STU-00003').trim().toUpperCase();

  // Tracks local calendar day (YYYY-MM-DD) and rolls over automatically at 12:00 AM midnight
  const [currentDateKey, setCurrentDateKey] = useState<string>(() => getLocalYYYYMMDD());

  const [userMixIds, setUserMixIds] = useState<string[]>(() =>
    getRandomMixForUser(effectiveStudentKey, effectiveVideos, dailyCount, currentDateKey)
  );
  const [watchedVideoIds, setWatchedVideoIds] = useState<string[]>(() => {
    const today = getLocalYYYYMMDD();
    cleanupStaleWatchedStorage(effectiveStudentKey, today);
    try {
      const local = localStorage.getItem(`ww_watched_${effectiveStudentKey}_${today}`);
      if (local) {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });
  const [isDailyHydrated, setIsDailyHydrated] = useState<boolean>(false);

  const [resolvedUrlsById, setResolvedUrlsById] = useState<Record<string, string>>({});
  const [failedResolveIds, setFailedResolveIds] = useState<Record<string, boolean>>({});
  const blobCacheRef = useRef<Record<string, string>>({});

  const [localPoints, setLocalPoints] = useState<number>(Math.max(0, Number(watchAndWinPoints) || 0));
  const [localMainCoins, setLocalMainCoins] = useState<number>(Math.max(0, Number(mainCoins) || 0));
  const [leaderboardEntries, setLeaderboardEntries] = useState<WatchAndWinLeaderboardEntry[]>([]);
  const [secondsLeft, setSecondsLeft] = useState<number>(DEFAULT_WATCH_SECONDS);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [hasFinishedVideo, setHasFinishedVideo] = useState<boolean>(false);
  const [isCollecting, setIsCollecting] = useState<boolean>(false);
  const [isRedeeming, setIsRedeeming] = useState<boolean>(false);
  const [isMutedAutoplay, setIsMutedAutoplay] = useState<boolean>(false);
  const [popupMessage, setPopupMessage] = useState<string | null>(null);
  const [subToast, setSubToast] = useState<string | null>(null);

  // Big celebration popup shown for 2 seconds after Collect
  const [earnedPopupData, setEarnedPopupData] = useState<{
    earnedPoints: number;
    totalPoints: number;
    hasNextVideo: boolean;
    nextVideoDuration: number;
  } | null>(null);
  const earnedPopupRef = useRef<{
    earnedPoints: number;
    totalPoints: number;
    hasNextVideo: boolean;
    nextVideoDuration: number;
  } | null>(null);
  earnedPopupRef.current = earnedPopupData;

  const videoElementRef = useRef<HTMLVideoElement | null>(null);
  const hasLoggedCurrentViewRef = useRef<boolean>(false);

  // Midnight 12:00 AM reset: ONLY clear Daily Videos Watched list, NEVER reset totalPoints
  useEffect(() => {
    const handleNewDay = (nextDay: string) => {
      cleanupStaleWatchedStorage(effectiveStudentKey, nextDay);
      clearPreviousDaysWatchedFirestore(effectiveStudentKey, nextDay, userUid).catch(() => {});
      setWatchedVideoIds([]);
      setIsPlaying(false);
      setHasFinishedVideo(false);
      setIsMutedAutoplay(false);
      setCurrentDateKey(nextDay);
    };

    const now = new Date();
    const nextMidnight = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
      0,
      0,
      0,
      150
    );
    const msUntilMidnight = Math.max(1000, nextMidnight.getTime() - now.getTime());

    const midnightTimeout = window.setTimeout(() => {
      const nextDay = getLocalYYYYMMDD();
      if (nextDay !== currentDateKey) {
        handleNewDay(nextDay);
      }
    }, msUntilMidnight);

    const pollInterval = window.setInterval(() => {
      const nextDay = getLocalYYYYMMDD();
      if (nextDay !== currentDateKey) {
        handleNewDay(nextDay);
      }
    }, 15000);

    return () => {
      window.clearTimeout(midnightTimeout);
      window.clearInterval(pollInterval);
    };
  }, [currentDateKey, effectiveStudentKey, userUid]);

  // Load daily mix + today's watched list from Firestore for [studentId + today's date]
  useEffect(() => {
    let active = true;
    const today = currentDateKey;
    const cacheKey = `ww_watched_${effectiveStudentKey}_${today}`;

    cleanupStaleWatchedStorage(effectiveStudentKey, today);
    clearPreviousDaysWatchedFirestore(effectiveStudentKey, today, userUid).catch(() => {});

    let localWatched: string[] = [];
    try {
      const local = localStorage.getItem(cacheKey);
      if (local) {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed)) localWatched = parsed;
      }
    } catch {}
    setWatchedVideoIds(localWatched);

    if (effectiveVideos.length === 0) {
      setUserMixIds([]);
      setIsDailyHydrated(true);
      return;
    }

    setIsDailyHydrated(false);
    setUserMixIds(getRandomMixForUser(effectiveStudentKey, effectiveVideos, dailyCount, today));

    const safetyTimeout = window.setTimeout(() => {
      if (active) setIsDailyHydrated(true);
    }, 3500);

    Promise.all([
      getOrCreateUserMixFirestore({
        userId: effectiveStudentKey,
        allVideos: effectiveVideos,
        dailyCount,
      }).catch(() => [] as string[]),
      getWatchedVideosFirestore(effectiveStudentKey, today, userUid).catch(() => [] as string[]),
    ])
      .then(([mixIds, remoteWatched]) => {
        if (!active) return;
        if (Array.isArray(mixIds) && mixIds.length > 0) {
          setUserMixIds(mixIds);
        }
        const mergedWatched = Array.from(new Set([...localWatched, ...remoteWatched]));
        try {
          localStorage.setItem(cacheKey, JSON.stringify(mergedWatched));
        } catch {}
        setWatchedVideoIds(mergedWatched);
      })
      .finally(() => {
        window.clearTimeout(safetyTimeout);
        if (active) setIsDailyHydrated(true);
      });

    return () => {
      active = false;
      window.clearTimeout(safetyTimeout);
    };
  }, [effectiveStudentKey, currentDateKey, effectiveVideos, dailyCount]);

  const dailyMixList = useMemo<WatchAndWinVideoItem[]>(() => {
    if (effectiveVideos.length === 0) return [];
    const byId = new Map(effectiveVideos.map((v) => [v.id, v]));
    const resolved = userMixIds.map((id) => byId.get(id)).filter(Boolean) as WatchAndWinVideoItem[];
    return resolved.length > 0
      ? resolved
      : effectiveVideos.slice(0, Math.min(dailyCount, effectiveVideos.length));
  }, [effectiveVideos, userMixIds, dailyCount]);

  const targetDailyCount = Math.min(dailyCount, dailyMixList.length || effectiveVideos.length);
  const watchedSet = useMemo(() => new Set(watchedVideoIds), [watchedVideoIds]);

  const unwatchedList = useMemo(() => {
    const remainingCap = Math.max(0, targetDailyCount - watchedVideoIds.length);
    if (remainingCap === 0) return [];
    return dailyMixList.filter((v) => !watchedSet.has(v.id)).slice(0, remainingCap);
  }, [dailyMixList, watchedSet, watchedVideoIds.length, targetDailyCount]);

  const isDailyTaskComplete =
    isDailyHydrated &&
    targetDailyCount > 0 &&
    unwatchedList.length === 0;

  const activeMixVideo = unwatchedList.length > 0 ? unwatchedList[0] : undefined;

  const activeSlotIndex = useMemo(() => {
    if (!activeMixVideo) return 0;
    const idx = dailyMixList.findIndex((v) => v.id === activeMixVideo.id);
    return idx >= 0 ? idx : Math.min(watchedVideoIds.length, Math.max(0, dailyMixList.length - 1));
  }, [activeMixVideo, dailyMixList, watchedVideoIds.length]);

  const activePerVideoPoints = useMemo(() => {
    const ptsArr = watchAndWinCourse?.perVideoPoints;
    if (Array.isArray(ptsArr) && ptsArr.length > 0) {
      const slotPts = ptsArr[activeSlotIndex % ptsArr.length];
      if (typeof slotPts === 'number' && slotPts > 0) return slotPts;
    }
    return fallbackPointsPerVideo;
  }, [watchAndWinCourse?.perVideoPoints, activeSlotIndex, fallbackPointsPerVideo]);

  const activeDurationSeconds = activeMixVideo
    ? Math.max(5, Math.min(60, Number(activeMixVideo.durationSeconds) || DEFAULT_WATCH_SECONDS))
    : DEFAULT_WATCH_SECONDS;

  // Pre-resolve current + next 2 unwatched videos so auto-next switches instantaneously
  useEffect(() => {
    let active = true;
    const toPreload = unwatchedList.slice(0, 3);
    if (toPreload.length === 0) return;

    toPreload.forEach((video) => {
      if (blobCacheRef.current[video.id]) {
        setResolvedUrlsById((prev) =>
          prev[video.id] ? prev : { ...prev, [video.id]: blobCacheRef.current[video.id] }
        );
        return;
      }

      resolveWatchAndWinVideoUrl(video)
        .then((url) => {
          if (!active) {
            if (url.startsWith('blob:')) URL.revokeObjectURL(url);
            return;
          }
          if (url) {
            blobCacheRef.current[video.id] = url;
            setResolvedUrlsById((prev) => ({ ...prev, [video.id]: url }));
          } else {
            setFailedResolveIds((prev) => ({ ...prev, [video.id]: true }));
          }
        })
        .catch(() => {
          if (active) {
            setFailedResolveIds((prev) => ({ ...prev, [video.id]: true }));
          }
        });
    });

    return () => {
      active = false;
    };
  }, [unwatchedList]);

  // Revoke any created blob URLs on unmount
  useEffect(() => {
    return () => {
      Object.values(blobCacheRef.current).forEach((url) => {
        if (url && url.startsWith('blob:')) {
          URL.revokeObjectURL(url);
        }
      });
      blobCacheRef.current = {};
    };
  }, []);

  const resolvedMixVideoUrl = activeMixVideo ? resolvedUrlsById[activeMixVideo.id] || '' : '';
  const isResolvingCurrentVideo =
    Boolean(activeMixVideo) &&
    !resolvedMixVideoUrl &&
    !failedResolveIds[activeMixVideo?.id || ''];

  const effectiveVideoUrl = resolvedMixVideoUrl || (activeMixVideo ? '' : configuredVideoUrl);

  const youtubeId = useMemo(
    () => extractYouTubeId(effectiveVideoUrl),
    [effectiveVideoUrl]
  );
  const isDirectVideo = useMemo(
    () =>
      !youtubeId &&
      (Boolean(resolvedMixVideoUrl) || isDirectVideoFile(effectiveVideoUrl)),
    [youtubeId, resolvedMixVideoUrl, effectiveVideoUrl]
  );

  // Record view once per completed video
  useEffect(() => {
    if (hasFinishedVideo && !hasLoggedCurrentViewRef.current) {
      hasLoggedCurrentViewRef.current = true;
      const effectiveId = (studentId || userUid || effectiveStudentKey || 'STU-00003').trim();
      const vId = activeMixVideo?.id || 'showcase';
      recordWatchAndWinVideoViewFirestore({
        studentId: effectiveId,
        videoId: vId,
        date: currentDateKey,
        timestamp: new Date().toISOString(),
        userId: userUid || effectiveId,
      }).catch((e) => console.warn('videoViews record warn:', e));
    } else if (!hasFinishedVideo) {
      hasLoggedCurrentViewRef.current = false;
    }
  }, [hasFinishedVideo, studentId, userUid, effectiveStudentKey, activeMixVideo?.id, currentDateKey]);

  // Keep timer synced to active video's duration when idle
  useEffect(() => {
    if (!isPlaying && !hasFinishedVideo) {
      setSecondsLeft(activeDurationSeconds);
    }
  }, [activeDurationSeconds, activeMixVideo?.id, isPlaying, hasFinishedVideo]);

  // Sync lifetime totalPoints & coins from Firestore student record (NEVER decreases on reload/midnight)
  useEffect(() => {
    const incoming = Math.max(0, Number(watchAndWinPoints) || 0);
    setLocalPoints((prev) => Math.max(prev, incoming));
  }, [watchAndWinPoints]);

  useEffect(() => {
    const unsubTotal = subscribeToStudentTotalPoints(
      userUid || effectiveStudentKey,
      studentId || effectiveStudentKey,
      (pts) => {
        setLocalPoints((prev) => Math.max(prev, pts));
      },
      (liveCoins) => {
        setLocalMainCoins(liveCoins);
        onUpdateCoins(liveCoins);
      }
    );
    const unsubLeaderboard = subscribeToWatchAndWinLeaderboard(setLeaderboardEntries);
    return () => {
      unsubTotal();
      unsubLeaderboard();
    };
  }, [userUid, studentId, effectiveStudentKey]);

  useEffect(() => {
    setLocalMainCoins(Math.max(0, Number(mainCoins) || 0));
  }, [mainCoins]);

  // Auto-play HTML5 <video> immediately when switched to Video 2 / Video 3 or started
  useEffect(() => {
    if (!isPlaying || hasFinishedVideo || isResolvingCurrentVideo || isDailyTaskComplete) return;
    if (!isDirectVideo || !effectiveVideoUrl || !videoElementRef.current) return;

    const vid = videoElementRef.current;
    const playPromise = vid.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Fallback to muted autoplay if browser blocks unmuted autoplay after async Firestore call
        vid.muted = true;
        setIsMutedAutoplay(true);
        vid.play().catch(() => {});
      });
    }
  }, [
    activeMixVideo?.id,
    effectiveVideoUrl,
    isPlaying,
    hasFinishedVideo,
    isResolvingCurrentVideo,
    isDailyTaskComplete,
    isDirectVideo,
  ]);

  // Pause video element when timer finishes
  useEffect(() => {
    if (hasFinishedVideo && videoElementRef.current) {
      videoElementRef.current.pause();
    }
  }, [hasFinishedVideo]);

  // Countdown timer while video is playing
  useEffect(() => {
    if (!isPlaying || hasFinishedVideo || isResolvingCurrentVideo || isDailyTaskComplete) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setIsPlaying(false);
          setHasFinishedVideo(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isPlaying, hasFinishedVideo, isResolvingCurrentVideo, isDailyTaskComplete, activeMixVideo?.id]);

  useEffect(() => {
    if (!subToast) return;
    const id = window.setTimeout(() => setSubToast(null), 2600);
    return () => window.clearTimeout(id);
  }, [subToast]);

  const handleCloseEarnedPopup = useCallback(() => {
    const data = earnedPopupRef.current;
    if (!data) return;
    setEarnedPopupData(null);
    if (data.hasNextVideo) {
      setSecondsLeft(data.nextVideoDuration);
      setIsMutedAutoplay(false);
      setIsPlaying(true);
    } else {
      setSecondsLeft(0);
      setIsPlaying(false);
    }
  }, []);

  // Popup auto-closes after 2 seconds, then NEXT video auto-starts
  useEffect(() => {
    if (!earnedPopupData) return;
    const timer = window.setTimeout(() => {
      handleCloseEarnedPopup();
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [earnedPopupData, handleCloseEarnedPopup]);

  const canRedeem = localPoints >= minRedeem && !isRedeeming;
  const canCollect = hasFinishedVideo && !isCollecting && !isDailyTaskComplete;

  const formattedTimer = `00:${String(Math.max(0, secondsLeft)).padStart(2, '0')}`;

  const handleStartVideo = () => {
    if (hasFinishedVideo || isDailyTaskComplete || !isDailyHydrated) return;
    playSound('click');
    setIsMutedAutoplay(false);
    setIsPlaying(true);
    if (isDirectVideo && videoElementRef.current) {
      videoElementRef.current.muted = false;
      videoElementRef.current.play().catch(() => {});
    }
  };

  const handleUnmute = () => {
    if (videoElementRef.current) {
      videoElementRef.current.muted = false;
      setIsMutedAutoplay(false);
    }
  };

  const handleCollect = async () => {
    if (isCollecting || !hasFinishedVideo || isDailyTaskComplete) return;
    playSound('win');
    setIsCollecting(true);

    const collectedVideo = activeMixVideo;
    const rewardPts = activePerVideoPoints;
    const today = currentDateKey;
    const effectiveId = (studentId || userUid || effectiveStudentKey || 'STU-00003').trim();

    if (videoElementRef.current) {
      try {
        videoElementRef.current.pause();
        videoElementRef.current.currentTime = 0;
      } catch {}
    }

    let finalTotal = localPoints + rewardPts;

    // Save to Firestore collection "dailyPoints" IMMEDIATELY when student clicks Collect
    recordDailyPointsFirestore({
      studentId: effectiveId,
      pointsCollected: rewardPts,
      date: today,
      timestamp: new Date().toISOString(),
      userId: userUid || effectiveId,
    }).catch((e) => console.warn('dailyPoints live save warn:', e));

    try {
      // Execute Firestore updates with a safety timeout so it NEVER blocks UI
      const saveFirestoreOps = Promise.all([
        collectWatchAndWinPointsFirestore(userUid || effectiveId, rewardPts, effectiveId),
        collectedVideo
          ? markVideoWatchedFirestore(effectiveStudentKey, collectedVideo.id, userUid || effectiveId, today)
          : Promise.resolve(),
      ]);

      const timeoutPromise = new Promise<{ timeout: true }>((resolve) =>
        window.setTimeout(() => resolve({ timeout: true }), 2200)
      );

      const result = await Promise.race([saveFirestoreOps, timeoutPromise]);
      if ('timeout' in result) {
        finalTotal = localPoints + rewardPts;
        setLocalPoints(finalTotal);
        saveFirestoreOps.catch((e) => console.warn('Background points sync warn:', e));
      } else {
        const [updatedPoints] = result;
        finalTotal =
          typeof updatedPoints === 'number'
            ? Math.max(localPoints + rewardPts, updatedPoints)
            : localPoints + rewardPts;
        setLocalPoints(finalTotal);
      }
    } catch (err) {
      console.warn('Collect fallback to local points:', err);
      finalTotal = localPoints + rewardPts;
      setLocalPoints(finalTotal);
    }

    // Immediately mark watched and persist to localStorage
    const nextWatched = collectedVideo
      ? Array.from(new Set([...watchedVideoIds, collectedVideo.id]))
      : watchedVideoIds;

    if (collectedVideo) {
      try {
        localStorage.setItem(
          `ww_watched_${effectiveStudentKey}_${today}`,
          JSON.stringify(nextWatched)
        );
      } catch {}
      setWatchedVideoIds(nextWatched);
    }

    const nextWatchedSet = new Set(nextWatched);
    const remainingCap = Math.max(0, targetDailyCount - nextWatched.length);
    const nextRemaining =
      remainingCap > 0
        ? dailyMixList.filter((v) => !nextWatchedSet.has(v.id)).slice(0, remainingCap)
        : [];

    // IMMEDIATELY HIDE COLLECT BUTTON & REMOVE FINISHED OVERLAY
    setIsCollecting(false);
    setHasFinishedVideo(false);

    const hasNext = nextRemaining.length > 0;
    const nextVideo = hasNext ? nextRemaining[0] : null;
    const nextDuration = nextVideo
      ? Math.max(5, Math.min(60, Number(nextVideo.durationSeconds) || DEFAULT_WATCH_SECONDS))
      : 0;

    // Immediately show BIG POPUP in middle of screen for 2 seconds:
    // "🎉 You Earned +[X] Points!" and below in small: "Your Total: [Y] Points"
    // Popup auto-closes after 2 seconds, then NEXT video auto-starts.
    setEarnedPopupData({
      earnedPoints: rewardPts,
      totalPoints: finalTotal,
      hasNextVideo: hasNext,
      nextVideoDuration: nextDuration,
    });
  };

  const handleRedeem = async () => {
    if (!canRedeem) return;
    const pointsToRedeem = Math.floor(localPoints / minRedeem) * minRedeem;
    if (pointsToRedeem < minRedeem) return;

    // 10000 Points = 1000 Coins, 5000 Points = 500 Coins
    const coinsEarned = Math.floor(pointsToRedeem / 10);
    if (coinsEarned <= 0) return;

    playSound('win');
    setIsRedeeming(true);
    try {
      if (userUid) {
        const res = await redeemWatchAndWinPointsFirestore({
          uid: userUid,
          studentId,
          pointsToRedeem,
          coinsToAdd: coinsEarned,
        });
        setLocalPoints(res.newPoints);
        setLocalMainCoins(res.newCoins);
        onUpdateCoins(res.newCoins);
      } else {
        const updatedCoins = localMainCoins + coinsEarned;
        setLocalPoints((prev) => Math.max(0, prev - pointsToRedeem));
        setLocalMainCoins(updatedCoins);
        onUpdateCoins(updatedCoins);
      }
      setPopupMessage(`Redeemed ${pointsToRedeem} Points → +${coinsEarned} Main Coin`);
    } catch (err) {
      console.error('Watch & Win redeem error:', err);
      setSubToast('Redeem failed. Please try again.');
    } finally {
      setIsRedeeming(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#e9ece9] flex justify-center font-sans">
      <div className="w-full max-w-md min-h-screen bg-[#f5f7f5] text-slate-900 flex flex-col relative pb-24 shadow-xl">
        {/* TOP FOREST GREEN HEADER */}
        <header className="bg-[#164a28] text-white px-4 pt-4 pb-4 rounded-b-[26px] shadow-md flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onBack();
              }}
              aria-label="Back to Home"
              className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center transition cursor-pointer active:scale-95"
            >
              <ChevronLeft className="w-7 h-7 stroke-[2.6]" />
            </button>
            <h1 className="text-[24px] font-extrabold tracking-tight leading-none">
              Fun Club
            </h1>
          </div>

          <div
            className="w-10 h-10 rounded-full border-2 border-white/85 bg-[#1b5a31] flex items-center justify-center shadow-xs"
            aria-hidden="true"
          >
            <GraduationCap className="w-5 h-5 text-white" />
          </div>
        </header>

        {/* STUDENT ID PILL */}
        <div className="flex justify-center mt-2.5 px-4">
          <span className="inline-flex items-center px-4 py-1 rounded-full bg-[#d8f1dc] text-[#154524] text-xs font-bold shadow-2xs">
            Student ID: {studentId || 'STU-00003'}
          </span>
        </div>

        {/* POINTS & MAIN BALANCE CARD */}
        <section className="mx-4 mt-2.5 rounded-2xl px-3.5 py-4 sm:p-4 bg-gradient-to-br from-[#dff3e3] to-[#cdebd3] border border-[#bfe2c6] shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[#164a28] font-bold text-sm leading-tight">
                Your Points:
              </p>
              <p className="text-[#123d1f] font-black text-[30px] leading-tight mt-0.5 tabular-nums tracking-tight">
                {localPoints} Points
              </p>
            </div>

            <div className="bg-white/95 rounded-full px-2.5 py-1 shadow-sm border border-emerald-100 flex items-center gap-1.5 shrink-0">
              <span className="w-4 h-4 rounded-full bg-gradient-to-br from-amber-300 to-amber-500 border border-amber-600/40 inline-block shrink-0" />
              <span className="text-[#164a28] font-bold text-[11px] whitespace-nowrap tabular-nums">
                Main Wallet Coin: {localMainCoins}
              </span>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleRedeem}
              disabled={!canRedeem}
              className={`px-2.5 sm:px-3.5 py-1.5 rounded-xl font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 sm:gap-1.5 transition shrink-0 ${
                canRedeem
                  ? 'bg-gradient-to-b from-[#ffe26a] to-[#f2ba29] text-[#1a3e1c] border border-[#d69b13] shadow-sm hover:brightness-105 active:scale-95 cursor-pointer'
                  : 'bg-[#f3e5ae]/80 text-[#7d6f35]/60 border border-[#e3d291] cursor-not-allowed opacity-70'
              }`}
            >
              <Star
                className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                  canRedeem ? 'fill-white text-[#b47b08]' : 'fill-white/70 text-[#9c8b49]'
                }`}
              />
              <span>{isRedeeming ? 'Redeeming...' : 'Redeem'}</span>
            </button>

            <p className="text-[#1b4b29] font-semibold text-[9.5px] min-[390px]:text-[10px] sm:text-[11px] leading-none whitespace-nowrap tracking-tight">
              5000 Point Redeem &amp; 10000 Point = 1000 Coin
            </p>
          </div>
        </section>

        {/* VIDEO PLAYER SECTION */}
        <section className="mx-4 mt-3.5">
          <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-[#070b1a] shadow-md border border-slate-200/80">
            {!isDailyHydrated ? (
              <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-white/85 bg-[#0a1224]">
                <Loader2 className="w-8 h-8 animate-spin text-[#9ad8a7]" />
                <p className="text-xs font-bold">Loading today&apos;s videos...</p>
              </div>
            ) : isDailyTaskComplete ? (
              <div className="w-full h-full flex flex-col items-center justify-center gap-2.5 px-6 text-center bg-gradient-to-br from-[#0f361d] via-[#164a28] to-[#0c2916] text-white">
                <div className="w-14 h-14 rounded-full bg-[#9ad8a7]/20 border-2 border-[#9ad8a7] flex items-center justify-center shadow-md">
                  <CheckCircle2 className="w-8 h-8 text-[#9ad8a7]" />
                </div>
                <h3 className="text-lg sm:text-xl font-black tracking-tight text-white">
                  Today&apos;s Task Complete - Come Tomorrow
                </h3>
                <p className="text-xs font-semibold text-[#d8f1dc]/90 max-w-xs">
                  You watched all videos for today. Fresh videos unlock at 12:00 AM!
                </p>
              </div>
            ) : (
              <>
                {/* Top-left Timer Pill */}
                <div className="absolute top-2.5 left-2.5 z-20 bg-black/55 backdrop-blur-sm text-white text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5 border border-white/15">
                  <Clock className="w-3.5 h-3.5 text-white" />
                  <span className="tabular-nums">{formattedTimer}</span>
                </div>

                {/* Top-right Unmute Pill (Video 1/3 counter hidden) */}
                <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1.5">
                  {isMutedAutoplay && isPlaying && (
                    <button
                      type="button"
                      onClick={handleUnmute}
                      className="bg-amber-400 text-slate-950 text-[11px] font-extrabold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-md cursor-pointer active:scale-95"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Tap for Sound</span>
                    </button>
                  )}
                </div>

                {isResolvingCurrentVideo ? (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-white/85 bg-[#0a1224]">
                    <Loader2 className="w-7 h-7 animate-spin text-[#9ad8a7]" />
                    <p className="text-xs font-bold">Loading video...</p>
                  </div>
                ) : youtubeId && isPlaying ? (
                  <iframe
                    key={activeMixVideo?.id || 'yt'}
                    title="Watch & Win Video"
                    src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&rel=0&modestbranding=1`}
                    allow="autoplay; encrypted-media; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                ) : isDirectVideo ? (
                  <video
                    key={activeMixVideo?.id || 'direct-video'}
                    ref={videoElementRef}
                    src={effectiveVideoUrl}
                    autoPlay={isPlaying}
                    playsInline
                    onLoadedMetadata={(e) => {
                      const d = e.currentTarget.duration;
                      if (typeof d === 'number' && !isNaN(d) && isFinite(d) && d > 0) {
                        setSecondsLeft(Math.ceil(d));
                      }
                    }}
                    onTimeUpdate={(e) => {
                      const vid = e.currentTarget;
                      if (vid.duration && isFinite(vid.duration) && vid.duration > 0) {
                        const rem = Math.max(0, Math.ceil(vid.duration - vid.currentTime));
                        setSecondsLeft(rem);
                        if (rem <= 0 && isPlaying) {
                          setIsPlaying(false);
                          setSecondsLeft(0);
                          setHasFinishedVideo(true);
                        }
                      }
                    }}
                    onCanPlay={(e) => {
                      if (isPlaying && !hasFinishedVideo) {
                        const playPromise = e.currentTarget.play();
                        if (playPromise && typeof playPromise.catch === 'function') {
                          playPromise.catch(() => {
                            e.currentTarget.muted = true;
                            setIsMutedAutoplay(true);
                            e.currentTarget.play().catch(() => {});
                          });
                        }
                      }
                    }}
                    onEnded={() => {
                      setIsPlaying(false);
                      setSecondsLeft(0);
                      setHasFinishedVideo(true);
                    }}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <FireworksCanvasPlayer isPlaying={isPlaying} />
                )}

                {/* Center Play Button (when paused / waiting to start) */}
                {!isPlaying && !hasFinishedVideo && !isResolvingCurrentVideo && (
                  <button
                    type="button"
                    onClick={handleStartVideo}
                    aria-label="Play video"
                    className="absolute inset-0 z-10 flex items-center justify-center bg-black/15 hover:bg-black/20 transition cursor-pointer group"
                  >
                    <span className="w-14 h-14 rounded-full bg-white/25 backdrop-blur-sm border-2 border-white flex items-center justify-center shadow-lg group-hover:scale-105 transition">
                      <Play className="w-7 h-7 text-white fill-white ml-0.5" />
                    </span>
                  </button>
                )}

                {/* Video Completed Indicator - ONLY AFTER VIDEO FULLY ENDS (00:00) */}
                {hasFinishedVideo && !isDailyTaskComplete && (
                  <div className="absolute inset-0 z-10 bg-black/55 backdrop-blur-[2px] flex flex-col items-center justify-center gap-2 text-white px-4 text-center">
                    <CheckCircle2 className="w-12 h-12 text-[#9ad8a7]" />
                    <p className="text-base font-extrabold text-white">
                      Video Watched! Tap Collect below
                    </p>
                  </div>
                )}
              </>
            )}
          </div>

          <h2 className="text-center text-[#164a28] font-extrabold text-[19px] tracking-tight mt-3">
            Watch &amp; Win - Earn Points
          </h2>

          {/* COLLECT BUTTON - ONLY AFTER VIDEO FULLY ENDS (00:00) */}
          {hasFinishedVideo && !isDailyTaskComplete && (
            <button
              type="button"
              onClick={handleCollect}
              disabled={isCollecting}
              className="mt-3.5 w-full py-3.5 rounded-xl font-extrabold text-[19px] flex items-center justify-center gap-2 transition bg-gradient-to-b from-[#ffe26e] via-[#f5bd33] to-[#e29f18] text-[#173e1a] border border-[#c98b10] shadow-md hover:brightness-105 active:scale-[0.99] cursor-pointer"
            >
              {isCollecting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin text-[#173e1a]" />
                  <span>Collecting...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5 text-[#173e1a] fill-[#173e1a]" />
                  <span>Collect</span>
                </>
              )}
            </button>
          )}
        </section>

        {/* LEADERBOARD - TOP EARNERS (reads lifetime totalPoints from Firestore) */}
        <section className="mx-4 mt-4">
          <div className="flex items-center gap-2 text-[#164a28] font-extrabold text-[17px] mb-2.5">
            <Trophy className="w-5 h-5 text-[#164a28]" />
            <span>Leaderboard &bull; Top Earners</span>
          </div>

          {(() => {
            const currentKey = (studentId || effectiveStudentKey || '').trim().toUpperCase();
            const normalizedEntries = leaderboardEntries.map((entry) => {
              const isMe =
                (entry.studentId && entry.studentId.toUpperCase() === currentKey) ||
                (userUid && entry.uid === userUid);
              return {
                ...entry,
                totalPoints: isMe ? Math.max(entry.totalPoints, localPoints) : entry.totalPoints,
                isMe,
              };
            });

            if (!normalizedEntries.some((e) => e.isMe)) {
              normalizedEntries.push({
                uid: userUid || currentKey,
                studentId: currentKey || 'STU-00003',
                name: 'You',
                totalPoints: localPoints,
                isMe: true,
              });
            }

            const sortedAll = [...normalizedEntries].sort(
              (a, b) => b.totalPoints - a.totalPoints || a.name.localeCompare(b.name)
            );
            const topThree = sortedAll.slice(0, 3);
            const isMeInTopThree = topThree.some((e) => e.isMe);
            const avatarPalette = [
              'bg-[#f28c28]',
              'bg-[#e96ca5]',
              'bg-[#5b8def]',
            ];

            return (
              <div className="space-y-2">
                {topThree.map((entry, idx) => {
                  const rank = (idx + 1) as 1 | 2 | 3;
                  const initial = (entry.isMe ? 'Y' : entry.name.charAt(0) || 'S').toUpperCase();
                  const avatarClass = entry.isMe
                    ? 'bg-[#43b358]'
                    : avatarPalette[idx % avatarPalette.length];

                  return (
                    <div
                      key={`${entry.uid}_${entry.studentId}`}
                      className="bg-white rounded-2xl px-3.5 py-2.5 shadow-xs border border-slate-200/70 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 rounded-full ${avatarClass} text-white font-black text-lg flex items-center justify-center shrink-0`}
                        >
                          {initial}
                        </div>
                        <div>
                          <p className="text-slate-900 font-extrabold text-sm leading-tight">
                            {entry.isMe ? `You (${entry.studentId || currentKey})` : entry.name}
                          </p>
                          <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-[#fde68a] text-[#4b3806] font-bold text-[11px] leading-tight tabular-nums">
                            {entry.totalPoints} Points
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {entry.isMe && (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#9ad8a7] text-[#134222] font-bold text-[11px]">
                            You
                          </span>
                        )}
                        <MedalBadge rank={rank} />
                      </div>
                    </div>
                  );
                })}

                {!isMeInTopThree && (
                  <div className="bg-white rounded-2xl px-3.5 py-2.5 shadow-xs border border-slate-200/70 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[#43b358] text-white font-black text-lg flex items-center justify-center shrink-0">
                        Y
                      </div>
                      <div>
                        <p className="text-slate-900 font-extrabold text-sm leading-tight">
                          You
                        </p>
                        <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-[#fde68a] text-[#4b3806] font-bold text-[11px] leading-tight tabular-nums">
                          {localPoints} Points
                        </span>
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-[#9ad8a7] text-[#134222] font-bold text-xs">
                      You
                    </span>
                  </div>
                )}
              </div>
            );
          })()}
        </section>

        {/* SUBTLE TOAST FOR AUTO-NEXT / WARNING */}
        {subToast && (
          <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 bg-[#164a28] text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-lg whitespace-nowrap">
            {subToast}
          </div>
        )}

        {/* BIG POPUP AFTER COLLECT - SHOWS EARNED POINTS & AUTO-CLOSES IN 2 SECONDS */}
        {earnedPopupData && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Points Earned"
            onClick={handleCloseEarnedPopup}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 cursor-pointer select-none"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xs bg-gradient-to-b from-white via-[#f7fcf8] to-[#edf8f0] rounded-3xl p-6 text-center shadow-2xl border-2 border-[#81c784]"
            >
              {/* Celebration Icon */}
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-amber-300 via-amber-400 to-yellow-500 text-slate-900 flex items-center justify-center mx-auto mb-3 shadow-md border-2 border-white text-3xl">
                🎉
              </div>

              {/* Main Points Headline */}
              <h3 className="text-[23px] font-black text-[#164a28] tracking-tight leading-tight">
                🎉 You Earned +{earnedPopupData.earnedPoints} Points!
              </h3>

              {/* Small Total Points Subtitle */}
              <p className="text-sm font-bold text-[#2e7d32] mt-2">
                Total Points: {earnedPopupData.totalPoints}
              </p>

              {/* 2-Second auto-closing indicator */}
              <div className="mt-4 pt-3 border-t border-emerald-100/80 flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-500">
                <Sparkles className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                <span>
                  {earnedPopupData.hasNextVideo
                    ? 'Next video starting in 2s...'
                    : "Today's Task Complete!"}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* POPUP FOR REDEEM CONFIRMATION */}
        {popupMessage && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="w-full max-w-xs bg-white rounded-3xl p-6 text-center shadow-2xl border border-emerald-200">
              <div className="w-14 h-14 rounded-full bg-[#d8f1dc] text-[#164a28] flex items-center justify-center mx-auto mb-3">
                <Sparkles className="w-7 h-7 text-[#d97706]" />
              </div>
              <h3 className="text-lg font-black text-[#164a28]">{popupMessage}</h3>
              <button
                type="button"
                onClick={() => setPopupMessage(null)}
                className="mt-5 w-full py-2.5 rounded-xl bg-[#164a28] text-white font-bold text-sm hover:brightness-110 active:scale-95 transition cursor-pointer"
              >
                OK
              </button>
            </div>
          </div>
        )}

        {/* BOTTOM NAVIGATION BAR */}
        <nav
          aria-label="Watch and Win Navigation"
          className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-30 px-3 pb-2.5 pt-1 bg-gradient-to-t from-[#f5f7f5] via-[#f5f7f5]/95 to-transparent"
        >
          <div className="bg-white rounded-2xl p-1.5 shadow-lg border border-slate-200/80 grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => playSound('click')}
              className="rounded-xl py-2 px-2 bg-[#9ad8a7] text-[#134222] flex flex-col items-center justify-center gap-0.5 font-extrabold text-xs cursor-pointer"
            >
              <Gift className="w-5 h-5" />
              <span>Watch &amp; Win</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playSound('click');
                setSubToast('Make Video feature coming soon!');
              }}
              className="rounded-xl py-2 px-2 bg-[#ededed] hover:bg-slate-200 text-slate-600 flex flex-col items-center justify-center gap-0.5 font-bold text-xs transition cursor-pointer"
            >
              <Camera className="w-5 h-5" />
              <span>Make Video</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playSound('click');
                onOpenRefer();
              }}
              className="rounded-xl py-2 px-2 bg-[#ededed] hover:bg-slate-200 text-slate-600 flex flex-col items-center justify-center gap-0.5 font-bold text-xs transition cursor-pointer"
            >
              <Share2 className="w-5 h-5" />
              <span>Refer</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
};
