import { Poppins } from 'next/font/google';
import './globals.css';
import { Toasts } from '@/lib/ui';

const poppins = Poppins({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-poppins' });

export const metadata = {
  title: 'Rehabilitación Auditiva · Pilar Fiore',
  description: 'Programa Integral de Rehabilitación Auditiva',
  icons: { icon: '/icono.svg' },
};
export const viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="es" className={poppins.variable}>
      <body>
        {children}
        <Toasts />
      </body>
    </html>
  );
}
