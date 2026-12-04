import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { BuustProvider } from '@/lib/store';
import { AppShell } from '@/components/AppShell';
import './globals.css';
import '@/components/explore.css';
import '@/components/commerce.css';
export const metadata:Metadata={title:'Buust — 나만의 부산을 만나다',description:'부산의 장소를 발견하고, AI와 일정을 연결하고, 여행 이용권을 한 번에 준비하는 Buust 클라이언트 데모.',icons:{icon:'/assets/brand/symbol-lift.png'}};
export const viewport:Viewport={width:'device-width',initialScale:1,viewportFit:'cover',themeColor:'#f3eff8'};
export default function RootLayout({children}:{children:ReactNode}){return <html lang="ko"><body><BuustProvider><AppShell>{children}</AppShell></BuustProvider></body></html>}
