import './globals.css';

export const metadata = {
  title: 'SteamTest — Online test platformasi',
  description: 'O\'quvchilar uchun online test platformasi',
  icons: { icon: '/icon-192.svg' },
};

export default function RootLayout({ children }) {
  return (
    <html lang="uz">
      <body>{children}</body>
    </html>
  );
}
