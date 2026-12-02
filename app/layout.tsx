import type {Metadata} from 'next';
import './globals.css';
import './corporate.css';
import './v26.css';
import './v27.css';
import './v28.css';
import './noir.css';
import './instant.css';
import './instant-hero.css';
import './instant-ai.css';
export const metadata:Metadata={title:'Instant by AD Media | Book Hoardings, Screens & Station Ads in Mumbai',description:'Hoardings, digital screens, station and local train media across Mumbai and MMR. See site photos, rates and dates, then request a quote.',icons:{icon:[{url:'/favicon.svg',type:'image/svg+xml'},{url:'/brand/instant-icon-32.png',sizes:'32x32',type:'image/png'}],apple:'/brand/instant-icon-180.png'}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en" className="corp" suppressHydrationWarning><body>{children}</body></html>;}
