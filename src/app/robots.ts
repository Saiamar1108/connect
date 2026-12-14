import type { MetadataRoute } from "next";

// Public pages can be indexed; signed-in areas and auth flows can't.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/dashboard", "/tickets", "/grievances", "/auth/", "/reset-password", "/setup"],
    },
  };
}
