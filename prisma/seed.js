const crypto = require('crypto');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex');
  return `${salt}:${hash}`;
}

function daysFromNow(days, hour = 10, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  return d;
}

async function main() {
  console.log('Seeding college event notice board database...');

  // Seed default Admin and Student demo accounts if not already present
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@college.edu' },
    update: {},
    create: {
      name: 'Campus Events Admin',
      email: 'admin@college.edu',
      password: hashPassword('Admin@123'),
      role: 'ADMIN',
    },
  });

  const studentUser = await prisma.user.upsert({
    where: { email: 'student@college.edu' },
    update: {},
    create: {
      name: 'Aarav Sharma',
      email: 'student@college.edu',
      password: hashPassword('Student@123'),
      role: 'USER',
    },
  });

  // Clear existing notices & registrations for clean seed
  await prisma.registration.deleteMany();
  await prisma.notice.deleteMany();

  const notices = [
    {
      title: 'Mega Hackfest 2026',
      description:
        'Join the ultimate 36-hour coding battle! Work in teams of 2-4 to build innovative solutions for real-world problems. Exciting prizes up to ₹1,00,000, meals, and schwag for all participants. Open to all engineering students.',
      category: 'TECHNICAL',
      date: daysFromNow(5, 9, 0),
      venue: 'Main Seminar Hall & CS Lab Annex',
      organizer: 'Computer Science & Engineering Dept',
      contact: 'cse-hackfest@college.edu',
      isFeatured: true,
      capacity: 120,
      image: '/images/hackathon.webp',
      userId: adminUser.id,
    },
    {
      title: 'Annual Cultural Fest - Rhythm',
      description:
        'Witness the grandest cultural celebration of the semester! Experience band battles, dance competitions, art galleries, drama showdowns, and a live concert on the final night. Register to perform or attend.',
      category: 'CULTURAL',
      date: daysFromNow(11, 17, 30),
      venue: 'Open Air Theatre (OAT)',
      organizer: 'Student Cultural Committee',
      contact: 'rhythm-fest@college.edu',
      isFeatured: true,
      capacity: 500,
      image: '/images/cultural.webp',
      userId: adminUser.id,
    },
    {
      title: 'Inter-College Football Championship',
      description:
        'Cheer for our home team as we host the annual inter-college football championship. The tournament kicks off this weekend with a match against St. Jude\'s. Entry is free for all students with valid ID cards.',
      category: 'SPORTS',
      date: daysFromNow(7, 15, 30),
      venue: 'Sports Arena Main Pitch',
      organizer: 'Physical Education Department',
      contact: 'sports-office@college.edu',
      isFeatured: false,
      capacity: 250,
      userId: adminUser.id,
    },
    {
      title: 'Seminar on Generative AI Trends',
      description:
        'Guest lecture by Dr. Alan V. Carter on large language models, agentic workflows, multimodal systems, and future career landscapes in artificial intelligence. Includes live Q&A and project clinic.',
      category: 'ACADEMIC',
      date: daysFromNow(3, 14, 0),
      venue: 'Auditorium 2',
      organizer: 'AI Research Club & IQAC',
      contact: 'ai-club@college.edu',
      isFeatured: true,
      capacity: 180,
      image: '/images/ai_seminar.webp',
      userId: adminUser.id,
    },
    {
      title: 'Campus Recruitment & Career Drive',
      description:
        'Systems Engineer and Full-Stack Developer hiring drive. Eligibility: Final-year B.Tech, MCA, and M.Tech students with CGPA >= 7.0 and no active backlogs. Pre-placement talk starts at 9:30 AM.',
      category: 'CAREER',
      date: daysFromNow(14, 9, 30),
      venue: 'Placement Cell & Seminar Hall 1',
      organizer: 'Training & Placement Office',
      contact: 'placements@college.edu',
      isFeatured: false,
      capacity: 150,
      userId: adminUser.id,
    },
    {
      title: 'Workshop on Modern Web Architectures',
      description:
        'Hands-on training session covering Next.js App Router, SSR, edge caching, and SQLite/Prisma performance engineering. Bring your own laptop with Node.js and Git pre-installed.',
      category: 'TECHNICAL',
      date: daysFromNow(19, 10, 30),
      venue: 'Advanced Lab, 3rd Floor',
      organizer: 'Web Dev Club',
      contact: 'webdev@college.edu',
      isFeatured: false,
      capacity: 60,
      userId: adminUser.id,
    },
  ];

  const createdNotices = [];
  for (const notice of notices) {
    const created = await prisma.notice.create({ data: notice });
    createdNotices.push(created);
    console.log(`- Created notice: ${created.title} (${created.category})`);
  }

  // Seed a sample RSVP for the student account
  if (createdNotices[0]) {
    await prisma.registration.create({
      data: {
        noticeId: createdNotices[0].id,
        userId: studentUser.id,
        attendeeName: studentUser.name,
        attendeeEmail: studentUser.email,
        department: 'CSE',
      },
    });
  }

  console.log('Database seeding completed!');
}

main()
  .catch((e) => {
    console.error('Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
