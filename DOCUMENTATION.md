# System Architecture & Technical Workings Document

This document provides a comprehensive end-to-end guide to the workings of the **College Event Notice Board** system. It covers the database schema, security/authentication mechanism, client-side WebP image processing, notification system, performance considerations, and API architecture.

---

## 1. System Architecture Overview

The application is built on **Next.js 16 (App Router)** and utilizes a server-side SQLite database managed via the **Prisma ORM**. The styling is implemented purely through **CSS Modules** to form a high-contrast Neo-Brutalist design language ("Paper & Ink" DNA) without external CSS utilities like TailwindCSS.

```mermaid
graph TD
    Client[Next.js Client-Side App] -->|HTTPS Requests| API[Next.js API Routes /api/*]
    API -->|Prisma Client Queries| DB[(SQLite Database dev.db)]
    Client -->|Local Storage| Cache[SWR Client Cache]
    Client -->|Native OS Engine| Notifications[Browser Notification API]
```

---

## 2. Database Schema (Prisma & SQLite)

The backend SQLite database (`prisma/dev.db`) contains two primary models: `User` and `Notice`.

### 2.1 Schema Details (`prisma/schema.prisma`)
```prisma
datasource db {
  provider = "sqlite"
  url      = "file:./dev.db"
}

generator client {
  provider = "prisma-client-js"
}

model User {
  id        String   @id @default(uuid())
  email     String   @unique
  name      String
  password  String   // Hashed using PBKDF2
  role      String   @default("USER") // "USER" or "ADMIN"
  createdAt DateTime @default(now())
  notices   Notice[] // Relational array linking User to posted notices
}

model Notice {
  id          String   @id @default(uuid())
  title       String
  description String
  category    String   // TECHNICAL, CULTURAL, SPORTS, ACADEMIC, CAREER, OTHER
  date        DateTime // Event Date and Time
  venue       String
  organizer   String
  contact     String
  isFeatured  Boolean  @default(false)
  image       String?  // Holds compressed WebP base64 Data URL (Max 1MB)
  createdAt   DateTime @default(now())
  userId      String?  // Relational link to the poster's User.id
  user        User?    @relation(fields: [userId], references: [id])
}
```

---

## 3. User Authentication & Security

The notice board supports user registration, login, session validation, and logout. It separates users into standard `USER` permissions and administrative `ADMIN` permissions.

```
       Registration Form (Name, Email, Password, Admin Passcode)
                               |
                               v
                     [/api/auth/register]
                               |
            +------------------+------------------+
            | Passes passcode?                    | Does not pass passcode?
            v                                     v
       Role: ADMIN                            Role: USER
            |                                     |
            +------------------+------------------+
                               |
                               v
          Salt & Hash Password (PBKDF2-SHA512) -> Store in DB
                               |
                               v
             Generate JWT & Set HTTP-Only Cookie
```

### 3.1 Custom Cryptography (`src/lib/auth.js`)
To maintain a zero-dependency, highly secure, and lightweight configuration:
1. **Password Hashing**: Native `crypto.pbkdf2Sync` with a unique 16-byte random salt per user, applying `10,000` iterations of SHA-512. Password hashes are stored in the database in the format `salt:hash`.
2. **Password Verification**: On login, the database string is split, and the entered password is sync-hashed using the original salt. If the hashes match, the verification succeeds.
3. **Session Management (JWT)**: JSON Web Tokens are natively signed and verified using `crypto.createHmac('sha256', JWT_SECRET)`:
   - Tokens contain the user's `id`, `name`, `email`, and `role`, along with an expiration timestamp (`exp`) set to 7 days from generation.
   - Tokens are served as secure, HTTP-only, `sameSite: 'lax'` cookies named `token`. This mitigates Cross-Site Scripting (XSS) risks by preventing JavaScript scripts from reading session identifiers.

### 3.2 Authorization API Routes
- **`/api/auth/register` (POST)**: Validates input schemas (min 6-character password, email regex structure). Standard users register as `USER`. Posters can check "Register as Bulletin Poster" and supply the global admin passcode (`admin123` or custom `ADMIN_PASSCODE` environment variable) to get assigned the `ADMIN` role.
- **`/api/auth/login` (POST)**: Validates coordinates, queries database, verifies password, and issues the JWT token cookie.
- **`/api/auth/me` (GET)**: Decodes the JWT from request cookies and returns the active user session metadata.
- **`/api/auth/logout` (POST)**: Clears the JWT session cookie by setting its maxAge to `0`.

---

## 4. Notice Creation & Posting Workflow

Posting notices is secured. The application supports dual authorization validation methods to provide flexibility:

1. **Cookie Session Validation**: Reads the client's HTTP-only cookie and checks if the authenticated user has the role `ADMIN`.
2. **Bearer Token Authorization**: Extracts `Authorization: Bearer <passcode>` header. Validates if the token matches a valid JWT session or directly equals the configured `ADMIN_PASSCODE` (backward compatibility).

If either method succeeds and confirms `ADMIN` status, the notice is written to the SQLite database.

---

## 5. Client-Side WebP Image Processing Pipeline

