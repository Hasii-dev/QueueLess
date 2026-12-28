// Queue dates must follow the university's local day, not UTC.
// Using toISOString() (UTC) put early-morning Pakistan appointments
// on the previous day's queue.
const APP_TIMEZONE = process.env.APP_TIMEZONE || "Asia/Karachi";

const formatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: APP_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

// Returns YYYY-MM-DD in the app timezone for the given date/time.
const getQueueDate = (value) => formatter.format(new Date(value));

// Returns today's YYYY-MM-DD in the app timezone.
const getTodayQueueDate = () => formatter.format(new Date());

module.exports = { APP_TIMEZONE, getQueueDate, getTodayQueueDate };
