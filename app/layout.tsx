import './globals.css';
import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'ร้านไข่ไก่อิรชาด', description: 'เช็กราคาไข่ไก่และสั่งซื้อออนไลน์' };
export default function RootLayout({children}:{children:React.ReactNode}) {
 return <html lang="th"><body>{children}</body></html>;
}
