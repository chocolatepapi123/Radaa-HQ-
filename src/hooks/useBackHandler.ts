import { useEffect, useRef } from 'react';

interface OverlayEntry {
  id: string;
  pushed: boolean;
  onClose: () => void;
}

type RoutePopListener = (state: unknown) => void;

let layerSeq = 0;
const overlayStack: OverlayEntry[] = [];
const closedByPopIds = new Set<string>();
const consumedByNavIds = new Set<string>();
const routePopListeners = new Set<RoutePopListener>();

let ignoreNextPopCount = 0;
let pendingUiBackSteps = 0;
let flushScheduled = false;
let globalListenerAttached = false;

function handleGlobalPopState(event: PopStateEvent) {
  if (ignoreNextPopCount > 0) {
    ignoreNextPopCount -= 1;
    return;
  }

  if (overlayStack.length > 0) {
    const top = overlayStack.pop();
    if (top) {
      closedByPopIds.add(top.id);
      top.onClose();
    }
    return;
  }

  routePopListeners.forEach((listener) => listener(event.state));
}

function ensureGlobalListener() {
  if (typeof window === 'undefined' || globalListenerAttached) return;
  window.addEventListener('popstate', handleGlobalPopState);
  globalListenerAttached = true;
}

function scheduleUiHistoryFlush() {
  if (flushScheduled || typeof window === 'undefined') return;
  flushScheduled = true;
  Promise.resolve().then(() => {
    flushScheduled = false;
    if (pendingUiBackSteps <= 0) return;
    const steps = pendingUiBackSteps;
    pendingUiBackSteps = 0;
    ignoreNextPopCount += 1;
    try {
      window.history.go(-steps);
    } catch {
      ignoreNextPopCount = Math.max(0, ignoreNextPopCount - 1);
    }
  });
}

export function subscribeRoutePopState(listener: RoutePopListener): () => void {
  ensureGlobalListener();
  routePopListeners.add(listener);
  return () => {
    routePopListeners.delete(listener);
  };
}

/**
 * When navigating to a new section while an overlay/drawer/sheet is open or closing,
 * absorb the overlay's history entry so `navigate()` can `replaceState` cleanly instead
 * of having `history.go(-1)` immediately pop the newly navigated route back.
 */
export function consumeOverlayForNavigation(): boolean {
  if (pendingUiBackSteps > 0) {
    pendingUiBackSteps -= 1;
    return true;
  }

  for (let i = overlayStack.length - 1; i >= 0; i -= 1) {
    const entry = overlayStack[i];
    if (entry?.pushed) {
      overlayStack.splice(i, 1);
      consumedByNavIds.add(entry.id);
      return true;
    }
  }

  return false;
}

/**
 * Registers an open overlay/modal/drawer/sheet with browser & phone hardware Back button.
 * Pressing Back on Android/iOS/desktop closes the topmost active overlay instead of exiting the app.
 */
export function useBackHandler(active: boolean, onClose: () => void): void {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!active || typeof window === 'undefined') return;
    ensureGlobalListener();

    layerSeq += 1;
    const layerId = `radaa_layer_${layerSeq}`;

    const entry: OverlayEntry = {
      id: layerId,
      pushed: false,
      onClose: () => onCloseRef.current(),
    };
    overlayStack.push(entry);

    let pushed = false;
    try {
      const currentState =
        window.history.state && typeof window.history.state === 'object'
          ? window.history.state
          : {};
      window.history.pushState(
        { ...currentState, __radaaOverlay: layerId },
        '',
        window.location.href
      );
      pushed = true;
      entry.pushed = true;
    } catch {
      pushed = false;
    }

    return () => {
      if (closedByPopIds.has(layerId)) {
        closedByPopIds.delete(layerId);
        return;
      }

      if (consumedByNavIds.has(layerId)) {
        consumedByNavIds.delete(layerId);
        return;
      }

      const idx = overlayStack.findIndex((item) => item.id === layerId);
      if (idx !== -1) {
        overlayStack.splice(idx, 1);
      }

      if (pushed) {
        pendingUiBackSteps += 1;
        scheduleUiHistoryFlush();
      }
    };
  }, [active]);
}
