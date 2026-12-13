const DEFAULT_SOURCE_IP = '127.0.0.1';

function stripMappedPrefix(ip: string) {
  return ip.replace(/^::ffff:/i, '');
}

function isPrivateIPv4(ip: string) {
  const match = /^(\d{1,3})\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/.exec(ip);
  if (!match) {
    return false;
  }
  const first = Number(match[1]);
  const second = Number(match[2]);
  return (
    first === 127 ||
    first === 10 ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 192 && second === 168)
  );
}

function isPrivateIPv6(ip: string) {
  const lower = ip.toLowerCase();
  return lower === '::1' || /^f[cd][0-9a-f]{2}:/.test(lower);
}

function isLoopbackOrPrivate(ip: string) {
  return isPrivateIPv4(ip) || isPrivateIPv6(ip);
}

function rightmostForwardedFor(header: string | string[] | undefined) {
  const value = Array.isArray(header) ? header.join(',') : header;
  if (!value) {
    return undefined;
  }
  const entries = value
    .split(',')
    .map(entry => entry.trim())
    .filter(Boolean);
  return entries[entries.length - 1];
}

/**
 * X-Forwarded-For is only honored when the direct peer is a private/loopback
 * address (the trusted reverse proxy), and then only its rightmost entry,
 * since everything to its left was supplied by the client.
 */
export function resolveClientIp({
  peerAddress,
  forwardedFor,
}: {
  peerAddress?: string;
  forwardedFor?: string | string[];
}) {
  const peer = peerAddress ? stripMappedPrefix(peerAddress) : undefined;
  if (peer && !isLoopbackOrPrivate(peer)) {
    return peer;
  }
  const forwarded = rightmostForwardedFor(forwardedFor);
  if (peer && !forwarded) {
    return peer;
  }
  return forwarded ?? DEFAULT_SOURCE_IP;
}
