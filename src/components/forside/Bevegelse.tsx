"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { useEffect } from "react";

gsap.registerPlugin(ScrollTrigger);

// Når de store ordene og teksten under har glidd på plass, tas masker og
// animasjoner bort (data-ro i globals.css). Ellers ligger hvert ord igjen som
// et eget lag, og Safari tegner dem litt etter hverandre når man ruller tilbake.
function roEtterpaa(del: HTMLElement) {
  const gaar = del
    .getAnimations({ subtree: true })
    .filter((a) => a instanceof CSSAnimation && ["fs-stig", "fs-folg", "ton-inn"].includes(a.animationName));
  // Avbrytes de (delen gjøres klar på nytt), skal den ikke stilles i ro.
  Promise.all(gaar.map((a) => a.finished)).then(
    () => del.setAttribute("data-ro", ""),
    () => {},
  );
}

// Bevegelsene som går over hele forsiden: myk rulling (Lenis – den eneste
// rullemotoren), overskrifter ord for ord, innslide av grupper, dybden mellom
// flatene, menyfargen og lampelyset i avslutningen. Med «redusert bevegelse» står alt i sluttilstand
// og rullingen er nettleserens egen. Heroen og grafikken styrer seg selv.

export function Bevegelse() {
  useEffect(() => {
    const rot = document.querySelector<HTMLElement>("[data-forside]");
    const meny = document.querySelector<HTMLElement>(".fs-meny");
    if (!rot || !meny) return;
    const mm = gsap.matchMedia();
    let lenis: Lenis | null = null;
    const settTopp = (y: number) => (meny.dataset.topp = String(y < 12));
    const etterMaling = () => settTopp(window.scrollY);

    const ctx = gsap.context(() => {
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.95 });
        const l = lenis;
        l.on("scroll", ScrollTrigger.update);
        const raf = (tid: number) => l.raf(tid * 1000);
        gsap.ticker.add(raf);
        gsap.ticker.lagSmoothing(0);

        gsap.utils.toArray<HTMLElement>("[data-ord]", rot).forEach((h) => {
          const inn = { trigger: h, start: "top 86%", once: true };
          const ord = h.querySelectorAll(".ord");
          gsap.from(ord, { opacity: 0, duration: 0.75, ease: "sine.inOut", stagger: 0.055, scrollTrigger: inn });
          gsap.from(ord, {
            y: "0.8em",
            duration: 1.5,
            ease: "expo.out",
            stagger: 0.055,
            scrollTrigger: inn,
            // Ferdig: rydd bort lag og masker, så overskriften står helt i ro.
            onComplete: () => {
              gsap.set(ord, { clearProps: "transform,opacity" });
              h.setAttribute("data-ro", "");
            },
          });
        });

        gsap.utils.toArray<HTMLElement>("[data-vis-gruppe]", rot).forEach((g) => {
          gsap.from(g.querySelectorAll("[data-vis]"), {
            y: 28,
            autoAlpha: 0,
            duration: 0.9,
            ease: "power3.out",
            stagger: 0.08,
            clearProps: "transform,opacity,visibility",
            scrollTrigger: { trigger: g, start: "top 84%", once: true },
          });
        });

        const hero = rot.querySelector<HTMLElement>(".fs-stig")?.closest("section");
        if (hero) roEtterpaa(hero);

        const cta = rot.querySelector<HTMLElement>("[data-lampelys]");

        // Avslutningen speiler heroen: lyset brer seg rolig bak overskriften
        // mens ordene glir opp av mørket (CSS-animasjonen starter da). Når den
        // er helt ute av bildet, gjøres den klar igjen, så den kommer likt inn
        // hver gang. Er den så vidt synlig, røres den ikke.
        const slutt = cta?.querySelector<HTMLElement>(".fs-stig");
        const lys = cta?.querySelector<HTMLElement>("[data-lys]");
        const glod = cta?.querySelector<HTMLElement>("[data-glod]");
        if (cta && slutt && lys && glod) {
          const lysOpp = gsap
            .timeline({ paused: true })
            .fromTo(lys, { opacity: 0 }, { opacity: 1, duration: 2.2, ease: "sine.inOut" }, 0)
            .fromTo(glod, { scale: 0.72 }, { scale: 1, duration: 2.8, ease: "power2.out" }, 0);
          // Berøringsskjermer har ingen mus å følge: der driver gløden sakte
          // fram og tilbake, alltid fra midten.
          const drift = window.matchMedia("(hover: none)").matches
            ? gsap
                .timeline({ repeat: -1, yoyo: true, paused: true, defaults: { duration: 4.5, ease: "sine.inOut" } })
                .fromTo(glod, { x: 0, y: 0 }, { x: () => cta.offsetWidth * 0.2, y: () => -cta.offsetHeight * 0.12 })
                .to(glod, { x: () => -cta.offsetWidth * 0.18, y: () => cta.offsetHeight * 0.1 })
            : null;
          const gjorKlar = () => {
            cta.removeAttribute("data-ro");
            cta.setAttribute("data-vent", "");
            lysOpp.pause(0);
            drift?.pause(0);
          };
          gjorKlar();
          ScrollTrigger.create({
            trigger: slutt,
            start: "top 74%",
            onEnter: () => {
              if (!cta.hasAttribute("data-vent")) return;
              cta.removeAttribute("data-vent");
              roEtterpaa(cta);
              lysOpp.restart();
              drift?.restart();
            },
          });
          ScrollTrigger.create({ trigger: cta, start: "top bottom", onLeaveBack: gjorKlar });
        }

        // Med mus følger lyset den, litt etter.
        let flyttGlod: ((e: PointerEvent) => void) | undefined;
        if (cta && glod) {
          const tilX = gsap.quickTo(glod, "x", { duration: 0.8, ease: "power3.out" });
          const tilY = gsap.quickTo(glod, "y", { duration: 0.8, ease: "power3.out" });
          flyttGlod = (e: PointerEvent) => {
            if (e.pointerType === "touch") return;
            const b = cta.getBoundingClientRect();
            tilX(e.clientX - b.left - b.width / 2);
            tilY(e.clientY - b.top - b.height / 2);
          };
          cta.addEventListener("pointermove", flyttGlod);
        }

        return () => {
          if (cta && flyttGlod) cta.removeEventListener("pointermove", flyttGlod);
          cta?.removeAttribute("data-vent");
          cta?.setAttribute("data-ro", "");
          gsap.ticker.remove(raf);
          gsap.ticker.lagSmoothing(500, 33);
          l.destroy();
          lenis = null;
        };
      });

      // Dybde mellom flatene på store skjermer: heroen og fagene ruller litt
      // saktere mens neste flate legger seg over, og avslutningen kommer fram
      // under det lyse arket. På mobil ruller alt likt, så det går jevnt der.
      mm.add("(prefers-reduced-motion: no-preference) and (min-width: 1024px)", () => {
        gsap.utils.toArray<HTMLElement>("[data-dybde]", rot).forEach((el) => {
          const inn = el.dataset.dybde === "inn";
          gsap.fromTo(
            el,
            { y: inn ? -150 : 0 },
            {
              y: inn ? 0 : 150,
              ease: "none",
              scrollTrigger: {
                trigger: el.parentElement,
                start: inn ? "top bottom" : "bottom bottom",
                end: inn ? "top 20%" : "bottom top",
                scrub: true,
              },
            },
          );
        });
      });

      // Menyen: gjennomsiktig helt øverst, ellers farget etter flaten under.
      ScrollTrigger.create({ start: 0, end: "max", onUpdate: (st) => settTopp(st.scroll()) });
      settTopp(window.scrollY);
      // Under en ommåling står siden et øyeblikk øverst: sett menyen riktig igjen.
      ScrollTrigger.addEventListener("refresh", etterMaling);
      gsap.utils.toArray<HTMLElement>("[data-flate='dag']", rot).forEach((flate) => {
        ScrollTrigger.create({
          trigger: flate,
          start: "top 40px",
          end: "bottom 40px",
          onToggle: (st) => (meny.dataset.flate = st.isActive ? "dag" : "natt"),
        });
      });
    }, rot);

    // Lenker til steder på siden: rull mykt dit og flytt fokus, så tastatur og
    // skjermleser også havner riktig.
    const onKlikk = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>("a[href^='#']");
      const id = a?.getAttribute("href")?.slice(1);
      const mal = id ? document.getElementById(id) : null;
      if (!a || !mal || !lenis) return;
      e.preventDefault();
      lenis.scrollTo(mal, { offset: id === "innhold" ? 0 : -24 });
      if (!mal.hasAttribute("tabindex")) mal.setAttribute("tabindex", "-1");
      mal.focus({ preventScroll: true });
      history.replaceState(null, "", `#${id}`);
    };
    document.addEventListener("click", onKlikk);

    const oppdater = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(oppdater);
    window.addEventListener("load", oppdater);
    // Fagene, øvingene og svarene endrer høyden på siden: mål på nytt, så det
    // som ligger lenger ned, starter på riktig sted. Først når animasjonen som
    // endret høyden, er ferdig (den lengste varer ett sekund).
    let vent: number | undefined;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(vent);
      // true: vent til rullingen har stoppet, så den ikke rykker.
      vent = window.setTimeout(() => ScrollTrigger.refresh(true), 1100);
    });
    ro.observe(rot);

    return () => {
      ScrollTrigger.removeEventListener("refresh", etterMaling);
      ro.disconnect();
      window.clearTimeout(vent);
      document.removeEventListener("click", onKlikk);
      window.removeEventListener("load", oppdater);
      ctx.revert();
      mm.revert();
    };
  }, []);

  return null;
}
