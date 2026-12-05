import { ImageResponse } from 'next/og';

export const size = {
  width: 180,
  height: 180,
};
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #14B8A6 0%, #0F766E 48%, #064E3B 100%)',
          borderRadius: '40px',
          position: 'relative',
        }}
      >
        <svg
          width="148"
          height="148"
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M19 46V21.5C19 19.567 20.567 18 22.5 18H33C38.523 18 43 22.029 43 27C43 31.971 38.523 36 33 36H26"
            stroke="#FFFFFF"
            strokeWidth="6.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M31.5 36L43.5 46"
            stroke="#6EE7B7"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <circle cx="46.5" cy="17.5" r="4.5" fill="#6EE7B7" />
        </svg>
      </div>
    ),
    {
      ...size,
    }
  );
}
