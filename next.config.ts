import type { NextConfig } from 'next';

// Only this site, the Sui testnet node, Walrus and the Slush wallet may be contacted.
const policy = [
  "default-src 'self'", "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'", "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:", "font-src 'self' data:", "worker-src 'self' blob:",
  "connect-src 'self' data: blob: https://fullnode.testnet.sui.io https://aggregator.walrus-testnet.walrus.space https://api.slush.app",
  "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'none'",
].join('; ');

const headers = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'no-referrer' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  ...(process.env.NODE_ENV === 'production' ? [{ key: 'Content-Security-Policy', value: policy }] : []),
];
const config: NextConfig = { poweredByHeader: false, headers: async () => [{ source: '/:path*', headers }] };
export default config;
