import { resolveClientIp } from './clientIp';

describe('resolveClientIp()', () => {
  it('uses the public peer and ignores a spoofed X-Forwarded-For', () => {
    expect(
      resolveClientIp({ peerAddress: '203.0.113.7', forwardedFor: '1.2.3.4' }),
    ).toBe('203.0.113.7');
  });

  it('uses the rightmost X-Forwarded-For entry when the peer is private', () => {
    expect(
      resolveClientIp({ peerAddress: '10.0.0.5', forwardedFor: 'a, b' }),
    ).toBe('b');
    expect(
      resolveClientIp({
        peerAddress: '172.18.0.2',
        forwardedFor: '9.9.9.9, 198.51.100.4',
      }),
    ).toBe('198.51.100.4');
  });

  it.each(['127.0.0.1', '::1', '192.168.1.10', '172.16.0.1', 'fd12::1', 'fc00::1'])(
    'treats %s as a trusted proxy peer',
    peerAddress => {
      expect(resolveClientIp({ peerAddress, forwardedFor: '198.51.100.4' })).toBe(
        '198.51.100.4',
      );
    },
  );

  it('does not treat 172.32.x.x as private', () => {
    expect(
      resolveClientIp({ peerAddress: '172.32.0.1', forwardedFor: '1.2.3.4' }),
    ).toBe('172.32.0.1');
  });

  it('strips the IPv6-mapped prefix from the peer', () => {
    expect(resolveClientIp({ peerAddress: '::ffff:203.0.113.7' })).toBe(
      '203.0.113.7',
    );
    expect(
      resolveClientIp({
        peerAddress: '::ffff:10.0.0.5',
        forwardedFor: '198.51.100.4',
      }),
    ).toBe('198.51.100.4');
  });

  it('falls back to the peer when X-Forwarded-For is missing', () => {
    expect(resolveClientIp({ peerAddress: '10.0.0.5' })).toBe('10.0.0.5');
    expect(resolveClientIp({ peerAddress: '10.0.0.5', forwardedFor: '' })).toBe(
      '10.0.0.5',
    );
  });

  it('skips empty X-Forwarded-For entries', () => {
    expect(
      resolveClientIp({ peerAddress: '10.0.0.5', forwardedFor: 'a, b, ,' }),
    ).toBe('b');
    expect(
      resolveClientIp({ peerAddress: '10.0.0.5', forwardedFor: ' , ' }),
    ).toBe('10.0.0.5');
  });

  it('keeps 127.0.0.1 when nothing is available', () => {
    expect(resolveClientIp({})).toBe('127.0.0.1');
  });
});
