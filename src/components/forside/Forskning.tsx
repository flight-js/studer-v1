"use client";

import { ScrollTrigger } from "gsap/ScrollTrigger";
import { gsap } from "gsap";
import { useEffect, useRef } from "react";

gsap.registerPlugin(ScrollTrigger);

// «Øving som faktisk virker» på forsiden: ett funn fra forskningen, vist med
// ord som blir glemt. Den samme teksten står to ganger, og mens man ruller,
// forsvinner ordene til like stor andel står igjen som i studien. Bare
// påstander vi kan dokumentere (markedsføringsloven § 3), med kilde. Ingen
// påstander om karakterer – vi har ikke data på det.
//
// Uten JavaScript og ved redusert bevegelse står alt i sluttilstanden.

// * står igjen i begge, + bare hos dem som testet seg selv. 21 av 53 ord er
// 40 %, og 32 av 53 er 60 %.
const TEKST =
  "Etter +Brønsteds definisjon *er *en *syre et *stoff *som *gir +fra seg et +proton, *og *en *base et stoff som *tar *opp et +proton. *En *reaksjon *der *et proton +overføres, +kalles en +protolyse. *Et *stoff *som *både +kan gi fra seg og ta opp +protoner, kalles en +amfolytt. *Vann *er det +viktigste eksemplet.";

type Ord = { ord: string; nivaa: number };
const ORD: Ord[] = TEKST.split(" ").map((o) =>
  o[0] === "*" ? { ord: o.slice(1), nivaa: 2 } : o[0] === "+" ? { ord: o.slice(1), nivaa: 1 } : { ord: o, nivaa: 0 },
);

const GRUPPER = [
  { id: "leste", navn: "Leste teksten på nytt", verdi: 40, krav: 2, uthevet: false },
  { id: "testet", navn: "Testet seg selv", verdi: 61, krav: 1, uthevet: true },
];

export function Forskning() {
  const rot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = rot.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const rydd = gsap.utils.toArray<HTMLElement>("[data-gruppe]", el).map((gruppe) => {
        const tall = gruppe.querySelector<HTMLElement>("[data-tall]")!;
        const maal = Number(tall.dataset.tall);
        // Ordene som blir borte, spredt utover teksten og ikke fra venstre.
        const glemmes = gsap.utils
          .toArray<HTMLElement>("[data-glemmes]", gruppe)
          .map((ord, i) => ({ ord, plass: (i * 7) % 19 }))
          .sort((a, b) => a.plass - b.plass)
          .map((x) => x.ord);
        const sett = (p: number) => {
          const antall = Math.round(p * glemmes.length);
          glemmes.forEach((ord, i) => ord.toggleAttribute("data-borte", i < antall));
          tall.toggleAttribute("data-ferdig", p === 1);
          tall.textContent = `${Math.round(100 - p * (100 - maal))} %`;
        };
        sett(0);
        // Bare framover: ordene som er glemt, blir borte når man ruller tilbake.
        let kommet = 0;
        const videre = (st: ScrollTrigger) => {
          if (st.progress <= kommet) return;
          kommet = st.progress;
          sett(kommet);
        };
        ScrollTrigger.create({
          trigger: gruppe,
          start: "top 74%",
          end: "top 36%",
          onUpdate: videre,
          onRefresh: videre,
        });
        return () => sett(1);
      });
      return () => rydd.forEach((f) => f());
    });
    return () => mm.revert();
  }, []);

  return (
    <figure ref={rot} className="flex flex-col gap-10 lg:gap-14">
      <div className="grid lg:grid-cols-2 gap-x-16 gap-y-12">
        {GRUPPER.map((g) => (
          <div key={g.id} data-gruppe className="border-t border-border-strong pt-6 flex flex-col gap-6">
            <p className="flex items-end justify-between gap-6">
              <span className="text-lg font-semibold leading-tight pb-2">{g.navn}</span>
              <span className="sr-only">: {g.verdi} prosent husket en uke senere.</span>
              <span
                aria-hidden="true"
                className="grid font-display text-7xl sm:text-8xl font-semibold tracking-[-0.04em] leading-none tabular-nums whitespace-nowrap"
              >
                {/* Holder av plass til det bredeste tallet, så teksten ved siden av står stille. */}
                <span className="invisible [grid-area:1/1]">100 %</span>
                <span data-tall={g.verdi} data-ferdig="" className={`[grid-area:1/1] justify-self-end ${g.uthevet ? "fs-strek" : "text-faint"}`}>
                  {g.verdi} %
                </span>
              </span>
            </p>
            <p aria-hidden="true" className="font-display text-[21px] sm:text-2xl lg:text-[27px] leading-[1.5] tracking-[-0.01em]">
              {ORD.map((o, i) => {
                // --fall: hver sin vei og fart, så ordene løsner litt ulikt.
                const borte = o.nivaa < g.krav;
                return (
                  <span key={i}>
                    <span className="glemt-ord" style={{ "--fall": (i * 5) % 7 } as React.CSSProperties} data-glemmes={borte ? "" : undefined} data-borte={borte ? "" : undefined}>
                      {o.ord}
                    </span>{" "}
                  </span>
                );
              })}
            </p>
          </div>
        ))}
      </div>
      <figcaption className="text-sm leading-relaxed text-muted max-w-[68ch]">
        Så mye husket studentene en uke senere (Roediger og Karpicke, 2006). Teksten over er et eksempel fra Kjemi 1, der
        omtrent like stor del av ordene står igjen.{" "}
        <a
          href="https://source.washu.edu/2006/03/repeated-testtaking-better-for-retention-than-repeated-studying-research-shows/"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-foreground underline decoration-border-strong decoration-2 underline-offset-4 hover:decoration-foreground"
        >
          Les om studien
        </a>
      </figcaption>
    </figure>
  );
}
