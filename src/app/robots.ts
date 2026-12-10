import type { MetadataRoute } from 'next';

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://quemydj.com';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/booth', '/discover', '/explore', '/events', '/venue', '/login'],
        disallow: ['/api/', '/admin/', '/dj/workstation', '/wallet', '/profile'],
      },
      {
        userAgent: 'Googlebot',
        allow: ['/', '/booth', '/discover', '/explore', '/events', '/venue', '/login'],
        disallow: ['/api/', '/admin/', '/dj/workstation', '/wallet', '/profile'],
      },
      {
        userAgent: 'GPTBot',
        allow: ['/', '/booth', '/discover', '/explore', '/events', '/venue'],
        disallow: ['/api/', '/admin/', '/dj/workstation', '/wallet', '/profile'],
      },
      {
        userAgent: 'OAI-SearchBot',
        allow: ['/', '/booth', '/discover', '/explore', '/events', '/venue'],
        disallow: ['/api/', '/admin/', '/dj/workstation', '/wallet', '/profile'],
      },
      {
        userAgent: 'ChatGPT-User',
        allow: ['/', '/booth', '/discover', '/explore', '/events', '/venue'],
        disallow: ['/api/', '/admin/', '/dj/workstation', '/wallet', '/profile'],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  };
}
