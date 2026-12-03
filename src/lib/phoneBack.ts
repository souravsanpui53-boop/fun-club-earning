import { useEffect, useRef } from 'react';

export const BACK_PRIORITY = {
  SUB_TAB: 10,
  SCREEN: 20,
  SUB_SCREEN: 30,
  DRAWER: 40,
  DETAIL: 50,
  CHECKOUT: 60,
  MODAL: 70,
  MEDIA: 80,
} as const;

interface BackLayerEntry {
  id: string;
  priority: number;
  seq: number;
  getOnBack: () => () => void;
}

interface PhoneBackInitOptions {
  onShowExitHint?: () => void;
  onClearExitHint?: () => void;
}

let layerSeqCounter = 0;
const activeLayers = new Map<string, BackLayerEntry>();

let currentHistoryDepth = 0;
let pendingSyncTargetDepth: number | null = null;
let syncResetTimer: ReturnType<typeof setTimeout> | null = null;
let reconcileScheduled = false;
let isExitingApp = false;
let lastRootBackPress = 0;
let exitHintTimer: ReturnType<typeof setTimeout> | null = null;
let initialized = false;
let hasUserActivatedGuard = false;

let exitHintCallbacks: PhoneBackInitOptions = {};

function readDepthFromState(state: any): number {
  if (!state || typeof state !== 'object') return -1;
  if (state.funClubNav === 'root_exit_guard') return -1;
  if (state.funClubNav === 'app_root' || state.funClubNav === 'home') return 0;
  if (typeof state.depth === 'number' && Number.isFinite(state.depth)) return state.depth;
  return -1;
}

function ensureRootGuard(fromUserGesture = false): void {
  if (typeof window === 'undefined') return;
  try {
    const st = window.history.state;
    if (fromUserGesture && !hasUserActivatedGuard && activeLayers.size === 0 && currentHistoryDepth <= 0) {
      hasUserActivatedGuard = true;
      window.history.replaceState({ funClubNav: 'root_exit_guard', depth: -1 }, '');
      window.history.pushState({ funClubNav: 'app_root', depth: 0 }, '');
      currentHistoryDepth = 0;
      return;
    }
    if (!st || !st.funClubNav) {
      if (fromUserGesture) {
        hasUserActivatedGuard = true;
        window.history.replaceState({ funClubNav: 'root_exit_guard', depth: -1 }, '');
        window.history.pushState({ funClubNav: 'app_root', depth: 0 }, '');
      } else {
        window.history.replaceState({ funClubNav: 'app_root', depth: 0 }, '');
      }
      currentHistoryDepth = 0;
      return;
    }
    if (st.funClubNav === 'root_exit_guard') {
      if (fromUserGesture) {
        hasUserActivatedGuard = true;
      }
      window.history.pushState({ funClubNav: 'app_root', depth: 0 }, '');
      currentHistoryDepth = 0;
      return;
    }
    currentHistoryDepth = readDepthFromState(st);
  } catch {
    // Ignore restricted history errors in sandboxed iframes
  }
}

export function clearPhoneBackExitHint(): void {
  lastRootBackPress = 0;
  if (exitHintTimer) {
    clearTimeout(exitHintTimer);
    exitHintTimer = null;
  }
  exitHintCallbacks.onClearExitHint?.();
}

function triggerRootExitHint(): void {
  lastRootBackPress = Date.now();
  exitHintCallbacks.onShowExitHint?.();
  if (exitHintTimer) {
    clearTimeout(exitHintTimer);
  }
  exitHintTimer = setTimeout(() => {
    lastRootBackPress = 0;
    exitHintTimer = null;
    exitHintCallbacks.onClearExitHint?.();
  }, 2500);
}

function reconcileHistory(): void {
  reconcileScheduled = false;
  if (typeof window === 'undefined' || !initialized || isExitingApp) return;

  const desiredDepth = activeLayers.size;

  if (desiredDepth > 0 && lastRootBackPress > 0) {
    clearPhoneBackExitHint();
  }

  try {
    if (desiredDepth > currentHistoryDepth) {
      pendingSyncTargetDepth = null;
      if (syncResetTimer) {
        clearTimeout(syncResetTimer);
        syncResetTimer = null;
      }
      if (!hasUserActivatedGuard && currentHistoryDepth === 0) {
        hasUserActivatedGuard = true;
        window.history.replaceState({ funClubNav: 'root_exit_guard', depth: -1 }, '');
        window.history.pushState({ funClubNav: 'app_root', depth: 0 }, '');
      } else if (currentHistoryDepth < 0) {
        window.history.pushState({ funClubNav: 'app_root', depth: 0 }, '');
        currentHistoryDepth = 0;
      }
      for (let d = currentHistoryDepth + 1; d <= desiredDepth; d++) {
        window.history.pushState({ funClubNav: 'layer', depth: d }, '');
      }
      currentHistoryDepth = desiredDepth;
    } else if (desiredDepth < currentHistoryDepth) {
      const delta = desiredDepth - currentHistoryDepth;
      pendingSyncTargetDepth = desiredDepth;
      currentHistoryDepth = desiredDepth;
      if (syncResetTimer) clearTimeout(syncResetTimer);
      syncResetTimer = setTimeout(() => {
        pendingSyncTargetDepth = null;
        syncResetTimer = null;
      }, 450);
      window.history.go(delta);
    }
  } catch {
    // Ignore history API errors
  }
}

