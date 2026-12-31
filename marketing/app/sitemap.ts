import type { MetadataRoute } from "next";
import { SITE_URL } from "@/content/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = ["", "/pricing", "/verkaufen", "/geerbtes-haus-verkaufen", "/zwangsversteigerungen",
    ...["duesseldorf", "essen", "krefeld", "duisburg", "wuppertal", "koeln", "dortmund"].map((s) => `/zwangsversteigerungen/${s}`), "/mieten", "/kontakt", "/impressum", "/datenschutz"];
  return routes.map((r) => ({
    url: `${SITE_URL}${r}`,
    changeFrequency: r === "" ? "weekly" : "monthly",
    priority: r === "" ? 1 : r === "/impressum" || r === "/datenschutz" ? 0.2 : 0.8,
  }));
}
