export const SITE_NAME = "Bora que bora";
export const SITE_URL = process.env.SITE_URL ?? "http://localhost:3000";
export const SITE_DESCRIPTION =
  "Compre ingressos de shows, festas e eventos em todo o Brasil. Bora que bora é o marketplace onde produtoras de qualquer tamanho vendem direto pro público.";
/** OG image de marca (gerada em app/opengraph-image.tsx), usada em todo evento até existir imagem própria no backend. */
export const DEFAULT_OG_IMAGE = `${SITE_URL}/opengraph-image`;
