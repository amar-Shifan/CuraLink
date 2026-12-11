// Loads Razorpay's checkout script on demand (only when PAYMENT_MODE=razorpay on the server).
let scriptPromise = null;

export function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve(window.Razorpay);
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(window.Razorpay);
      script.onerror = () => {
        scriptPromise = null;
        reject(new Error('Could not load Razorpay checkout'));
      };
      document.body.appendChild(script);
    });
  }
  return scriptPromise;
}

/**
 * Opens Razorpay checkout and resolves with { razorpay_order_id, razorpay_payment_id,
 * razorpay_signature } on success. The server verifies the signature.
 */
export async function openRazorpayCheckout({ order, user, description }) {
  const Razorpay = await loadRazorpay();
  return new Promise((resolve, reject) => {
    const rzp = new Razorpay({
      key: order.keyId,
      amount: order.amount,
      currency: order.currency,
      order_id: order.orderId,
      name: 'CuraLink',
      description,
      prefill: { name: user.name, email: user.email },
      theme: { color: '#0d9488' },
      handler: resolve,
      modal: { ondismiss: () => reject(new Error('Payment cancelled')) },
    });
    rzp.on('payment.failed', (resp) => reject(new Error(resp.error?.description || 'Payment failed')));
    rzp.open();
  });
}
