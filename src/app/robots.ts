import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/constants";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/eventos/"],
      disallow: [
        "/checkout",
        "/checkout/",
        "/pedidos",
        "/pedidos/",
        "/painel",
        "/painel/",
        "/conta",
        "/entrar",
        "/cadastro",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
