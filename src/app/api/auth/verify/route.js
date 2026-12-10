import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const body = await request.json();
    const { passcode } = body;
    const adminPasscode = process.env.ADMIN_PASSCODE || 'admin123';

    if (typeof passcode === 'string' && passcode === adminPasscode) {
      return NextResponse.json({ authorized: true });
    }

    return NextResponse.json(
      { authorized: false, error: 'Invalid admin passcode.' },
      { status: 401 }
    );
  } catch (error) {
    console.error('Error in passcode verification:', error);
    return NextResponse.json(
      { error: 'Failed to verify passcode' },
      { status: 500 }
    );
  }
}
