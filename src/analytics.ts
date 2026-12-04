/**
 * Website analytics: the only file that talks to PostHog. Pages call
 * `trackPage` (from the router) and `track` (for a few deliberate events).
 *
 * Consent (docs/operations/analytics.md, ADR 0003):
 * - no answer yet: page views are counted and nothing else. Nothing is
 *   stored in the browser; PostHog tells a day's visits apart with a code it
 *   computes on its servers and changes daily (`cookieless_mode: 'on_reject'`
 *   with `opt_out_capturing_by_default`). `before_send` cuts each page view
 *   down to `COUNT_PROPS`, so no browser, device, screen or click-id details
 *   leave the page, and drops every other event;
 * - Yes: PostHog keeps a browser identifier in localStorage and receives
 *   page views, page-leave times and the events below;
 * - No: nothing is sent. PostHog is not loaded, and if it already is,
 *   `before_send` drops every event.
 *
 * PostHog is bundled (the slim, no-external build) and loaded on demand, so
 * the CSP only needs `connect-src https://eu.i.posthog.com`.
 */
import type { PostHog } from 'posthog-js/dist/module.slim.no-external';

// The PostHog project token is a public browser identifier, not a secret.
// It is the "Renku Website" project's; `surface` tells Previously's events apart.
const TOKEN = 'phc_rTTOTmP5c7ZzNTKVMbVwEzmyofCP3dio7ZSI1Zavub6';
const HOST = 'https://eu.i.posthog.com';
const CONSENT_KEY = 'previously_analytics_consent';

export type Consent = 'yes' | 'no';

/** The events sent for visitors who chose Yes. Properties never hold free text a visitor typed. */
export interface Events {
  position_set: { show_id: string; up_next: string; placement: 'picker' | 'home' };
  clip_played: { show_id: string; clip_id: string; kind: string };
  recap_played: { show_id: string; up_to: string; placement: 'hero' | 'rail' | 'catchup' | 'videos' };
  catchup_mode: { show_id: string; mode: 'watch' | 'read' };
  youtube_clicked: { target: 'watch' | 'subscribe' | 'channel'; placement: string };
  ai_app_chosen: { app: string; placement: 'home' | 'ask' };
  ai_link_copied: { app: string; what: 'link' | 'claude_code'; placement: 'home' | 'ask' };
  ask_searched: { show_id: string; results: number; suggested: boolean };
}

/**
 * The only properties a page view keeps before a Yes: PostHog's own fields
 * for counting (token, ids, time, library) and the page itself. Anything
 * not listed, such as browser, device, screen, timezone, language, full
 * referrer or ad click ids, is removed before sending.
 */
const COUNT_PROPS = new Set([
  'token', 'distinct_id', '$device_id', '$session_id', '$window_id', '$pageview_id',
  '$cookieless_mode', '$process_person_profile', '$is_identified', '$config_defaults',
  '$lib', '$lib_version', '$insert_id', '$time', '$sent_at',
  // PostHog computes the daily code from this and does not store it; without it the event is dropped.
  '$raw_user_agent',
  '$current_url', '$host', '$pathname', '$referring_domain', 'title',
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term',
  'surface', 'section', 'show_id', 'item',
]);

let posthog: PostHog | null = null;
let loading: Promise<PostHog> | null = null;
let page: Record<string, string> | null = null;
let pagePath = '';
let started = false;
const listeners = new Set<() => void>();
let bannerOpen = false;

export function storedConsent(): Consent | null {
  try {
    const v = localStorage.getItem(CONSENT_KEY);
    return v === 'yes' || v === 'no' ? v : null;
  } catch {
    // Analytics stays off when browser storage is unavailable.
    return null;
  }
}

function load(): Promise<PostHog> {
  if (loading) return loading;
  loading = import('posthog-js/dist/module.slim.no-external').then(({ default: ph }) => {
    ph.init(TOKEN, {
      api_host: HOST,
      capture_pageview: false,
      capture_pageleave: true,
      // Project settings can switch these on remotely; the privacy notice promises they stay off.
      autocapture: false,
      enable_heatmaps: false,
      capture_dead_clicks: false,
      capture_performance: false,
      disable_session_recording: true,
      disable_surveys: true,
      advanced_disable_flags: true,
      persistence: 'localStorage',
      person_profiles: 'identified_only',
      cookieless_mode: 'on_reject',
      // Before an answer PostHog counts cookieless (its "declined" state); a
      // Yes switches it to the browser identifier.
      opt_out_capturing_by_default: true,
      before_send: (event) => {
        if (!event) return null;
        const choice = storedConsent();
        if (choice === 'no') return null;
        if (choice !== 'yes') {
          if (event.event !== '$pageview') return null;
          const kept: Record<string, unknown> = {};
          for (const [k, v] of Object.entries(event.properties)) if (COUNT_PROPS.has(k)) kept[k] = v;
          kept.$geoip_disable = true;
          event.properties = kept as typeof event.properties;
          delete event.$set;
          delete event.$set_once;
        }
        event.properties.surface = 'previously';
        return event;
      },
    });
    posthog = ph;
    return ph;
  });
  return loading;
}

function sendPage() {
  if (!posthog || !page) return;
  // The episode a visitor is about to watch goes with page views after a Yes only.
  const { up_next, ...counted } = page;
  posthog.capture('$pageview', storedConsent() === 'yes' ? page : counted);
}

/** Called once at startup: counts the visit (unless the answer was No) and asks if there is no answer. */
export function startAnalytics() {
  if (started) return;
  started = true;
  const choice = storedConsent();
  if (choice === null) setBanner(true);
  if (choice === 'no') return;
  void load().then((ph) => {
    if (choice === 'yes') ph.opt_in_capturing({ captureEventName: false });
    sendPage();
  });
}

/**
 * Stores an answer from the banner. The page in view was already counted
 * before the answer, so it is sent again only when a Yes follows a No
 * (nothing was sent for it then).
 */
export function choose(choice: Consent) {
  const before = storedConsent();
  try {
    localStorage.setItem(CONSENT_KEY, choice);
  } catch {
    return;
  }
  setBanner(false);
  if (choice === 'yes') {
    void load().then((ph) => {
      ph.opt_in_capturing();
      if (before === 'no') sendPage();
    });
  } else if (posthog) {
    // Removes PostHog's browser identifier; before_send drops everything from now on.
    posthog.opt_out_capturing();
  }
}

/** The router calls this on every location change, after the URL has changed. */
export function trackPage(props: Record<string, string>) {
  // React's StrictMode runs effects twice in development; one view per address.
  if (location.pathname === pagePath) return;
  pagePath = location.pathname;
  page = props;
  sendPage();
}

export function track<E extends keyof Events>(event: E, props: Events[E]) {
  if (!posthog || storedConsent() !== 'yes') return;
  posthog.capture(event, props, { transport: 'sendBeacon' });
}

/* ── the banner's open state, for the banner component and the footer link ── */

function setBanner(open: boolean) {
  bannerOpen = open;
  listeners.forEach((l) => l());
}
export const openConsent = () => setBanner(true);
export const isBannerOpen = () => bannerOpen;
export function onBannerChange(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
