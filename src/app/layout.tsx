import type { Metadata, Viewport } from 'next';
import './globals.css';
import { CueAppProvider } from '@/context/CueAppContext';
import { MainShell } from '@/components/layout/MainShell';
import { WhatsAppSupportButton } from '@/components/common/WhatsAppSupportButton';

export const metadata: Metadata = {
  title: 'QueMyDJ — Powered by Zenbeatz | Influence the DJ Playlist Live',
  description:
    'QueMyDJ connects guests at clubs, lounges, and social events directly to the DJ booth to request tracks, influence the live playlist, and shape the night.',
  keywords: [
    'QueMyDJ',
    'Zenbeatz',
    'live DJ requests',
    'club playlist',
    'nightlife',
    'DJ booth',
    'song requests',
  ],
  openGraph: {
    title: 'QueMyDJ — Powered by Zenbeatz | Influence the DJ Playlist Live',
    description:
      'Connect to the DJ booth at clubs, lounges, and social events. Request tracks, influence the live playlist, and shape the night.',
    type: 'website',
    siteName: 'QueMyDJ',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'QueMyDJ — Powered by Zenbeatz | Influence the DJ Playlist Live',
    description:
      'Connect to the DJ booth at clubs, lounges, and social events. Request tracks, influence the live playlist, and shape the night.',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'QueMyDJ',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Anton&family=DM+Mono:wght@400;500&family=DM+Sans:wght@400;500;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&family=Space+Grotesk:wght@400;500;600;700&display=swap"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('cuemydj_theme_mode_v1');if(t==='light'){document.documentElement.setAttribute('data-theme','light');document.documentElement.classList.add('theme-light');document.documentElement.classList.remove('dark');}else{document.documentElement.setAttribute('data-theme','dark');document.documentElement.classList.remove('theme-light');document.documentElement.classList.add('dark');}}catch(e){}})();`,
          }}
        />
      </head>
      <body
        suppressHydrationWarning
        className="font-sans bg-[var(--dj-bg-root)] text-[var(--dj-text-primary)] antialiased min-h-[100dvh] flex flex-col selection:bg-[#C7F464] selection:text-[#11110F] overflow-x-hidden transition-colors duration-200"
      >
        <CueAppProvider>
          <MainShell>{children}</MainShell>
          <WhatsAppSupportButton />
        </CueAppProvider>
      </body>
    </html>
  );
}
