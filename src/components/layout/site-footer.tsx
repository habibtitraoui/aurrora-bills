import { Instagram, Mail, MapPin, Phone } from 'lucide-react';
import { LocaleLink } from '@/i18n/client-link';
import { getDictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';
import { getContact, getFooter, getSocial } from '@/lib/settings';
import { defaultContact, defaultFooter, defaultSocial } from '@/lib/content-defaults';
import { logger } from '@/lib/logger';

const linkGroups = [
  {
    headingKey: 'quickLinks',
    links: [
      { href: '/books', key: 'books' },
      { href: '/series', key: 'series' },
      { href: '/news', key: 'news' },
      { href: '/about', key: 'about' },
    ],
  },
  {
    headingKey: 'more',
    links: [
      { href: '/reviews', key: 'reviews' },
      { href: '/contact', key: 'contact' },
      { href: '/books?sort=newest', key: 'newReleases' },
      { href: '/faq', key: 'faq' },
    ],
  },
] as const;

export async function SiteFooter({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  // The footer is presentational: when the database is down the page body can
  // still render its error boundary only if the shell does not throw first.
  const [footer, contact, social] = await Promise.all([
    getFooter(locale).catch((error) => {
      logger.error('footer content unavailable, using defaults', error, { locale });
      return defaultFooter[locale];
    }),
    getContact(locale).catch(() => defaultContact[locale]),
    getSocial().catch(() => defaultSocial),
  ]);

  const socials = [
    { href: social.instagram, label: 'Instagram', icon: Instagram },
    { href: social.facebook, label: 'Facebook', icon: null },
    { href: social.tiktok, label: 'TikTok', icon: null },
    { href: social.goodreads, label: 'Goodreads', icon: null },
    { href: social.youtube, label: 'YouTube', icon: null },
    { href: social.x, label: 'X', icon: null },
  ].filter((item) => item.href.trim().length > 0);

  return (
    <footer className="relative z-10 mt-auto border-t border-border-subtle bg-void/70">
      <div className="container-page py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.2fr]">
          <div>
            <p className="font-display text-2xl tracking-[0.16em] text-ivory">AURORA BILLS</p>
            <p className="mt-1 text-[0.7rem] tracking-[0.24em] text-gold/80">أورورا بيليس</p>
            <p className="mt-4 max-w-sm text-sm leading-7 text-muted">{footer.tagline}</p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {socials.map(({ href, label, icon: Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label={label}
                  className="flex size-9 items-center justify-center rounded-full border border-border-subtle text-ash transition-colors hover:border-gold/60 hover:text-gold-bright"
                >
                  {Icon ? <Icon className="size-4" aria-hidden /> : <span className="text-[0.6rem]">{label.slice(0, 2)}</span>}
                </a>
              ))}
            </div>
          </div>

          {linkGroups.map((group) => (
            <nav key={group.headingKey} aria-label={dict.footer[group.headingKey]}>
              <h2 className="text-[0.72rem] font-medium uppercase tracking-[0.2em] text-gold">
                {dict.footer[group.headingKey]}
              </h2>
              <ul className="mt-4 space-y-2.5">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <LocaleLink
                      href={link.href}
                      locale={locale}
                      className="text-sm text-ivory/70 transition-colors hover:text-gold-bright"
                    >
                      {dict.nav[link.key]}
                    </LocaleLink>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div>
            <h2 className="text-[0.72rem] font-medium uppercase tracking-[0.2em] text-gold">
              {dict.footer.contact}
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-ivory/70">
              {contact.email ? (
                <li className="flex items-start gap-2.5">
                  <Mail className="mt-0.5 size-3.5 shrink-0 text-gold/70" aria-hidden />
                  <a href={`mailto:${contact.email}`} className="hover:text-gold-bright" dir="ltr">
                    {contact.email}
                  </a>
                </li>
              ) : null}
              {contact.phone ? (
                <li className="flex items-start gap-2.5">
                  <Phone className="mt-0.5 size-3.5 shrink-0 text-gold/70" aria-hidden />
                  <a href={`tel:${contact.phone}`} className="hover:text-gold-bright" dir="ltr">
                    {contact.phone}
                  </a>
                </li>
              ) : null}
              {contact.address ? (
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 size-3.5 shrink-0 text-gold/70" aria-hidden />
                  <span>{contact.address}</span>
                </li>
              ) : null}
            </ul>
            <p className="mt-5 text-xs leading-6 text-smoke">{dict.footer.deliveryNote}</p>
            <p className="text-xs leading-6 text-smoke">{dict.footer.paymentNote}</p>
          </div>
        </div>

        <hr className="gold-rule my-8 opacity-50" />

        <div className="flex flex-col items-center justify-between gap-3 text-xs text-smoke sm:flex-row">
          <p>
            © {new Date().getFullYear()} {footer.copyright}
          </p>
          <p className="tracking-[0.16em] text-gold/60">ALGERIA · الجزائر</p>
        </div>
      </div>
    </footer>
  );
}
