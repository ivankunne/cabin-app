import {
  ArrowDown,
  ArrowUpRight,
  CalendarDays,
  Clock,
  KeyRound,
  Navigation,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
} from "lucide-react";
import Image from "next/image";
import { Suspense } from "react";
import { LogoMark } from "@/components/brand/logo";
import { detectPlatform } from "@/lib/calendar/platforms";
import { AMENITIES, isAmenity } from "@/lib/domain/amenities";
import { brand } from "@/lib/brand";
import {
  CATEGORY_META,
  GUEST_CATEGORY_ORDER,
  LOCAL_KINDS,
  type LocalKind,
} from "@/lib/domain/categories";
import {
  displayExtra,
  displayItem,
  type GuestGuide,
  type GuideItem,
  type GuideStay,
} from "@/lib/domain/guide";
import { guestDictionary } from "@/lib/i18n/guest-dictionary";
import type { GuestLocale } from "@/lib/i18n/guest-locale";
import { photoUrl } from "@/lib/storage";
import { AddToCalendar } from "./add-to-calendar";
import { ArrivalForm } from "./arrival-form";
import { Assistant } from "./assistant";
import { GuestDock } from "./guest-dock";
import { GuestExtras } from "./guest-extras";
import { GuestProvider } from "./guest-context";
import { ItemLink } from "./item-link";
import { LanguageSwitch } from "./language-switch";
import { LocalConditions } from "./local-conditions";
import { MissingInfo } from "./missing-info";
import { OfflineBanner, SavedOfflineNote } from "./offline-status";
import { ReportIssue } from "./report-issue";
import { RichText } from "./rich-text";
import { StayRating } from "./stay-rating";
import { TrackedItem } from "./tracked-item";
import { WifiCard } from "./wifi-card";

