import type {Metadata} from 'next';
import './globals.css';
import './corporate.css';
import './v26.css';
import './v27.css';
import './v28.css';
export const metadata:Metadata={title:'Hoardings, Station & Train Ads in Mumbai | AD Media OOH',description:'Hoardings, digital screens, station and local train media across Mumbai and MMR. See site photos, rates and dates, then request a quote.',icons:{icon:'/favicon.svg'}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en" className="corp"><body>{children}</body></html>;}
