/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@vinie/ui'],
  async redirects() {
    return [
      {
        source: '/dealer.html',
        destination: '/login',
        permanent: false,
      },
      {
        source: '/index.html',
        destination: '/login',
        permanent: false,
      },
    ]
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**' },
    ],
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...(config.resolve.alias || {}),
      'react-native$': 'react-native-web',
    }

    return config
  },
};

export default nextConfig;
