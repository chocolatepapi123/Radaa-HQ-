import React, { useRef, useState } from 'react';
import {
  Camera,
  Download,
  ExternalLink,
  FileArchive,
  FileAudio,
  FileSpreadsheet,
  FileText,
  FileVideo,
  ImagePlus,
  Loader2,
  Paperclip,
  Trash2,
} from 'lucide-react';
import {
  downloadMediaRecord,
  formatFileSize,
  isImageMime,
  saveMediaFile,
  useMediaUrl,
} from '../../store/mediaVault';
import type { AttachmentRef } from '../../types/growth';
import { Modal } from './Modal';
import { FieldLabel, PrimaryButton, SecondaryButton } from './Primitives';

function getFileIcon(mimeType: string) {
  if (mimeType.startsWith('video/')) return FileVideo;
  if (mimeType.startsWith('audio/')) return FileAudio;
  if (mimeType.includes('spreadsheet') || mimeType.includes('csv')) return FileSpreadsheet;
  if (mimeType.includes('zip') || mimeType.includes('archive')) return FileArchive;
  return FileText;
}

export function AttachmentLightboxModal({
  attachment,
  onClose,
  onDelete,
}: {
  attachment: AttachmentRef | null;
  onClose: () => void;
  onDelete?: (att: AttachmentRef) => void;
}) {
  const url = useMediaUrl(attachment?.id);
  const isImage = attachment ? isImageMime(attachment.mimeType) : false;
  const isVideo = attachment ? attachment.mimeType.startsWith('video/') : false;
  const isAudio = attachment ? attachment.mimeType.startsWith('audio/') : false;
  const isPdf = attachment ? attachment.mimeType === 'application/pdf' : false;
  const FileIcon = attachment ? getFileIcon(attachment.mimeType) : FileText;

  return (
    <Modal
      open={Boolean(attachment)}
      onClose={onClose}
      title={attachment?.name ?? 'Attachment'}
      subtitle={
        attachment
          ? `${formatFileSize(attachment.size)}${
              attachment.width && attachment.height
                ? ` · ${attachment.width} × ${attachment.height}px`
                : ''
            } · Stored offline`
          : undefined
      }
      maxWidth="lg"
      footer={
        attachment ? (
          <>
            {onDelete && (
              <SecondaryButton
                onClick={() => {
                  onDelete(attachment);
                  onClose();
                }}
                className="text-[#B91C1C] border-[#FECACA] hover:bg-[#FEF2F2] mr-auto"
              >
                <Trash2 className="w-4 h-4" />
                Remove
              </SecondaryButton>
            )}
            <SecondaryButton onClick={onClose}>Close</SecondaryButton>
            <PrimaryButton
              onClick={() => {
                void downloadMediaRecord(attachment.id, attachment.name);
              }}
            >
              <Download className="w-4 h-4" />
              Save to device
            </PrimaryButton>
          </>
        ) : undefined
      }
    >
      {attachment && (
        <div className="space-y-3">
          {!url ? (
            <div className="min-h-[200px] rounded-xl bg-[#F5F6FA] border border-[#E6E8EE] flex flex-col items-center justify-center gap-2 text-xs text-[#6A707C]">
              <Loader2 className="w-5 h-5 animate-spin text-[var(--brand-accent)]" />
              <span>Loading offline file...</span>
            </div>
          ) : isImage ? (
            <div className="rounded-xl bg-[#F5F6FA] border border-[#E6E8EE] p-2 flex items-center justify-center">
              <img
                src={url}
                alt={attachment.name}
                className="max-h-[60vh] w-auto max-w-full rounded-lg object-contain"
              />
            </div>
          ) : isVideo ? (
            <video
              src={url}
              controls
              className="w-full max-h-[60vh] rounded-xl bg-black border border-[#E6E8EE]"
            />
          ) : isAudio ? (
            <div className="p-6 rounded-xl bg-[#F5F6FA] border border-[#E6E8EE] flex flex-col items-center gap-3">
              <FileIcon className="w-10 h-10 text-[var(--brand-accent)]" />
              <audio src={url} controls className="w-full" />
            </div>
          ) : isPdf ? (
            <div className="space-y-2">
              <iframe
                src={url}
                title={attachment.name}
                className="w-full h-[55vh] rounded-xl border border-[#E6E8EE] bg-white"
              />
            </div>
          ) : (
            <div className="p-6 rounded-xl bg-[#F5F6FA] border border-[#E6E8EE] flex flex-col items-center text-center gap-2">
              <div className="w-12 h-12 rounded-xl bg-white border border-[#E6E8EE] flex items-center justify-center text-[#111318]">
                <FileIcon className="w-6 h-6" />
              </div>
              <div className="text-sm font-bold text-[#111318] break-all">{attachment.name}</div>
              <div className="text-xs text-[#6A707C]">
                {attachment.mimeType || 'Document'} · {formatFileSize(attachment.size)}
              </div>
              <p className="text-xs text-[#6A707C] mt-1">
                Tap &ldquo;Save to device&rdquo; below to open or export this file.
              </p>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

function ThumbnailTile({
  att,
  onClick,
  onRemove,
  compact = false,
}: {
  att: AttachmentRef;
  onClick: () => void;
  onRemove?: () => void;
  compact?: boolean;
}) {
  const url = useMediaUrl(att.id);
  const isImg = isImageMime(att.mimeType);
  const FileIcon = getFileIcon(att.mimeType);

  if (isImg) {
    return (
      <div
        className={`relative group rounded-xl overflow-hidden border border-[#E6E8EE] bg-[#F5F6FA] shrink-0 ${
          compact ? 'w-14 h-14' : 'w-20 h-20'
        }`}
      >
        <button
          type="button"
          onClick={onClick}
          aria-label={`Preview ${att.name}`}
          className="w-full h-full block cursor-pointer"
        >
          {url ? (
            <img src={url} alt={att.name} className="w-full h-full object-cover" />
          ) : (
            <span className="w-full h-full flex items-center justify-center text-[#9AA1AC]">
              <Loader2 className="w-4 h-4 animate-spin" />
            </span>
          )}
        </button>
        {onRemove && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRemove();
            }}
            aria-label={`Remove ${att.name}`}
            className="absolute top-1 right-1 w-6 h-6 rounded-full bg-[#111318]/80 text-white flex items-center justify-center hover:bg-[#DC2626] cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-xl border border-[#E6E8EE] bg-[#FAFBFD] shrink-0 ${
        compact ? 'px-2.5 py-1.5 max-w-[170px]' : 'px-3 py-2 max-w-[230px]'
      }`}
    >
      <button
        type="button"
        onClick={onClick}
        className="flex items-center gap-2 min-w-0 text-left cursor-pointer"
      >
        <span className="w-7 h-7 rounded-lg bg-white border border-[#E6E8EE] flex items-center justify-center text-[var(--brand-accent)] shrink-0">
          <FileIcon className="w-3.5 h-3.5" />
        </span>
        <span className="min-w-0">
          <span className="block text-xs font-semibold text-[#111318] truncate">{att.name}</span>
          <span className="block text-[10px] text-[#6A707C] font-mono-num">{formatFileSize(att.size)}</span>
        </span>
      </button>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${att.name}`}
          className="p-1 rounded-md text-[#6A707C] hover:text-[#DC2626] cursor-pointer shrink-0"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

export function AttachmentField({
  label = 'Images & attachments',
  helperText = 'Saved offline on this device (photos, screenshots, receipts, PDFs).',
  value = [],
  onChange,
  category,
}: {
  label?: string;
  helperText?: string;
  value?: AttachmentRef[];
  onChange: (next: AttachmentRef[]) => void;
  category?: string;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [previewItem, setPreviewItem] = useState<AttachmentRef | null>(null);

  const handleFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;
    setBusy(true);
    setErrorMsg('');
    const added: AttachmentRef[] = [];
    for (const file of files) {
      const res = await saveMediaFile(file, { category });
      if (res.ok) {
        added.push(res.ref);
      } else if ('error' in res) {
        setErrorMsg(res.error);
      }
    }
    if (added.length > 0) {
      onChange([...value, ...added]);
    }
    setBusy(false);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const items = e.clipboardData?.files;
    if (items && items.length > 0) {
      e.preventDefault();
      void handleFiles(items);
    }
  };

  return (
    <div className="space-y-2" onPaste={handlePaste}>
      <div className="flex items-center justify-between gap-2">
        <FieldLabel>{label}</FieldLabel>
        {value.length > 0 && (
          <span className="text-[11px] font-mono-num text-[#6A707C]">
            {value.length} attached
          </span>
        )}
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files.length > 0) {
            void handleFiles(e.dataTransfer.files);
          }
        }}
        className={`rounded-xl border border-dashed p-3 transition-colors ${
          dragOver
            ? 'border-[var(--brand-accent)] bg-[var(--brand-accent-soft)]'
            : 'border-[#CFD4DD] bg-[#FAFBFD]'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,application/pdf,.doc,.docx,.txt,.md,.csv,.mp4,.mp3,.m4a,.zip,.json"
          onChange={(e) => {
            if (e.target.files) void handleFiles(e.target.files);
            e.target.value = '';
          }}
          className="hidden"
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(e) => {
            if (e.target.files) void handleFiles(e.target.files);
            e.target.value = '';
          }}
          className="hidden"
        />

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[36px] px-3 rounded-lg bg-white border border-[#D4D8DF] hover:border-[#111318] text-xs font-semibold text-[#111318] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImagePlus className="w-3.5 h-3.5 text-[var(--brand-accent)]" />}
            <span>{busy ? 'Saving offline...' : 'Add images / files'}</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => cameraInputRef.current?.click()}
            className="min-h-[36px] px-3 rounded-lg bg-white border border-[#D4D8DF] hover:border-[#111318] text-xs font-semibold text-[#111318] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Camera className="w-3.5 h-3.5 text-[#3E434E]" />
            <span>Take photo</span>
          </button>

          <span className="text-[11px] text-[#6A707C]">{helperText}</span>
        </div>

        {errorMsg && (
          <div className="mt-2 text-xs text-[#B91C1C] font-medium">{errorMsg}</div>
        )}

        {value.length > 0 && (
          <div className="mt-3 pt-3 border-t border-[#E6E8EE] flex flex-wrap items-center gap-2">
            {value.map((att) => (
              <ThumbnailTile
                key={att.id}
                att={att}
                onClick={() => setPreviewItem(att)}
                onRemove={() => onChange(value.filter((item) => item.id !== att.id))}
              />
            ))}
          </div>
        )}
      </div>

      <AttachmentLightboxModal
        attachment={previewItem}
        onClose={() => setPreviewItem(null)}
        onDelete={(target) => onChange(value.filter((item) => item.id !== target.id))}
      />
    </div>
  );
}

export function AttachmentStrip({
  attachments,
  maxVisible = 3,
}: {
  attachments?: AttachmentRef[];
  maxVisible?: number;
}) {
  const [previewItem, setPreviewItem] = useState<AttachmentRef | null>(null);
  if (!attachments || attachments.length === 0) return null;

  const visible = attachments.slice(0, maxVisible);
  const remaining = attachments.length - visible.length;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 pt-1">
        {visible.map((att) => (
          <ThumbnailTile
            key={att.id}
            att={att}
            compact
            onClick={() => setPreviewItem(att)}
          />
        ))}
        {remaining > 0 && (
          <button
            type="button"
            onClick={() => setPreviewItem(attachments[maxVisible])}
            className="h-14 px-3 rounded-xl border border-[#E6E8EE] bg-[#F5F6FA] text-xs font-semibold text-[#3E434E] hover:text-[#111318] inline-flex items-center gap-1 cursor-pointer"
          >
            <Paperclip className="w-3.5 h-3.5" />
            +{remaining}
          </button>
        )}
      </div>

      <AttachmentLightboxModal
        attachment={previewItem}
        onClose={() => setPreviewItem(null)}
      />
    </>
  );
}

export function AttachmentCountBadge({
  attachments,
  onClick,
}: {
  attachments?: AttachmentRef[];
  onClick?: () => void;
}) {
  if (!attachments || attachments.length === 0) return null;
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F5F6FA] border border-[#E6E8EE] text-[11px] font-semibold text-[#3E434E] hover:text-[#111318] cursor-pointer"
    >
      <Paperclip className="w-3 h-3 text-[var(--brand-accent)]" />
      <span>{attachments.length}</span>
      {onClick && <ExternalLink className="w-2.5 h-2.5 opacity-60" />}
    </button>
  );
}
