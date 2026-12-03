import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Check,
  Coins,
  Eye,
  Film,
  Gift,
  History,
  Pause,
  Play,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import { CourseDefinition, WatchAndWinVideoItem } from '../data/courses';
import {
  DailyPointsRecord,
  VideoViewRecord,
  WatchAndWinAdminBonusRecord,
  WatchAndWinUploadController,
  WatchWinStudentSearchResult,
  deleteWatchAndWinVideoStorage,
  ensureExistingPointsRecordedFirestore,
  findStudentByIdForWatchBonus,
  giveAdminWatchAndWinBonusFirestore,
  resolveWatchAndWinVideoUrl,
  startWatchAndWinResumableUpload,
  subscribeToDailyPoints,
  subscribeToVideoViews,
  subscribeToWatchAndWinAdminBonuses,
} from '../lib/firebase';
import { playSound } from '../lib/sound';
import { ManageVideosPage } from './ManageVideosPage';
import { compressVideoFile } from '../lib/videoCompressor';
import { BACK_PRIORITY, usePhoneBackLayer } from '../lib/phoneBack';

interface WatchAndWinControlPageProps {
  course: CourseDefinition;
  onSaveCourse: (course: CourseDefinition) => Promise<void>;
  onBack: () => void;
  isAdmin?: boolean;
  adminName?: string;
}

const MAX_VIDEOS = 50;
const MIN_DAILY_COUNT = 1;
const MAX_DAILY_COUNT = 15;
const DAILY_COUNT_ROW_1 = [1, 2, 3, 4, 5, 6, 7, 8] as const;
const DAILY_COUNT_ROW_2 = [9, 10, 11, 12, 13, 14, 15] as const;
const BASE_DEFAULT_POINTS = [2, 5, 10, 12, 15];

type PointsFilterPeriod =
  | 'today'
  | 'yesterday'
  | 'last_2_days'
  | 'last_7_days'
  | 'last_30_days'
  | 'last_4_months'
  | 'last_5_months'
  | 'last_6_months';

const POINTS_FILTERS: { id: PointsFilterPeriod; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'last_2_days', label: 'Last 2 Days' },
  { id: 'last_7_days', label: 'Last 7 Days' },
  { id: 'last_30_days', label: 'Last 30 Days' },
  { id: 'last_4_months', label: 'Last 4 Months' },
  { id: 'last_5_months', label: 'Last 5 Months' },
  { id: 'last_6_months', label: 'Last 6 Months' },
];

