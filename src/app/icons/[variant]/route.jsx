import { ImageResponse } from 'next/og';

// App icons, drawn at build time: an open book on a warm amber tile.
// /icons/192, /icons/512, /icons/maskable (512 with safe-zone padding), /icons/badge (monochrome)
const VARIANTS = {
  192: { size: 192, inset: 0.18 },
  512: { size: 512, inset: 0.18 },
  maskable: { size: 512, inset: 0.28, square: true },
  badge: { size: 96, inset: 0.1, badge: true },
};

export const dynamic = 'force-static';
export const generateStaticParams = () => Object.keys(VARIANTS).map((variant) => ({ variant }));

function Book({ size, color }) {
  return (
    <svg width={size} height={size} viewBox='0 0 24 24' fill='none' stroke={color} strokeWidth='1.6' strokeLinecap='round' strokeLinejoin='round'>
      <path d='M12 7v14' />
      <path d='M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z' />
    </svg>
  );
}

export async function GET(_request, { params }) {
  const { variant } = await params;
  const v = VARIANTS[variant];
  if (!v) return new Response('Not found', { status: 404 });

  const glyph = Math.round(v.size * (1 - v.inset * 2));

  const body = v.badge ? (
    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Book size={glyph} color='#ffffff' />
    </div>
  ) : (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: v.square ? 0 : v.size * 0.22,
        background: 'linear-gradient(145deg, #d39a5c 0%, #b5793b 55%, #8f5a2a 100%)',
      }}
    >
      <Book size={glyph} color='#fff8ee' />
    </div>
  );

  return new ImageResponse(body, { width: v.size, height: v.size });
}
