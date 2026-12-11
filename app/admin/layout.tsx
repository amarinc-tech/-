import type { Metadata } from 'next';
export const metadata: Metadata = {
 title: 'ระบบแอดมิน | ร้านไข่ไก่อิรชาด',
 description: 'จัดการร้านค้าและคำสั่งซื้อ ร้านไข่ไก่อิรชาด',
 manifest: '/admin.webmanifest',
 icons: { icon: '/icons/admin.svg', apple: '/icons/admin.svg' },
 appleWebApp: { capable: true, statusBarStyle: 'default', title: 'แอดมินร้านไข่' },
};
export default function AdminLayout({children}:{children:React.ReactNode}) { return children; }
