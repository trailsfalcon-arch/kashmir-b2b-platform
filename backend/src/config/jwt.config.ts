import { registerAs } from '@nestjs/config';

const insecureSecrets = new Set([
  'fallback-secret-change-this',
  'change-this-to-a-long-random-string',
]);

export default registerAs('jwt', () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32 || insecureSecrets.has(secret)) {
    throw new Error('JWT_SECRET must be set to a unique value of at least 32 characters');
  }

  return { secret, expiresIn: process.env.JWT_EXPIRY || '7d' };
});
