import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'NexoNotas',
  description: 'Cuaderno digital por clientes para asesorías contables',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
