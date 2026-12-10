import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import prisma from '@/lib/db';
import { resolveAdminUser } from '@/lib/auth';

const VALID_CATEGORIES = new Set(['TECHNICAL', 'CULTURAL', 'SPORTS', 'ACADEMIC', 'CAREER', 'OTHER']);

// PATCH /api/notices/[id] - Update an existing event notice (Admin only)
export async function PATCH(request, { params }) {
  try {
    const cookieStore = await cookies();
    const admin = await resolveAdminUser(request, cookieStore);
    if (!admin) {
      return NextResponse.json(
        { error: 'Unauthorized. Only admin users can update notices.' },
        { status: 401 }
      );
    }

    const { id } = await params;
    const existing = await prisma.notice.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Event notice not found.' }, { status: 404 });
    }

    const body = await request.json();
    const updates = {};

    if (body.title !== undefined) {
      if (!String(body.title).trim()) {
        return NextResponse.json({ error: 'Title cannot be empty.' }, { status: 400 });
      }
      updates.title = String(body.title).trim();
    }
    if (body.description !== undefined) {
      if (!String(body.description).trim()) {
        return NextResponse.json({ error: 'Description cannot be empty.' }, { status: 400 });
      }
      updates.description = String(body.description).trim();
    }
    if (body.category !== undefined) {
      if (!VALID_CATEGORIES.has(body.category)) {
        return NextResponse.json({ error: 'Invalid category.' }, { status: 400 });
      }
      updates.category = body.category;
    }
    if (body.date !== undefined) {
      const parsedDate = new Date(body.date);
      if (Number.isNaN(parsedDate.getTime())) {
        return NextResponse.json({ error: 'Invalid date.' }, { status: 400 });
      }
      updates.date = parsedDate;
    }
    if (body.venue !== undefined) updates.venue = String(body.venue).trim();
    if (body.organizer !== undefined) updates.organizer = String(body.organizer).trim();
    if (body.contact !== undefined) updates.contact = String(body.contact).trim();
    if (body.isFeatured !== undefined) updates.isFeatured = Boolean(body.isFeatured);
    if (body.capacity !== undefined) {
      if (body.capacity === null || body.capacity === '') {
        updates.capacity = null;
      } else {
        const cap = Number(body.capacity);
        if (!Number.isInteger(cap) || cap < 1 || cap > 100000) {
          return NextResponse.json({ error: 'Capacity must be a positive integer.' }, { status: 400 });
        }
        updates.capacity = cap;
      }
    }
    if (body.image !== undefined) {
      if (body.image && body.image.length > 1.5 * 1024 * 1024) {
        return NextResponse.json({ error: 'Image size exceeds 1MB limit.' }, { status: 400 });
      }
      updates.image = body.image || null;
    }

    const updated = await prisma.notice.update({
      where: { id },
      data: updates,
      include: { _count: { select: { registrations: true } } },
    });

    const { _count, ...rest } = updated;
    return NextResponse.json({
      ...rest,
      registrationCount: _count?.registrations ?? 0,
    });
  } catch (error) {
    console.error('Error updating notice:', error);
    return NextResponse.json({ error: 'Failed to update notice.' }, { status: 500 });
  }
}

// DELETE /api/notices/[id] - Delete an event notice (Admin only)
export async function DELETE(request, { params }) {
  try {
    const cookieStore = await cookies();
    const admin = await resolveAdminUser(request, cookieStore);
    if (!admin) {
      return NextResponse.json(
        { error: 'Unauthorized. Only admin users can delete notices.' },
        { status: 401 }
      );
    }

    const { id } = await params;
    const existing = await prisma.notice.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Event notice not found.' }, { status: 404 });
    }

    await prisma.notice.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting notice:', error);
    return NextResponse.json({ error: 'Failed to delete notice.' }, { status: 500 });
  }
}
