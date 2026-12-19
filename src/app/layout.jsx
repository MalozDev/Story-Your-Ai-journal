import { cookies } from 'next/headers';
import Providers from '@/components/providers/Providers';
import Daypart from '@/components/shell/Daypart';
import PwaRegister from '@/components/pwa/PwaRegister';
import { DEFAULT_THEME, THEMES, THEME_COOKIE, isTheme } from '@/lib/themes';
import '@/styles/globals.css';

export const metadata = {
  title: {
    default: 'Story: your life, written as you live it',
    template: '%s · Story',
  },
  description:
    'A journal that asks you a few good questions every day and slowly writes the story of your whole life, in your own voice.',
  applicationName: 'Story',
  appleWebApp: { capable: true, title: 'Story', statusBarStyle: 'default' },
  formatDetection: { telephone: false },
};

async function currentTheme() {
  const value = (await cookies()).get(THEME_COOKIE)?.value;
  return isTheme(value) ? value : DEFAULT_THEME;
}

// The browser bar and installed-app title bar take the colour of the chosen template
export async function generateViewport() {
  return {
    width: 'device-width',
    initialScale: 1,
    viewportFit: 'cover',
    themeColor: THEMES[await currentTheme()].swatches[0],
  };
}

export default async function RootLayout({ children }) {
  const theme = await currentTheme();

  return (
    <html lang='en' data-theme={theme} suppressHydrationWarning>
      <head>
        <link rel='preconnect' href='https://fonts.googleapis.com' />
        <link rel='preconnect' href='https://fonts.gstatic.com' crossOrigin='' />
        <link
          rel='stylesheet'
          href='https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400;0,500;0,600;1,400&family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,500&family=Work+Sans:wght@400;500;600&display=swap'
        />
      </head>
      <body>
        <Daypart />
        <PwaRegister />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
