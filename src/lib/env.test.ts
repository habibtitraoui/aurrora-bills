import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { validateEnvironment } from './env';

const snapshot = { ...process.env };

function withEnv(patch: Record<string, string | undefined>, run: () => void) {
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    run();
  } finally {
    for (const key of Object.keys(patch)) {
      if (snapshot[key] === undefined) delete process.env[key];
      else process.env[key] = snapshot[key];
    }
  }
}

describe('environment validation', () => {
  it('accepts a complete development configuration', () => {
    withEnv(
      {
        DATABASE_URL: 'postgresql://postgres:postgres@127.0.0.1:5433/aurora',
        SMTP_PORT: '587',
        DATABASE_POOL_MAX: '10',
        STORAGE_PROVIDER: 'local',
      },
      () => assert.deepEqual(validateEnvironment().problems, []),
    );
  });

  it('rejects a DATABASE_URL that is not a postgres connection string', () => {
    withEnv({ DATABASE_URL: 'mysql://root@localhost/aurora' }, () => {
      const { problems } = validateEnvironment();
      assert.ok(problems.some((p) => p.includes('DATABASE_URL')));
    });
  });

  it('rejects out-of-range ports and pool sizes', () => {
    withEnv({ SMTP_PORT: '99999', DATABASE_POOL_MAX: '0' }, () => {
      const { problems } = validateEnvironment();
      assert.ok(problems.some((p) => p.includes('SMTP_PORT')));
      assert.ok(problems.some((p) => p.includes('DATABASE_POOL_MAX')));
    });
  });

  it('warns when SMTP credentials are half-configured', () => {
    withEnv({ SMTP_HOST: 'smtp.example.com', SMTP_USER: 'user', SMTP_PASSWORD: '' }, () => {
      const { warnings } = validateEnvironment();
      assert.ok(warnings.some((w) => w.includes('SMTP_USER')));
    });
  });
});
