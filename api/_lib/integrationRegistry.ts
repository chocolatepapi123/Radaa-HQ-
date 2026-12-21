import type { IntegrationSlotInfo } from '../../src/types/analyticsIntegrations.js';

export const RADAA_PRODUCT_EVENTS = [
  {
    name: 'user_signed_up',
    category: 'Acquisition',
    description: 'New consumer account registration completed in the Radaa app.',
  },
  {
    name: 'event_viewed',
    category: 'Discovery',
    description: 'User opens a Nairobi event detail card.',
  },
  {
    name: 'event_saved',
    category: 'Discovery',
    description: 'User bookmarks an event to visit or share later.',
  },
  {
    name: 'spot_viewed',
    category: 'Discovery',
    description: 'User views a restaurant, club, cafe, or hangout spot profile.',
  },
  {
    name: 'rada_created',
    category: 'Social planning',
    description: 'User creates a Rada plan or recommendation post.',
  },
  {
    name: 'outing_created',
    category: 'Social planning',
    description: 'User initiates a group outing plan with friends.',
  },
  {
    name: 'outing_joined',
    category: 'Social planning',
    description: 'Invited or discovering user joins an active outing.',
  },
  {
    name: 'listing_shared',
    category: 'Viral loop',
    description: 'User shares an event or spot link outside Radaa (e.g. WhatsApp/IG).',
  },
  {
    name: 'user_returned',
    category: 'Retention',
    description: 'Returning active session by an existing registered user.',
  },
] as const;

export function buildIntegrationSlots(opts: {
  windsorConfigured: boolean;
  accessGateConfigured: boolean;
}): IntegrationSlotInfo[] {
  const readyLabel =
    opts.windsorConfigured && opts.accessGateConfigured
      ? 'Connected via Windsor.ai'
      : !opts.accessGateConfigured
        ? 'Needs RADAA_HQ_ACCESS_TOKEN'
        : 'Needs WINDSOR_API_KEY';

  const socialStatus =
    opts.windsorConfigured && opts.accessGateConfigured ? 'ready' : 'pending';

  return [
    {
      id: 'instagram',
      name: 'Instagram',
      provider: 'Windsor.ai',
      connectorId: 'instagram',
      accountName: 'radaa_app',
      accountId: '17841435685147620',
      category: 'social',
      status: socialStatus,
      statusLabel: readyLabel,
      description:
        'Live read-only metrics for @radaa_app including follower snapshots, daily reach, views, likes, comments, and shares.',
      setupGuidance:
        opts.windsorConfigured && opts.accessGateConfigured
          ? 'Connected via server-side Windsor proxy. Select a period and click Refresh in Live Overview.'
          : 'Configure WINDSOR_API_KEY and RADAA_HQ_ACCESS_TOKEN in Vercel environment variables.',
    },
    {
      id: 'tiktok_organic',
      name: 'TikTok',
      provider: 'Windsor.ai',
      connectorId: 'tiktok_organic',
      accountName: 'radaa',
      accountId: '_000LlZ5MSgy8m6HTG471Gad0HHT8fLVE56b',
      category: 'social',
      status: socialStatus,
      statusLabel: readyLabel,
      description:
        'Live read-only metrics for @radaa including total follower snapshot, video views, likes, comments, shares, and profile views.',
      setupGuidance:
        opts.windsorConfigured && opts.accessGateConfigured
          ? 'Connected via server-side Windsor proxy. Select a period and click Refresh in Live Overview.'
          : 'Configure WINDSOR_API_KEY and RADAA_HQ_ACCESS_TOKEN in Vercel environment variables.',
    },
    {
      id: 'facebook_page',
      name: 'Facebook Page',
      provider: 'Windsor.ai / Meta',
      connectorId: 'facebook_organic',
      category: 'social',
      status: 'pending',
      statusLabel: 'Pending',
      description:
        'Slot prepared for Radaa Facebook Page reach, followers, and post engagement once connected separately.',
      setupGuidance:
        'Connect the Facebook Page source in Windsor.ai and add its verified account ID to the server allowlist when ready.',
    },
    {
      id: 'x_twitter',
      name: 'X / Twitter',
      provider: 'X API / Windsor.ai',
      category: 'social',
      status: 'pending',
      statusLabel: 'Pending',
      description:
        'Slot prepared for @radaa_app X follower growth, impressions, and replies once account connection is completed separately.',
      setupGuidance:
        'Keep tracking X followers manually in Insights until X integration credentials are added separately.',
    },
    {
      id: 'google_analytics_4',
      name: 'Google Analytics 4',
      provider: 'Windsor.ai · Google',
      connectorId: 'googleanalytics4',
      accountName: 'radaa.app',
      accountId: '570771466',
      category: 'web',
      status: socialStatus,
      statusLabel: readyLabel,
      description:
        'Live read-only website metrics for radaa.app (property 570771466): active users, new users, sessions, traffic sources, top pages, events, and conversions.',
      setupGuidance:
        opts.windsorConfigured && opts.accessGateConfigured
          ? 'Connected via server-side Windsor proxy (link_6b2364652b7081918daeac8eb8c90b3c). Uses separate aggregate & breakdown queries.'
          : 'Configure WINDSOR_API_KEY and RADAA_HQ_ACCESS_TOKEN in server environment variables.',
    },
    {
      id: 'google_search_console',
      name: 'Google Search Console',
      provider: 'Google',
      connectorId: 'searchconsole',
      category: 'search',
      status: 'parked',
      statusLabel: 'Pending · Parked',
      description:
        'Organic Nairobi search impressions, clicks, and top discovery queries for radaa.app.',
      setupGuidance:
        'Parked per founder instruction. Connect after domain verification and analytics rollout.',
    },
    {
      id: 'radaa_product_analytics',
      name: 'Radaa Product Analytics',
      provider: 'First-Party Telemetry',
      category: 'product',
      status: 'not_implemented',
      statusLabel: 'Not yet implemented',
      description:
        'First-party in-app product events tracking signups, discovery, outings, shares, and retention inside the consumer app.',
      setupGuidance:
        'Not yet connected. Requires instrumentation inside the consumer Radaa app before live figures appear here.',
      plannedEvents: RADAA_PRODUCT_EVENTS,
    },
  ];
}
