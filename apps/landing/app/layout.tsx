import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Vinie',
  description: 'AI-powered vehicle intelligence for dealership sales teams.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
