import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import prisma from '@/lib/db';
import { getSessionUser, resolveAdminUser } from '@/lib/auth';

const VALID_CATEGORIES = new Set(['TECHNICAL', 'CULTURAL', 'SPORTS', 'ACADEMIC', 'CAREER', 'OTHER']);

// GET /api/notices - Fetch event notices with live RSVP counts & caller registration status
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const includePast = searchParams.get('includePast') === '1';

    const cookieStore = await cookies();
    const sessionUser = await getSessionUser(cookieStore);
    const canIncludePast = includePast && sessionUser?.role === 'ADMIN';

    const now = new Date();
    const notices = await prisma.notice.findMany({
      where: canIncludePast
        ? undefined
        : {
            date: {
              gte: now,
            },
          },
      include: {
        _count: {
          select: { registrations: true },
        },
        ...(sessionUser
          ? {
              registrations: {
                where: {
                  OR: [
                    { userId: sessionUser.id },
                    { attendeeEmail: sessionUser.email.toLowerCase() },
                  ],
                },
                select: { id: true },
              },
            }
          : {}),
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    const formatted = notices.map((n) => {
      const { _count, registrations, ...rest } = n;
      return {
        ...rest,
        registrationCount: _count?.registrations ?? 0,
        isRegistered: Array.isArray(registrations) && registrations.length > 0,
      };
    });

    return NextResponse.json(formatted, {
      headers: {
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('Error fetching notices:', error);
    return NextResponse.json(
      { error: 'Failed to fetch notices' },
      { status: 500 }
    );
  }
}

// POST /api/notices - Add a new event notice (Admin only)
export async function POST(request) {
  try {
    const cookieStore = await cookies();
    const admin = await resolveAdminUser(request, cookieStore);
    if (!admin) {
      return NextResponse.json(
        { error: 'Unauthorized. Only admin users can post event notices.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const {
      title,
      description,
      category,
      date,
      venue,
      organizer,
      contact,
      isFeatured,
      capacity,
      image,
    } = body;

    if (!title?.trim() || !description?.trim() || !category || !date || !venue?.trim() || !organizer?.trim() || !contact?.trim()) {
      return NextResponse.json(
        { error: 'All fields (title, description, category, date, venue, organizer, contact) are required.' },
        { status: 400 }
      );
    }

    if (!VALID_CATEGORIES.has(category)) {
      return NextResponse.json({ error: 'Invalid event category.' }, { status: 400 });
    }

    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) {
      return NextResponse.json({ error: 'Invalid event date and time.' }, { status: 400 });
    }

    let parsedCapacity = null;
    if (capacity !== undefined && capacity !== null && capacity !== '') {
      const num = Number(capacity);
      if (!Number.isInteger(num) || num < 1 || num > 100000) {
        return NextResponse.json({ error: 'Capacity must be a positive integer.' }, { status: 400 });
      }
      parsedCapacity = num;
    }

    if (image && image.length > 1.5 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'Image size is too large. Maximum allowed size is 1MB.' },
        { status: 400 }
      );
    }

    const newNotice = await prisma.notice.create({
      data: {
        title: title.trim(),
        description: description.trim(),
        category,
        date: parsedDate,
        venue: venue.trim(),
        organizer: organizer.trim(),
        contact: contact.trim(),
        isFeatured: Boolean(isFeatured),
        capacity: parsedCapacity,
        image: image || null,
        userId: admin.id || null,
      },
    });

    return NextResponse.json(
      { ...newNotice, registrationCount: 0, isRegistered: false },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating notice:', error);
    return NextResponse.json(
      { error: 'Failed to create notice' },
      { status: 500 }
    );
  }
}
