import Link from "next/link";
import { ProductShell } from "@/components/product/SiteHeader";
import { messageFor } from "@/lib/i18n/messages";

export default function NotFoundPage() {
  return (
    <ProductShell>
      <section className="not-found-card" lang="ar" dir="rtl">
        <span className="not-found-crescent" aria-hidden="true">☾</span>
        <p className="eyebrow"><span /> {messageFor("ar-EG", "not-found-kicker")} <span /></p>
        <h1>{messageFor("ar-EG", "not-found-title")}</h1>
        <p>{messageFor("ar-EG", "not-found-body")}</p>
        <Link className="primary-button" href="/">{messageFor("ar-EG", "not-found-home")} <span aria-hidden="true">←</span></Link>
      </section>
    </ProductShell>
  );
}
