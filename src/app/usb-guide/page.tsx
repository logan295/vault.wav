import Link from "next/link";
import { BookOpen, Check, Usb } from "lucide-react";
import { LibraryPageShell } from "@/components/library-page-shell";

const formats=[['WAV','Lossless PCM audio'],['AIFF / AIF','Lossless PCM audio'],['FLAC','Lossless compressed audio'],['MP3','Compressed audio'],['M4A / AAC','Compressed audio']];
const metadata=['Title, artist, album and track duration','BPM, musical key and first-beat position','Hot Cues, Memory Cues and saved loops','Exported Rekordbox playlist membership','Beatgrid and matching analysis information'];
export default function UsbGuidePage(){
 return <LibraryPageShell active="guide">
  <header className="usb-page-hero"><div className="usb-hero-art"><BookOpen/></div><div><small>The .womp guide</small><h1>Bring your USB. Keep your flow.</h1><p>Everything you need to connect your DJ library, find your music and start playing.</p><div className="usb-hero-stats"><span>Local music</span><span>Rekordbox exports</span><span>Five audio formats</span></div></div></header>
  <div className="usb-page-body">
   <nav className="usb-guide-jumps" aria-label="Guide sections"><a href="#get-started">Get started</a><a href="#formats">Audio formats</a><a href="#rekordbox">Rekordbox data</a><a href="#questions">Common questions</a></nav>
   <section id="get-started" className="usb-guide-steps" aria-label="Getting started">{[['Connect your drive','Plug your exported DJ USB into this Mac. Wait for the drive to appear in Finder.'],['Build your collection','Womp scans USB drives automatically. To change the selection or refresh tracks, open USB library and choose Save & scan.'],['Find your next track','Browse your collection, search a USB playlist in Perform, or load a track into either deck.']].map(([title,copy],i)=><article className="usb-guide-step" key={title}><span>{String(i+1).padStart(2,'0')}</span><h2>{title}</h2><p>{copy}</p></article>)}</section>
   <section id="formats" className="usb-guide-section"><h2>Play the files you already own</h2><p>.womp scans the playable audio on your selected drives and skips macOS resource-fork files.</p><div className="usb-format-grid">{formats.map(([name,note])=><div key={name}><b>{name}</b><span>{note}</span></div>)}</div></section>
   <section id="rekordbox" className="usb-guide-section"><h2>Your Rekordbox preparation comes with you</h2><p>When a legacy Device Library export and matching analysis files are present, .womp reads your existing track preparation.</p><ul className="usb-guide-checks">{metadata.map(item=><li key={item}><Check size={16}/>{item}</li>)}</ul></section>
   <section id="questions" className="usb-guide-section"><h2>A few things to know</h2>
    <details className="usb-guide-faq" open><summary>Does scanning change my USB?</summary><p>No. Detecting drives and scanning read the existing audio and Rekordbox files. Saving edits to cues or playlists uses separate, explicit controls.</p></details>
    <details className="usb-guide-faq"><summary>Why can’t I see a drive or play a track?</summary><p>Make sure the USB is mounted in Finder, then use Detect drives in USB library. Select the drive and choose Save & scan. If a drive is disconnected, reconnect it to play its tracks.</p></details>
    <details className="usb-guide-faq"><summary>Why are some tracks missing Rekordbox information?</summary><p>Tracks without a matching record in the detected Device Library appear as audio-only. The exported database and its matching analysis files must be available to import cues and beatgrids.</p></details>
    <details className="usb-guide-faq"><summary>Can I browse my USB playlists in Perform?</summary><p>Yes. Open Perform, expand the music library, then choose USB in the sidebar. Search by playlist name or folder, select a playlist, and use the 1 or 2 buttons to load a deck.</p></details>
    <details className="usb-guide-faq"><summary>What about streaming downloads?</summary><p>Protected files and streaming-service downloads are not extracted or redistributed. Use playable local audio stored on your drive.</p></details>
   </section>
   <section className="usb-guide-cta"><div><h2>Your next set starts here.</h2><p>Connect a drive and bring your collection together.</p></div><Link href="/local-library" className="usb-pill usb-pill-primary"><Usb size={16}/>Open USB library</Link></section>
  </div>
 </LibraryPageShell>;
}
