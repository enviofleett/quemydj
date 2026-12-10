import type { MetadataRoute } from 'next';

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://quemydj.com';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const routes = [
    { path: '', priority: 1.0, changeFrequency: 'daily' as const },
    { path: '/booth', priority: 0.9, changeFrequency: 'daily' as const },
    { path: '/discover', priority: 0.8, changeFrequency: 'daily' as const },
    { path: '/explore', priority: 0.8, changeFrequency: 'daily' as const },
    { path: '/events', priority: 0.8, changeFrequency: 'daily' as const },
    { path: '/venue', priority: 0.7, changeFrequency: 'weekly' as const },
    { path: '/login', priority: 0.5, changeFrequency: 'monthly' as const },
  ];

  return routes.map((route) => ({
    url: `${BASE_URL}${route.path}`,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
