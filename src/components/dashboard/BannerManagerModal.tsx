import React, { useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  ImagePlus,
  Loader2,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { starterDashboardBanners } from '../../data/seedData';
import { saveMediaFile } from '../../store/mediaVault';
import { useGrowth } from '../../store/useGrowthStore';
import type { DashboardBanner, DashboardBannerStatus, NavSection } from '../../types/growth';
import { ConfirmDialog, Modal } from '../ui/Modal';
import {
  ExpandableDetails,
  FieldLabel,
  inputClass,
  PrimaryButton,
  SecondaryButton,
} from '../ui/Primitives';
import { BannerArtworkCard } from './BannerArtwork';

const DESTINATION_OPTIONS: Array<{ value: NavSection; label: string }> = [
  { value: 'campaigns', label: 'Campaigns & Sprint' },
  { value: 'tasks', label: 'Projects & Tasks' },
  { value: 'strategy', label: 'Strategy & Vision' },
  { value: 'content', label: 'Content Studio' },
  { value: 'planner', label: 'Content Calendar' },
  { value: 'partnerships', label: 'Partnerships CRM' },
  { value: 'analytics', label: 'Insights & Analytics' },
  { value: 'product', label: 'Product & Tech' },
  { value: 'business', label: 'Business & Revenue' },
  { value: 'community', label: 'Community & Growth' },
  { value: 'notes', label: 'Founder Workspace' },
  { value: 'settings', label: 'Settings & Data' },
  { value: 'dashboard', label: 'Home' },
];

type FilterTab = 'active' | 'inactive' | 'all';

export function BannerManagerModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const {
    state,
    addBanner,
    updateBanner,
    deleteBanner,
    moveBanner,
    resetBannersToDefault,
    showToast,
  } = useGrowth();

  const banners = state.dashboardBanners ?? starterDashboardBanners;

  const [filter, setFilter] = useState<FilterTab>('all');
  const [editingId, setEditingId] = useState<string | 'new' | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DashboardBanner | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  // Editor form state
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [meta, setMeta] = useState('');
  const [ctaLabel, setCtaLabel] = useState('Open');
  const [destinationSection, setDestinationSection] = useState<NavSection>('campaigns');
  const [status, setStatus] = useState<DashboardBannerStatus>('active');
  const [positionSlot, setPositionSlot] = useState<number>(0);
  const [builtInImageKey, setBuiltInImageKey] = useState<'sprint' | 'underground' | undefined>(
    undefined
  );
  const [imageAttachmentId, setImageAttachmentId] = useState<string | undefined>(undefined);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [formError, setFormError] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const visibleBanners = useMemo(() => {
    if (filter === 'active') return banners.filter((b) => b.status === 'active');
    if (filter === 'inactive') return banners.filter((b) => b.status !== 'active');
    return banners;
  }, [banners, filter]);

  const startCreate = (preferredSlot = 0) => {
    setEditingId('new');
    setTitle('');
    setSubtitle('');
    setMeta('Featured');
    setCtaLabel('Open');
    setDestinationSection('campaigns');
    setStatus('active');
    setPositionSlot(preferredSlot);
    setBuiltInImageKey(undefined);
    setImageAttachmentId(undefined);
    setFormError('');
  };

  const startEdit = (banner: DashboardBanner, idx: number) => {
    setEditingId(banner.id);
    setTitle(banner.title);
    setSubtitle(banner.subtitle);
    setMeta(banner.meta);
    setCtaLabel(banner.ctaLabel);
    setDestinationSection(banner.destinationSection);
    setStatus(banner.status);
    setPositionSlot(idx);
    setBuiltInImageKey(banner.builtInImageKey);
    setImageAttachmentId(banner.imageAttachmentId);
    setFormError('');
  };

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('Please select a PNG, JPG, or WebP image.');
      return;
    }
    setUploadingImage(true);
    setFormError('');
    const res = await saveMediaFile(file, { category: 'Dashboard Banners' });
    setUploadingImage(false);
    if (res.ok) {
      setImageAttachmentId(res.ref.id);
      setBuiltInImageKey(undefined);
      showToast('Banner image saved offline.');
    } else if ('error' in res) {
      setFormError(res.error);
    }
  };

  const handleRemoveImage = () => {
    setImageAttachmentId(undefined);
    setBuiltInImageKey(undefined);
  };

  const handleSaveEditor = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setFormError('Card title is required.');
      return;
    }

    const payload = {
      title: cleanTitle,
      subtitle: subtitle.trim(),
      meta: meta.trim(),
      ctaLabel: ctaLabel.trim() || 'Open',
      destinationSection,
      status,
      builtInImageKey,
      imageAttachmentId,
    };

    if (editingId === 'new') {
      addBanner(payload, positionSlot);
    } else if (editingId) {
      updateBanner(editingId, payload);
      const currentIdx = banners.findIndex((b) => b.id === editingId);
      if (currentIdx !== -1 && positionSlot !== currentIdx) {
        moveBanner(editingId, positionSlot);
      }
    }

    setEditingId(null);
  };

  const previewBanner: Pick<
    DashboardBanner,
    'title' | 'subtitle' | 'meta' | 'ctaLabel' | 'builtInImageKey' | 'imageAttachmentId'
  > = {
    title: title.trim() || 'Card title preview',
    subtitle: subtitle.trim() || 'Supporting summary appears here.',
    meta: meta.trim(),
    ctaLabel: ctaLabel.trim() || 'Open',
    builtInImageKey,
    imageAttachmentId,
  };

  const activeCount = banners.filter((b) => b.status === 'active').length;
  const inactiveCount = banners.length - activeCount;

  const destinationLabel = (sec: NavSection) =>
    DESTINATION_OPTIONS.find((d) => d.value === sec)?.label ?? sec;

  return (
    <>
      <Modal
        open={open}
        onClose={() => {
          setEditingId(null);
          onClose();
        }}
        title={editingId ? (editingId === 'new' ? 'New featured card' : 'Edit featured card') : 'Featured Cards'}
        subtitle={
          editingId
            ? 'Preview updates live before saving. Images stay saved offline on this device.'
            : `${activeCount} active on Home · ${inactiveCount} hidden or archived`
        }
        maxWidth="xl"
        footer={
          editingId ? (
            <>
              <SecondaryButton onClick={() => setEditingId(null)}>Back</SecondaryButton>
              <PrimaryButton type="submit" form="banner-editor-form">
                Save card
              </PrimaryButton>
            </>
          ) : (
            <>
              <SecondaryButton
                onClick={() => setResetConfirmOpen(true)}
                className="mr-auto"
              >
                <RotateCcw className="w-4 h-4" />
                Reset starter cards
              </SecondaryButton>
              <SecondaryButton onClick={onClose}>Done</SecondaryButton>
              <PrimaryButton onClick={() => startCreate(0)}>
                <Plus className="w-4 h-4" />
                Add card
              </PrimaryButton>
            </>
          )
        }
      >
        {editingId ? (
          <form id="banner-editor-form" onSubmit={handleSaveEditor} className="space-y-4">
            {/* Live Preview */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#6A707C]">
                Live card preview
              </div>
              <BannerArtworkCard banner={previewBanner} compact />
            </div>

            {/* Background Image Controls */}
            <div className="p-3 rounded-xl bg-[#F5F6FA] border border-[#E6E8EE] space-y-2.5">
              <div className="text-xs font-semibold text-[#111318]">Card background image</div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  void handleImagePick(e);
                }}
                className="hidden"
              />
              <div className="flex flex-wrap items-center gap-2">
                <SecondaryButton
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingImage}
                >
                  {uploadingImage ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ImagePlus className="w-4 h-4 text-[var(--brand-accent)]" />
                  )}
                  {imageAttachmentId || builtInImageKey ? 'Change image' : 'Add image'}
                </SecondaryButton>

                {(imageAttachmentId || builtInImageKey) && (
                  <SecondaryButton onClick={handleRemoveImage}>
                    <Trash2 className="w-3.5 h-3.5 text-[#B91C1C]" />
                    Remove image
                  </SecondaryButton>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setImageAttachmentId(undefined);
                    setBuiltInImageKey('sprint');
                  }}
                  className="min-h-[36px] px-2.5 rounded-lg border border-[#D4D8DF] bg-white hover:bg-[#F4F5F7] text-xs font-medium text-[#3F444D] cursor-pointer"
                >
                  Sprint preset
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setImageAttachmentId(undefined);
                    setBuiltInImageKey('underground');
                  }}
                  className="min-h-[36px] px-2.5 rounded-lg border border-[#D4D8DF] bg-white hover:bg-[#F4F5F7] text-xs font-medium text-[#3F444D] cursor-pointer"
                >
                  Underground preset
                </button>
              </div>
            </div>

            {/* Level 1 Essentials */}
            <div>
              <FieldLabel htmlFor="bn-title" required>
                Title
              </FieldLabel>
              <input
                id="bn-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. 14-Day Organic Growth Sprint"
                className={inputClass}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <FieldLabel htmlFor="bn-dest">Destination section</FieldLabel>
                <select
                  id="bn-dest"
                  value={destinationSection}
                  onChange={(e) => setDestinationSection(e.target.value as NavSection)}
                  className={inputClass}
                >
                  {DESTINATION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <FieldLabel htmlFor="bn-pos">Card order on Home</FieldLabel>
                <select
                  id="bn-pos"
                  value={positionSlot}
                  onChange={(e) => setPositionSlot(Number(e.target.value))}
                  className={inputClass}
                >
                  <option value={0}>1st (Lead banner)</option>
                  <option value={1}>2nd card</option>
                  {Array.from({
                    length: Math.max(
                      0,
                      (editingId === 'new' ? banners.length + 1 : banners.length) - 2
                    ),
                  }).map((_, i) => {
                    const slot = i + 2;
                    return (
                      <option key={slot} value={slot}>
                        Position {slot + 1}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            {/* Level 2 Optional Details */}
            <ExpandableDetails
              label="Add details"
              hint="Subtitle, badge text, CTA label, visibility"
              defaultOpen={editingId !== 'new'}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <FieldLabel htmlFor="bn-meta">Supporting label (eyebrow)</FieldLabel>
                  <input
                    id="bn-meta"
                    type="text"
                    value={meta}
                    onChange={(e) => setMeta(e.target.value)}
                    placeholder="e.g. Active Sprint · Nairobi"
                    className={inputClass}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="bn-cta">Button label</FieldLabel>
                  <input
                    id="bn-cta"
                    type="text"
                    value={ctaLabel}
                    onChange={(e) => setCtaLabel(e.target.value)}
                    placeholder="e.g. Open Sprint"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <FieldLabel htmlFor="bn-sub">Subtitle</FieldLabel>
                <input
                  id="bn-sub"
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Short context or target summary"
                  className={inputClass}
                />
              </div>

              <div>
                <FieldLabel htmlFor="bn-status">Visibility</FieldLabel>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { value: 'active', label: 'Active' },
                      { value: 'hidden', label: 'Hidden' },
                      { value: 'archived', label: 'Archived' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setStatus(opt.value)}
                      className={`min-h-[40px] px-3 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                        status === opt.value
                          ? 'border-[var(--brand-accent)] bg-[var(--brand-accent-soft)] text-[var(--brand-accent)]'
                          : 'border-[#D4D8DF] bg-white text-[#3F444D]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </ExpandableDetails>

            {formError && <p className="text-xs font-medium text-[#B91C1C]">{formError}</p>}
          </form>
        ) : (
          <div className="space-y-4">
            <div className="inline-flex items-center gap-1 p-1 bg-[#E9ECF1] rounded-xl">
              {(
                [
                  { id: 'all', label: `All (${banners.length})` },
                  { id: 'active', label: `Active (${activeCount})` },
                  { id: 'inactive', label: `Hidden / Archived (${inactiveCount})` },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFilter(t.id)}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    filter === t.id
                      ? 'bg-white text-[#111318] shadow-sm'
                      : 'text-[#3E434E] hover:text-[#111318]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {visibleBanners.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#D4D8DF] bg-[#FAFBFD] p-6 text-center space-y-2">
                <p className="text-sm font-semibold text-[#111318]">No featured cards in this view.</p>
                <p className="text-xs text-[#6A707C]">
                  Add a new featured card or switch tabs to activate existing cards.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {visibleBanners.map((banner) => {
                  const realIdx = banners.findIndex((b) => b.id === banner.id);
                  const isActive = banner.status === 'active';
                  return (
                    <div
                      key={banner.id}
                      className="rounded-xl border border-[#E6E8EE] bg-white p-3.5 space-y-3"
                    >
                      <BannerArtworkCard banner={banner} compact />

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="text-[#6A707C] flex flex-wrap items-center gap-2">
                          <span className="font-mono-num font-bold text-[#111318]">
                            #{realIdx + 1}
                          </span>
                          <span>·</span>
                          <span>Goes to: {destinationLabel(banner.destinationSection)}</span>
                          <span>·</span>
                          <span
                            className={`font-semibold ${
                              isActive
                                ? 'text-[#15803D]'
                                : banner.status === 'hidden'
                                  ? 'text-[#B45309]'
                                  : 'text-[#6A707C]'
                            }`}
                          >
                            {banner.status === 'active'
                              ? 'Active'
                              : banner.status === 'hidden'
                                ? 'Hidden'
                                : 'Archived'}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            disabled={realIdx <= 0}
                            onClick={() => moveBanner(banner.id, realIdx - 1)}
                            aria-label="Move card up"
                            className="min-w-[36px] min-h-[36px] rounded-lg border border-[#E3E6EB] bg-white hover:bg-[#F5F6FA] flex items-center justify-center disabled:opacity-35 cursor-pointer"
                          >
                            <ArrowUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={realIdx === banners.length - 1}
                            onClick={() => moveBanner(banner.id, realIdx + 1)}
                            aria-label="Move card down"
                            className="min-w-[36px] min-h-[36px] rounded-lg border border-[#E3E6EB] bg-white hover:bg-[#F5F6FA] flex items-center justify-center disabled:opacity-35 cursor-pointer"
                          >
                            <ArrowDown className="w-4 h-4" />
                          </button>
                          {realIdx !== 0 && (
                            <button
                              type="button"
                              onClick={() => moveBanner(banner.id, 0)}
                              className="min-h-[36px] px-2.5 rounded-lg border border-[#E3E6EB] bg-white hover:bg-[#F5F6FA] text-xs font-semibold text-[#111318] cursor-pointer"
                            >
                              1st
                            </button>
                          )}
                          {realIdx !== 1 && banners.length > 1 && (
                            <button
                              type="button"
                              onClick={() => moveBanner(banner.id, 1)}
                              className="min-h-[36px] px-2.5 rounded-lg border border-[#E3E6EB] bg-white hover:bg-[#F5F6FA] text-xs font-semibold text-[#111318] cursor-pointer"
                            >
                              2nd
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              updateBanner(banner.id, {
                                status: isActive ? 'hidden' : 'active',
                              })
                            }
                            aria-label={isActive ? 'Hide card' : 'Activate card'}
                            className="min-h-[36px] px-2.5 rounded-lg border border-[#E3E6EB] bg-white hover:bg-[#F5F6FA] text-xs font-semibold text-[#111318] inline-flex items-center gap-1 cursor-pointer"
                          >
                            {isActive ? (
                              <>
                                <EyeOff className="w-3.5 h-3.5" />
                                Hide
                              </>
                            ) : (
                              <>
                                <Eye className="w-3.5 h-3.5 text-[#15803D]" />
                                Activate
                              </>
                            )}
                          </button>
                          {banner.status !== 'archived' && (
                            <button
                              type="button"
                              onClick={() =>
                                updateBanner(banner.id, { status: 'archived' })
                              }
                              aria-label="Archive card"
                              className="min-h-[36px] px-2.5 rounded-lg border border-[#E3E6EB] bg-white hover:bg-[#F5F6FA] text-xs font-medium text-[#6A707C] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Archive className="w-3.5 h-3.5" />
                              Archive
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => startEdit(banner, realIdx)}
                            className="min-h-[36px] px-3 rounded-lg bg-[#111318] text-white text-xs font-semibold cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(banner)}
                            aria-label="Delete card"
                            className="min-w-[36px] min-h-[36px] rounded-lg border border-[#FECACA] bg-white hover:bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteBanner(deleteTarget.id);
          setDeleteTarget(null);
        }}
        title="Delete featured card?"
        description={`Remove "${deleteTarget?.title ?? ''}" from your Home featured cards?`}
      />

      <ConfirmDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={() => {
          resetBannersToDefault();
          setResetConfirmOpen(false);
        }}
        title="Restore starter featured cards?"
        description="This restores the default 14-Day Organic Growth Sprint and Underground Vol. 1 cards."
        confirmLabel="Restore cards"
        destructive={false}
      />
    </>
  );
}