function scheduleReconcile(): void {
  if (reconcileScheduled || typeof window === 'undefined') return;
  reconcileScheduled = true;
  queueMicrotask(reconcileHistory);
}

function getTopLayer(): BackLayerEntry | null {
  let top: BackLayerEntry | null = null;
  for (const entry of activeLayers.values()) {
    if (!top) {
      top = entry;
      continue;
    }
    if (
      entry.priority > top.priority ||
      (entry.priority === top.priority && entry.seq > top.seq)
    ) {
      top = entry;
    }
  }
  return top;
}

export function initPhoneBackSystem(options: PhoneBackInitOptions): () => void {
  exitHintCallbacks = options;
  if (typeof window === 'undefined') return () => {};

  initialized = true;
  try {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  } catch {}

  ensureRootGuard(false);
  if (activeLayers.size > currentHistoryDepth) {
    scheduleReconcile();
  }

  const handlePopState = (event: PopStateEvent) => {
    if (isExitingApp) return;

    const eventDepth = readDepthFromState(event.state);

    if (pendingSyncTargetDepth !== null && eventDepth <= pendingSyncTargetDepth) {
      pendingSyncTargetDepth = null;
      if (syncResetTimer) {
        clearTimeout(syncResetTimer);
        syncResetTimer = null;
      }
      if (eventDepth >= -1) {
        currentHistoryDepth = eventDepth;
      }
      if (activeLayers.size !== currentHistoryDepth) {
        scheduleReconcile();
      }
      return;
    }
    pendingSyncTargetDepth = null;

    currentHistoryDepth = eventDepth;

    const topLayer = getTopLayer();
    if (topLayer) {
      clearPhoneBackExitHint();
      try {
        topLayer.getOnBack()();
      } catch {
        // Ensure a single broken layer handler doesn't stall navigation
      }
      setTimeout(() => {
        if (!isExitingApp && activeLayers.size > currentHistoryDepth) {
          scheduleReconcile();
        }
      }, 60);
      return;
    }

    // At Root Home / Overview of the active ID: 2-Step Back Exit
    const now = Date.now();
    if (lastRootBackPress > 0 && now - lastRootBackPress <= 2500) {
      clearPhoneBackExitHint();
      isExitingApp = true;
      try {
        if (currentHistoryDepth >= 0) {
          window.history.go(-(currentHistoryDepth + 1));
        } else {
          window.history.back();
        }
      } catch {}
      setTimeout(() => {
        isExitingApp = false;
      }, 700);
      return;
    }

    triggerRootExitHint();
    try {
      if (currentHistoryDepth < 0) {
        window.history.pushState({ funClubNav: 'app_root', depth: 0 }, '');
        currentHistoryDepth = 0;
      }
    } catch {}
  };

  const handleUserActivation = () => {
    if (isExitingApp) return;
    if (!hasUserActivatedGuard || (currentHistoryDepth < 0 && activeLayers.size === 0)) {
      ensureRootGuard(true);
    }
  };

  window.addEventListener('popstate', handlePopState);
  window.addEventListener('pointerdown', handleUserActivation, { passive: true });
  window.addEventListener('keydown', handleUserActivation, { passive: true });

  return () => {
    initialized = false;
    window.removeEventListener('popstate', handlePopState);
    window.removeEventListener('pointerdown', handleUserActivation);
    window.removeEventListener('keydown', handleUserActivation);
    if (exitHintTimer) {
      clearTimeout(exitHintTimer);
      exitHintTimer = null;
    }
    if (syncResetTimer) {
      clearTimeout(syncResetTimer);
      syncResetTimer = null;
    }
  };
}

/**
 * Registers an active UI layer (screen, sub-tab, drawer, detail view, or modal)
 * into the universal Phone Back stack. When active is true, pressing the hardware/browser
 * Back button invokes the highest-priority open layer's onBack callback instead of
 * exiting the app.
 */
export function usePhoneBackLayer(
  id: string,
  active: boolean,
  onBack: () => void,
  priority: number = BACK_PRIORITY.MODAL
): void {
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  useEffect(() => {
    if (!active) {
      if (activeLayers.delete(id)) {
        scheduleReconcile();
      }
      return;
    }

    activeLayers.set(id, {
      id,
      priority,
      seq: ++layerSeqCounter,
      getOnBack: () => onBackRef.current,
    });
    scheduleReconcile();

    return () => {
      if (activeLayers.delete(id)) {
        scheduleReconcile();
      }
    };
  }, [id, active, priority]);
}
