import { ImageResponse } from '@vercel/og';

export async function GET() {
  try {
    return new ImageResponse(
      <div
        style={{
          height: '100%',
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#f0f0f0',
          fontSize: '32px',
          fontWeight: 'bold',
        }}
      >
        Test Image
      </div>,
      {
        width: 800,
        height: 500,
      }
    );
  } catch (error) {
    console.error('Error generating test image:', error);
    return new Response('Failed to generate image', { status: 500 });
  }
}
