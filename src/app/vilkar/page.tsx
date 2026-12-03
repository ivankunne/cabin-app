import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, LegalSection } from "@/components/marketing/legal-page";
import { brand, operatorLine } from "@/lib/brand";

export const metadata: Metadata = {
  title: "Vilkår for bruk",
  description: `Vilkårene for å bruke ${brand.name}.`,
  alternates: { canonical: "/vilkar" },
};

const UPDATED = "3. desember 2026";

export default function TermsPage() {
  return (
    <LegalPage
      title="Vilkår for bruk"
      updated={UPDATED}
      intro={
        <p>
          Disse vilkårene gjelder når du oppretter en vertskonto hos {brand.name}, levert av {operatorLine()}. Ved å
          opprette en konto godtar du vilkårene.
        </p>
      }
    >
      <LegalSection id="tjenesten" title="Tjenesten">
        <p>
          {brand.name} lar deg lage en digital velkomstguide for utleiestedet ditt, dele den med gjestene via lenke og
          QR-kode, og se hva gjestene spør om. Tjenesten er i <strong>beta</strong> og er foreløpig gratis. Vi gir
          beskjed i god tid før eventuelle betalte planer innføres, og du velger selv om du vil fortsette.
        </p>
      </LegalSection>

      <LegalSection id="konto" title="Kontoen din">
        <ul>
          <li>Du må oppgi riktige opplysninger og holde passordet ditt for deg selv.</li>
          <li>Du er ansvarlig for det som skjer på kontoen din.</li>
          <li>Du kan når som helst slette kontoen under «Konto og vertskap».</li>
        </ul>
      </LegalSection>

      <LegalSection id="innhold" title="Innholdet ditt">
        <ul>
          <li>
            Du eier innholdet du legger inn – tekst, bilder og kontaktinformasjon. Du gir oss rett til å lagre, vise og
            oversette det for å levere tjenesten.
          </li>
          <li>
            <strong>Du er ansvarlig for at innholdet er riktig.</strong> Guidens svar til gjestene hentes fra det du har
            skrevet. Sjekk særlig sikkerhetsinformasjon, nødnumre og tider.
          </li>
          <li>
            Vurder hva du deler i en offentlig guide. Guidens lenke er vanskelig å gjette og vises ikke i søkemotorer,
            men alle som har lenken kan se den. Del for eksempel dørkoder via bookingplattformen hvis du ønsker det.
          </li>
          <li>
            Automatiske oversettelser kan inneholde feil. Du kan rette dem selv i redigeringsvisningen.
          </li>
          <li>Du må ha rett til å bruke bildene og teksten du laster opp.</li>
        </ul>
      </LegalSection>

      <LegalSection id="bruk" title="Akseptabel bruk">
        <p>Du kan ikke bruke tjenesten til å:</p>
        <ul>
          <li>publisere ulovlig, krenkende eller villedende innhold,</li>
          <li>samle inn personopplysninger om gjester utover det tjenesten er laget for,</li>
          <li>forsøke å omgå sikkerhet, belaste tjenesten unødig eller få tilgang til andres data.</li>
        </ul>
        <p>Vi kan stenge kontoer som bryter vilkårene, og gir beskjed når det er mulig.</p>
      </LegalSection>

      <LegalSection id="personvern" title="Personvern">
        <p>
          Hvordan vi behandler personopplysninger om deg og gjestene dine står i{" "}
          <Link href="/personvern" className="text-brand underline underline-offset-4">
            personvernerklæringen
          </Link>
          . For gjestedata er du behandlingsansvarlig og vi databehandler.
        </p>
      </LegalSection>

      <LegalSection id="ansvar" title="Ansvar">
        <p>
          Vi jobber for at tjenesten skal være stabil og sikker, men under beta kan feil og avbrudd forekomme. Guiden
          lagres på gjestens telefon og virker også uten nett, men vi kan ikke garantere at den alltid er tilgjengelig.
          Vi er ikke ansvarlige for indirekte tap, eller for tap som skyldes feil i innhold du har lagt inn. Ufravikelige
          rettigheter etter norsk lov gjelder uansett.
        </p>
      </LegalSection>

      <LegalSection id="endringer" title="Endringer og opphør">
        <p>
          Vi kan endre vilkårene. Ved vesentlige endringer varsler vi deg på e-post minst 30 dager i forveien. Hvis
          tjenesten avvikles, varsler vi i god tid så du kan ta vare på innholdet ditt.
        </p>
      </LegalSection>

      <LegalSection id="lov" title="Lovvalg og kontakt">
        <p>
          Vilkårene reguleres av norsk lov. Spørsmål? Skriv til{" "}
          <a href={`mailto:${brand.contactEmail}`} className="text-brand underline underline-offset-4">
            {brand.contactEmail}
          </a>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
