import { ImageResponse } from 'next/og';

export const alt = 'ReachFlow CRM — Mobile Leads, Follow-Ups & One-Click WhatsApp';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          background: 'linear-gradient(135deg, #042F2E 0%, #0F766E 52%, #065F46 100%)',
          color: '#FFFFFF',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '16px',
              background: 'rgba(255,255,255,0.14)',
              border: '2px solid rgba(255,255,255,0.28)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '34px',
              fontWeight: 800,
              color: '#6EE7B7',
            }}
          >
            R
          </div>
          <span style={{ fontSize: '32px', fontWeight: 700, letterSpacing: '-0.02em' }}>
            ReachFlow CRM
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '940px' }}>
          <div
            style={{
              fontSize: '60px',
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: '-0.03em',
            }}
          >
            Manage leads & follow up on Call or WhatsApp in one click.
          </div>
          <div style={{ fontSize: '26px', color: '#CCFBF1', lineHeight: 1.4 }}>
            Mobile-first pipeline tracker, overdue follow-up queue, and reusable WhatsApp scripts.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '1px solid rgba(255,255,255,0.2)',
            paddingTop: '24px',
            fontSize: '22px',
            color: '#A7F3D0',
          }}
        >
          <span>One-Click Call · One-Click WhatsApp · Daily Follow-Ups</span>
          <span>reach-flow-nine.vercel.app</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
