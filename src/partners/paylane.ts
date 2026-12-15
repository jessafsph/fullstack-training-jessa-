// PayLane payment partner client (inherited). Contract: docs/day05-paylane-brief.md
import type { Config } from '../config.js';

export interface ChargeResult {
  chargeId: string;
  status: string;
}

export async function createCharge(
  config: Pick<Config, 'paylaneUrl' | 'paylaneApiKey'>,
  input: { bookingId: number; amountCents: number },
): Promise<ChargeResult> {
  const res = await fetch(`${config.paylaneUrl}/charges`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${config.paylaneApiKey}`,
    },
    body: JSON.stringify({ reference: `booking-${input.bookingId}`, amount_cents: input.amountCents }),
  });
  const body = await res.json();
  return { chargeId: body.id, status: body.status };
}
