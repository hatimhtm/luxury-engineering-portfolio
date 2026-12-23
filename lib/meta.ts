import type { Metadata } from "next";

/** What a page says about itself to search engines, and to whoever is sent its link (its picture: scripts/og.cjs). */
export function meta(title: string, description: string, path: string, image: { url: string; width: number; height: number }): Metadata {
    const full = `${title}, Hatim El Hassak`;
    return {
        title,
        description,
        alternates: { canonical: path },
        openGraph: { type: "website", url: path, siteName: "Hatim El Hassak", title: full, description, images: [{ ...image, alt: full }] },
        twitter: { card: "summary_large_image", title: full, description, images: [image.url] },
    };
}

export const og = (name: string) => ({ url: `/og/${name}.jpg`, width: 1200, height: 630 });
