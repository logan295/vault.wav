import Link from "next/link";
import { ArrowLeft, BookOpen, Home, Library, Play, Usb } from "lucide-react";
import { WompBrand } from "./womp-brand";
import "./library-pages.css";

export function LibraryPageShell({active,children}:{active:"usb"|"guide";children:React.ReactNode}) {
 return <div className="usb-platform">
  <aside className="usb-platform-sidebar"><Link href="/" className="womp-home-brand" aria-label=".womp home"><WompBrand/></Link>
   <nav aria-label="Main navigation"><Link href="/"><Home size={20}/>Home</Link><Link href="/?view=tracks"><Library size={20}/>Your Library</Link><Link href="/perform"><Play size={20}/>Perform<span>LAB</span></Link><Link href="/?view=laser">Visuals & lighting</Link><div className="usb-nav-heading">YOUR WORKSPACE</div><Link href="/local-library" aria-current={active==='usb'?'page':undefined}><Usb size={20}/>USB library</Link><Link href="/usb-guide" aria-current={active==='guide'?'page':undefined}><BookOpen size={20}/>USB guide</Link></nav>
   <div className="usb-sidebar-note"><Usb size={20}/><strong>Your music. Your drives.</strong><p>Connect your DJ USB and bring your collection into .womp.</p><Link href={active==='usb'?'/usb-guide':'/local-library'}>{active==='usb'?'How it works':'Open USB library'} →</Link></div>
  </aside>
  <main className="usb-platform-main"><header className="usb-platform-topbar"><Link href="/" aria-label="Back to library"><ArrowLeft size={20}/></Link><span>{active==='usb'?'Your Library / USB drives':'Help / USB guide'}</span><span className="usb-local-badge"><i/>On this Mac</span></header>{children}</main>
 </div>;
}
