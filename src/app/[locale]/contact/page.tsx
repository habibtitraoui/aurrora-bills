import type { Metadata } from 'next';
import { Clock, Instagram, Mail, MapPin, Phone } from 'lucide-react';
import { getPageContext, type PageParams } from '@/i18n/server';
import { PageHero } from '@/components/layout/page-shell';
import { ContactForm } from '@/components/forms/contact-form';
import { getContact, getSocial } from '@/lib/settings';
import { absoluteUrl } from '@/lib/utils';

export const revalidate = 300;

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const { locale, dict } = await getPageContext(params);
  return {
    title: dict.contact.title,
    description: dict.contact.subtitle,
    alternates: {
      canonical: absoluteUrl(`/${locale}/contact`),
      languages: Object.fromEntries(
        ['ar', 'fr', 'en'].map((code) => [code, absoluteUrl(`/${code}/contact`)]),
      ),
    },
  };
}

export default async function ContactPage({ params }: PageParams) {
  const { locale, dict } = await getPageContext(params);
  const [contact, social] = await Promise.all([getContact(locale), getSocial()]);

  const details = [
    contact.email ? { icon: Mail, label: contact.email, href: `mailto:${contact.email}`, ltr: true } : null,
    contact.phone ? { icon: Phone, label: contact.phone, href: `tel:${contact.phone}`, ltr: true } : null,
    contact.address ? { icon: MapPin, label: contact.address, href: null, ltr: false } : null,
    contact.hours ? { icon: Clock, label: contact.hours, href: null, ltr: false } : null,
  ].filter(Boolean) as { icon: typeof Mail; label: string; href: string | null; ltr: boolean }[];

  return (
    <>
      <PageHero eyebrow={dict.nav.contact} title={contact.title} description={contact.subtitle} compact />

      <div className="container-page grid gap-12 py-12 lg:grid-cols-[0.85fr_1.15fr]">
        <aside className="space-y-6">
          {details.length > 0 ? (
            <ul className="space-y-4 rounded-lg border border-border-subtle bg-charcoal/50 p-6">
              {details.map((detail) => (
                <li key={detail.label} className="flex items-start gap-3 text-sm text-ivory/80">
                  <detail.icon className="mt-0.5 size-4 shrink-0 text-gold/80" aria-hidden />
                  {detail.href ? (
                    <a href={detail.href} className="hover:text-gold-bright" dir={detail.ltr ? 'ltr' : undefined}>
                      {detail.label}
                    </a>
                  ) : (
                    <span>{detail.label}</span>
                  )}
                </li>
              ))}
            </ul>
          ) : null}

          <div className="rounded-lg border border-border-subtle bg-charcoal/50 p-6">
            <p className="text-[0.72rem] uppercase tracking-[0.2em] text-gold">{dict.contact.followOn}</p>
            <a
              href={social.instagram}
              target="_blank"
              rel="noreferrer noopener"
              className="mt-3 inline-flex items-center gap-2 text-sm text-ivory/85 hover:text-gold-bright"
            >
              <Instagram className="size-4" aria-hidden />
              @auroraabills
            </a>
            <p className="mt-4 text-xs leading-6 text-smoke">{contact.responseNote || dict.contact.responseNote}</p>
          </div>
        </aside>

        <div className="rounded-lg border border-border-subtle bg-charcoal/40 p-6 md:p-8">
          <h2 className="mb-6 font-display text-2xl text-ivory">{dict.contact.title}</h2>
          <ContactForm locale={locale} dict={dict} />
        </div>
      </div>
    </>
  );
}