To maintain high performance on lower-tier mobile hardware and prevent database bloat, the system features a client-side conversion and compression pipeline for event banners.

```
User selects image (PNG/JPG/WEBP) -> Max 10MB raw safety limit
                               |
                               v
             Load image file inside Image object
                               |
                               v
         Draw image onto offscreen Canvas context
            - Scale dimensions (Max 1200px width/height)
                               |
                               v
      Export via canvas.toDataURL('image/webp', 0.75)
                               |
                               v
            Verify final compressed WebP size <= 1MB
                               |
                               v
        Upload WebP Base64 string to /api/notices
```

### 5.1 Step-by-Step Execution:
1. **Raw File Pick**: An `<input type="file" accept="image/*">` is triggered within the neo-brutalist upload zone.
2. **Initial Safety Limit**: The system rejects files over 10MB to prevent browser crash risks during canvas initialization.
3. **Canvas Drawing**: The raw file is loaded into a browser `Image` element. An offscreen `<canvas>` is instantiated.
4. **Resolution Capping**: The image's aspect ratio is preserved while dimensions are capped to a maximum of `1200px` on its longest side.
5. **WebP Compression**: The canvas content is rendered to a base64 string using `canvas.toDataURL('image/webp', 0.75)` (converting the format and compressing details).
6. **WebP Size Validation**: The base64 character string is evaluated: `webpSizeBytes = Math.round(base64Content.length * 3 / 4)`. If the resulting size is > 1MB, it is rejected. Otherwise, it is saved in React state as a Data URL.
7. **Server-Side Validation**: `/api/notices/route.js` enforces a secondary guard, rejecting base64 payload strings that exceed `1.5 * 1024 * 1024` characters (~1.1MB).
8. **Rendering**: The stored Base64 WebP string is rendered natively inside standard HTML `<img>` elements via `src={notice.image}` across the feed, carousel, and modal pop-ups. All images are rendered using `object-fit: contain` to prevent any cropping.

---

## 6. Native Browser Notifications Engine

The application leverages the native web browser **Notification API** to alert users of new events in real-time.

1. **Permission States**:
   - **`default`**: Initial state. A styled **Enable Alerts** button is rendered in the dashboard header.
   - **`granted`**: The permission prompt was approved. The uploader page hides the alerts button to maintain clean bento grids.
   - **`denied`**: The permission prompt was dismissed or blocked. The button remains visible but non-clickable. Clicking it alerts the user with descriptive instructions on how to manually re-enable permissions in their browser configuration.
2. **New Event Detection (Polling Loop)**:
   - Inside `src/app/page.js`, a background polling cycle fires a fetch request to `/api/notices` every **15 seconds**.
   - To guarantee real-time updates and bypass browser or CDN caching, the request appends a unique timestamp (`/api/notices?t=Date.now()`) and specifies `{ cache: 'no-store' }`.
   - The system calculates the set difference of notice IDs between the fresh backend fetch and the existing state.
   - Any new notices trigger a native OS notification banner:
     ```javascript
     new Notification(notice.title, {
       body: `${notice.category} - ${notice.organizer}\nVenue: ${notice.venue}`,
       icon: '/favicon.ico',
       tag: notice.id
     });
     ```

---

## 7. Performance & Optimization Features

1. **Client-Side SWR (Stale-While-Revalidate) Cache (`src/lib/cache.js`)**:
   - Implements a caching strategy stored under `localStorage`.
   - Prevents Cumulative Layout Shift (CLS) on page loads by instantly rendering previously cached notices from storage before backend fetches complete.
2. **Render Decoupling (`content-visibility: auto`)**:
   - notice card elements utilize `content-visibility: auto` with `contain-intrinsic-size: 320px`.
   - The browser skips styling, layout, and paint computations for notice cards that are offscreen, maximizing scroll frames on low-powered mobile environments.
3. **Responsive Grid Architecture**:
   - Uses CSS Grid Modules to layout a bento pattern: 2/3 column layout on desktops, folding into a 1-column layout on mobile viewports.

---

## 8. Dynamic Event Expiry & Notice List Filtering

To ensure event notices do not remain displayed after their scheduled date and time has passed, the system employs a two-tier dynamic filtering mechanism.

### 8.1 Backend Database Filter
- Inside the GET handler in `/api/notices/route.js`, the query is constructed to automatically exclude past entries:
  ```javascript
  const now = new Date();
  const notices = await prisma.notice.findMany({
    where: {
      date: {
        gte: now
      }
    },
    orderBy: {
      createdAt: 'desc'
    }
  });
  ```
- This reduces database response payloads, saves bandwidth, and filters out stale events on the server level.

### 8.2 Client-Side Render Guard
- In `src/app/page.js`, a matching filter runs on the notices list inside the process-filters `useEffect` hook:
  ```javascript
  const now = new Date();
  const activeNotices = notices.filter(n => new Date(n.date) >= now);
  ```
- This secondary client guard prevents layout flashes or layout shift glitches by filtering out cached notices retrieved from `localStorage` before the background refresh completes.
- As the background polling loop runs every 15 seconds, notices whose event times pass are dynamically dropped from the UI lists (bulletins grid and featured carousel) in real-time.
