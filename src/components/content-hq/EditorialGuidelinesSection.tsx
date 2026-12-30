import React from 'react';
import { EDITORIAL_GUIDELINES, EDITORIAL_SERIES_META } from '../../data/contentHqSeeds';

export function EditorialGuidelinesSection() {
  return (
    <div className="space-y-6">
      <section className="bg-white border border-[#E3E6EB] rounded-xl p-5 sm:p-6 space-y-5">
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-[var(--brand-accent)]">Radaa Editorial Standards</div>
          <h2 className="text-xl font-bold text-[#0C0D0F] tracking-tight">
            {EDITORIAL_GUIDELINES.brandPositioning}
          </h2>
        </div>

        <div className="pt-4 border-t border-[#ECEEF2] space-y-1.5">
          <h3 className="text-sm font-bold text-[#0C0D0F]">Voice &amp; Tone</h3>
          <p className="text-sm text-[#3F444D] leading-relaxed max-w-3xl">
            {EDITORIAL_GUIDELINES.voice}
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        <section className="bg-white border border-[#E3E6EB] rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#0C0D0F]">Editorial Principles</h3>
          <ol className="divide-y divide-[#ECEEF2]">
            {EDITORIAL_GUIDELINES.principles.map((rule, idx) => (
              <li key={rule} className="py-2.5 flex items-start gap-3 text-sm text-[#3F444D]">
                <span className="font-mono-num text-xs font-semibold text-[#626975] mt-0.5 shrink-0 w-5">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span>{rule}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="bg-white border border-[#E3E6EB] rounded-xl p-5 space-y-5">
          <div>
            <h3 className="text-sm font-bold text-[#0C0D0F] mb-3">Visual Direction</h3>
            <ul className="divide-y divide-[#ECEEF2]">
              {EDITORIAL_GUIDELINES.visualDirection.map((item, idx) => (
                <li key={item} className="py-2.5 flex items-start gap-3 text-sm text-[#3F444D]">
                  <span className="font-mono-num text-xs font-semibold text-[var(--brand-accent)] mt-0.5 shrink-0 w-5">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-4 border-t border-[#ECEEF2] space-y-2">
            <h3 className="text-sm font-bold text-[#0C0D0F]">Research &amp; Fact-Check Guardrails</h3>
            <ul className="space-y-1.5 text-xs text-[#3F444D] leading-relaxed">
              <li>Never invent prices, addresses, opening hours, or venue details.</li>
              <li>Never claim Radaa visited a venue unless explicitly recorded on the venue card.</li>
              <li>Do not label a spot work-friendly without verifying Wi-Fi, seating, and power outlets.</li>
              <li>Prioritise venues already listed in the Radaa Spots database and flag unlisted venues clearly.</li>
              <li>Clearly disclose sponsored content and confirm image permission before scheduling.</li>
            </ul>
          </div>
        </section>
      </div>

      <section className="bg-white border border-[#E3E6EB] rounded-xl p-5 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-[#0C0D0F]">Spots Editorial Series Overview</h3>
          <p className="text-xs text-[#626975] mt-0.5">
            Four recurring formats powering discovery around Nairobi.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {EDITORIAL_SERIES_META.map((series, idx) => (
            <div key={series.name} className="pt-3 border-t border-[#ECEEF2] space-y-1.5">
              <div className="text-xs font-mono-num text-[#626975]">
                0{idx + 1}. {series.shortDesc}
              </div>
              <h4 className="text-base font-bold text-[#0C0D0F]">{series.name}</h4>
              <p className="text-xs text-[#3F444D] leading-relaxed">{series.angle}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
