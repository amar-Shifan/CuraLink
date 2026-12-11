import crypto from 'node:crypto';
import { config } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

/**
 * Payment abstraction with two modes:
 *  - mock: no external call; the client shows a fake checkout with Pay / Fail buttons
 *  - razorpay: test-mode Razorpay orders created via the REST API, signature verified here
 */

/** Creates an order for `amount` rupees. Returns what the client needs to open checkout. */
export async function createOrder({ amount, receipt }) {
  if (config.PAYMENT_MODE === 'razorpay') {
    const auth = Buffer.from(`${config.RAZORPAY_KEY_ID}:${config.RAZORPAY_KEY_SECRET}`).toString('base64');
    const res = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
      // Razorpay works in paise
      body: JSON.stringify({ amount: Math.round(amount * 100), currency: 'INR', receipt }),
    });
    const data = await res.json();
    if (!res.ok) throw new AppError(502, data?.error?.description || 'Could not create payment order');
    return { mode: 'razorpay', orderId: data.id, amount: data.amount, currency: 'INR', keyId: config.RAZORPAY_KEY_ID };
  }

  return {
    mode: 'mock',
    orderId: `mock_order_${crypto.randomBytes(8).toString('hex')}`,
    amount: Math.round(amount * 100),
    currency: 'INR',
  };
}

/**
 * Verifies a payment. For Razorpay, the signature is HMAC_SHA256(order_id|payment_id, secret):
 * only someone with our secret could produce it, so the client can't fake a payment.
 * For mock mode we trust the client's success flag, but ONLY while PAYMENT_MODE=mock.
 */
export function verifyPayment({ orderId, paymentId, signature, mockSuccess }) {
  if (config.PAYMENT_MODE === 'razorpay') {
    if (!paymentId || !signature) return { ok: false };
    const expected = crypto
      .createHmac('sha256', config.RAZORPAY_KEY_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');
    const a = Buffer.from(expected);
    const b = Buffer.from(String(signature));
    const ok = a.length === b.length && crypto.timingSafeEqual(a, b);
    return { ok, paymentId, signature };
  }

  return { ok: mockSuccess === true, paymentId: `mock_pay_${crypto.randomBytes(8).toString('hex')}` };
}
