const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Seeding notices database...');

  // Clear existing notices
  await prisma.notice.deleteMany();

  const notices = [
    {
      title: 'Mega Hackfest 2026',
      description: 'Join the ultimate 36-hour coding battle! Work in teams of 2-4 to build innovative solutions for real-world problems. Exciting prizes up to $5000, free food, and schwag for all participants. Open to all engineering students.',
      category: 'TECHNICAL',
      date: new Date('2026-07-15T09:00:00Z'),
      venue: 'Main Seminar Hall & CS Lab Annex',
      organizer: 'Computer Science & Engineering Dept',
      contact: 'cse-hackfest@college.edu',
      isFeatured: true,
      image: '/images/hackathon.png',
    },
    {
      title: 'Annual Cultural Fest - Rhythm 2026',
      description: 'Prepare to witness the grandest cultural celebration of the year! Experience band battles, dance competitions, art galleries, drama showdowns, and a live concert at the final night. Register to perform by June 30.',
      category: 'CULTURAL',
      date: new Date('2026-08-05T10:00:00Z'),
      venue: 'Open Air Theatre (OAT)',
      organizer: 'Student Cultural Committee',
      contact: 'rhythm-fest@college.edu',
      isFeatured: true,
      image: '/images/cultural.png',
    },
    {
      title: 'Inter-College Football Championship',
      description: 'Cheer for our home team as we host the annual district football championship. The tournament kicks off this weekend with a match against St. Jude\'s. Entry is free for all students with valid ID cards.',
      category: 'SPORTS',
      date: new Date('2026-06-25T15:00:00Z'),
      venue: 'Sports Arena Main Pitch',
      organizer: 'Physical Education Department',
      contact: 'sports-office@college.edu',
      isFeatured: false,
    },
    {
      title: 'Seminar on Generative AI Trends',
      description: 'A guest lecture by Dr. Alan V. Carter from Silicon Valley Labs. Topics include large language models, agentic workflows, ethical AI deployment, and future career landscapes in artificial intelligence. Q&A session to follow.',
      category: 'ACADEMIC',
      date: new Date('2026-06-20T14:00:00Z'),
      venue: 'Auditorium 2',
      organizer: 'AI Research Club & IQAC',
      contact: 'ai-club@college.edu',
      isFeatured: true,
      image: '/images/ai_seminar.png',
    },
    {
      title: 'TCS Campus Recruitment Drive',
      description: 'Tata Consultancy Services (TCS) is hiring for the role of Systems Engineer and Ninja Developer. Eligibility: Final year B.Tech, MCA, and M.Tech students with a CGPA > 7.0 and no active backlogs. Pre-placement talk starts at 9:30 AM.',
      category: 'CAREER',
      date: new Date('2026-06-18T09:30:00Z'),
      venue: 'Placement Cell & Seminar Hall 1',
      organizer: 'Training & Placement Office',
      contact: 'placements@college.edu',
      isFeatured: false,
    },
    {
      title: 'Workshop on Modern Web Architectures',
      description: 'Hands-on training session covering Next.js App Router, SSR, Server Actions, edge caching, and relational databases. Participants must bring their own laptops with Node.js and Git pre-installed.',
      category: 'TECHNICAL',
      date: new Date('2026-06-28T10:00:00Z'),
      venue: 'Advanced Lab, 3rd Floor',
      organizer: 'Web Dev Club',
      contact: 'webdev@college.edu',
      isFeatured: false,
    },
  ];

  for (const notice of notices) {
    const created = await prisma.notice.create({ data: notice });
    console.log(`- Created notice: ${created.title} (${created.category})`);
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
