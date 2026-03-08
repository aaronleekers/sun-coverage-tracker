import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Sun Coverage Tracker',
  description: 'Track when the sun will come back out using local GPS and weather data',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-theme="sunny">
      <body className="min-h-screen bg-gradient-to-br from-sky-400 via-sky-300 to-yellow-200">
        {children}
      </body>
    </html>
  );
}
