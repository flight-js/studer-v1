import { Fragment } from "react";

// Overskrift der ordene løfter seg fram i én bølge (.fs-stig i globals.css).
// Skjermlesere får hele teksten samlet.
export function Stigtittel({ children, animert = true }: { children: string; animert?: boolean }) {
  if (!animert) return children;
  return (
    <>
      <span className="sr-only">{children}</span>
      <span aria-hidden="true" className="fs-stig">
        {children.split(" ").map((ord, i) => (
          <Fragment key={i}>
            <span>
              <span style={{ "--i": i } as React.CSSProperties}>{ord}</span>
            </span>{" "}
          </Fragment>
        ))}
      </span>
    </>
  );
}
