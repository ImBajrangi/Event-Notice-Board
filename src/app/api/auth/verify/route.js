import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const body = await request.json();
    const { passcode } = body;
    const adminPasscode = process.env.ADMIN_PASSCODE || 'admin123';

    if (passcode === adminPasscode) {
      return NextResponse.json({ authorized: true });
    }

    const isDefault = adminPasscode === 'admin123';
    const errorMsg = isDefault 
      ? 'Invalid passcode. Hint: admin123' 
      : 'Invalid passcode.';

    return NextResponse.json(
      { authorized: false, error: errorMsg },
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
