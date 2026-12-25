import Link from "next/link";
import { ProductShell } from "@/components/product/SiteHeader";

export default function NotFoundPage() {
  return (
    <ProductShell>
      <section className="not-found-card" lang="ar" dir="rtl">
        <span className="not-found-crescent" aria-hidden="true">☾</span>
        <p className="eyebrow"><span /> مش لاقيين الحارة <span /></p>
        <h1>الرابط ده يمكن اتكتب غلط</h1>
        <p>راجعي الرابط أو ارجعي للرئيسية واكتشفي حارة تانية.</p>
        <Link className="primary-button" href="/">روحي للرئيسية <span aria-hidden="true">←</span></Link>
      </section>
    </ProductShell>
  );
}
