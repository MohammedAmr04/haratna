import Link from "next/link";
import { RamadanAudioPlayer } from "./RamadanAudioPlayer";

export function SiteHeader() {
  return (
    <header className="topbar">
      <div className="topbar-brand">
        <Link className="wordmark" href="/" aria-label="حارتنا، الرئيسية">
          <span className="wordmark-mark" aria-hidden="true">ح</span>
          <span>حارتنا</span>
        </Link>
        <RamadanAudioPlayer />
      </div>
      <span className="topbar-note">رمضان بيحلى بناسه</span>
    </header>
  );
}

export function ProductShell({ children, width = "narrow" }: { children: React.ReactNode; width?: "narrow" | "wide" }) {
  return (
    <main className={`page-shell flow-shell flow-shell-${width}`}>
      <SiteHeader />
      <div className="flow-content">{children}</div>
      <footer className="page-footer"><span>صُنعت بمحبة في حارتنا</span><span className="footer-crescent" aria-hidden="true">☾</span></footer>
    </main>
  );
}
