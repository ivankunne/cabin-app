import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, LegalSection } from "@/components/marketing/legal-page";
import { brand, operatorLine } from "@/lib/brand";

export const metadata: Metadata = {
  title: "Personvernerklæring",
  description: `Hvordan ${brand.name} behandler personopplysninger om verter og gjester.`,
  alternates: { canonical: "/personvern" },
};

const UPDATED = "4. desember 2026";

export default function PrivacyPage() {
  const contact = (
    <a href={`mailto:${brand.contactEmail}`} className="text-brand underline underline-offset-4">
      {brand.contactEmail}
    </a>
  );
  return (
    <LegalPage
      title="Personvernerklæring"
      updated={UPDATED}
      intro={
        <p>
          Her forklarer vi hvilke opplysninger {brand.name} behandler, hvorfor, og hvilke rettigheter du har. Vi samler
          inn så lite som mulig, og vi bruker ingen sporings- eller reklamecookies.
        </p>
      }
    >
      <LegalSection id="ansvarlig" title="Hvem som er ansvarlig">
        <p>
          {operatorLine()} er behandlingsansvarlig for opplysninger om deg som har en vertskonto. Har du spørsmål om
          personvern, kontakt oss på {contact}.
        </p>
        <p>
          For opplysninger om <strong>gjestene</strong> som bruker en guide, er verten som eier guiden
          behandlingsansvarlig, og {brand.name} er databehandler på vegne av verten. Gjester som vil utøve sine
          rettigheter kan kontakte verten eller oss.
        </p>
      </LegalSection>

      <LegalSection id="verter" title="Opplysninger om deg som vert">
        <ul>
          <li>
            <strong>Konto:</strong> navn, e-postadresse og passord (lagres kun som en kryptografisk hash). Brukes for å
            gi deg tilgang og sende nødvendige e-poster, som bekreftelse og tilbakestilling av passord.
          </li>
          <li>
            <strong>Innhold du legger inn:</strong> informasjon om stedet ditt, bilder, kontaktinformasjon du velger å
            vise gjestene, og private driftsnotater. Private notater vises aldri for gjester.
          </li>
          <li>
            <strong>Bookinger og kalendere:</strong> datoer for opphold, gjestenavn du selv legger inn, og
            kalenderlenker (iCal) du kobler til fra Airbnb, Booking.com eller lignende. Vi henter bare datoer fra
            kalenderen – plattformene deler ikke gjestenes navn eller kontaktinformasjon.
          </li>
          <li>
            <strong>Team:</strong> hvem som er med i vertskapet ditt, og invitasjoner du sender (e-postadresse og rolle).
          </li>
          <li>
            <strong>Push-varsler:</strong> hvis du slår dem på, lagrer vi en teknisk adresse for enheten din, slik at
            varslene kan leveres. Den slettes når du slår dem av.
          </li>
          <li>
            <strong>Varsler:</strong> hendelser vi varsler deg om i appen og på e-post (som problemer gjester melder om).
            Du kan slå av e-postvarsler under «Konto».
          </li>
          <li>
            <strong>Tilbakemeldinger du sender oss</strong> via «Gi tilbakemelding».
          </li>
        </ul>
        <p>Grunnlaget er avtalen med deg (GDPR art. 6 nr. 1 b): vi trenger opplysningene for å levere tjenesten.</p>
      </LegalSection>

      <LegalSection id="gjester" title="Opplysninger om gjester">
        <p>Gjester trenger verken konto eller app. Når en gjest bruker en guide, behandler vi:</p>
        <ul>
          <li>
            <strong>Spørsmål til guiden</strong> og svaret som ble gitt, slik at verten kan se hva gjestene lurer på og
            forbedre guiden.
          </li>
          <li>
            <strong>Tilbakemeldinger</strong> gjesten velger å sende (vurdering av oppholdet, kommentarer, «mangler noe
            her?»), og om et svar var til hjelp.
          </li>
          <li>
            <strong>Problemer gjesten melder fra om,</strong> eventuelt med et bilde gjesten selv tar. Bildet skaleres
            ned i nettleseren før opplasting, noe som også fjerner posisjonsdata.
          </li>
          <li>
            <strong>Ankomst og tillegg:</strong> omtrent når gjestene kommer og hvor mange de er, og tillegg de ber om
            (som sen utsjekk). Ber en gjest om noe via den åpne guiden, oppgir de navn og telefon eller e-post, så verten
            kan svare.
          </li>
          <li>
            <strong>Booking-lenker:</strong> lager verten en egen lenke for et opphold, vises navnet verten har lagt inn
            og datoene for oppholdet til den som har lenken.
          </li>
          <li>
            <strong>Enkel bruksstatistikk:</strong> at guiden ble åpnet og hvilke deler som ble lest.
          </li>
          <li>
            <strong>En tilfeldig økt-ID</strong> lagret i nettleseren, så spørsmål fra samme gjest kan grupperes. Den
            sier ingenting om hvem gjesten er.
          </li>
          <li>
            <strong>En saltet og hashet versjon av IP-adressen,</strong> kun for å hindre misbruk (begrense antall
            spørsmål). Selve IP-adressen lagres ikke.
          </li>
        </ul>
        <p>
          Vi ber ikke om navn eller kontaktinformasjon fra gjester. Skriver en gjest personopplysninger i et spørsmål
          eller en kommentar, blir de lagret som en del av teksten. Grunnlaget er vertens berettigede interesse i å gi
          gjestene god informasjon og forbedre oppholdet (GDPR art. 6 nr. 1 f).
        </p>
      </LegalSection>

      <LegalSection id="renhold" title="Opplysninger om renholdere og hjelpere">
        <p>
          Verten kan gi renholderen en egen lenke. Den viser bare datoer for inn- og utsjekk – aldri gjestenes navn eller
          dørkoder. Meldinger renholderen sender (som «ferdig» eller «noe er ødelagt»), et valgfritt navn og et valgfritt
          bilde lagres og vises for verten. Grunnlaget er vertens berettigede interesse i å drive stedet (GDPR art. 6 nr. 1
          f).
        </p>
      </LegalSection>

      <LegalSection id="cookies" title="Informasjonskapsler og lagring i nettleseren">
        <p>Vi bruker kun det som er nødvendig for at tjenesten skal fungere:</p>
        <ul>
          <li>
            <strong>Innloggingscookie</strong> for verter, så du forblir innlogget.
          </li>
          <li>
            <strong>Språkvalg</strong> i guiden (cookien «guest_lang»), hvis gjesten velger språk selv.
          </li>
          <li>
            <strong>Navnet til renholderen</strong> i nettleserens lokale lagring, hvis vedkommende fyller det inn, så
            det ikke må skrives på nytt.
          </li>
          <li>
            <strong>Økt-ID og lagret guide</strong> i nettleserens lokale lagring, så guiden virker uten nett.
          </li>
        </ul>
        <p>Vi bruker ingen analyse-, sporings- eller reklamecookies, og derfor trenger vi heller ikke et cookiebanner.</p>
      </LegalSection>

      <LegalSection id="tredjeparter" title="Leverandører vi bruker">
        <p>Vi selger aldri opplysninger. Disse leverandørene behandler data på våre vegne, under databehandleravtaler:</p>
        <ul>
          <li>
            <strong>Supabase</strong> – database, innlogging og lagring av bilder.
          </li>
          <li>
            <strong>Vercel</strong> – drift av nettsiden.
          </li>
          <li>
            <strong>DeepL</strong> (Tyskland) – oversettelse av vertens guidetekst til andre språk. Gjestenes spørsmål
            sendes ikke til DeepL.
          </li>
          <li>
            <strong>MET Norge</strong> (Meteorologisk institutt) – vær, farevarsler og dagslys i guiden. De får bare
            stedets koordinater, aldri opplysninger om gjester eller verter.
          </li>
          <li>
            <strong>Kartverket</strong> – finner stedets posisjon ut fra adressen verten skriver inn.
          </li>
          <li>
            <strong>Apple, Google og Mozilla</strong> – leverer push-varsler til enhetene til verter som har slått dem på.
          </li>
          <li>
            <strong>Resend</strong> – utsending av e-post, som bekreftelser og tilbakestilling av passord.
          </li>
        </ul>
        <p>
          Når data behandles utenfor EU/EØS, skjer det på grunnlag av EU-kommisjonens standard personvernbestemmelser
          eller annet gyldig overføringsgrunnlag. Gjestespørsmål besvares av vår egen søkemotor, ikke av en ekstern
          KI-tjeneste.
        </p>
      </LegalSection>

      <LegalSection id="lagring" title="Hvor lenge vi lagrer">
        <ul>
          <li>Kontoopplysninger og innhold lagres så lenge kontoen finnes.</li>
          <li>
            Bookinger slettes når verten sletter dem, når kalenderen fjernes, eller når en kommende booking forsvinner
            fra kalenderen (avbestilt).
          </li>
          <li>
            Gjestespørsmål, tilbakemeldinger, meldinger fra renhold og bruksstatistikk lagres så lenge stedet finnes i guiden, og slettes når
            verten sletter stedet eller kontoen.
          </li>
          <li>
            Når du sletter kontoen din under «Konto og vertskap», slettes kontoen, alle steder, bilder, oversettelser og
            gjestedata permanent.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="rettigheter" title="Dine rettigheter">
        <p>
          Du har rett til innsyn, retting, sletting, begrensning, dataportabilitet og til å protestere mot behandling.
          Ta kontakt på {contact}, så svarer vi innen 30 dager. Mye kan du gjøre selv: endre opplysninger i guiden,
          endre e-post og slette kontoen under <Link href="/app/account" className="text-brand underline underline-offset-4">Konto og vertskap</Link>.
        </p>
        <p>
          Mener du at vi behandler opplysninger i strid med regelverket, kan du klage til{" "}
          <a href="https://www.datatilsynet.no" className="text-brand underline underline-offset-4">
            Datatilsynet
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection id="sikkerhet" title="Sikkerhet">
        <p>
          All trafikk er kryptert. Hver verts data er skilt fra andres i databasen, og offentlige guider viser kun
          innhold verten selv har publisert for gjester. Private notater og utkast er aldri tilgjengelige for gjester.
        </p>
      </LegalSection>

      <LegalSection id="endringer" title="Endringer">
        <p>
          Vi oppdaterer denne erklæringen når tjenesten endres. Ved vesentlige endringer varsler vi verter på e-post.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
