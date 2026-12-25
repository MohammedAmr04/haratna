import Link from "next/link";
import { ProductShell } from "@/components/product/SiteHeader";

export default function EnglishNotFoundPage() {
  return <ProductShell><section className="not-found-card" lang="en" dir="ltr">
    <span className="not-found-crescent" aria-hidden="true">☾</span>
    <p className="eyebrow"><span /> Street not found <span /></p>
    <h1>This link may be wrong</h1>
    <p>Check the link or return home to explore another street.</p>
    <Link className="primary-button" href="/en">Back to home <span aria-hidden="true">→</span></Link>
  </section></ProductShell>;
}
