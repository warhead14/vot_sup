import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['cyrillic', 'latin'] });

export const metadata: Metadata = {
  title: 'Вот Сап - Прокат горных лыж и сноубордов',
  description: 'Прокат горных лыж, сноубордов и снаряжения в Красноярске и Шерегеше',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru" className="light" style={{ colorScheme: 'light' }}>
      <body className={inter.className}>{children}</body>
    </html>
  );
}
