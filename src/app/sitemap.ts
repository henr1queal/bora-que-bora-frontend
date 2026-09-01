import type { MetadataRoute } from "next";
import { listPublicEvents } from "@/lib/api/core";
import { SITE_URL } from "@/lib/constants";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries: MetadataRoute.Sitemap = [
    { url: SITE_URL, changeFrequency: "daily", priority: 1 },
  ];

  const eventEntries: MetadataRoute.Sitemap = [];
  let page = 0;
  const size = 100;

  while (true) {
    const result = await listPublicEvents(page, size);
    for (const event of result.content) {
      eventEntries.push({
        url: `${SITE_URL}/eventos/${event.id}`,
        changeFrequency: "daily",
        priority: 0.8,
      });
    }
    if (result.last) break;
    page += 1;
    // trava de segurança: 100 páginas * 100 itens já cobre 10 mil eventos.
    if (page > 100) break;
  }

  return [...staticEntries, ...eventEntries];
}
