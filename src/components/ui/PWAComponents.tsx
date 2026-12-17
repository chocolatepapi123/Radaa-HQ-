import React, { useState } from 'react';
import { CheckCircle2, Download, ExternalLink, Smartphone, WifiOff } from 'lucide-react';
import { useOfflineCacheStatus, useOnlineStatus, usePWAInstall } from '../../hooks/usePWAInstall';
import { Modal } from './Modal';
import { PrimaryButton, SecondaryButton } from './Primitives';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'sidebar' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'compact' }) => {
  const { isInstallable, isInstalled, isIOS, isInIframe, install } = usePWAInstall();
  const offlineCacheStatus = useOfflineCacheStatus();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled && variant !== 'card') {
    return null;
  }

  const handleAction = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  if (variant === 'card') {
    return (
      <>
        <div className="surface-card p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[var(--brand-accent-soft)] text-[var(--brand-accent)] flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-[#0C0D0F]">Install RADAA HQ App (PWA)</h2>
                <p className="text-xs text-[#626975] mt-0.5 leading-relaxed">
                  {isInstalled
                    ? 'Installed on this device as a standalone app with offline caching and local persistence.'
                    : 'Install RADAA HQ on your phone or laptop for full-screen app launch, hardware Back support, and offline access.'}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
              {offlineCacheStatus === 'active' && (
                <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#ECFDF5] text-[#059669] inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Offline ready
                </span>
              )}
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${
                  isInstalled
                    ? 'bg-[#ECFDF5] text-[#059669]'
                    : isInstallable
                      ? 'bg-[#FFF3EC] text-[#E85000]'
                      : 'bg-[#F3F4F6] text-[#3F444D]'
                }`}
              >
                {isInstalled ? 'Installed' : isInstallable ? 'Ready to install' : 'Browser ready'}
              </span>
            </div>
          </div>

          {!isInstalled && (
            <div className="flex flex-wrap items-center gap-2.5">
              {isInstallable ? (
                <PrimaryButton onClick={handleAction}>
                  <Download className="w-4 h-4" />
                  Install RADAA HQ App
                </PrimaryButton>
              ) : (
                <SecondaryButton onClick={handleAction}>
                  <Download className="w-4 h-4" />
                  {isIOS ? 'How to install on iPhone / iPad' : 'How to install on phone or Chrome'}
                </SecondaryButton>
              )}
            </div>
          )}
        </div>

        <InstallGuideModal
          open={showGuide}
          onClose={() => setShowGuide(false)}
          isIOS={isIOS}
          isInIframe={isInIframe}
        />
      </>
    );
  }

  if (variant === 'sidebar') {
    if (!isInstallable && !isIOS) return null;
    return (
      <>
        <button
          type="button"
          onClick={handleAction}
          className="w-full min-h-[38px] px-3 rounded-xl border border-[var(--brand-accent-border)] bg-[var(--brand-accent-soft)] hover:brightness-95 text-[var(--brand-accent)] text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>{isInstallable ? 'Install RADAA HQ App' : 'Install on iPhone'}</span>
        </button>

        <InstallGuideModal
          open={showGuide}
          onClose={() => setShowGuide(false)}
          isIOS={isIOS}
          isInIframe={isInIframe}
        />
      </>
    );
  }

  // Compact header button — shown when installable or on iOS Safari
  if (!isInstallable && !isIOS) return null;

  return (
    <>
      <button
        type="button"
        onClick={handleAction}
        aria-label="Install RADAA HQ App"
        className="h-8 lg:h-9 px-3 rounded-full lg:rounded-xl border border-[var(--brand-accent-border)] bg-[var(--brand-accent-soft)] hover:brightness-95 text-[var(--brand-accent)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>Install</span>
      </button>

      <InstallGuideModal
        open={showGuide}
        onClose={() => setShowGuide(false)}
        isIOS={isIOS}
        isInIframe={isInIframe}
      />
    </>
  );
};

function InstallGuideModal({
  open,
  onClose,
  isIOS,
  isInIframe,
}: {
  open: boolean;
  onClose: () => void;
  isIOS: boolean;
  isInIframe: boolean;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isIOS ? 'Install on iPhone / iPad' : 'Install RADAA HQ App'}
      subtitle="Run RADAA HQ from your home screen like a native mobile app"
      maxWidth="md"
      footer={
        <PrimaryButton type="button" onClick={onClose}>
          Got it
        </PrimaryButton>
      }
    >
      <div className="space-y-3.5 text-sm text-[#3E434E] leading-relaxed">
        {isInIframe && (
          <div className="p-3.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E] flex items-start gap-2.5">
            <ExternalLink className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold">Preview iframe detected</div>
              <p className="mt-0.5">
                Browsers only allow PWA installation from the standalone app URL. Open RADAA HQ in its own Chrome or Safari tab, then tap Install.
              </p>
            </div>
          </div>
        )}

        {isIOS ? (
          <ol className="space-y-2.5 list-decimal pl-5">
            <li>
              Open this app in <strong className="text-[#111318]">Safari</strong> on your iPhone or iPad.
            </li>
            <li>
              Tap the <strong className="text-[#111318]">Share</strong> icon in Safari&apos;s bottom toolbar.
            </li>
            <li>
              Scroll down and tap <strong className="text-[#111318]">Add to Home Screen</strong>, then confirm <strong className="text-[#111318]">Add</strong>.
            </li>
          </ol>
        ) : (
          <ol className="space-y-2.5 list-decimal pl-5">
            <li>
              Open RADAA HQ in <strong className="text-[#111318]">Chrome</strong>, <strong className="text-[#111318]">Edge</strong>, or <strong className="text-[#111318]">Samsung Internet</strong>.
            </li>
            <li>
              Tap the browser menu (<strong className="text-[#111318]">⋮</strong>) or address-bar install icon.
            </li>
            <li>
              Select <strong className="text-[#111318]">Install app</strong> or <strong className="text-[#111318]">Add to Home screen</strong>.
            </li>
          </ol>
        )}
      </div>
    </Modal>
  );
}

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-16 lg:top-20 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full bg-[#111318] border border-[#2B2F36] px-3.5 py-1.5 text-xs font-semibold text-white shadow-lg whitespace-nowrap"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#FF5B00] shrink-0" />
      <span>Offline mode — changes still save locally</span>
    </div>
  );
};
