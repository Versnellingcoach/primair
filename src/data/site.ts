import data from "./site.json";
import coachData from "./coaches.json";
import caseData from "./cases.json";
import aanbodData from "./aanbod.json";
import workshopData from "./workshop.json";

export interface Address { street: string; postalCode: string; city: string }
export interface Video { id: string; titel: string; beschrijving: string; coach?: string; src: string; poster: string; captions?: string; duration: string; uploadDate: string; bron: string; toestemming: boolean; ondertiteling?: boolean }

export interface Credit { label: string; name: string; url: string | null; logo: string | null }

export const site = data as typeof data & {
  credits: Credit[];
  owner: { name: string; address: Address | null; kvk: string | null; btw: string | null };
  videos: Video[];
};
export interface Coach {
  slug: string; name: string; role: string; alt: string;
  intro: string | null; achtergrond: string | null; expertise: string[]; projecten: string[];
  quote: string | null; linkedin: string | null;
}
export const coaches = coachData as Coach[];
export const cases = caseData as Array<Record<string, any>>;

/** Heeft een coach iets om te tonen op een eigen profielpagina (tekst, projecten of video)? */
export const heeftProfiel = (c: Coach) =>
  !!(c.intro || c.achtergrond || c.quote || c.expertise.length || c.projecten.length
    || cases.some((x) => x.coach === c.slug) || site.videos.some((v) => v.coach === c.slug && mag(v)));

/** Hoofdactie op de hele site: naar de contactpagina. */
export const start = { href: "/contact", label: "Start de versnelling" };
export const telHref = "tel:" + site.phone.e164;

/** De drie onderdelen van het aanbod (volgorde en teksten in aanbod.json). */
export const aanbod = aanbodData.map((a) => ({ ...a, href: `/aanbod/${a.id}` }));

/** Workshop versnellingsaanpak (teksten, data en prijs in workshop.json). */
export const workshop = workshopData;

/** Subsidieadvies hoort bij het aanbod (menu en kruimelpad), maar houdt het adres /subsidie. */
export const subsidieadvies = { href: "/subsidie", label: "Subsidieadvies" };

export const nav: { href: string; label: string; sub?: { href: string; label: string }[]; ook?: string[] }[] = [
  { href: "/aanbod", label: "Aanbod", sub: [...aanbod.map((a) => ({ href: a.href, label: a.naam })), subsidieadvies], ook: [subsidieadvies.href] },
  { href: "/cases", label: "Praktijkvoorbeelden" },
  { href: "/team", label: "Team" },
  { href: "/contact", label: "Contact" },
];

/**
 * Onderwerpen op /contact. Met /contact?onderwerp=<id> staat een onderwerp vooraf gekozen.
 * Een keuze opent nog geen mail; dat doet pas de knop "Mail ons".
 */
export const onderwerpen: { id: string; label: string; subject: string; body?: string }[] = [
  { id: "kennismaking", label: "Kennismaking", subject: "Kennismaking Versnellingscoach", body: "Beste Versnellingscoach,\n\nIk wil graag kennismaken.\n\nOrganisatie:\nWaar gaat het om (project, organisatie of training):\nKorte toelichting:\nTelefoonnummer:\n" },
  { id: "project", label: "Een project versnellen: 100 of 200 dagen?", subject: "Project versnellen: welk traject past?" },
  { id: "organisatie", label: "Onze organisatie versterken", subject: "Organisatie versterken" },
  { id: "workshop", label: "Workshop versnellingsaanpak: inschrijven of meer informatie", subject: "Workshop versnellingsaanpak", body: `Beste Versnellingscoach,\n\nIk wil mij graag inschrijven voor de workshop versnellingsaanpak (${workshopData.data.map((d) => d.tekst).join(" en ")}).\nOf: ik wil graag meer informatie / een inhousetraining.\n\nNaam deelnemer(s):\nOrganisatie:\nFunctie:\nTelefoonnummer:\n` },
  { id: "training", label: "Opleiden en trainen voor ons team", subject: "Mogelijkheden opleiden en trainen" },
  { id: "subsidie", label: "Subsidieadvies", subject: "Subsidievraag", body: "Beste Versnellingscoach,\n\nWij willen graag weten welke landelijke of provinciale ondersteuning past bij ons project.\n\nOrganisatie en provincie:\nProject of vraag:\nTelefoonnummer:\n" },
  { id: "anders", label: "Een andere ruimtelijke opgave", subject: "Versnelling van een andere ruimtelijke opgave" },
];
/** Link naar de contactpagina met een vooraf gekozen onderwerp. */
export const contact = (onderwerp?: string) => (onderwerp ? `/contact?onderwerp=${onderwerp}` : "/contact");

export const kennismakingBody = "Beste Versnellingscoach,\n\nIk wil graag kennismaken.\n\nOrganisatie:\nWaar gaat het om (project, organisatie of training):\nKorte toelichting:\nTelefoonnummer:\n";

const defaultBody = "Beste Versnellingscoach,\n\n\n\nOrganisatie:\nTelefoonnummer:\n";

/** Mailto-link met passend onderwerp; wordt bij de build gerenderd en werkt dus ook zonder JavaScript. */
export function mail(subject: string, body: string = defaultBody): string {
  return `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export const kennismaking = mail("Kennismaking Versnellingscoach", kennismakingBody);

/**
 * Beeld waarvoor nog geen toestemming is bevestigd (klantlogo's, video) tonen we alleen op
 * Vercel-previews (afgeschermd) of als SHOW_UNCONFIRMED=true. Op productie blijft het weg
 * totdat in de data "toestemming": true staat.
 */
export const showUnconfirmed = process.env.VERCEL_ENV === "preview" || process.env.SHOW_UNCONFIRMED === "true";
export const mag = (item: { toestemming?: boolean }) => item.toestemming === true || showUnconfirmed;

/** Alleen indexeren op de productieomgeving als dat expliciet is aangezet (ALLOW_INDEXING=true in Vercel). */
export const indexable = process.env.VERCEL_ENV === "production" && process.env.ALLOW_INDEXING === "true";

export const orgId = site.url + "/#organisatie";
export const serviceId = site.url + "/#versnellingscoach";

export function serviceSchema(name: string, description: string, path: string) {
  return {
    "@type": "Service",
    "@id": site.url + path,
    name,
    description,
    serviceType: name,
    provider: { "@id": serviceId },
    areaServed: { "@type": "Country", name: "Nederland" },
  };
}

/** Video op id, alleen als die getoond mag worden (toestemming of preview). */
export function video(id: string): Video | null {
  const v = site.videos.find((x) => x.id === id);
  return v && mag(v) ? v : null;
}

/** Structured data voor de video's die op een pagina staan. */
export function videoSchema(...ids: string[]) {
  return ids.map(video).filter((v): v is Video => !!v).map((v) => ({
    "@type": "VideoObject",
    name: v.titel,
    description: v.beschrijving,
    thumbnailUrl: site.url + v.poster,
    contentUrl: site.url + v.src,
    uploadDate: v.uploadDate,
    duration: v.duration,
    inLanguage: "nl-NL",
  }));
}
