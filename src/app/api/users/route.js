import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import prisma from '@/lib/db';
import { resolveAdminUser } from '@/lib/auth';

// GET /api/users - List all registered user accounts (Admin only, password excluded)
export async function GET(request) {
  try {
    const cookieStore = await cookies();
    const admin = await resolveAdminUser(request, cookieStore);
    if (!admin) {
      return NextResponse.json(
        { error: 'Unauthorized. Only admin users can view registered users.' },
        { status: 401 }
      );
    }

    const [users, registrations] = await Promise.all([
      prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          createdAt: true,
          _count: { select: { notices: true } },
        },
      }),
      prisma.registration.findMany({
        select: {
          id: true,
          userId: true,
          attendeeEmail: true,
        },
      }),
    ]);

    const formatted = users.map((u) => {
      const emailLower = u.email.toLowerCase();
      const rsvpCount = registrations.filter(
        (r) => r.userId === u.id || r.attendeeEmail.toLowerCase() === emailLower
      ).length;
      const { _count, ...rest } = u;
      return {
        ...rest,
        noticesCount: _count?.notices ?? 0,
        rsvpCount,
      };
    });

    return NextResponse.json(
      { users: formatted },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Error fetching registered users:', error);
    return NextResponse.json(
      { error: 'Failed to load registered users.' },
      { status: 500 }
    );
  }
}
