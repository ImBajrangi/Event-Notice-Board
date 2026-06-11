import "./globals.css";

export const metadata = {
  title: "Campus Event Notice Board | Stay Updated",
  description: "A premium real-time college event notice board and scheduler for academic seminars, cultural festivals, sports, placements, and coding hackathons.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}
