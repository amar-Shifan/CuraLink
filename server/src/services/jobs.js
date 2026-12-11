import { expireStaleHolds } from './slots.service.js';

let timer = null;

/** Runs the hold-expiry job every minute (slots are also cleaned lazily on read). */
export function startJobs() {
  if (timer) return;
  timer = setInterval(async () => {
    try {
      const n = await expireStaleHolds();
      if (n) console.log(`⏱️  Expired ${n} unpaid appointment hold(s)`);
    } catch (err) {
      console.error('Hold expiry job failed:', err.message);
    }
  }, 60_000);
  timer.unref(); // don't keep the process alive just for this timer
}

export function stopJobs() {
  clearInterval(timer);
  timer = null;
}
