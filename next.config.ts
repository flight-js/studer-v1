import type { NextConfig } from "next";

// Ved testing fra mobil kan utvikleren angi ett vertsnavn eller én IP.
// Bruk bare vertsnavnet fra den aktive tunnelen, uten skjema eller port.
const vert = process.env.STUDER_DEV_HOST?.trim().toLowerCase();
if (vert && !/^[a-z0-9-]+(?:\.[a-z0-9-]+)*$/.test(vert)) {
  throw new Error("STUDER_DEV_HOST må være ett vertsnavn uten port eller jokertegn.");
}

const nextConfig: NextConfig = {
  output: "export",
  allowedDevOrigins: vert ? [vert] : [],
  // Prosjektmappen, så de åpne pensumsidene (src/lib/pensumsider.ts) finner
  // content/ også når `next dev <mappe>` startes fra en annen mappe.
  env: { STUDER_PROSJEKT: __dirname },
};

export default nextConfig;
