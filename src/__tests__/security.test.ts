import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { IncomingMessage } from 'node:http';
import { hashClientIp, loadOrCreateSessionSecret } from '../../server/security.ts';

const SECRET = 'x'.repeat(32);

function requestFrom(forwardedFor: string | undefined, remote = '10.0.0.5'): IncomingMessage {
  const headers: Record<string, string> = {};
  if (forwardedFor !== undefined) headers['x-forwarded-for'] = forwardedFor;
  return { headers, socket: { remoteAddress: remote } } as unknown as IncomingMessage;
}

describe('client IP hashing', () => {
  afterEach(() => {
    delete process.env.OPENCITY_TRUST_PROXY;
  });

  it('ignores a spoofed X-Forwarded-For header unless the proxy is trusted', () => {
    const first = hashClientIp(requestFrom('1.1.1.1'), SECRET);
    const second = hashClientIp(requestFrom('2.2.2.2'), SECRET);
    expect(first).toBe(second);
  });

  it('uses the forwarded address when OPENCITY_TRUST_PROXY=1', () => {
    process.env.OPENCITY_TRUST_PROXY = '1';
    const first = hashClientIp(requestFrom('1.1.1.1'), SECRET);
    const second = hashClientIp(requestFrom('2.2.2.2'), SECRET);
    expect(first).not.toBe(second);
  });
});

describe('session secret', () => {
  let savedEnv: string | undefined;
  let savedNodeEnv: string | undefined;

  beforeEach(() => {
    savedEnv = process.env.OPENCITY_SESSION_SECRET;
    savedNodeEnv = process.env.NODE_ENV;
  });

  afterEach(() => {
    if (savedEnv === undefined) delete process.env.OPENCITY_SESSION_SECRET;
    else process.env.OPENCITY_SESSION_SECRET = savedEnv;
    process.env.NODE_ENV = savedNodeEnv;
  });

  it('uses the configured secret when one is set', () => {
    process.env.OPENCITY_SESSION_SECRET = SECRET;
    expect(loadOrCreateSessionSecret('/nonexistent/.session-secret')).toBe(SECRET);
  });

  it('refuses to start in production without a configured secret', () => {
    delete process.env.OPENCITY_SESSION_SECRET;
    process.env.NODE_ENV = 'production';
    expect(() => loadOrCreateSessionSecret('/nonexistent/.session-secret')).toThrow(/required/);
  });
});
