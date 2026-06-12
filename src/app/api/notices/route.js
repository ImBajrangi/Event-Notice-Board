import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import prisma from '@/lib/db';
import { getSessionUser, verifyToken } from '@/lib/auth';

// GET /api/notices - Fetch all notices sorted by creation time (latest first)
export async function GET() {
  try {
    const now = new Date();
    const notices = await prisma.notice.findMany({
      where: {
        date: {
          gte: now,
        },
      },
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
    // 1. Try to authorize using JWT session from cookies
    const cookieStore = await cookies();
    let user = await getSessionUser(cookieStore);
    let userId = user ? user.id : null;

    // 2. If no session, check Authorization header fallback (allows backward compatibility / API posting)
    if (!user) {
      const authHeader = request.headers.get('Authorization');
      const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.substring(7) : null;
      
      if (token) {
        const verifiedToken = verifyToken(token);
        if (verifiedToken) {
          user = {
            id: verifiedToken.id,
            role: verifiedToken.role,
          };
          userId = user.id;
        } else {
          // If it's a raw passcode instead of JWT
          const adminPasscode = process.env.ADMIN_PASSCODE || 'admin123';
          if (token === adminPasscode) {
            user = { role: 'ADMIN' };
          }
        }
      }
    }

    // 3. Require user to be authorized and have ADMIN role
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized. Only admin users can post event notices.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { title, description, category, date, venue, organizer, contact, isFeatured, image } = body;

    // Validation
    if (!title || !description || !category || !date || !venue || !organizer || !contact) {
      return NextResponse.json(
        { error: 'All fields (title, description, category, date, venue, organizer, contact) are required.' },
        { status: 400 }
      );
    }

    // Server-side image size validation (approx 1.5MB base64 characters represents ~1.1MB binary)
    if (image && image.length > 1.5 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'Image size is too large. Maximum allowed size is 1MB.' },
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
        image: image || null,
        userId: userId,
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
