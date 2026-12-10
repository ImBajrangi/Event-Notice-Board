import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import prisma from '@/lib/db';
import { getSessionUser, resolveAdminUser } from '@/lib/auth';

// GET /api/notices/[id]/register - Get registration count, status, and (for admins) attendee roster
export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const notice = await prisma.notice.findUnique({
      where: { id },
      include: { _count: { select: { registrations: true } } },
    });
    if (!notice) {
      return NextResponse.json({ error: 'Event notice not found.' }, { status: 404 });
    }

    const cookieStore = await cookies();
    const user = await getSessionUser(cookieStore);
    const adminUser = await resolveAdminUser(request, cookieStore);

    let isRegistered = false;
    if (user) {
      const existing = await prisma.registration.findFirst({
        where: {
          noticeId: id,
          OR: [{ userId: user.id }, { attendeeEmail: user.email.toLowerCase() }],
        },
      });
      isRegistered = Boolean(existing);
    }

    let attendees = undefined;
    if (adminUser) {
      attendees = await prisma.registration.findMany({
        where: { noticeId: id },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          attendeeName: true,
          attendeeEmail: true,
          department: true,
          createdAt: true,
        },
      });
    }

    return NextResponse.json(
      {
        count: notice._count.registrations,
        capacity: notice.capacity,
        isRegistered,
        ...(attendees ? { attendees } : {}),
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Error fetching registrations:', error);
    return NextResponse.json({ error: 'Failed to fetch registrations.' }, { status: 500 });
  }
}

// POST /api/notices/[id]/register - Register / RSVP for an event
export async function POST(request, { params }) {
  try {
    const { id } = await params;
    const cookieStore = await cookies();
    const user = await getSessionUser(cookieStore);

    let body = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const attendeeName = (user?.name || body.name || '').trim();
    const attendeeEmail = (user?.email || body.email || '').trim().toLowerCase();
    const department = body.department ? String(body.department).trim().slice(0, 80) : null;

    if (!attendeeName || attendeeName.length < 2) {
      return NextResponse.json({ error: 'Attendee name is required.' }, { status: 400 });
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(attendeeEmail)) {
      return NextResponse.json({ error: 'Valid email address is required to RSVP.' }, { status: 400 });
    }

    const result = await prisma.$transaction(async (tx) => {
      const notice = await tx.notice.findUnique({ where: { id } });
      if (!notice) {
        return { status: 404, error: 'Event notice not found.' };
      }
      if (new Date(notice.date) < new Date()) {
        return { status: 400, error: 'Registration is closed because this event has already started.' };
      }

      const duplicate = await tx.registration.findUnique({
        where: {
          noticeId_attendeeEmail: {
            noticeId: id,
            attendeeEmail,
          },
        },
      });
      if (duplicate) {
        const count = await tx.registration.count({ where: { noticeId: id } });
        return { status: 200, registration: duplicate, count, alreadyRegistered: true };
      }

      const currentCount = await tx.registration.count({ where: { noticeId: id } });
      if (notice.capacity && currentCount >= notice.capacity) {
        return { status: 409, error: 'This event has reached full capacity.' };
      }

      const registration = await tx.registration.create({
        data: {
          noticeId: id,
          userId: user?.id || null,
          attendeeName,
          attendeeEmail,
          department,
        },
      });

      return { status: 201, registration, count: currentCount + 1, alreadyRegistered: false };
    });

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json(
      {
        success: true,
        count: result.count,
        isRegistered: true,
        alreadyRegistered: result.alreadyRegistered,
      },
      { status: result.status }
    );
  } catch (error) {
    console.error('RSVP registration error:', error);
    return NextResponse.json({ error: 'Failed to register for event.' }, { status: 500 });
  }
}

// DELETE /api/notices/[id]/register - Cancel RSVP
export async function DELETE(request, { params }) {
  try {
    const { id } = await params;
    const cookieStore = await cookies();
    const user = await getSessionUser(cookieStore);

    let email = user?.email?.toLowerCase() || '';
    if (!email) {
      const { searchParams } = new URL(request.url);
      email = (searchParams.get('email') || '').trim().toLowerCase();
    }

    if (!email) {
      return NextResponse.json({ error: 'Sign in or provide registered email to cancel RSVP.' }, { status: 400 });
    }

    await prisma.registration.deleteMany({
      where: {
        noticeId: id,
        OR: [
          ...(user ? [{ userId: user.id }] : []),
          { attendeeEmail: email },
        ],
      },
    });

    const count = await prisma.registration.count({ where: { noticeId: id } });
    return NextResponse.json({ success: true, count, isRegistered: false });
  } catch (error) {
    console.error('Cancel RSVP error:', error);
    return NextResponse.json({ error: 'Failed to cancel registration.' }, { status: 500 });
  }
}
