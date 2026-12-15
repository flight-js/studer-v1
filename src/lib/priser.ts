// Prisene som vises i appen. De må stemme med prisene i Stripe
// (STRIPE_PRIS_MANED og STRIPE_PRIS_AR i Supabase) – det er Stripe som trekker.

export type Plan = "maned" | "ar";

export const PRIS: Record<Plan, number> = { maned: 59, ar: 499 };
export const ARLIG_SPARING = PRIS.maned * 12 - PRIS.ar;

export const PLANNAVN: Record<string, string> = {
  gratis: "Gratis",
  maned: "Månedlig",
  ar: "Årlig",
};

export const ENHET: Record<Plan, string> = { maned: "/ mnd", ar: "/ år" };

// Må stemme med PROVEDAGER i supabase/functions/betaling.
export const PROVEDAGER = 14;

// Gratisplanen: alt som ikke koster oss noe per bruk.
export const GRATIS_FORDELER = [
  "Flashcards, quiz og sammendrag i alle fag",
  "Formelmatch, poeng, rangeringer og skolekonkurransen",
  "Repetisjon som husker hva du kan",
];

// Premium: KI-funksjonene og det som gjør deg klar til prøven.
export const FORDELER = [
  "Miniprøver på tid, med skriveoppgaver rettet av KI",
  "Spør KI og «Forklar med AI» i alle temaer",
  "Øv med egne notater, bilder, dokumenter og lydopptak",
  "Studiemetodene Pomodoro, Blurting og Feynman, med KI-retting",
  "Escape room med fire huskepalasser",
  "Repetisjon av hele faget før prøver og eksamen",
  "Tankekart for hvert tema",
  "50 % ekstra poeng til belønninger",
];

// Siste gratisdag hvis eleven starter prøveperioden i dag, f.eks. «26. desember».
export const gratisTil = () =>
  new Date(Date.now() + PROVEDAGER * 86_400_000).toLocaleDateString("nb-NO", { day: "numeric", month: "long" });

// Årsplanen delt på dagene i året, f.eks. «1,37».
export const prisPerDag = (PRIS.ar / 365).toFixed(2).replace(".", ",");

// Teksten på knappene som fører til Premium.
export const premiumKnapp = (kanProve: boolean) =>
  kanProve ? `Prøv Premium gratis i ${PROVEDAGER} dager` : "Få Premium";
