import Link from "next/link";
import { ProductShell } from "@/components/product/SiteHeader";
import { messageFor } from "@/lib/i18n/messages";

export default function EnglishNotFoundPage() {
  return <ProductShell><section className="not-found-card" lang="en" dir="ltr">
    <span className="not-found-crescent" aria-hidden="true">☾</span>
    <p className="eyebrow"><span /> {messageFor("en", "not-found-kicker")} <span /></p>
    <h1>{messageFor("en", "not-found-title")}</h1>
    <p>{messageFor("en", "not-found-body")}</p>
    <Link className="primary-button" href="/en">{messageFor("en", "not-found-home")} <span aria-hidden="true">→</span></Link>
  </section></ProductShell>;
}
