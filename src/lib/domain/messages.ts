/**
 * Ready-to-paste guest messages for Airbnb, Booking.com, SMS or email.
 * Written in the host's voice; filled with the property's own details.
 */

export type MessageLanguage = "nb" | "en";
export type MessageKind = "before" | "arrival" | "departure";

export const MESSAGE_KINDS: { kind: MessageKind; label: string; when: string }[] = [
  { kind: "before", label: "Før ankomst", when: "Send når bookingen er bekreftet, eller et par dager før." },
  { kind: "arrival", label: "Ankomstdagen", when: "Send om morgenen den dagen gjestene kommer." },
  { kind: "departure", label: "Før avreise", when: "Send kvelden før gjestene reiser." },
];

export type MessageInput = {
  propertyName: string;
  link: string;
  hostName?: string | null;
  guestName?: string | null;
  checkInTime?: string | null;
  checkOutTime?: string | null;
};

export function guestMessage(kind: MessageKind, lang: MessageLanguage, m: MessageInput): string {
  const sign = m.hostName ? `\n\n${lang === "nb" ? "Hilsen" : "Best regards,"} ${m.hostName}` : "";
  if (lang === "nb") {
    const hi = m.guestName ? `Hei ${m.guestName}!` : "Hei!";
    switch (kind) {
      case "before":
        return `${hi} Så hyggelig at dere kommer til ${m.propertyName}. Her er guiden med alt dere trenger – adresse, innsjekk, Wi-Fi, husregler og tips i nærområdet:\n${m.link}\n\nLagre gjerne lenken på telefonen; den virker også uten dekning. Lurer dere på noe, kan dere spørre i guiden eller sende meg en melding.${sign}`;
      case "arrival":
        return `${hi} I dag er dagen – velkommen til ${m.propertyName}!${m.checkInTime ? ` Innsjekk er fra kl. ${m.checkInTime}.` : ""} Alt om ankomst, nøkler og Wi-Fi står i guiden:\n${m.link}\n\nGod tur, og si fra hvis noe ikke virker.${sign}`;
      case "departure":
        return `${hi} Håper dere har hatt et fint opphold på ${m.propertyName}.${m.checkOutTime ? ` Utsjekk er senest kl. ${m.checkOutTime} i morgen.` : ""} Sjekklisten for avreise finner dere her:\n${m.link}\n\nTusen takk for besøket – og god tur hjem!${sign}`;
    }
  }
  const hi = m.guestName ? `Hi ${m.guestName}!` : "Hi!";
  switch (kind) {
    case "before":
      return `${hi} We're looking forward to welcoming you to ${m.propertyName}. Here's the guide with everything you need – address, check-in, Wi-Fi, house rules and local tips:\n${m.link}\n\nSave the link on your phone; it works without coverage too. If anything is unclear, ask in the guide or send me a message.${sign}`;
    case "arrival":
      return `${hi} Today's the day – welcome to ${m.propertyName}!${m.checkInTime ? ` Check-in is from ${m.checkInTime}.` : ""} Arrival, keys and Wi-Fi are all in the guide:\n${m.link}\n\nSafe travels, and let me know if anything isn't working.${sign}`;
    case "departure":
      return `${hi} I hope you've enjoyed your stay at ${m.propertyName}.${m.checkOutTime ? ` Check-out is by ${m.checkOutTime} tomorrow.` : ""} The departure checklist is here:\n${m.link}\n\nThank you for staying – safe travels home!${sign}`;
  }
}
