import { createMDX } from 'fumadocs-mdx/next';

const withMDX = createMDX();
const legacyBookSlugs = [
  'clean-code',
  '100-go-mistakes',
  'go-programming-language',
  'effective-typescript',
  'refactoring',
  'pragmatic-programmer',
  'you-dont-know-js-yet',
  'design-patterns',
  'software-engineers-guidebook',
  'crucial-conversations',
].join('|');

/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  async redirects() {
    return [
      { source: '/docs/books', destination: '/docs', permanent: true },
      {
        source: `/docs/books/:book(${legacyBookSlugs})/:path*`,
        destination: '/docs/:book/:path*',
        permanent: true,
      },
      {
        source: `/docs/books/:book(${legacyBookSlugs}).md`,
        destination: '/docs/:book.md',
        permanent: true,
      },
    ];
  },
};

export default withMDX(config);
