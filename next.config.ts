import type { NextConfig } from 'next';
import { GRPC_URL, WALRUS_AGGREGATOR } from './lib/config';

// Only this site, the Sui node and Walrus may be contacted.
const policy = [
  "default-src 'self'", "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'", "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:", "font-src 'self' data:", "worker-src 'self' blob:",
  `connect-src 'self' data: blob: ${GRPC_URL} ${GRPC_URL.replace(':443', '')} ${WALRUS_AGGREGATOR}`,
  "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'none'",
].join('; ');

const headers = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'no-referrer' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  ...(process.env.NODE_ENV === 'production' ? [{ key: 'Content-Security-Policy', value: policy }] : []),
];
const config: NextConfig = { poweredByHeader: false, headers: async () => [
    { source: '/:path*', headers },
    { source: '/ocr/:file*', headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000' }] },
  ] };
export default config;
