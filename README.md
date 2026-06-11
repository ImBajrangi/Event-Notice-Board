# Campus Notice Board — Neobrutalist Bento Grid Layout

A modern, high-contrast, neobrutalist **College Event Notice Board** web application built with Next.js, Prisma, and a local SQLite database.

## Key Features

*   **Premium Neobrutalist Design System**: Standard-compliant light-theme UI using solid black borders (`2px`/`3px`), high-contrast ink-on-paper styling, flat offset shadow tokens, and micro-animations.
*   **Space-Efficient Bento Grid**: Compact, zero-wasted-space grid layout grouping:
    *   *Featured Carousel*: Automatic banner rotator with high-contrast indicator dots.
    *   *Bulletins Feed*: Filterable notice cards utilizing CSS column-spans.
    *   *Sticky Controls Card*: Category selectors, sorting controls, and search filters that remain floating in view while scrolling.
    *   *Sticky Stats Widget*: Live Campus Pulse metrics showing total bulletins and category breakdowns.
*   **Performance Optimization**:
    *   `localStorage` based client-side SWR (Stale-While-Revalidate) caching to prevent layout shifts (CLS) on page loads.
    *   `content-visibility: auto` rendering optimizations on feed lists to ensure smooth scrolling and low memory usage on lower-tier mobile hardware.
*   **Admin Console**: Secure admin dashboard (passcode protected: `admin123`) to post new notices with venues, times, and optional flyer images.

## Technology Stack

*   **Frontend Framework**: Next.js 16 (App Router, Turbopack)
*   **Styling**: Pure CSS & CSS Modules (vanilla design system, Tailwind-free)
*   **Database & ORM**: SQLite & Prisma Client v6
*   **Icons**: Lucide React

---

## Getting Started

### 1. Install Dependencies

Clone the project and install standard npm packages:
```bash
npm install
```

### 2. Configure & Seed Database

Ensure SQLite database schema is applied and populate with the default mock college notices:
```bash
# Push the schema definitions
npx prisma db push

# Seed the database with sample bulletins (Hackathon, Cultural fest, AI seminars)
npx prisma db seed
```

### 3. Start Development Server

Run the development server locally:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) inside your web browser.

---

## Database Schema Model

The local SQLite database holds a single table defined under `prisma/schema.prisma`:
```prisma
model Notice {
  id          String   @id @default(uuid())
  title       String
  description String
  category    String   // TECHNICAL, CULTURAL, SPORTS, ACADEMIC, CAREER, OTHER
  date        DateTime
  venue       String
  organizer   String
  image       String?  // Optional image flyer URL/path
  isFeatured  Boolean  @default(false)
  createdAt   DateTime @default(now())
}
```
