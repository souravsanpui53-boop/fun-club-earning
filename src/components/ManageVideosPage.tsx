import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Film,
  Trash2,
} from 'lucide-react';
import { WatchAndWinVideoItem } from '../data/courses';
import { resolveWatchAndWinVideoUrl } from '../lib/firebase';
import { playSound } from '../lib/sound';

interface ManageVideosPageProps {
  videos: WatchAndWinVideoItem[];
  maxVideos: number;
  onDeleteVideos: (videosToDelete: WatchAndWinVideoItem[]) => Promise<void>;
  onBack: () => void;
}

function formatDurationMMSS(totalSeconds: number): string {
  const sec = Math.max(1, Math.round(totalSeconds || 0));
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function formatSizeKB(bytes: number): string {
  const kb = Math.max(1, Math.round((bytes || 0) / 1024));
  return `${kb.toLocaleString()} KB`;
}

const VideoThumbnail: React.FC<{ video: WatchAndWinVideoItem }> = ({ video }) => {
  const [thumbUrl, setThumbUrl] = useState<string>(() =>
    video.url && (video.url.startsWith('https://') || video.url.startsWith('http://'))
      ? video.url
      : ''
  );

  useEffect(() => {
    let active = true;
    let createdBlob = '';
    if (video.url && (video.url.startsWith('https://') || video.url.startsWith('http://'))) {
      setThumbUrl(video.url);
      return;
    }
    resolveWatchAndWinVideoUrl(video)
      .then((url) => {
        if (!active) {
          if (url.startsWith('blob:')) URL.revokeObjectURL(url);
          return;
        }
        if (url.startsWith('blob:')) createdBlob = url;
        setThumbUrl(url);
      })
      .catch(() => {});

    return () => {
      active = false;
      if (createdBlob) URL.revokeObjectURL(createdBlob);
    };
  }, [video]);

  return (
    <div className="w-20 h-14 sm:w-24 sm:h-16 rounded-xl bg-slate-950 border border-slate-800 overflow-hidden relative shrink-0 flex items-center justify-center">
      {thumbUrl ? (
        <video
          src={thumbUrl}
          muted
          playsInline
          preload="metadata"
          className="w-full h-full object-cover pointer-events-none"
        />
      ) : (
        <Film className="w-6 h-6 text-slate-600" />
      )}
    </div>
  );
};

export const ManageVideosPage: React.FC<ManageVideosPageProps> = ({
  videos,
  maxVideos,
  onDeleteVideos,
  onBack,
}) => {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Clean out any IDs no longer in videos list
  useEffect(() => {
    const valid = new Set(videos.map((v) => v.id));
    setSelectedIds((prev) => {
      const next = new Set<string>();
      prev.forEach((id) => {
        if (valid.has(id)) next.add(id);
      });
      return next;
    });
  }, [videos]);

  const toggleSelect = (id: string) => {
    playSound('click');
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const selectedCount = selectedIds.size;
  const freeSlots = Math.max(0, maxVideos - videos.length);

  const handleConfirmDelete = async () => {
    if (selectedCount === 0 || isDeleting) return;
    setIsDeleting(true);
    try {
      const targets = videos.filter((v) => selectedIds.has(v.id));
      await onDeleteVideos(targets);
      setSelectedIds(new Set());
      setShowConfirmModal(false);
      playSound('win');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-[#070b14] text-slate-100 flex flex-col font-sans">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-[#0b1220]/95 backdrop-blur-md border-b border-slate-800 px-4 sm:px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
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
                Manage Videos
              </h1>
              <p className="text-[11px] sm:text-xs text-slate-400">
                {videos.length}/{maxVideos} Uploaded &bull; {freeSlots} Free Slots Available
              </p>
            </div>
          </div>

          {videos.length > 0 && (
            <button
              type="button"
              onClick={() => {
                playSound('click');
                if (selectedCount === videos.length) {
                  setSelectedIds(new Set());
                } else {
                  setSelectedIds(new Set(videos.map((v) => v.id)));
                }
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 transition cursor-pointer"
            >
              {selectedCount === videos.length ? 'Clear All' : 'Select All'}
            </button>
          )}
        </div>
      </header>

      {/* Scrollable Video List */}
      <main className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 pb-28">
        <div className="max-w-4xl mx-auto space-y-2.5">
          {videos.length === 0 ? (
            <div className="p-10 rounded-3xl bg-[#0e1628] border border-dashed border-slate-700 text-center">
              <Film className="w-10 h-10 text-slate-600 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-300">No videos uploaded yet.</p>
              <p className="text-xs text-slate-500 mt-1">
                Go back and upload up to {maxVideos} videos.
              </p>
            </div>
          ) : (
            videos.map((video, idx) => {
              const isChecked = selectedIds.has(video.id);
              return (
                <div
                  key={video.id}
                  onClick={() => toggleSelect(video.id)}
                  className={`p-3 rounded-2xl border transition flex items-center justify-between gap-3 cursor-pointer ${
                    isChecked
                      ? 'bg-rose-500/10 border-rose-500/50'
                      : 'bg-[#0e1628] border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {/* Left Side: Thumbnail + Video Name + Duration + Size (KB) */}
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <VideoThumbnail video={video} />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs sm:text-sm font-extrabold text-white truncate">
                        #{idx + 1} &bull; {video.name}
                      </p>
                      <div className="flex items-center gap-2.5 mt-1 text-[11px] font-mono text-slate-400">
                        <span className="text-amber-300 font-bold">
                          Duration: {formatDurationMMSS(video.durationSeconds)}
                        </span>
                        <span>&bull;</span>
                        <span className="text-emerald-300 font-bold">
                          Size: {formatSizeKB(video.sizeBytes)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right Side: Small Checkbox Box */}
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={isChecked}
                    aria-label={`Select ${video.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSelect(video.id);
                    }}
                    className={`w-6 h-6 rounded-md border-2 flex items-center justify-center transition shrink-0 cursor-pointer ${
                      isChecked
                        ? 'bg-rose-500 border-rose-400 text-white'
                        : 'bg-slate-950 border-slate-600 hover:border-slate-400 text-transparent'
                    }`}
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </main>

      {/* Bottom Sticky Action Bar */}
      <footer className="sticky bottom-0 z-30 bg-[#0b1220]/95 backdrop-blur-md border-t border-slate-800 px-4 sm:px-6 py-3.5">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <div className="text-xs sm:text-sm font-extrabold text-slate-200">
            Selected: <span className="text-amber-300">{selectedCount} videos</span>
          </div>

          <button
            type="button"
            disabled={selectedCount === 0 || isDeleting}
            onClick={() => {
              playSound('click');
              setShowConfirmModal(true);
            }}
            className={`px-4 sm:px-5 py-2.5 rounded-xl font-black text-xs sm:text-sm flex items-center gap-2 transition ${
              selectedCount > 0 && !isDeleting
                ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-500/20 active:scale-95 cursor-pointer'
                : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
            }`}
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete Selected</span>
          </button>
        </div>
      </footer>

      {/* Confirm Delete Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#0e1628] border border-rose-500/40 rounded-3xl p-6 text-center shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center mx-auto mb-3">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-base font-black text-white">
              Are you sure? {selectedCount} videos will be deleted
            </h2>
            <p className="text-xs text-slate-400 mt-1.5">
              They will be permanently removed from Firestore &amp; Storage, freeing up {selectedCount} upload slots.
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs transition cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
