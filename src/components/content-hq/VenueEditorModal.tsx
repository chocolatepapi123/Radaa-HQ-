import React, { useEffect, useState } from 'react';
import {
  RADAA_LISTING_STATUSES,
  VENUE_VERIFICATION_STATUSES,
} from '../../data/contentHqSeeds';
import { useGrowth } from '../../store/useGrowthStore';
import type {
  RadaaListingStatus,
  VenueRecord,
  VenueVerificationStatus,
} from '../../types/growth';
import { Modal } from '../ui/Modal';
import {
  FieldLabel,
  inputClass,
  PrimaryButton,
  SecondaryButton,
  textareaClass,
} from '../ui/Primitives';

interface VenueEditorModalProps {
  open: boolean;
  editing: VenueRecord | null;
  onClose: () => void;
  onSaved?: (venue: VenueRecord) => void;
}

export function VenueEditorModal({ open, editing, onClose, onSaved }: VenueEditorModalProps) {
  const { addVenue, updateVenue } = useGrowth();

  const [name, setName] = useState('');
  const [neighbourhood, setNeighbourhood] = useState('');
  const [category, setCategory] = useState('');
  const [address, setAddress] = useState('');
  const [officialUrl, setOfficialUrl] = useState('');
  const [radaaListingStatus, setRadaaListingStatus] = useState<RadaaListingStatus>('Unknown');
  const [verificationStatus, setVerificationStatus] = useState<VenueVerificationStatus>('Not researched');
  const [whyRecommended, setWhyRecommended] = useState('');
  const [priceRange, setPriceRange] = useState('');
  const [researchSource, setResearchSource] = useState('');
  const [imageSource, setImageSource] = useState('');
  const [imagePermission, setImagePermission] = useState('');
  const [visitedByRadaa, setVisitedByRadaa] = useState(false);
  const [workFriendlyChecked, setWorkFriendlyChecked] = useState(false);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editing) {
      setName(editing.name);
      setNeighbourhood(editing.neighbourhood);
      setCategory(editing.category);
      setAddress(editing.address);
      setOfficialUrl(editing.officialUrl);
      setRadaaListingStatus(editing.radaaListingStatus);
      setVerificationStatus(editing.verificationStatus);
      setWhyRecommended(editing.whyRecommended);
      setPriceRange(editing.priceRange);
      setResearchSource(editing.researchSource);
      setImageSource(editing.imageSource);
      setImagePermission(editing.imagePermission);
      setVisitedByRadaa(Boolean(editing.visitedByRadaa));
      setWorkFriendlyChecked(Boolean(editing.workFriendlyChecked));
      setNotes(editing.notes);
    } else {
      setName('');
      setNeighbourhood('');
      setCategory('');
      setAddress('');
      setOfficialUrl('');
      setRadaaListingStatus('Unknown');
      setVerificationStatus('Not researched');
      setWhyRecommended('');
      setPriceRange('');
      setResearchSource('');
      setImageSource('');
      setImagePermission('');
      setVisitedByRadaa(false);
      setWorkFriendlyChecked(false);
      setNotes('');
    }
  }, [open, editing]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter the venue name.');
      return;
    }
    const payload = {
      name: name.trim(),
      neighbourhood: neighbourhood.trim(),
      category: category.trim(),
      address: address.trim(),
      officialUrl: officialUrl.trim(),
      radaaListingStatus,
      verificationStatus,
      whyRecommended: whyRecommended.trim(),
      priceRange: priceRange.trim(),
      researchSource: researchSource.trim(),
      imageSource: imageSource.trim(),
      imagePermission: imagePermission.trim(),
      visitedByRadaa,
      workFriendlyChecked,
      notes: notes.trim(),
    };
    if (editing) {
      updateVenue(editing.id, payload);
      onSaved?.({ ...editing, ...payload, updatedAt: new Date().toISOString() });
    } else {
      const created = addVenue(payload);
      onSaved?.(created);
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? `Research: ${editing.name}` : 'Add candidate venue'}
      maxWidth="lg"
      footer={
        <>
          <SecondaryButton onClick={onClose}>Cancel</SecondaryButton>
          <PrimaryButton type="submit" form="venue-editor-form">
            {editing ? 'Save venue' : 'Add venue'}
          </PrimaryButton>
        </>
      }
    >
      <form id="venue-editor-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {error}
          </div>
        )}

        <div className="rounded-lg bg-[#FFFBEB] border border-[#FDE68A] px-3 py-2 text-xs text-[#92400E]">
          Only record verified prices, addresses, and listing statuses. Leave unknown details blank rather than estimating.
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <FieldLabel htmlFor="ven-name" required>Venue name</FieldLabel>
            <input id="ven-name" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} required />
          </div>
          <div>
            <FieldLabel htmlFor="ven-nbhd">Neighbourhood</FieldLabel>
            <input id="ven-nbhd" value={neighbourhood} onChange={(e) => setNeighbourhood(e.target.value)} placeholder="e.g. Kilimani, Karen, Westlands" className={inputClass} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <FieldLabel htmlFor="ven-cat">Category</FieldLabel>
            <input id="ven-cat" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Cafe, Rooftop, Restaurant" className={inputClass} />
          </div>
          <div>
            <FieldLabel htmlFor="ven-ver">Verification status</FieldLabel>
            <select id="ven-ver" value={verificationStatus} onChange={(e) => setVerificationStatus(e.target.value as VenueVerificationStatus)} className={inputClass}>
              {VENUE_VERIFICATION_STATUSES.map((vs) => <option key={vs} value={vs}>{vs}</option>)}
            </select>
          </div>
          <div>
            <FieldLabel htmlFor="ven-lst">Radaa Spots listing</FieldLabel>
            <select id="ven-lst" value={radaaListingStatus} onChange={(e) => setRadaaListingStatus(e.target.value as RadaaListingStatus)} className={inputClass}>
              {RADAA_LISTING_STATUSES.map((ls) => <option key={ls} value={ls}>{ls}</option>)}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <FieldLabel htmlFor="ven-addr">Address (verified only)</FieldLabel>
            <input id="ven-addr" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Leave blank until checked" className={inputClass} />
          </div>
          <div>
            <FieldLabel htmlFor="ven-url">Official website / social link</FieldLabel>
            <input id="ven-url" value={officialUrl} onChange={(e) => setOfficialUrl(e.target.value)} placeholder="https://..." className={inputClass} />
          </div>
        </div>

        <div>
          <FieldLabel htmlFor="ven-why">Why it is recommended</FieldLabel>
          <textarea id="ven-why" value={whyRecommended} onChange={(e) => setWhyRecommended(e.target.value)} placeholder="Concrete reason — standout atmosphere, dish, view, or value" className={textareaClass} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <FieldLabel htmlFor="ven-price">Price range (only if verified)</FieldLabel>
            <input id="ven-price" value={priceRange} onChange={(e) => setPriceRange(e.target.value)} placeholder="Leave blank if unverified" className={inputClass} />
          </div>
          <div>
            <FieldLabel htmlFor="ven-src">Research source</FieldLabel>
            <input id="ven-src" value={researchSource} onChange={(e) => setResearchSource(e.target.value)} placeholder="Menu URL, phone check, date verified" className={inputClass} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <FieldLabel htmlFor="ven-imgsrc">Image source</FieldLabel>
            <input id="ven-imgsrc" value={imageSource} onChange={(e) => setImageSource(e.target.value)} placeholder="Official page, press kit, original photo" className={inputClass} />
          </div>
          <div>
            <FieldLabel htmlFor="ven-imgperm">Image permission</FieldLabel>
            <input id="ven-imgperm" value={imagePermission} onChange={(e) => setImagePermission(e.target.value)} placeholder="Pending / DM approved / Owned" className={inputClass} />
          </div>
        </div>

        <div className="flex flex-wrap gap-5 pt-1">
          <label className="flex items-center gap-2 text-xs font-medium text-[#3F444D] cursor-pointer">
            <input
              type="checkbox"
              checked={visitedByRadaa}
              onChange={(e) => setVisitedByRadaa(e.target.checked)}
              className="w-4 h-4 accent-[var(--brand-accent)]"
            />
            Explicitly visited by Radaa
          </label>
          <label className="flex items-center gap-2 text-xs font-medium text-[#3F444D] cursor-pointer">
            <input
              type="checkbox"
              checked={workFriendlyChecked}
              onChange={(e) => setWorkFriendlyChecked(e.target.checked)}
              className="w-4 h-4 accent-[var(--brand-accent)]"
            />
            Work facilities checked (Wi-Fi, power, seating)
          </label>
        </div>

        <div>
          <FieldLabel htmlFor="ven-notes">Notes</FieldLabel>
          <textarea id="ven-notes" value={notes} onChange={(e) => setNotes(e.target.value)} className={textareaClass} />
        </div>
      </form>
    </Modal>
  );
}
