import createNextIntlPlugin from 'next-intl/plugin';
import type { NextConfig } from 'next';

const withNextIntl = createNextIntlPlugin();

/*
 * Shared with lib/media/image-pipeline.ts's MAX_UPLOAD_BYTES via the
 * same MAX_UPLOAD_MB env var — both are Node code and can read it
 * directly. nginx's client_max_body_size (nginx/conf.d/neoweb.conf)
 * is a separate process reading a static config file and can't pull
 * from this env var without switching to nginx's envsubst-template
 * mechanism; keep it in sync by hand for now.
 */
const MAX_UPLOAD_MB = Number(process.env.MAX_UPLOAD_MB ?? 12);

const nextConfig: NextConfig = {
  productionBrowserSourceMaps: true,
  output: 'standalone',
  experimental: {
    serverActions: {
      bodySizeLimit: `${MAX_UPLOAD_MB}mb`,
    },
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
};

export default withNextIntl(nextConfig);