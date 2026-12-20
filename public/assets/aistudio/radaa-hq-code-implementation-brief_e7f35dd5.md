# Radaa Growth HQ — follow-on code implementation

Work in the existing repository `chocolatepapi123/Radaa-HQ-` and preserve the existing application. Do not create a replacement app. Do not touch the Radaa consumer app repository.

## Product direction

The agreed 90-day mission is: **Prove the Nairobi growth and activity loop** — useful Nairobi discovery content → app visits → registration → meaningful first action → repeat use.

The six operating programmes are:
1. Audience & Brand
2. Discovery & Supply
3. Community & Social
4. Activation & Retention
5. Measurement
6. Experiences & Expansion

The official Radaa Google Play Store release should happen alongside MerchantHub after both products pass readiness gates. This is a digital product launch only. Do not add a physical launch event, venue booking, cocktails, banners, merchandise or event budget.

The importable workspace backup `radaa-hq-growth-reset-2026-12-20.json` contains the reorganised data and should be imported through Settings → Offline Storage & Full Backup → Import JSON backup. Preserve the user's local data by exporting a fresh full backup before importing.

## Code changes required

### 1. Keep default seed data aligned with the reset

Update `src/data/seedData.ts` and `src/data/executionSeeds.ts` so a fresh install uses the new mission, six programme pillars, realistic provisional 90-day targets, current seasonal period, and Play Store + MerchantHub readiness milestone. Do not restore the old 5,000 Instagram / 10,000 TikTok / 1,000 registration targets as the default 90-day plan. Use provisional targets: 100 registrations, 40 MAU, 50 meaningful first actions, 10 active partner relationships, 100 Instagram followers and 150 TikTok followers. Make clear that baselines need revalidation.

### 2. Correct GA4 status and language

In `src/hooks/useAnalyticsIntegrations.ts` and `api/_lib/integrationRegistry.ts`, GA4 is currently labelled `parked` and the setup guidance incorrectly says no Google tag is installed. The founder has confirmed that the GA4 property and code integration already exist. Do not create a new GA4 setup task or claim the tag is absent.

Represent GA4 as **configured / validation in progress** (use an existing supported status such as `pending` if there is no dedicated configured state). Update the description and guidance to say: existing GA4 property and code integration are in place; validate traffic-source attribution, registration events and conversion reporting. Do not label GA4 as live in Growth HQ unless a real reporting connector is implemented and verified.

### 3. Explain the Instagram analytics lock accurately

The current lock is a shared founder-session gate, not an Instagram-only connection status:
- `src/components/analytics/LiveAnalyticsSection.tsx` passes `locked={!hasToken}` to both Instagram and TikTok cards.
- `src/components/analytics/SourceDetailPanel.tsx` shows both social sources as locked when `!hasToken`.
- `useAnalyticsIntegrations.ts` stores the founder access token in React memory and requests both social sources through the server-side Windsor endpoints.

Do not bypass authentication or expose the Windsor API key. Improve the UI copy so it explains that Instagram and TikTok live metrics share the same founder-session unlock. After unlock, show each source's actual response independently. If Instagram remains absent after unlock, inspect `payload.sources.instagram`, the Windsor source mapping and available fields; do not mark it as disconnected merely because the session is locked.

### 4. Preserve data and storage safety

The workspace is localStorage-backed (`radaa_growth_hq_state_v1`), not Supabase-backed. Keep the existing import/export and media-vault behavior. Do not reset localStorage, delete user records, or replace existing content/partnerships/notes. If a schema migration is needed, make it additive and preserve IDs, attachments, media references, completed tasks and founder notes.

### 5. Product launch milestone

Keep Radaa Play Store and MerchantHub launch readiness as a project/product release with gates for:
- Play Console listing, signing, policy declarations and testing;
- stable Radaa production build;
- MerchantHub public workflows, onboarding and support;
- discovery and registration/activation checks;
- analytics validation and post-release measurement.

Do not assign a fixed launch date as a promise. March 2027 is a planning window only; release when gates are passed.

### 6. Validation

Run the existing TypeScript check and production build. Test importing the provided v5 backup in the existing app and confirm all original records remain, with the added programme grouping, seasonal queue and launch project. Check that GA4 is no longer described as unconfigured/absent, and that the shared social lock copy is accurate.
