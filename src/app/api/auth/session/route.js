import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getSessionUser } from '@/lib/auth';

export async function GET() {
  try {
    const cookieStore = await cookies();
    const user = await getSessionUser(cookieStore);
    if (!user) {
      return NextResponse.json(
        { authenticated: false, user: null },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }
    return NextResponse.json(
      { authenticated: true, user },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Session probe error:', error);
    return NextResponse.json({ authenticated: false, user: null }, { status: 500 });
  }
}