export function GuideView({
  guide,
  locale,
  preview = false,
  stayToken,
  today,
  locales,
}: {
  guide: GuestGuide;
  locale: GuestLocale;
  preview?: boolean;
  /** Rendering a booking's stay link. */
  stayToken?: string;
  /** Today's date (Europe/Oslo) — stay links put arrival or departure first on those days. */
  today?: string;
  /** Languages the guide is complete in; the switcher offers only these. Omitted = all. */
  locales?: GuestLocale[];
}) {
  const t = guestDictionary(locale);
  const { property, photos, items } = guide;
  const [cover, ...gallery] = photos;
  const contentLang = property.contentLanguage;
  const show = (item: GuideItem) => displayItem(item, locale, contentLang);
  const tTagline =
    locale !== contentLang ? property.translation?.tagline : null;
  const tWelcome =
    locale !== contentLang ? property.translation?.welcomeMessage : null;
  const tagline = tTagline ?? property.tagline;
  const welcomeMessage = tWelcome ?? property.welcomeMessage;
  const textLang = (translated: unknown) => (translated ? locale : contentLang);
  const anyTranslated =
    Boolean(tTagline || tWelcome) || items.some((i) => show(i).translated);
  const featured = items.filter((i) => i.featured);
  const focus = guide.stay && today ? stayFocus(guide.stay, today) : null;
  const order = focus
    ? [focus, ...GUEST_CATEGORY_ORDER.filter((c) => c !== focus)]
    : GUEST_CATEGORY_ORDER;
  const sections = order
    .map((category) => ({
      category,
      items: items.filter((i) => i.category === category),
    }))
    .filter(
      (s) =>
        s.items.length > 0 ||
        (s.category === "about" && property.amenities.length > 0),
    );
  const focusSection =
    focus && sections.some((s) => s.category === focus) ? focus : null;
  const preferredPlatform = guide.stay?.feedUrl
    ? detectPlatform(guide.stay.feedUrl)
    : null;
  const rating = (
    <section
      aria-label={t.rateTitle}
      className="mt-16 rounded-xl bg-surface-sunken p-6 sm:p-8"
    >
      <StayRating
        reviewLinks={property.reviewLinks}
        preferred={
          preferredPlatform === "airbnb" || preferredPlatform === "booking"
            ? preferredPlatform
            : null
        }
      />
    </section>
  );
  // From the day before departure, asking how it went comes first.
  const rateFirst =
    Boolean(guide.stay && today && focus === "departure") ||
    Boolean(guide.stay && today && today > guide.stay.checkOut);
  const amenities = property.amenities.filter(isAmenity);
  const meta = [
    property.area,
    property.maxGuests ? t.guests(property.maxGuests) : null,
    property.bedrooms ? t.bedrooms(property.bedrooms) : null,
  ].filter(Boolean);
  const hasContact = Boolean(property.hostPhone || property.hostEmail);

  return (
    <GuestProvider
      slug={property.slug}
      stayToken={stayToken}
      locale={locale}
      preview={preview}
    >
      {preview && (
        <div className="bg-warning-soft px-4 py-2 text-center text-sm font-medium text-warning">
          {t.previewBanner}
        </div>
      )}
      <OfflineBanner />
      {property.slug === brand.demoSlug && (
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-brand px-4 py-2.5 text-center text-sm text-on-brand">
          <span>{t.demoBanner}</span>
          <a
            href="/signup"
            className="font-semibold underline underline-offset-4 hover:no-underline"
          >
            {t.demoCta} →
          </a>
        </div>
      )}
      <div lang={locale} className="min-h-dvh pb-32">
        <header className="mx-auto flex max-w-(--container-guide) items-center justify-end px-5 pt-4">
          <LanguageSwitch
            slug={property.slug}
            stayToken={stayToken}
            locale={locale}
            locales={locales}
            preview={preview}
          />
        </header>

        {/* ─── Welcome ─────────────────────────────────────────── */}
        <div className="mx-auto max-w-4xl sm:px-5">
          {cover && (
            <div className="relative mt-4 aspect-[4/3] overflow-hidden bg-surface-sunken sm:aspect-[16/9] sm:rounded-xl">
              <Image
                src={photoUrl(cover.path)}
                alt={cover.alt ?? ""}
                fill
                priority
                sizes="(min-width: 56rem) 56rem, 100vw"
                className="object-cover"
              />
            </div>
          )}
        </div>
        <main className="mx-auto max-w-(--container-guide) px-5">
          <div className={cover ? "pt-8" : "pt-10"}>
            <p className="eyebrow">{t.welcomeTo}</p>
            <h1
              className="font-display-tight mt-2 text-display text-fg"
              lang={contentLang}
            >
              {property.name}
            </h1>
            {meta.length > 0 && (
              <p className="mt-3 text-md text-fg-muted">{meta.join(" · ")}</p>
            )}
            {tagline && (
              <p className="mt-2 text-lg text-fg" lang={textLang(tTagline)}>
                {tagline}
              </p>
            )}
            {guide.stay && (
              <StayCard stay={guide.stay} locale={locale}>
                {today && today <= guide.stay.checkIn && (
                  <div className="mb-4">
                    <ArrivalForm
                      initialTime={guide.stay.arrivalTime ?? null}
                      initialGuests={guide.stay.guestCount ?? null}
                      maxGuests={property.maxGuests}
                      checkInTime={property.checkInTime}
                    />
                  </div>
                )}
                <AddToCalendar
                  propertyName={property.name}
                  address={property.address}
                  checkIn={guide.stay.checkIn}
                  checkOut={guide.stay.checkOut}
                  checkInTime={property.checkInTime}
                  checkOutTime={property.checkOutTime}
                />
              </StayCard>
            )}
            {focusSection && (
              <a
                href={`#${focusSection}`}
                className="mt-4 flex items-center gap-3 rounded-xl bg-brand px-5 py-4 text-on-brand transition-fast transition-colors hover:bg-brand-hover"
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">
                    {focusSection === "arrival"
                      ? t.todayArrival
                      : t.todayDeparture}
                  </span>
                  <span className="block text-sm opacity-85">
                    {focusSection === "arrival"
                      ? t.todayArrivalHint
                      : t.todayDepartureHint}
                  </span>
                </span>
                <ArrowDown className="size-5 shrink-0" aria-hidden="true" />
              </a>
            )}
            {rateFirst && <div className="-mt-8">{rating}</div>}
            {welcomeMessage && (
              <figure
                className="mt-8 border-l-2 border-accent-decor pl-5"
                lang={textLang(tWelcome)}
              >
                <blockquote className="font-display-tight text-xl text-fg italic">
                  <RichText text={welcomeMessage} className="text-xl" />
                </blockquote>
                {property.hostName && (
                  <figcaption className="mt-3 text-sm text-fg-muted">
                    — {property.hostName}
                  </figcaption>
                )}
              </figure>
            )}
          </div>

          {/* ─── Essentials ─────────────────────────────────────── */}
          <section aria-labelledby="essentials" className="mt-12">
            <h2 id="essentials" className="eyebrow">
              {t.essentials}
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {property.checkInTime && (
                <Tile
                  icon={<LogIn className="size-4" />}
                  label={t.checkIn}
                  value={t.from(property.checkInTime)}
                />
              )}
              {property.checkOutTime && (
                <Tile
                  icon={<LogOut className="size-4" />}
                  label={t.checkOut}
                  value={t.by(property.checkOutTime)}
                />
              )}
              {property.address && (
                <div className="col-span-2 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface p-4">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-sm font-medium text-fg-muted">
                      <MapPin
                        className="size-4 text-brand"
                        aria-hidden="true"
                      />{" "}
                      {t.address}
                    </p>
                    <p className="mt-1 text-fg">{property.address}</p>
                  </div>
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(property.address)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-10 items-center gap-2 rounded-md bg-brand px-4 text-sm font-medium text-on-brand transition-fast transition-colors hover:bg-brand-hover"
                  >
                    <Navigation className="size-4" aria-hidden="true" />{" "}
                    {t.directions}
                  </a>
                </div>
              )}
              {property.wifiNetwork && (
                <WifiCard
                  network={property.wifiNetwork}
                  password={property.wifiPassword}
                />
              )}
              {featured.map((item) => (
                <ItemLink
                  key={item.id}
                  id={item.id}
                  className="group col-span-2 flex items-center justify-between gap-3 rounded-lg border border-border bg-surface p-4 transition-fast transition-colors hover:border-brand sm:col-span-1"
                >
                  <span className="min-w-0">
                    <span className="block text-xs text-fg-subtle">
                      {CATEGORY_META[item.category].guestLabel[locale]}
                    </span>
                    <span
                      className="block truncate font-medium text-fg"
                      lang={show(item).lang}
                    >
                      {show(item).title}
                    </span>
                  </span>
                  <ArrowUpRight
                    className="size-4 shrink-0 text-fg-subtle group-hover:text-brand"
                    aria-hidden="true"
                  />
                </ItemLink>
              ))}
              {hasContact && (
                <div className="col-span-2 rounded-lg border border-border bg-surface p-4">
                  <p className="text-sm font-medium text-fg-muted">
                    {t.contactHost}
                  </p>
                  {property.hostName && (
                    <p className="mt-1 text-lg text-fg">{property.hostName}</p>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {property.hostPhone && (
                      <>
                        <ContactButton
                          href={`tel:${property.hostPhone.replace(/\s/g, "")}`}
                          icon={<Phone className="size-4" />}
                        >
                          {t.call}
                        </ContactButton>
                        <ContactButton
                          href={`sms:${property.hostPhone.replace(/\s/g, "")}`}
                          icon={<MessageSquare className="size-4" />}
                        >
                          {t.sms}
                        </ContactButton>
                      </>
                    )}
                    {property.hostEmail && (
                      <ContactButton
                        href={`mailto:${property.hostEmail}`}
                        icon={<Mail className="size-4" />}
                      >
                        {t.email}
                      </ContactButton>
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>

          {property.latitude != null && property.longitude != null && (
            <Suspense fallback={null}>
              <LocalConditions
                latitude={property.latitude}
                longitude={property.longitude}
                locale={locale}
              />
            </Suspense>
          )}

          {/* ─── Contents ───────────────────────────────────────── */}
          {sections.length > 1 && (
            <nav
              aria-label={t.sections}
              className="sticky top-0 z-(--z-sticky) -mx-5 mt-12 overflow-x-auto border-b border-border-subtle bg-bg/95 px-5 py-3 [scrollbar-width:none]"
            >
              <ul className="flex min-w-max gap-2">
                {sections.map(({ category }) => (
                  <li key={category}>
                    <a
                      href={`#${category}`}
                      className="inline-flex h-9 items-center rounded-full border border-border bg-surface px-3.5 text-sm text-fg transition-fast transition-colors hover:border-brand"
                    >
                      {CATEGORY_META[category].guestLabel[locale]}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          {sections.map(({ category, items: sectionItems }) => (
            <section
              key={category}
              id={category}
              aria-labelledby={`${category}-title`}
              className="mt-12 scroll-mt-16"
            >
              <h2
                id={`${category}-title`}
                className="font-display-tight border-b border-fg pb-2 text-2xl text-fg"
              >
                {CATEGORY_META[category].guestLabel[locale]}
              </h2>
              <div>
                {sectionItems.map((item) => {
                  const shown = show(item);
                  return (
                    <TrackedItem
                      key={item.id}
                      id={item.id}
                      title={shown.title}
                      trackAs={item.title}
                      lang={shown.lang}
                      defaultOpen={
                        sectionItems.length === 1 ||
                        Boolean(item.stayOnly) ||
                        category === focusSection
                      }
                    >
                      {item.stayOnly && (
                        <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-accent">
                          <KeyRound className="size-3.5" aria-hidden="true" />{" "}
                          {t.stayOnlyBadge}
                        </p>
                      )}
                      {category === "local" && (
                        <LocalMeta item={item} locale={locale} />
                      )}
                      {item.image && (
                        <Image
                          src={photoUrl(item.image.path)}
                          alt={item.image.alt ?? ""}
                          width={item.image.width ?? 1200}
                          height={item.image.height ?? 900}
                          sizes="(min-width: 42rem) 40rem, 100vw"
                          className="mb-4 h-auto w-full rounded-md bg-surface-sunken"
                        />
                      )}
                      {shown.body && <RichText text={shown.body} />}
                    </TrackedItem>
                  );
                })}
              </div>
              {category === "about" && amenities.length > 0 && (
                <div className="mt-6">
                  <h3 className="text-sm font-medium text-fg-muted">
                    {t.amenities}
                  </h3>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {amenities.map((a) => (
                      <li
                        key={a}
                        className="rounded-full bg-surface-sunken px-3 py-1 text-sm text-fg"
                      >
                        {AMENITIES[a][locale]}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {category === "about" && gallery.length > 0 && (
                <ul className="-mx-5 mt-6 flex snap-x gap-2 overflow-x-auto px-5 pb-2">
                  {gallery.map((photo) => (
                    <li
                      key={photo.id}
                      className="relative aspect-[4/3] w-64 shrink-0 snap-start overflow-hidden rounded-md bg-surface-sunken"
                    >
                      <Image
                        src={photoUrl(photo.path)}
                        alt={photo.alt ?? ""}
                        fill
                        sizes="16rem"
                        className="object-cover"
                      />
                    </li>
                  ))}
                </ul>
              )}
              <MissingInfo context={CATEGORY_META[category].guestLabel.nb} />
            </section>
          ))}

          {items.length === 0 && (
            <p className="mt-12 rounded-lg bg-surface-sunken px-5 py-6 text-fg-muted">
              <Clock
                className="mb-2 size-5 text-fg-subtle"
                aria-hidden="true"
              />
              {locale === "nb"
                ? "Verten holder på å fylle inn guiden. Kom gjerne tilbake senere."
                : "Your host is still filling in the guide. Please check back later."}
            </p>
          )}

          {guide.extras.length > 0 && (
            <GuestExtras
              extras={guide.extras.map((e) => ({ id: e.id, price: e.price, ...displayExtra(e, locale, contentLang) }))}
              stay={guide.stay}
            />
          )}

          <ReportIssue />

          {!rateFirst && rating}

          <footer className="mt-12 grid gap-6 border-t border-border-subtle pt-8 text-sm text-fg-subtle">
            <SavedOfflineNote />
            {anyTranslated && <p>{t.translatedNotice}</p>}
            <p>{t.emergency}</p>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="inline-flex items-center gap-1.5">
                {t.madeWith}
                <LogoMark className="size-4 text-fg-subtle" />
                <span className="font-medium text-fg-muted">{brand.name}</span>
              </p>
              <LanguageSwitch
                slug={property.slug}
                stayToken={stayToken}
                locale={locale}
                locales={locales}
                preview={preview}
                placement="up"
              />
            </div>
          </footer>
        </main>
      </div>

      <GuestDock
        hasWifi={Boolean(property.wifiNetwork)}
        hostPhone={property.hostPhone}
      />
      <Assistant
        guide={guide}
        items={items.map((i) => ({ id: i.id, title: show(i).title }))}
        hostPhone={property.hostPhone}
        suggestions={t.suggestions}
      />
    </GuestProvider>
  );
}

/** On a stay link: arrival info first around arrival, the departure checklist first around departure. */
function stayFocus(
  stay: GuideStay,
  today: string,
): "arrival" | "departure" | null {
  const shift = (iso: string, days: number) => {
    const d = new Date(`${iso}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
  };
  if (today >= shift(stay.checkIn, -1) && today <= stay.checkIn)
    return "arrival";
  if (today >= shift(stay.checkOut, -1) && today <= stay.checkOut)
    return "departure";
  return null;
}

function StayCard({
  stay,
  locale,
  children,
}: {
  stay: GuideStay;
  locale: GuestLocale;
  children?: React.ReactNode;
}) {
  const t = guestDictionary(locale);
  const fmt = new Intl.DateTimeFormat(locale === "nb" ? "nb-NO" : locale, {
    weekday: "short",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
  const day = (iso: string) => fmt.format(new Date(`${iso}T12:00:00Z`));
  return (
    <section
      aria-label={t.stayTitle}
      className="mt-6 rounded-xl border border-border bg-surface p-5"
    >
      {stay.guestName && (
        <p className="font-display-tight text-xl text-fg">
          {t.stayWelcome} {stay.guestName}
        </p>
      )}
      <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="flex items-center gap-1.5 text-fg-muted">
            <CalendarDays className="size-4 text-brand" aria-hidden="true" />{" "}
            {t.stayArrival}
          </dt>
          <dd className="mt-1 font-medium text-fg">{day(stay.checkIn)}</dd>
        </div>
        <div>
          <dt className="flex items-center gap-1.5 text-fg-muted">
            <CalendarDays className="size-4 text-brand" aria-hidden="true" />{" "}
            {t.stayDeparture}
          </dt>
          <dd className="mt-1 font-medium text-fg">{day(stay.checkOut)}</dd>
        </div>
      </dl>
      {children && <div className="mt-4">{children}</div>}
      {stay.upcoming && (
        <p className="mt-4 flex items-start gap-2 rounded-md bg-surface-sunken px-3 py-2.5 text-sm text-fg-muted">
          <KeyRound
            className="mt-0.5 size-4 shrink-0 text-fg-subtle"
            aria-hidden="true"
          />{" "}
          {t.stayAccessSoon}
        </p>
      )}
    </section>
  );
}

function Tile({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-surface p-4">
      <p className="flex items-center gap-2 text-sm font-medium text-fg-muted">
        <span className="text-brand" aria-hidden="true">
          {icon}
        </span>
        {label}
      </p>
      <p className="font-display-tight mt-2 text-2xl text-fg">{value}</p>
    </div>
  );
}

function ContactButton({
  href,
  icon,
  children,
}: {
  href: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      className="inline-flex h-11 items-center gap-2 rounded-md border border-border-strong bg-bg px-4 text-sm font-medium text-fg transition-fast transition-colors hover:border-brand"
    >
      <span className="text-brand" aria-hidden="true">
        {icon}
      </span>
      {children}
    </a>
  );
}

function LocalMeta({ item, locale }: { item: GuideItem; locale: GuestLocale }) {
  const t = guestDictionary(locale);
  const details = item.details as {
    kind?: string;
    url?: string | null;
    address?: string | null;
  };
  const kind =
    details.kind && details.kind in LOCAL_KINDS
      ? LOCAL_KINDS[details.kind as LocalKind][locale]
      : null;
  if (!kind && !details.address && !details.url) return null;
  return (
    <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
      {kind && (
        <span className="rounded-full bg-surface-sunken px-2.5 py-0.5 text-fg-muted">
          {kind}
        </span>
      )}
      {details.address && (
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(details.address)}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-brand underline-offset-4 hover:underline"
        >
          <MapPin className="size-3.5" aria-hidden="true" /> {t.openInMaps}
        </a>
      )}
      {details.url && (
        <a
          href={details.url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-brand underline-offset-4 hover:underline"
        >
          <ArrowUpRight className="size-3.5" aria-hidden="true" /> {t.website}
        </a>
      )}
    </div>
  );
}
