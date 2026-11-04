import { cookies, headers } from "next/headers";
import { regionFromHostname } from "@/config/regions";
import { REGION_COOKIE, parseRegionCookie } from "@/lib/region/cookies";

export async function getCurrentRegion() {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const domainRegion = regionFromHostname(headerStore.get("host")?.split(":")[0]);

  if (domainRegion) {
    return domainRegion;
  }

  return parseRegionCookie(cookieStore.get(REGION_COOKIE)?.value) ?? "global";
}
