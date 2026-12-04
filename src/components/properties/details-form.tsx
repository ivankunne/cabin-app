"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { describedBy, Field } from "@/components/form/field";
import { FormAlert } from "@/components/form/form-alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { updatePropertyDetails } from "@/lib/actions/properties";
import { AMENITIES, AMENITY_KEYS, type Amenity } from "@/lib/domain/amenities";
import { PROPERTY_TYPE_LABELS, PROPERTY_TYPES, type PropertyType } from "@/lib/domain/property-types";
import { cn } from "@/lib/utils";

export type DetailsValues = {
  name: string;
  area: string;
  address: string;
  tagline: string;
  welcomeMessage: string;
  maxGuests: string;
  bedrooms: string;
  amenities: Amenity[];
  checkInTime: string;
  checkOutTime: string;
  wifiNetwork: string;
  wifiPassword: string;
  hostName: string;
  hostPhone: string;
  hostEmail: string;
  contentLanguage: "nb" | "en";
  propertyType: PropertyType | "";
  reviewUrlGoogle: string;
  reviewUrlAirbnb: string;
  reviewUrlBooking: string;
};

export function DetailsForm({
  propertyId,
  initial,
  location,
}: {
  propertyId: string;
  initial: DetailsValues;
  /** Where we placed the property for weather and daylight, if found. */
  location?: { latitude: number; longitude: number } | null;
}) {
  const uid = useId();
  const [saved, setSaved] = useState(initial);
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const dirty = JSON.stringify(values) !== JSON.stringify(saved);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = <K extends keyof DetailsValues>(key: K, value: DetailsValues[K]) =>
    setValues((prev) => ({ ...prev, [key]: value }));

  const text = (key: Exclude<keyof DetailsValues, "amenities" | "contentLanguage" | "propertyType">) => ({
    id: `${uid}-${key}`,
    value: values[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(key, e.target.value),
    "aria-invalid": Boolean(errors[key]),
    "aria-describedby": describedBy(`${uid}-${key}`, { error: errors[key] }),
  });

  const save = () =>
    startTransition(async () => {
      setMessage(null);
      const result = await updatePropertyDetails(propertyId, values);
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        setMessage(result.message);
        const first = Object.keys(result.fieldErrors ?? {})[0];
        if (first) document.getElementById(`${uid}-${first}`)?.focus();
        return;
      }
      setErrors({});
      setSaved(values);
      toast.success("Endringene er lagret");
    });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="grid gap-12 pb-24"
    >
      {message && <FormAlert>{message}</FormAlert>}

      <Section title="Om stedet" description="Det første gjestene ser når de åpner guiden.">
        <Field id={`${uid}-name`} label="Navn" error={errors.name}>
          <Input {...text("name")} maxLength={120} required />
        </Field>
        <Field
          id={`${uid}-propertyType`}
          label="Type sted"
          optional
          hint="Brukes til å foreslå hva guiden bør inneholde."
        >
          <Select value={values.propertyType} onValueChange={(v) => set("propertyType", v as PropertyType)}>
            <SelectTrigger id={`${uid}-propertyType`} className="w-full" aria-describedby={`${uid}-propertyType-hint`}>
              <SelectValue placeholder="Velg type" />
            </SelectTrigger>
            <SelectContent>
              {PROPERTY_TYPES.map((t) => (
                <SelectItem key={t} value={t}>
                  {PROPERTY_TYPE_LABELS[t]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id={`${uid}-area`} label="Område" optional error={errors.area}>
            <Input {...text("area")} maxLength={120} placeholder="f.eks. Hemsedal" />
          </Field>
          <Field
            id={`${uid}-address`}
            label="Adresse"
            optional
            error={errors.address}
            hint={
              location
                ? "Funnet på kartet – gjestene får vær, farevarsler og dagslys for stedet."
                : "Med adresse (eller område) får gjestene vær, farevarsler og dagslys for stedet."
            }
          >
            <Input {...text("address")} maxLength={300} autoComplete="street-address" />
          </Field>
        </div>
        <Field
          id={`${uid}-tagline`}
          label="Kort undertittel"
          optional
          hint="Én linje under navnet, f.eks. «Laftet hytte med utsikt over Hallingskarvet»."
          error={errors.tagline}
        >
          <Input {...text("tagline")} maxLength={160} />
        </Field>
        <Field
          id={`${uid}-welcomeMessage`}
          label="Velkomsthilsen"
          optional
          hint="En personlig hilsen fra deg. Hold den kort – det praktiske står i guiden."
          error={errors.welcomeMessage}
        >
          <Textarea {...text("welcomeMessage")} rows={4} maxLength={2000} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id={`${uid}-maxGuests`} label="Maks antall gjester" optional error={errors.maxGuests}>
            <Input {...text("maxGuests")} inputMode="numeric" maxLength={2} />
          </Field>
          <Field id={`${uid}-bedrooms`} label="Soverom" optional error={errors.bedrooms}>
            <Input {...text("bedrooms")} inputMode="numeric" maxLength={2} />
          </Field>
        </div>
      </Section>

      <Section id="times" title="Inn- og utsjekk" description="Vises tydelig øverst i guiden.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id={`${uid}-checkInTime`} label="Innsjekk fra" optional error={errors.checkInTime}>
            <Input {...text("checkInTime")} type="time" />
          </Field>
          <Field id={`${uid}-checkOutTime`} label="Utsjekk innen" optional error={errors.checkOutTime}>
            <Input {...text("checkOutTime")} type="time" />
          </Field>
        </div>
      </Section>

      <Section id="wifi" title="Wi-Fi" description="Gjestene kan kopiere passordet med ett trykk.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id={`${uid}-wifiNetwork`} label="Nettverksnavn" optional error={errors.wifiNetwork}>
            <Input {...text("wifiNetwork")} maxLength={64} autoComplete="off" spellCheck={false} />
          </Field>
          <Field id={`${uid}-wifiPassword`} label="Passord" optional error={errors.wifiPassword}>
            <Input {...text("wifiPassword")} maxLength={128} autoComplete="off" spellCheck={false} className="font-mono" />
          </Field>
        </div>
      </Section>

      <Section
        id="contact"
        title="Kontakt"
        description="Vises for gjestene, og assistenten henviser hit når den ikke vet svaret."
      >
        <Field id={`${uid}-hostName`} label="Navn gjestene kan kontakte" optional error={errors.hostName}>
          <Input {...text("hostName")} maxLength={120} autoComplete="name" />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id={`${uid}-hostPhone`} label="Telefon" optional error={errors.hostPhone}>
            <Input {...text("hostPhone")} type="tel" maxLength={40} autoComplete="tel" placeholder="+47" />
          </Field>
          <Field id={`${uid}-hostEmail`} label="E-post" optional error={errors.hostEmail}>
            <Input {...text("hostEmail")} type="email" maxLength={200} autoComplete="email" />
          </Field>
        </div>
      </Section>

      <Section
        id="reviews"
        title="Anmeldelser"
        description="Gjester som gir oppholdet 4 eller 5 stjerner, får en knapp for å skrive en anmeldelse her. Lavere vurderinger går bare til deg."
      >
        <Field
          id={`${uid}-reviewUrlGoogle`}
          label="Google-anmeldelse"
          optional
          hint="I Google Bedriftsprofil: «Be om anmeldelser» → kopier lenken."
          error={errors.reviewUrlGoogle}
        >
          <Input {...text("reviewUrlGoogle")} type="url" inputMode="url" maxLength={500} placeholder="https://g.page/r/…/review" />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id={`${uid}-reviewUrlAirbnb`} label="Airbnb-annonsen" optional error={errors.reviewUrlAirbnb}>
            <Input {...text("reviewUrlAirbnb")} type="url" inputMode="url" maxLength={500} placeholder="https://www.airbnb.no/rooms/…" />
          </Field>
          <Field id={`${uid}-reviewUrlBooking`} label="Booking.com-siden" optional error={errors.reviewUrlBooking}>
            <Input {...text("reviewUrlBooking")} type="url" inputMode="url" maxLength={500} placeholder="https://www.booking.com/hotel/no/…" />
          </Field>
        </div>
      </Section>

      <Section title="Fasiliteter" description="Huk av det stedet har.">
        <fieldset>
          <legend className="sr-only">Fasiliteter</legend>
          <div className="flex flex-wrap gap-2">
            {AMENITY_KEYS.map((key) => {
              const checked = values.amenities.includes(key);
              return (
                <label
                  key={key}
                  className={cn(
                    "cursor-pointer rounded-full border px-3 py-1.5 text-sm transition-fast transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus",
                    checked
                      ? "border-brand bg-brand text-on-brand"
                      : "border-border-strong bg-surface text-fg hover:border-brand",
                  )}
                >
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={checked}
                    onChange={(e) =>
                      set(
                        "amenities",
                        e.target.checked ? [...values.amenities, key] : values.amenities.filter((a) => a !== key),
                      )
                    }
                  />
                  {AMENITIES[key].nb}
                </label>
              );
            })}
          </div>
        </fieldset>
      </Section>

      <Section
        title="Språk i guiden"
        description="Språket du skriver på. Gjester fra andre land får menyene på engelsk, og assistenten svarer på deres språk."
      >
        <Field id={`${uid}-contentLanguage`} label="Innholdet er skrevet på">
          <Select value={values.contentLanguage} onValueChange={(v) => set("contentLanguage", v as "nb" | "en")}>
            <SelectTrigger id={`${uid}-contentLanguage`} className="w-full sm:w-64">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="nb">Norsk</SelectItem>
              <SelectItem value="en">Engelsk</SelectItem>
            </SelectContent>
          </Select>
        </Field>
      </Section>

      <div
        aria-hidden={!dirty}
        className={cn(
          "fixed inset-x-0 bottom-0 z-(--z-sticky) border-t border-border bg-surface/95 px-(--space-gutter) py-3 shadow-lg transition-[transform,opacity] duration-(--duration-base) ease-(--ease-out) lg:left-(--sidebar-width)",
          dirty ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-full opacity-0",
        )}
      >
        <div className="mx-auto flex max-w-(--container-app) items-center justify-between gap-4">
          <p className="text-sm text-fg-muted">Du har endringer som ikke er lagret.</p>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="ghost"
              tabIndex={dirty ? 0 : -1}
              onClick={() => {
                setValues(saved);
                setErrors({});
                setMessage(null);
              }}
            >
              Forkast
            </Button>
            <Button type="submit" disabled={pending} tabIndex={dirty ? 0 : -1}>
              {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
              Lagre endringer
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}

function Section({
  id,
  title,
  description,
  children,
}: {
  id?: string;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="grid scroll-mt-24 gap-6 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-10">
      <div>
        <h2 className="font-medium text-fg">{title}</h2>
        {description && <p className="mt-1 text-sm text-fg-subtle">{description}</p>}
      </div>
      <div className="grid max-w-(--container-form) gap-5">{children}</div>
    </section>
  );
}