function getDateStringDaysAgo(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getDateStringMonthsAgo(monthsAgo: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() - monthsAgo);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getTodayDateString(): string {
  return getDateStringDaysAgo(0);
}

function normalizePerVideoPoints(
  existing: number[] | undefined,
  count: number
): number[] {
  const targetLen = Math.max(MIN_DAILY_COUNT, Math.min(MAX_DAILY_COUNT, count));
  const totalLen = Math.max(targetLen, existing?.length || 0);
  const next: number[] = [];
  for (let i = 0; i < totalLen; i++) {
    if (existing && typeof existing[i] === 'number' && !Number.isNaN(existing[i])) {
      next.push(Math.max(0, Math.floor(existing[i])));
    } else if (i < BASE_DEFAULT_POINTS.length) {
      next.push(BASE_DEFAULT_POINTS[i]);
    } else {
      next.push(10);
    }
  }
  return next;
}

function readVideoDurationSeconds(file: File): Promise<number> {
  return new Promise((resolve) => {
    let done = false;
    const tempUrl = URL.createObjectURL(file);
    const v = document.createElement('video');
    v.preload = 'metadata';

    const finish = (sec: number) => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      URL.revokeObjectURL(tempUrl);
      resolve(sec);
    };

    const timer = window.setTimeout(() => finish(28), 1500);

    v.onloadedmetadata = () => {
      const sec = Number.isFinite(v.duration) && v.duration > 0 ? Math.round(v.duration) : 28;
      finish(sec);
    };
    v.onerror = () => finish(28);
    v.src = tempUrl;
  });
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatCompactBytes(bytes: number): string {
  if (bytes <= 0) return '0KB';
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)}KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)}MB`;
}

function formatUploadSpeed(bps: number): string {
  if (bps <= 0) return '0 KB/s';
  if (bps < 1024 * 1024) {
    return `${Math.max(1, Math.round(bps / 1024))} KB/s`;
  }
  return `${(bps / (1024 * 1024)).toFixed(2)} MB/s`;
}

const MAX_PARALLEL_UPLOADS = 3;

interface UploadQueueItem {
  queueId: string;
  videoId: string;
  label: string;
  file: File;
  bytesTransferred: number;
  totalBytes: number;
  percent: number;
  speedBps: number;
  status: 'queued' | 'uploading' | 'paused' | 'completed' | 'error';
  errorMessage?: string;
}

function getRecordDateKey(dateStr?: string, createdAt?: string, timestamp?: string): string {
  if (dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const ts = timestamp || createdAt;
  if (ts) {
    const parsed = new Date(ts);
    if (!Number.isNaN(parsed.getTime())) {
      const y = parsed.getFullYear();
      const m = String(parsed.getMonth() + 1).padStart(2, '0');
      const d = String(parsed.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
  }
  return '';
}

export const WatchAndWinControlPage: React.FC<WatchAndWinControlPageProps> = ({
  course,
  onSaveCourse,
  onBack,
  isAdmin = false,
  adminName = 'Admin',
}) => {
  const rawInitialCount = Number(course.dailyVideoCount);
  const initialDailyCount =
    Number.isFinite(rawInitialCount) &&
    rawInitialCount >= MIN_DAILY_COUNT &&
    rawInitialCount <= MAX_DAILY_COUNT
      ? Math.floor(rawInitialCount)
      : 7;

  const [videos, setVideos] = useState<WatchAndWinVideoItem[]>(
    Array.isArray(course.watchWinVideos) ? course.watchWinVideos : []
  );
  const [dailyVideoCount, setDailyVideoCount] = useState<number>(initialDailyCount);
  const [perVideoPoints, setPerVideoPoints] = useState<number[]>(() =>
    normalizePerVideoPoints(course.perVideoPoints, initialDailyCount)
  );

  const [uploadQueue, setUploadQueue] = useState<UploadQueueItem[]>([]);
  const [storageDiagnosticMsg, setStorageDiagnosticMsg] = useState<string | null>(null);
  const [uploadSuccessFlag, setUploadSuccessFlag] = useState(
    (course.watchWinVideos?.length || 0) > 0
  );
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccessBadge, setSaveSuccessBadge] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [previewVideoUrl, setPreviewVideoUrl] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState<string>('');
  const [isCompressorModalOpen, setIsCompressorModalOpen] = useState(false);
  const [compressingList, setCompressingList] = useState<Array<{
    id: string;
    file: File;
    originalSize: number;
    compressedFile?: File;
    compressedSize?: number;
    status: 'compressing' | 'done';
    progress: number;
    message: string;
  }>>([]);
  const [isCompressingActive, setIsCompressingActive] = useState(false);

  // Analytics Firestore Collections State
  const [dailyPointsRecords, setDailyPointsRecords] = useState<DailyPointsRecord[]>([]);
  const [videoViewRecords, setVideoViewRecords] = useState<VideoViewRecord[]>([]);
  const [pointsFilter, setPointsFilter] = useState<PointsFilterPeriod>('today');
  const [isManageVideosOpen, setIsManageVideosOpen] = useState(false);

  usePhoneBackLayer(
    'watch-win-ctrl-manage-videos',
    isManageVideosOpen,
    () => setIsManageVideosOpen(false),
    BACK_PRIORITY.DETAIL
  );

  usePhoneBackLayer(
    'watch-win-ctrl-compressor',
    isCompressorModalOpen,
    () => setIsCompressorModalOpen(false),
    BACK_PRIORITY.MODAL
  );

  usePhoneBackLayer(
    'watch-win-ctrl-preview',
    Boolean(previewVideoUrl),
    () => {
      if (previewVideoUrl && previewVideoUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewVideoUrl);
      }
      setPreviewVideoUrl(null);
    },
    BACK_PRIORITY.MEDIA
  );

  // Section 7: Admin Give Points By Student ID
  const [bonusStudentIdInput, setBonusStudentIdInput] = useState('');
  const [bonusPointsInput, setBonusPointsInput] = useState('');
  const [bonusReasonInput, setBonusReasonInput] = useState('');
  const [searchedStudent, setSearchedStudent] = useState<WatchWinStudentSearchResult | null>(null);
  const [studentSearchStatus, setStudentSearchStatus] = useState<'idle' | 'searching' | 'found' | 'not_found'>('idle');
  const [isGivingBonus, setIsGivingBonus] = useState(false);
  const [bonusHistory, setBonusHistory] = useState<WatchAndWinAdminBonusRecord[]>([]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videosRef = useRef<WatchAndWinVideoItem[]>(videos);
  const dailyVideoCountRef = useRef<number>(dailyVideoCount);
  const perVideoPointsRef = useRef<number[]>(perVideoPoints);
  const courseRef = useRef<CourseDefinition>(course);
  const uploadQueueRef = useRef<UploadQueueItem[]>(uploadQueue);
  const controllersRef = useRef<Map<string, WatchAndWinUploadController>>(new Map());
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const hasUnpersistedUploadsRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    videosRef.current = videos;
  }, [videos]);

  useEffect(() => {
    dailyVideoCountRef.current = dailyVideoCount;
  }, [dailyVideoCount]);

  useEffect(() => {
    perVideoPointsRef.current = perVideoPoints;
  }, [perVideoPoints]);

  useEffect(() => {
    courseRef.current = course;
  }, [course]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      controllersRef.current.forEach((ctrl) => ctrl.cancel());
      controllersRef.current.clear();
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
  };

  useEffect(() => {
    if (!toastMsg) return;
    const id = window.setTimeout(() => setToastMsg(null), 2800);
    return () => window.clearTimeout(id);
  }, [toastMsg]);

  useEffect(() => {
    ensureExistingPointsRecordedFirestore().catch(() => {});
    const unsubPoints = subscribeToDailyPoints(setDailyPointsRecords);
    const unsubViews = subscribeToVideoViews(setVideoViewRecords);
    const unsubBonuses = subscribeToWatchAndWinAdminBonuses(setBonusHistory);
    return () => {
      unsubPoints();
      unsubViews();
      unsubBonuses();
    };
  }, []);

  // Background video-pool sync (never blocks or locks the top Save Changes button)
  const persistToFirestore = (overrides?: {
    videos?: WatchAndWinVideoItem[];
    dailyVideoCount?: number;
    perVideoPoints?: number[];
  }): Promise<void> => {
    if (overrides?.videos !== undefined) {
      videosRef.current = overrides.videos;
    }
    if (overrides?.dailyVideoCount !== undefined) {
      dailyVideoCountRef.current = overrides.dailyVideoCount;
    }
    if (overrides?.perVideoPoints !== undefined) {
      perVideoPointsRef.current = overrides.perVideoPoints;
    }

    const executeSync = async () => {
      try {
        const base = courseRef.current;
        const nextVideos = videosRef.current;
        const candidateCount = dailyVideoCountRef.current;
        const nextDailyCount =
          candidateCount <= nextVideos.length
            ? candidateCount
            : Math.min(
                Math.max(MIN_DAILY_COUNT, Number(base.dailyVideoCount) || nextVideos.length || 1),
                MAX_DAILY_COUNT
              );
        const nextPoints = perVideoPointsRef.current.slice(0, nextDailyCount);

        const updatedCourse: CourseDefinition = {
          ...base,
          id: 'watch_and_win',
          name: base.name || 'Watch & Win',
          tag: base.tag || 'EARNING',
          category: 'earning',
          watchWinVideos: nextVideos,
          dailyVideoCount: nextDailyCount,
          perVideoPoints: nextPoints,
          pointsPerVideo: nextPoints[0] ?? 10,
          minRedeemPoints: base.minRedeemPoints || 5000,
          todayMixVideoIds: [],
          updatedAt: new Date().toISOString(),
        };

        await Promise.race([
          onSaveCourse(updatedCourse),
          new Promise<void>((resolve) => window.setTimeout(resolve, 4500)),
        ]);
      } catch (err) {
        console.warn('Background video list sync warn:', err);
      }
    };

    const nextSave = saveQueueRef.current.then(executeSync, executeSync);
    saveQueueRef.current = nextSave.catch(() => {});
    return nextSave;
  };

  const updateQueueState = (
    updater: (prev: UploadQueueItem[]) => UploadQueueItem[]
  ) => {
    const next = updater(uploadQueueRef.current);
    uploadQueueRef.current = next;
    if (mountedRef.current) {
      setUploadQueue(next);
    }
  };

  const launchUploadItem = (item: UploadQueueItem) => {
    const durationPromise = readVideoDurationSeconds(item.file);

    const controller = startWatchAndWinResumableUpload({
      videoId: item.videoId,
      file: item.file,
      fileName: item.file.name,
      mimeType: item.file.type || 'video/mp4',
      onStorageDiagnostic: (msg) => {
        if (mountedRef.current) {
          setStorageDiagnosticMsg(msg);
        }
      },
      onProgress: (progress) => {
        updateQueueState((prev) =>
          prev.map((q) => {
            if (q.queueId !== item.queueId) return q;
            if (q.status === 'completed') return q;
            const nextStatus: UploadQueueItem['status'] =
              progress.state === 'paused'
                ? 'paused'
                : progress.state === 'error'
                ? 'error'
                : progress.state === 'success'
                ? 'completed'
                : 'uploading';
            return {
              ...q,
              bytesTransferred: progress.bytesTransferred,
              totalBytes: progress.totalBytes || q.totalBytes,
              percent: progress.percent,
              speedBps: progress.speedBps,
              status: nextStatus,
              errorMessage: progress.storageErrorReason || q.errorMessage,
            };
          })
        );
      },
    });

    controllersRef.current.set(item.queueId, controller);

    controller.promise
      .then(async ({ url }) => {
        controllersRef.current.delete(item.queueId);
        if (!mountedRef.current) return;

        setStorageDiagnosticMsg(null);

        const durationSec = await durationPromise;
        const uploadedItem: WatchAndWinVideoItem = {
          id: item.videoId,
          name: item.file.name,
          url,
          mimeType: item.file.type || 'video/mp4',
          sizeBytes: item.file.size,
          durationSeconds: Math.max(1, durationSec),
          uploadedAt: new Date().toISOString(),
        };

        const alreadyExists = videosRef.current.some((v) => v.id === uploadedItem.id);
        const nextVideos = alreadyExists
          ? videosRef.current
          : [...videosRef.current, uploadedItem].slice(0, MAX_VIDEOS);

        videosRef.current = nextVideos;
        hasUnpersistedUploadsRef.current = true;
        setVideos(nextVideos);
        setUploadSuccessFlag(true);

        updateQueueState((prev) =>
          prev.map((q) =>
            q.queueId === item.queueId
              ? {
                  ...q,
                  bytesTransferred: q.totalBytes,
                  percent: 100,
                  speedBps: 0,
                  status: 'completed',
                  errorMessage: undefined,
                }
              : q
          )
        );

        const anyRemaining = uploadQueueRef.current.some(
          (q) => q.status === 'queued' || q.status === 'uploading' || q.status === 'paused'
        );
        if (!anyRemaining) {
          hasUnpersistedUploadsRef.current = false;
          await persistToFirestore({ videos: nextVideos });
          const completedCount = uploadQueueRef.current.filter(
            (q) => q.status === 'completed'
          ).length;
          playSound('win');
          showToast(
            `✅ সফল — ${completedCount} video(s) uploaded to Firebase Storage!`
          );
        }

        pumpUploadQueue();
      })
      .catch(async (err: any) => {
        controllersRef.current.delete(item.queueId);
        if (!mountedRef.current) return;

        console.error(`Watch & Win video upload error (${item.file.name}):`, err);
        const msg = err?.message || 'Upload failed';
        if (msg.includes('Firebase Storage not enabled') || msg.includes('Storage rules')) {
          setStorageDiagnosticMsg(msg);
        }
        updateQueueState((prev) =>
          prev.map((q) =>
            q.queueId === item.queueId
              ? {
                  ...q,
                  speedBps: 0,
                  status: 'error',
                  errorMessage: msg,
                }
              : q
          )
        );

        const anyRemaining = uploadQueueRef.current.some(
          (q) => q.status === 'queued' || q.status === 'uploading' || q.status === 'paused'
        );
        if (!anyRemaining && hasUnpersistedUploadsRef.current) {
          hasUnpersistedUploadsRef.current = false;
          await persistToFirestore({ videos: videosRef.current });
        }

        pumpUploadQueue();
      });
  };

  const pumpUploadQueue = () => {
    const current = uploadQueueRef.current;
    const activeCount = current.filter((q) => q.status === 'uploading').length;
    const availableSlots = Math.max(0, MAX_PARALLEL_UPLOADS - activeCount);
    if (availableSlots === 0) return;

    const toStart = current.filter((q) => q.status === 'queued').slice(0, availableSlots);
    if (toStart.length === 0) return;

    const startIds = new Set(toStart.map((t) => t.queueId));
    updateQueueState((prev) =>
      prev.map((q) => (startIds.has(q.queueId) ? { ...q, status: 'uploading' } : q))
    );

    toStart.forEach((item) => {
      launchUploadItem(item);
    });
  };

  // Video Compression & Parallel Resumable Upload
  const handleVideoFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    e.target.value = '';
    if (selectedFiles.length === 0) return;

    const pendingInQueue = uploadQueueRef.current.filter(
      (q) => q.status === 'queued' || q.status === 'uploading' || q.status === 'paused'
    ).length;
    const remainingSlots = MAX_VIDEOS - (videosRef.current.length + pendingInQueue);
    if (remainingSlots <= 0) {
      showToast(`Maximum ${MAX_VIDEOS} videos limit reached.`);
      return;
    }

    const filesToProcess = selectedFiles.slice(0, remainingSlots);

    const initialList = filesToProcess.map((file, idx) => ({
      id: `comp_${Date.now()}_${idx}`,
      file,
      originalSize: file.size,
      status: 'compressing' as const,
      progress: 0,
      message: `Original Size: ${(file.size / (1024 * 1024)).toFixed(1)} MB • Preparing compression...`
    }));

    setCompressingList(initialList);
    setIsCompressorModalOpen(true);
    setIsCompressingActive(true);

    for (let i = 0; i < filesToProcess.length; i++) {
      const item = initialList[i];
      try {
        const result = await compressVideoFile(item.file, (prog) => {
          setCompressingList((prev) =>
            prev.map((p) =>
              p.id === item.id
                ? {
                    ...p,
                    progress: prog,
                    message: prog < 100
                      ? `Original: ${(item.originalSize / (1024 * 1024)).toFixed(1)} MB • Compressing... ${prog}%`
                      : resultMessage(item.originalSize, resultSize(item.file, p.compressedFile))
                  }
                : p
            )
          );
        });

        setCompressingList((prev) =>
          prev.map((p) =>
            p.id === item.id
              ? {
                  ...p,
                  compressedFile: result.file,
                  compressedSize: result.compressedSize,
                  status: 'done',
                  progress: 100,
                  message: result.message
                }
              : p
          )
        );
      } catch (err: any) {
        setCompressingList((prev) =>
          prev.map((p) =>
            p.id === item.id
              ? {
                  ...p,
                  compressedFile: item.file,
                  compressedSize: item.originalSize,
                  status: 'done',
                  progress: 100,
                  message: `Compression failed - Uploading original with warning (${(item.originalSize / (1024 * 1024)).toFixed(1)} MB)`
                }
              : p
          )
        );
      }
    }

    setIsCompressingActive(false);
  };

  function resultMessage(orig: number, comp: number) {
    return `Compressed: ${(orig / (1024 * 1024)).toFixed(1)} MB -> ${(comp / (1024 * 1024)).toFixed(1)} MB`;
  }

  function resultSize(fallbackFile: File, compressedFile?: File) {
    return compressedFile ? compressedFile.size : fallbackFile.size;
  }

  const handleConfirmCompressedUpload = () => {
    playSound('click');
    const filesToUpload = compressingList.map((c) => c.compressedFile || c.file);
    setIsCompressorModalOpen(false);

    const activeQueueOffset = uploadQueueRef.current.length;
    const newItems: UploadQueueItem[] = filesToUpload.map((file, idx) => {
      const videoId = `wwv_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 7)}`;
      return {
        queueId: `uq_${videoId}`,
        videoId,
        label: `Video ${activeQueueOffset + idx + 1}`,
        file,
        bytesTransferred: 0,
        totalBytes: file.size || 1,
        percent: 0,
        speedBps: 0,
        status: 'queued',
      };
    });

    updateQueueState((prev) => [...prev, ...newItems]);
    pumpUploadQueue();
    showToast(`Added ${filesToUpload.length} compressed videos to upload queue.`);
  };

  const handleRetrySingleUpload = (queueId: string) => {
    playSound('click');
    const newVideoId = `wwv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    updateQueueState((prev) =>
      prev.map((q) =>
        q.queueId === queueId
          ? {
              ...q,
              videoId: newVideoId,
              bytesTransferred: 0,
              percent: 0,
              speedBps: 0,
              status: 'queued',
              errorMessage: undefined,
            }
          : q
      )
    );
    pumpUploadQueue();
  };

  const handleRetryAllFailed = () => {
    playSound('click');
    updateQueueState((prev) =>
      prev.map((q) => {
        if (q.status !== 'error') return q;
        const newVideoId = `wwv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        return {
          ...q,
          videoId: newVideoId,
          bytesTransferred: 0,
          percent: 0,
          speedBps: 0,
          status: 'queued',
          errorMessage: undefined,
        };
      })
    );
    pumpUploadQueue();
  };

  const handlePauseSingleUpload = (queueId: string) => {
    const ctrl = controllersRef.current.get(queueId);
    if (ctrl) {
      ctrl.pause();
    }
  };

  const handleResumeSingleUpload = (queueId: string) => {
    const ctrl = controllersRef.current.get(queueId);
    if (ctrl) {
      ctrl.resume();
    }
  };

  const handleClearCompletedQueue = () => {
    updateQueueState((prev) => prev.filter((q) => q.status !== 'completed'));
  };

  const handleDeleteVideo = async (target: WatchAndWinVideoItem) => {
    playSound('click');
    const updatedVideos = videosRef.current.filter((v) => v.id !== target.id);
    videosRef.current = updatedVideos;
    setVideos(updatedVideos);

    await deleteWatchAndWinVideoStorage(target);
    await persistToFirestore({
      videos: updatedVideos,
    });
    showToast('Video removed & synced with Firestore.');
  };

  const handleDeleteBatchVideos = async (targets: WatchAndWinVideoItem[]) => {
    if (targets.length === 0) return;
    const removeIds = new Set(targets.map((t) => t.id));
    const remainingVideos = videosRef.current.filter((v) => !removeIds.has(v.id));
    videosRef.current = remainingVideos;
    setVideos(remainingVideos);

    await Promise.all(targets.map((t) => deleteWatchAndWinVideoStorage(t)));
    await persistToFirestore({
      videos: remainingVideos,
    });
    const freeSlots = Math.max(0, MAX_VIDEOS - remainingVideos.length);
    showToast(
      `✅ ${targets.length} videos deleted. ${remainingVideos.length}/${MAX_VIDEOS} uploaded (${freeSlots} free slots).`
    );
  };

  const handleSelectDailyCount = (count: number) => {
    playSound('click');
    const clamped = Math.min(MAX_DAILY_COUNT, Math.max(MIN_DAILY_COUNT, count));
    const nextPoints = normalizePerVideoPoints(perVideoPointsRef.current, clamped);

    dailyVideoCountRef.current = clamped;
    perVideoPointsRef.current = nextPoints;
    setDailyVideoCount(clamped);
    setPerVideoPoints(nextPoints);
    setSaveSuccessBadge(false);

    if (clamped > videosRef.current.length) {
      showToast(
        `তুমি ${clamped} টা সিলেক্ট করেছো কিন্তু আপলোড আছে ${videosRef.current.length} টা। আগে আরো ভিডিও আপলোড করো।`
      );
    }
  };

  const handlePointChange = (index: number, rawValue: string) => {
    const val = Math.max(0, parseInt(rawValue, 10) || 0);
    const next = [...perVideoPointsRef.current];
    next[index] = val;
    perVideoPointsRef.current = next;
    setPerVideoPoints(next);
    setSaveSuccessBadge(false);
  };

  const handleSavePoints = async () => {
    playSound('click');
    setIsSaving(true);
    try {
      await persistToFirestore({
        perVideoPoints: perVideoPointsRef.current.slice(0, dailyVideoCountRef.current),
      });
      setSaveSuccessBadge(true);
      playSound('win');
      showToast('Per-video points saved to Firestore.');
    } catch (e: any) {
      showToast('Failed to save points: ' + (e?.message || 'Unknown error'));
    } finally {
      if (mountedRef.current) {
        setIsSaving(false);
      }
    }
  };

  const handleSaveChanges = async () => {
    if (isSaving) return;
    playSound('click');

    const currentVideos = videosRef.current;
    const currentDailyCount = dailyVideoCountRef.current;

    if (currentDailyCount > currentVideos.length) {
      showToast(
        `তুমি ${currentDailyCount} টা সিলেক্ট করেছো কিন্তু আপলোড আছে ${currentVideos.length} টা। আগে আরো ভিডিও আপলোড করো।`
      );
      return;
    }

    setIsSaving(true);
    try {
      await persistToFirestore({
        videos: currentVideos,
        dailyVideoCount: currentDailyCount,
        perVideoPoints: perVideoPointsRef.current.slice(0, currentDailyCount),
      });
      if (mountedRef.current) {
        setSaveSuccessBadge(true);
        playSound('win');
        showToast('✅ Watch & Win settings saved to Firestore!');
      }
    } catch (e: any) {
      console.error('Save Watch & Win Control error:', e);
      if (mountedRef.current) {
        showToast('Save Failed: ' + (e?.message || 'Unknown error'));
      }
    } finally {
      if (mountedRef.current) {
        setIsSaving(false);
      }
    }
  };

  const handlePreviewVideo = async (video: WatchAndWinVideoItem) => {
    playSound('click');
    const url = await resolveWatchAndWinVideoUrl(video);
    if (!url) {
      showToast('Preview unavailable for this video.');
      return;
    }
    setPreviewTitle(video.name);
    setPreviewVideoUrl(url);
  };

  const activePointSlots = useMemo(
    () => perVideoPoints.slice(0, dailyVideoCount),
    [perVideoPoints, dailyVideoCount]
  );

  const totalPoints = useMemo(
    () => activePointSlots.reduce((sum, v) => sum + (Number(v) || 0), 0),
    [activePointSlots]
  );

  const isDailyCountInvalid = dailyVideoCount > videos.length;
  const perUserSelectionCount = dailyVideoCount;

  const uploadStats = useMemo(() => {
    const active = uploadQueue.filter(
      (q) => q.status === 'uploading' || q.status === 'queued' || q.status === 'paused'
    );
    const uploading = uploadQueue.filter((q) => q.status === 'uploading');
    const completed = uploadQueue.filter((q) => q.status === 'completed');
    const failed = uploadQueue.filter((q) => q.status === 'error');
    const totalSpeedBps = uploading.reduce((sum, q) => sum + (q.speedBps || 0), 0);
    return {
      isUploadingAny: uploading.length > 0 || active.length > 0,
      activeCount: active.length,
      uploadingCount: uploading.length,
      completedCount: completed.length,
      failedCount: failed.length,
      totalSpeedBps,
    };
  }, [uploadQueue]);

  // Section 6: Daily Points Report calculations
  const todayStr = getTodayDateString();
  const yesterdayStr = getDateStringDaysAgo(1);

  const isAdminBonusEntry = (r: DailyPointsRecord) =>
    r.source === 'admin_bonus' || r.bonusLabel === 'Admin Bonus';

  const todayPointsSummary = useMemo(() => {
    const todays = dailyPointsRecords.filter(
      (r) => getRecordDateKey(r.date, r.createdAt, r.timestamp) === todayStr
    );
    const videoEntries = todays.filter((r) => !isAdminBonusEntry(r));
    const adminBonusEntries = todays.filter(isAdminBonusEntry);
    const videoWatchPts = videoEntries.reduce(
      (sum, r) => sum + (Number(r.pointsCollected ?? r.points) || 0),
      0
    );
    const adminBonusPts = adminBonusEntries.reduce(
      (sum, r) => sum + (Number(r.pointsCollected ?? r.points) || 0),
      0
    );
    const uniqueUsers = new Set(
      videoEntries.map((r) => (r.studentId || r.userId || '').trim()).filter(Boolean)
    ).size;
    return { totalPts: videoWatchPts, adminBonusPts, videoWatchPts, uniqueUsers };
  }, [dailyPointsRecords, todayStr]);

  const filteredPointsSummary = useMemo(() => {
    let minDate = todayStr;
    let exactMatch = false;

    if (pointsFilter === 'today') {
      exactMatch = true;
      minDate = todayStr;
    } else if (pointsFilter === 'yesterday') {
      exactMatch = true;
      minDate = yesterdayStr;
    } else if (pointsFilter === 'last_2_days') {
      minDate = getDateStringDaysAgo(1);
    } else if (pointsFilter === 'last_7_days') {
      minDate = getDateStringDaysAgo(6);
    } else if (pointsFilter === 'last_30_days') {
      minDate = getDateStringDaysAgo(29);
    } else if (pointsFilter === 'last_4_months') {
      minDate = getDateStringMonthsAgo(4);
    } else if (pointsFilter === 'last_5_months') {
      minDate = getDateStringMonthsAgo(5);
    } else if (pointsFilter === 'last_6_months') {
      minDate = getDateStringMonthsAgo(6);
    }

    const matched = dailyPointsRecords.filter((r) => {
      const dk = getRecordDateKey(r.date, r.createdAt, r.timestamp);
      if (!dk) return false;
      return exactMatch ? dk === minDate : dk >= minDate && dk <= todayStr;
    });

    const videoEntries = matched.filter((r) => !isAdminBonusEntry(r));
    const adminBonusEntries = matched.filter(isAdminBonusEntry);

    const videoWatchPts = videoEntries.reduce(
      (sum, r) => sum + (Number(r.pointsCollected ?? r.points) || 0),
      0
    );
    const adminBonusPts = adminBonusEntries.reduce(
      (sum, r) => sum + (Number(r.pointsCollected ?? r.points) || 0),
      0
    );
    const uniqueUsers = new Set(
      videoEntries.map((r) => (r.studentId || r.userId || '').trim()).filter(Boolean)
    ).size;
    return {
      totalPts: videoWatchPts,
      adminBonusPts,
      videoWatchPts,
      adminBonusCount: adminBonusEntries.length,
      uniqueUsers,
      entriesCount: videoEntries.length,
    };
  }, [dailyPointsRecords, pointsFilter, todayStr, yesterdayStr]);

  const parsedBonusPoints = Math.max(0, Math.floor(Number(bonusPointsInput) || 0));
  const previewMainCoins =
    parsedBonusPoints % 10 === 0
      ? parsedBonusPoints / 10
      : Math.round((parsedBonusPoints / 10) * 100) / 100;
  const previewTaka = Math.round((parsedBonusPoints / 100) * 100) / 100;

  const handleSearchStudentForBonus = async () => {
    if (!isAdmin) {
      showToast('Only Admin ID can search and give bonus points.');
      return;
    }
    const cleanQuery = bonusStudentIdInput.trim();
    if (!cleanQuery) {
      setSearchedStudent(null);
      setStudentSearchStatus('idle');
      showToast('Please enter a Student ID first.');
      return;
    }
    playSound('click');
    setStudentSearchStatus('searching');
    try {
      const result = await findStudentByIdForWatchBonus(cleanQuery);
      if (!mountedRef.current) return;
      if (result) {
        setSearchedStudent(result);
        setStudentSearchStatus('found');
      } else {
        setSearchedStudent(null);
        setStudentSearchStatus('not_found');
      }
    } catch {
      if (!mountedRef.current) return;
      setSearchedStudent(null);
      setStudentSearchStatus('not_found');
    }
  };

  const handleGiveBonusPoints = async () => {
    if (!isAdmin) {
      showToast('Unauthorized: Only Admin ID can give points.');
      return;
    }
    if (!searchedStudent || studentSearchStatus !== 'found') {
      showToast('Search and select a valid Student ID first.');
      return;
    }
    if (parsedBonusPoints <= 0) {
      showToast('Please enter points greater than 0.');
      return;
    }

    setIsGivingBonus(true);
    try {
      const res = await giveAdminWatchAndWinBonusFirestore({
        studentDocId: searchedStudent.docId,
        studentUid: searchedStudent.uid,
        studentId: searchedStudent.studentId,
        studentName: searchedStudent.name,
        studentPhotoUrl: searchedStudent.photoUrl,
        pointsAmount: parsedBonusPoints,
        reason: bonusReasonInput.trim() || 'Admin Bonus',
        givenBy: adminName || 'Admin',
        isAdminAuthorized: isAdmin,
      });

      if (!mountedRef.current) return;
      setSearchedStudent((prev) =>
        prev
          ? {
              ...prev,
              totalWatchPoints: res.newWatchPoints,
              mainCoins: res.newMainCoins,
            }
          : prev
      );
      setBonusPointsInput('');
      setBonusReasonInput('');
      playSound('win');
      showToast(
        `✅ ${searchedStudent.name} (${searchedStudent.studentId}) ke +${parsedBonusPoints.toLocaleString()} Points (+${res.mainCoinsAdded.toLocaleString()} Main Coin) deya hoyeche!`
      );
    } catch (err: any) {
      if (mountedRef.current) {
        showToast(err?.message || 'Failed to give bonus points.');
      }
    } finally {
      if (mountedRef.current) {
        setIsGivingBonus(false);
      }
    }
  };

  // Section 7: Total Video Views calculations
  const videoViewsStats = useMemo(() => {
    const weekStart = getDateStringDaysAgo(6);
    const monthStart = getDateStringDaysAgo(29);

    const todayList = videoViewRecords.filter(
      (v) => getRecordDateKey(v.date, v.createdAt, v.timestamp) === todayStr
    );
    const weekList = videoViewRecords.filter((v) => {
      const dk = getRecordDateKey(v.date, v.createdAt, v.timestamp);
      return dk >= weekStart && dk <= todayStr;
    });
    const monthList = videoViewRecords.filter((v) => {
      const dk = getRecordDateKey(v.date, v.createdAt, v.timestamp);
      return dk >= monthStart && dk <= todayStr;
    });

    return {
      todayViews: todayList.length,
      todayUsers: new Set(
        todayList.map((v) => (v.studentId || v.userId || '').trim()).filter(Boolean)
      ).size,
      weekViews: weekList.length,
      weekUsers: new Set(
        weekList.map((v) => (v.studentId || v.userId || '').trim()).filter(Boolean)
      ).size,
      monthViews: monthList.length,
      monthUsers: new Set(
        monthList.map((v) => (v.studentId || v.userId || '').trim()).filter(Boolean)
      ).size,
    };
  }, [videoViewRecords, todayStr]);

  return (
    <div className="fixed inset-0 z-50 bg-[#070b14] text-slate-100 overflow-y-auto font-sans">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 bg-[#0b1220]/95 backdrop-blur-md border-b border-slate-800 px-4 sm:px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onBack();
              }}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-bold text-xs sm:text-sm flex items-center gap-1.5 transition cursor-pointer active:scale-95"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            <div>
              <h1 className="text-lg sm:text-2xl font-black text-white tracking-tight">
                Watch &amp; Win Control
              </h1>
              <p className="text-[11px] sm:text-xs text-slate-400">
                Firestore &bull; courses / Watch &amp; Win
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {saveSuccessBadge && !isSaving && (
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-black flex items-center gap-1">
                <Check className="w-3.5 h-3.5 stroke-[3]" />
                <span>সফল</span>
              </span>
            )}
            <button
              type="button"
              onClick={handleSaveChanges}
              disabled={isSaving || isDailyCountInvalid}
              className={`px-4 sm:px-5 py-2.5 rounded-xl font-black text-xs sm:text-sm flex items-center gap-2 transition ${
                isDailyCountInvalid
                  ? 'bg-rose-950/60 border border-rose-500/40 text-rose-300 opacity-60 cursor-not-allowed'
                  : 'bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 shadow-lg shadow-amber-500/20 active:scale-95 disabled:opacity-50 cursor-pointer'
              }`}
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6 pb-20">
        {/* 1. VIDEO UPLOAD (MAX 50) */}
        <section className="rounded-3xl bg-[#0e1628] border border-slate-800 p-5 sm:p-6 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/30 text-amber-400 flex items-center justify-center">
                  <Film className="w-5 h-5" />
                </span>
                <h2 className="text-base sm:text-lg font-black text-white">
                  1. Video Upload (Max {MAX_VIDEOS})
                </h2>
                {uploadSuccessFlag && (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-extrabold">
                    ✅ সফল
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-amber-300 font-bold mt-1">
                {videos.length}/{MAX_VIDEOS} Uploaded &bull; Upload up to {MAX_VIDEOS} videos
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Auto-compressed to 720p (max 2MB) before upload to save storage and ensure fast loading.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:justify-end">
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setIsManageVideosOpen(true);
                }}
                className="px-3.5 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-200 font-extrabold text-xs sm:text-sm flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
              >
                <span>🗑️ Manage / Delete</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="video/*"
                multiple
                onChange={handleVideoFilesSelected}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={videos.length + uploadStats.activeCount >= MAX_VIDEOS}
                className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs sm:text-sm flex items-center gap-2 transition shadow-lg shadow-emerald-500/20 active:scale-95 disabled:opacity-50 cursor-pointer"
              >
                <Upload className="w-4 h-4 stroke-[2.5]" />
                <span>
                  {uploadStats.isUploadingAny
                    ? `Uploading ${uploadStats.uploadingCount}/3 (${videos.length}/${MAX_VIDEOS})`
                    : `Upload Videos (${videos.length}/${MAX_VIDEOS})`}
                </span>
              </button>
            </div>
          </div>

          {storageDiagnosticMsg && (
            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="text-xs font-bold text-rose-200 space-y-0.5">
                <p className="text-rose-300 font-black">{storageDiagnosticMsg}</p>
                <p className="text-[11px] text-rose-200/80">
                  Videos upload to Firebase Storage only (only small URL &amp; metadata save in Firestore). Enable Storage in Firebase Console &rarr; Storage &rarr; Get Started, then retry.
                </p>
              </div>
              {uploadStats.failedCount > 0 && (
                <button
                  type="button"
                  onClick={handleRetryAllFailed}
                  className="px-3.5 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-black text-xs shrink-0 cursor-pointer transition active:scale-95"
                >
                  Retry Failed ({uploadStats.failedCount})
                </button>
              )}
            </div>
          )}

          {uploadQueue.length > 0 && (
            <div className="p-4 rounded-2xl bg-slate-950/90 border border-amber-400/30 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-amber-300">
                  {uploadStats.uploadingCount > 0 && (
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
                  )}
                  <span>
                    Background Parallel Upload (3x Resumable &bull; 256KB Chunks) &bull; Done{' '}
                    {uploadStats.completedCount}/{uploadQueue.length}
                    {uploadStats.failedCount > 0 && ` • ${uploadStats.failedCount} Failed`}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {uploadStats.totalSpeedBps > 0 && (
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-mono font-bold">
                      Speed: {formatUploadSpeed(uploadStats.totalSpeedBps)}
                    </span>
                  )}
                  {uploadStats.failedCount > 0 && (
                    <button
                      type="button"
                      onClick={handleRetryAllFailed}
                      className="px-2.5 py-1 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-[11px] font-black cursor-pointer transition"
                    >
                      Retry Failed
                    </button>
                  )}
                  {uploadStats.completedCount > 0 && (
                    <button
                      type="button"
                      onClick={handleClearCompletedQueue}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold cursor-pointer transition"
                    >
                      Clear Done
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {uploadQueue.map((item) => (
                  <div
                    key={item.queueId}
                    className={`p-3 rounded-xl border space-y-2 ${
                      item.status === 'error'
                        ? 'bg-rose-950/30 border-rose-500/40'
                        : item.status === 'completed'
                        ? 'bg-emerald-950/20 border-emerald-500/30'
                        : item.status === 'paused'
                        ? 'bg-amber-950/30 border-amber-500/40'
                        : 'bg-slate-900/90 border-slate-800'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-black text-white">
                          {item.label} - {item.percent}% - {formatCompactBytes(item.bytesTransferred)} /{' '}
                          {formatCompactBytes(item.totalBytes)}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">
                          {item.file.name}
                          {item.errorMessage ? ` • ${item.errorMessage}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {item.status === 'uploading' && (
                          <>
                            <span className="text-[11px] font-mono font-bold text-emerald-300">
                              {formatUploadSpeed(item.speedBps)}
                            </span>
                            <button
                              type="button"
                              onClick={() => handlePauseSingleUpload(item.queueId)}
                              title="Pause Upload"
                              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition"
                            >
                              <Pause className="w-3 h-3" />
                              <span>Pause</span>
                            </button>
                          </>
                        )}

                        {item.status === 'paused' && (
                          <button
                            type="button"
                            onClick={() => handleResumeSingleUpload(item.queueId)}
                            className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black flex items-center gap-1 cursor-pointer transition"
                          >
                            <Play className="w-3 h-3" />
                            <span>Resume ({item.percent}%)</span>
                          </button>
                        )}

                        {item.status === 'queued' && (
                          <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] font-bold">
                            Queued
                          </span>
                        )}

                        {item.status === 'completed' && (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-black">
                            ✅ Uploaded
                          </span>
                        )}

                        {item.status === 'error' && (
                          <button
                            type="button"
                            onClick={() => handleRetrySingleUpload(item.queueId)}
                            className="px-3 py-1 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-[11px] font-black flex items-center gap-1 cursor-pointer transition active:scale-95"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Retry</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-200 rounded-full ${
                          item.status === 'error'
                            ? 'bg-rose-500'
                            : item.status === 'completed'
                            ? 'bg-emerald-400'
                            : item.status === 'paused'
                            ? 'bg-amber-400'
                            : 'bg-gradient-to-r from-amber-400 to-emerald-400'
                        }`}
                        style={{ width: `${item.percent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {videos.length === 0 ? (
            <div className="p-6 rounded-2xl bg-slate-950/60 border border-dashed border-slate-700 text-center text-xs text-slate-400">
              No videos uploaded yet. Upload up to {MAX_VIDEOS} videos.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-72 overflow-y-auto pr-1">
              {videos.map((v, idx) => (
                <div
                  key={v.id}
                  className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-white truncate">
                      #{idx + 1} &bull; {v.name}
                    </p>
                    <p className="text-[11px] text-emerald-400 font-mono mt-0.5">
                      {formatFileSize(v.sizeBytes)} &bull; {v.durationSeconds}s
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handlePreviewVideo(v)}
                      title="Preview Video"
                      className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 flex items-center justify-center cursor-pointer transition"
                    >
                      <Play className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteVideo(v)}
                      title="Delete Video"
                      className="w-8 h-8 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 flex items-center justify-center cursor-pointer transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 2. TODAY'S VIDEO MIX (AUTO MIX ONLY) & 3. DAILY VIDEO COUNT SELECTOR */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Today's Video Mix */}
          <section className="rounded-3xl bg-[#0e1628] border border-slate-800 p-5 sm:p-6 shadow-xl flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-300 flex items-center justify-center">
                  <Shuffle className="w-5 h-5" />
                </span>
                <h2 className="text-base sm:text-lg font-black text-white">
                  2. Today&apos;s Video Mix
                </h2>
              </div>

              <p className="text-sm font-extrabold text-emerald-300">
                {perUserSelectionCount} Videos Selected Per User &bull; Auto Mixing
              </p>
              <p className="text-xs font-semibold text-amber-300">
                আগামীকাল ভিন্ন ভিডিও মিশ্রিত হবে
              </p>
              <p className="text-[11px] text-slate-400">
                Per-User Random Mix: Each member ID automatically receives a different random set of {perUserSelectionCount} videos from the {videos.length}-video pool, seeded per user &amp; date (<code className="text-amber-300">userMix/&#123;userId&#125;_&#123;date&#125;</code>).
              </p>
            </div>
          </section>

          {/* Daily Video Count Selector (1 to 15 in 2 rows) */}
          <section className="rounded-3xl bg-[#0e1628] border border-slate-800 p-5 sm:p-6 shadow-xl flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-9 h-9 rounded-xl bg-purple-500/15 border border-purple-400/30 text-purple-300 flex items-center justify-center">
                    <Sparkles className="w-5 h-5" />
                  </span>
                  <h2 className="text-base sm:text-lg font-black text-white">
                    3. দৈনিক ভিডিও সংখ্যা নির্বাচন করুন
                  </h2>
                </div>
                <span className="text-[11px] font-bold text-slate-400">
                  1 – 15
                </span>
              </div>

              <div className="space-y-2 pt-1">
                {/* Row 1: 1 to 8 */}
                <div className="grid grid-cols-8 gap-1.5 sm:gap-2">
                  {DAILY_COUNT_ROW_1.map((opt) => {
                    const selected = dailyVideoCount === opt;
                    const overLimit = opt > videos.length;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleSelectDailyCount(opt)}
                        className={`py-2.5 sm:py-3 rounded-xl font-black text-sm sm:text-base transition cursor-pointer ${
                          selected
                            ? overLimit
                              ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/25 ring-2 ring-rose-300'
                              : 'bg-amber-400 text-slate-950 shadow-lg shadow-amber-500/25 ring-2 ring-amber-300'
                            : 'bg-slate-950 text-slate-300 border border-slate-800 hover:border-amber-400/50 hover:text-white'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {/* Row 2: 9 to 15 */}
                <div className="grid grid-cols-8 gap-1.5 sm:gap-2">
                  {DAILY_COUNT_ROW_2.map((opt) => {
                    const selected = dailyVideoCount === opt;
                    const overLimit = opt > videos.length;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleSelectDailyCount(opt)}
                        className={`py-2.5 sm:py-3 rounded-xl font-black text-sm sm:text-base transition cursor-pointer ${
                          selected
                            ? overLimit
                              ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/25 ring-2 ring-rose-300'
                              : 'bg-amber-400 text-slate-950 shadow-lg shadow-amber-500/25 ring-2 ring-amber-300'
                            : 'bg-slate-950 text-slate-300 border border-slate-800 hover:border-amber-400/50 hover:text-white'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div
                className={`p-3.5 rounded-2xl border font-black text-sm text-center ${
                  isDailyCountInvalid
                    ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                    : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                }`}
              >
                নির্বাচিত: {dailyVideoCount} ভিডিও
              </div>

              {isDailyCountInvalid && (
                <div className="p-3.5 rounded-2xl bg-rose-600/20 border border-rose-500/60 text-rose-200 text-xs sm:text-sm font-black text-center">
                  তুমি {dailyVideoCount} টা সিলেক্ট করেছো কিন্তু আপলোড আছে {videos.length} টা। আগে আরো ভিডিও আপলোড করো।
                </div>
              )}
            </div>
          </section>
        </div>

        {/* 4. PER VIDEO POINTS (EDITABLE) & 5. POINTS TO COIN SYSTEM */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Per Video Points */}
          <section className="rounded-3xl bg-[#0e1628] border border-slate-800 p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base sm:text-lg font-black text-white">
                4. Per Video Points (Editable)
              </h2>
              <span className="px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-300 font-black text-xs">
                Total: {totalPoints} Points
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {activePointSlots.map((pts, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-3"
                >
                  <label
                    htmlFor={`ww_pts_${idx}`}
                    className="text-xs font-bold text-slate-200 whitespace-nowrap"
                  >
                    Video {idx + 1} =
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id={`ww_pts_${idx}`}
                      type="number"
                      min="0"
                      value={pts}
                      onChange={(e) => handlePointChange(idx, e.target.value)}
                      className="w-20 px-2.5 py-1.5 rounded-lg bg-[#0b1220] border border-slate-700 focus:border-amber-400 focus:outline-none text-white font-black text-xs text-center tabular-nums"
                    />
                    <span className="text-[11px] text-amber-300 font-bold">
                      Points
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              <span className="text-xs font-bold text-slate-300">
                Total: <strong className="text-amber-300">{totalPoints} Points</strong>
              </span>
              <button
                type="button"
                disabled={isSaving}
                onClick={handleSavePoints}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs cursor-pointer transition active:scale-95 disabled:opacity-50"
              >
                Save Points
              </button>
            </div>
          </section>

          {/* 5. POINTS TO COIN SYSTEM */}
          <section className="rounded-3xl bg-[#0e1628] border border-slate-800 p-5 sm:p-6 shadow-xl flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/30 text-amber-400 flex items-center justify-center">
                  <Coins className="w-5 h-5" />
                </span>
                <h2 className="text-base sm:text-lg font-black text-white">
                  5. Points To Coin System
                </h2>
              </div>

              <div className="space-y-2">
                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs sm:text-sm font-extrabold text-amber-300">
                  10000 Points = 1000 Main Coin = 100 Taka
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs sm:text-sm font-extrabold text-emerald-300">
                  5000 Points = 500 Main Coin = 50 Taka
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={isSaving || isDailyCountInvalid}
              onClick={handleSaveChanges}
              className={`w-full py-3.5 px-4 rounded-xl font-black text-sm transition ${
                isDailyCountInvalid
                  ? 'bg-rose-950/60 border border-rose-500/40 text-rose-300 opacity-60 cursor-not-allowed'
                  : 'bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 shadow-lg shadow-amber-500/20 active:scale-[0.99] disabled:opacity-50 cursor-pointer'
              }`}
            >
              রিডিম → 5000 Points = 50 টাকা
            </button>
          </section>
        </div>

        {/* 6. DAILY POINTS REPORT - TOTAL POINTS COLLECTED */}
        <section className="rounded-3xl bg-[#0e1628] border border-slate-800 p-5 sm:p-6 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 flex items-center justify-center">
                <BarChart3 className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-base sm:text-lg font-black text-white">
                  6. Daily Points Report &bull; Total Points Collected
                </h2>
                <p className="text-xs text-slate-400">
                  Synced with Firestore collection <code className="text-amber-300">dailyPoints</code>
                </p>
              </div>
            </div>

            <div className="px-4 py-2 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs sm:text-sm font-extrabold">
              {todayPointsSummary.uniqueUsers} users today collected total{' '}
              {todayPointsSummary.videoWatchPts.toLocaleString()} Points
            </div>
          </div>

          {/* Period Filter Buttons */}
          <div className="flex flex-wrap gap-2">
            {POINTS_FILTERS.map((f) => {
              const active = pointsFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setPointsFilter(f.id);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                    active
                      ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-500/20'
                      : 'bg-slate-950 text-slate-300 border border-slate-800 hover:border-amber-400/40 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800">
              <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">
                Selected Period Total Points
              </p>
              <p className="text-2xl font-black text-amber-300 mt-1 tabular-nums">
                {filteredPointsSummary.totalPts.toLocaleString()} Points
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Video Watch: {filteredPointsSummary.videoWatchPts.toLocaleString()} Points
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] text-amber-300 font-black uppercase tracking-wider">
                  Admin Bonus
                </p>
                <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-200 text-[10px] font-black">
                  Admin Bonus
                </span>
              </div>
              <p className="text-2xl font-black text-amber-300 mt-1 tabular-nums">
                +{filteredPointsSummary.adminBonusPts.toLocaleString()} Points
              </p>
              <p className="text-[11px] text-amber-200/80 mt-0.5">
                {filteredPointsSummary.adminBonusCount.toLocaleString()} bonus entries
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800">
              <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">
                Collectors in Period
              </p>
              <p className="text-2xl font-black text-emerald-300 mt-1 tabular-nums">
                {filteredPointsSummary.uniqueUsers.toLocaleString()} Users
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800">
              <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">
                Collection Events
              </p>
              <p className="text-2xl font-black text-sky-300 mt-1 tabular-nums">
                {filteredPointsSummary.entriesCount.toLocaleString()} Claims
              </p>
            </div>
          </div>
        </section>

        {/* 7. ADMIN GIVE POINTS BY STUDENT ID */}
        <section className="rounded-3xl bg-[#0e1628] border border-amber-500/30 p-5 sm:p-6 shadow-xl space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-300 flex items-center justify-center">
                <Gift className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-base sm:text-lg font-black text-white">
                  7. Admin Give Points By Student ID
                </h2>
                <p className="text-xs text-slate-400">
                  10000 Points = 1000 Main Coin = 100 Taka &bull; Live sync to Student Video Page &amp; Wallet
                </p>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-black">
              <ShieldCheck className="w-4 h-4" />
              <span>{isAdmin ? `Admin Only (${adminName})` : 'Admin Access Required'}</span>
            </div>
          </div>

          {!isAdmin ? (
            <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs sm:text-sm font-bold text-center">
              Only Admin ID can access Give Points.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {/* 1. Student ID Input + Search */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="ww_bonus_stu_id"
                    className="block text-xs font-bold text-slate-300"
                  >
                    1. Student ID Input
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="ww_bonus_stu_id"
                      type="text"
                      value={bonusStudentIdInput}
                      onChange={(e) => {
                        setBonusStudentIdInput(e.target.value);
                        if (studentSearchStatus !== 'idle') {
                          setStudentSearchStatus('idle');
                          setSearchedStudent(null);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSearchStudentForBonus();
                        }
                      }}
                      placeholder="Example: FC-1234 or STU-00003"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-amber-400 focus:outline-none text-white text-xs sm:text-sm font-bold"
                    />
                    <button
                      type="button"
                      onClick={handleSearchStudentForBonus}
                      disabled={studentSearchStatus === 'searching'}
                      className="px-3.5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shrink-0 cursor-pointer transition active:scale-95 disabled:opacity-50"
                    >
                      <Search className="w-3.5 h-3.5" />
                      <span>{studentSearchStatus === 'searching' ? 'Searching...' : 'Search'}</span>
                    </button>
                  </div>
                </div>

                {/* 2. Points Amount Input */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="ww_bonus_points"
                    className="block text-xs font-bold text-slate-300"
                  >
                    2. Points Amount Input
                  </label>
                  <input
                    id="ww_bonus_points"
                    type="number"
                    min="1"
                    value={bonusPointsInput}
                    onChange={(e) => setBonusPointsInput(e.target.value)}
                    placeholder="Example: 50 or 100"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-amber-400 focus:outline-none text-white text-xs sm:text-sm font-black tabular-nums"
                  />
                  {parsedBonusPoints > 0 && (
                    <p className="text-[11px] font-bold text-amber-300">
                      +{parsedBonusPoints.toLocaleString()} Points = +{previewMainCoins.toLocaleString()} Main Coin (৳{previewTaka.toLocaleString()})
                    </p>
                  )}
                </div>

                {/* 3. Reason / Note Input */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="ww_bonus_reason"
                    className="block text-xs font-bold text-slate-300"
                  >
                    3. Reason / Note Input
                  </label>
                  <input
                    id="ww_bonus_reason"
                    type="text"
                    value={bonusReasonInput}
                    onChange={(e) => setBonusReasonInput(e.target.value)}
                    placeholder="Example: Valo kaj, Bonus"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-amber-400 focus:outline-none text-white text-xs sm:text-sm font-semibold"
                  />
                </div>
              </div>

              {/* Search Result Preview */}
              {studentSearchStatus === 'not_found' && (
                <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-sm font-black text-center">
                  Student Paoa Jai Ni
                </div>
              )}

              {studentSearchStatus === 'found' && searchedStudent && (
                <div className="p-4 rounded-2xl bg-slate-950/90 border border-emerald-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    {searchedStudent.photoUrl ? (
                      <img
                        src={searchedStudent.photoUrl}
                        alt={searchedStudent.name}
                        className="w-12 h-12 rounded-2xl object-cover border border-emerald-400/40 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-slate-950 font-black text-base flex items-center justify-center shrink-0">
                        {searchedStudent.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm sm:text-base font-black text-white truncate">
                          {searchedStudent.name}
                        </p>
                        <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-mono font-bold">
                          {searchedStudent.studentId}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 mt-1 text-xs">
                        <span className="text-amber-300 font-extrabold">
                          Current Video Points: {searchedStudent.totalWatchPoints.toLocaleString()} Points
                        </span>
                        <span className="text-emerald-300 font-extrabold">
                          Main Wallet Coin: {searchedStudent.mainCoins.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isGivingBonus || parsedBonusPoints <= 0}
                    onClick={handleGiveBonusPoints}
                    className="px-5 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 cursor-pointer transition active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>{isGivingBonus ? 'Sending...' : 'Give Points'}</span>
                  </button>
                </div>
              )}

              {/* Bonus History List */}
              <div className="pt-2 border-t border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs sm:text-sm font-black text-slate-200 flex items-center gap-1.5">
                    <History className="w-4 h-4 text-amber-400" />
                    <span>Admin Give Points History ({bonusHistory.length})</span>
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    Ke &bull; Kake &bull; Koto Point &bull; Kokhon &bull; Keno
                  </span>
                </div>

                {bonusHistory.length === 0 ? (
                  <div className="p-4 rounded-2xl bg-slate-950/60 border border-dashed border-slate-800 text-center text-xs text-slate-400">
                    No Admin Bonus points given yet.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {bonusHistory.map((item) => {
                      const whenText = item.createdAt
                        ? new Date(item.createdAt).toLocaleString()
                        : 'Just now';
                      return (
                        <div
                          key={item.id}
                          className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                        >
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="px-2 py-0.5 rounded-md bg-amber-400/15 border border-amber-400/30 text-amber-300 font-black text-[10px]">
                                Admin Bonus
                              </span>
                              <span className="text-slate-300 font-bold">
                                Ke: <strong className="text-white">{item.givenBy}</strong>
                              </span>
                              <span className="text-slate-500">&rarr;</span>
                              <span className="text-emerald-300 font-bold">
                                Kake: <strong className="text-white">{item.studentName}</strong> ({item.studentId})
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400">
                              Keno: <span className="text-slate-200">{item.reason}</span> &bull; Kokhon: <span className="text-slate-300">{whenText}</span>
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="px-2.5 py-1 rounded-lg bg-amber-400/15 border border-amber-400/30 text-amber-300 font-black tabular-nums">
                              +{item.pointsAdded.toLocaleString()} Points
                            </span>
                            {item.mainCoinsAdded > 0 && (
                              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-black tabular-nums">
                                +{item.mainCoinsAdded.toLocaleString()} Main Coin
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </section>

        {/* 8. TOTAL VIDEO VIEWS - HOW MANY PEOPLE WATCHED */}
        <section className="rounded-3xl bg-[#0e1628] border border-slate-800 p-5 sm:p-6 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-300 flex items-center justify-center">
                <Eye className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-base sm:text-lg font-black text-white">
                  8. Total Video Views &bull; How Many People Watched
                </h2>
                <p className="text-xs text-slate-400">
                  Synced with Firestore collection <code className="text-amber-300">videoViews</code>
                </p>
              </div>
            </div>

            <div className="px-4 py-2 rounded-2xl bg-sky-500/15 border border-sky-400/30 text-sky-300 text-xs sm:text-sm font-extrabold">
              Today {videoViewsStats.todayUsers} users watched, Total views {videoViewsStats.todayViews}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800">
              <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">
                IDs Watched Today
              </p>
              <p className="text-2xl font-black text-emerald-300 mt-1 tabular-nums">
                {videoViewsStats.todayUsers.toLocaleString()} IDs
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800">
              <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">
                Total Views Today
              </p>
              <p className="text-2xl font-black text-amber-300 mt-1 tabular-nums">
                {videoViewsStats.todayViews.toLocaleString()} Views
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800">
              <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">
                This Week
              </p>
              <p className="text-2xl font-black text-sky-300 mt-1 tabular-nums">
                {videoViewsStats.weekViews.toLocaleString()} Views
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {videoViewsStats.weekUsers.toLocaleString()} unique IDs
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800">
              <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">
                This Month
              </p>
              <p className="text-2xl font-black text-purple-300 mt-1 tabular-nums">
                {videoViewsStats.monthViews.toLocaleString()} Views
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {videoViewsStats.monthUsers.toLocaleString()} unique IDs
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Video Preview Modal */}
      {previewVideoUrl && (
        <div className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-slate-900 border border-slate-700 rounded-3xl overflow-hidden shadow-2xl">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
              <p className="text-xs font-bold text-white truncate">{previewTitle}</p>
              <button
                type="button"
                onClick={() => {
                  if (previewVideoUrl.startsWith('blob:')) {
                    URL.revokeObjectURL(previewVideoUrl);
                  }
                  setPreviewVideoUrl(null);
                }}
                className="w-8 h-8 rounded-full bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <video
              src={previewVideoUrl}
              controls
              autoPlay
              playsInline
              className="w-full aspect-video bg-black"
            />
          </div>
        </div>
      )}

      {/* Full-Page Manage Videos */}
      {isManageVideosOpen && (
        <ManageVideosPage
          videos={videos}
          maxVideos={MAX_VIDEOS}
          onDeleteVideos={handleDeleteBatchVideos}
          onBack={() => setIsManageVideosOpen(false)}
        />
      )}

      {/* Video Compressor Modal Before Upload */}
      {isCompressorModalOpen && (
        <div className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-slate-900 border border-amber-500/30 rounded-3xl overflow-hidden shadow-2xl space-y-4 p-5 sm:p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-amber-400/20 text-amber-400 flex items-center justify-center font-black">
                  🗜️
                </span>
                <div>
                  <h3 className="text-base font-black text-white">Video Compressor (720p • Max 2MB)</h3>
                  <p className="text-[11px] text-slate-400">Optimizing videos for mobile & storage efficiency</p>
                </div>
              </div>
              {!isCompressingActive && (
                <button
                  type="button"
                  onClick={() => setIsCompressorModalOpen(false)}
                  className="w-8 h-8 rounded-full bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {compressingList.map((item, idx) => (
                <div key={item.id} className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-white truncate">#{idx + 1} &bull; {item.file.name}</span>
                    <span className="text-amber-400 font-mono">
                      Original: {(item.originalSize / (1024 * 1024)).toFixed(1)} MB
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-bold text-slate-300">
                      <span>{item.message}</span>
                      <span>{item.progress}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-amber-400 transition-all duration-300"
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-800">
              {isCompressingActive ? (
                <div className="flex items-center gap-2 text-xs font-bold text-amber-300 animate-pulse">
                  <span>⏳ Compressing videos... Please wait</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleConfirmCompressedUpload}
                  className="px-6 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm flex items-center gap-2 shadow-lg shadow-emerald-500/20 cursor-pointer transition active:scale-95"
                >
                  <span>🚀 Upload Compressed Videos to Firebase</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toastMsg && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[80] bg-emerald-500 text-slate-950 font-black text-xs sm:text-sm px-5 py-3 rounded-2xl shadow-2xl border border-emerald-300">
          {toastMsg}
        </div>
      )}
    </div>
  );
};
