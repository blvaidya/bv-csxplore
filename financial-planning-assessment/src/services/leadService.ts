import { LeadFormPayload } from '../types/assessment';

export interface LeadSubmitResult {
  ok: boolean;
  mode: 'live' | 'demo';
  message: string;
}

const ENDPOINT_URL = (import.meta.env.VITE_LEAD_ENDPOINT_URL as string | undefined)?.trim() ?? '';

export function isLiveLeadEndpointConfigured(): boolean {
  return (
    ENDPOINT_URL.length > 0 &&
    ENDPOINT_URL.startsWith('https://') &&
    !ENDPOINT_URL.includes('YOUR_DEPLOYED_SCRIPT_ID')
  );
}

/**
 * Generates a lightweight client interaction token (timestamp + simple checksum)
 * used alongside honeypot & server-side Apps Script throttling to reject basic bot posts.
 */
export function buildClientToken(elapsedSeconds: number): string {
  const ts = Date.now();
  const raw = `${ts}:${Math.max(1, Math.round(elapsedSeconds))}:csx-fsa`;
  let hash = 0;
  for (let i = 0; i < raw.length; i += 1) {
    hash = (hash * 31 + raw.charCodeAt(i)) >>> 0;
  }
  return `${ts}.${hash.toString(36)}`;
}

export async function submitLead(payload: LeadFormPayload): Promise<LeadSubmitResult> {
  if (!isLiveLeadEndpointConfigured()) {
    // Graceful local/preview mode when Apps Script URL is not yet configured
    return {
      ok: true,
      mode: 'demo',
      message:
        'Detailed report unlocked! (Preview mode: configure VITE_LEAD_ENDPOINT_URL with your Google Apps Script Web App URL to save leads to your private Google Sheet.)',
    };
  }

  // Use text/plain to avoid unnecessary CORS preflight issues with Google Apps Script Web Apps
  const response = await fetch(ENDPOINT_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`Submission failed with status ${response.status}`);
  }

  let data: { ok?: boolean; message?: string } = {};
  try {
    data = (await response.json()) as { ok?: boolean; message?: string };
  } catch {
    // Apps Script redirects sometimes return opaque/empty JSON; treat HTTP 200 as success
    return {
      ok: true,
      mode: 'live',
      message: 'Thank you! Your detailed report is unlocked and your 1:1 consultation request has been received.',
    };
  }

  if (data.ok === false) {
    throw new Error(data.message || 'Unable to process your request. Please verify your details and try again.');
  }

  return {
    ok: true,
    mode: 'live',
    message:
      data.message ||
      'Thank you! Your detailed report is unlocked and your 1:1 consultation request has been received.',
  };
}
