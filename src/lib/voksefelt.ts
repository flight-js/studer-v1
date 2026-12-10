// Tekstfelt som vokser med innholdet. Der nettleseren kan
// `field-sizing: content` (Chrome og Edge) gjør CSS-klassen jobben, og dette
// gjør ingenting. Safari og Firefox som mangler det, får høyden satt her i
// stedet. min-h-* og max-h-* fra klassene gjelder fortsatt.
let kanCss: boolean | null = null;

export function voksMedInnhold(el: HTMLTextAreaElement | null) {
  if (!el) return;
  kanCss ??= CSS.supports("field-sizing", "content");
  // Skjult felt (display: none) har ingen høyde å måle; det får rett høyde
  // neste gang eleven skriver i det.
  if (kanCss || el.getClientRects().length === 0) return;
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
}
