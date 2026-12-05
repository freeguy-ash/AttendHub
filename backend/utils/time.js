const TZ = process.env.TZ_NAME || 'Asia/Kolkata';

// "YYYY-MM-DD" for today in the college's timezone
const todayStr = () => new Date().toLocaleDateString('en-CA', { timeZone: TZ });

// upcoming / active / expired, decided with the SERVER clock
function timeStatus(test, nowMs = Date.now()) {
  if (nowMs < new Date(test.start_time).getTime()) return 'upcoming';
  if (nowMs > new Date(test.expiry_time).getTime()) return 'expired';
  return 'active';
}

module.exports = { todayStr, timeStatus };
