import { NextResponse } from 'next/server';
import prisma from '@/lib/db';

// GET /api/notices - Fetch all notices sorted by creation time (latest first)
export async function GET() {
  try {
    const notices = await prisma.notice.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    });
    
    // Set caching headers for performance
    return NextResponse.json(notices, {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=30',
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

// POST /api/notices - Add a new event notice
export async function POST(request) {
  try {
    const body = await request.json();
    const { title, description, category, date, venue, organizer, contact, isFeatured } = body;

    // Validation
    if (!title || !description || !category || !date || !venue || !organizer || !contact) {
      return NextResponse.json(
        { error: 'All fields (title, description, category, date, venue, organizer, contact) are required.' },
        { status: 400 }
      );
    }

    const newNotice = await prisma.notice.create({
      data: {
        title,
        description,
        category,
        date: new Date(date),
        venue,
        organizer,
        contact,
        isFeatured: Boolean(isFeatured),
      },
    });

    return NextResponse.json(newNotice, { status: 201 });
  } catch (error) {
    console.error('Error creating notice:', error);
    return NextResponse.json(
      { error: 'Failed to create notice' },
      { status: 500 }
    );
  }
}
