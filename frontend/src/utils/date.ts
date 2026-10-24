/**
 * Format ISO or UTC timestamps into user's local wall-clock time string.
 * Converts UTC server timestamps to local browser timezone (e.g. 03:26:21 AM).
 */
export const formatLocalTimestamp = (ts: string): string => {
  if (!ts) return '';
  // Ensure the timestamp is interpreted as UTC if missing explicit timezone offset
  const dateStr = ts.endsWith('Z') || ts.includes('+') ? ts : `${ts}Z`;
  const date = new Date(dateStr);
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });
};

export const formatLocalDateTime = (ts: string): string => {
  if (!ts) return '';
  const dateStr = ts.endsWith('Z') || ts.includes('+') ? ts : `${ts}Z`;
  const date = new Date(dateStr);
  return date.toLocaleString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });
};
