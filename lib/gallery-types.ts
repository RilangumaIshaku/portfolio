export const galleryTypes = ["Web", "Mobile", "Assets"] as const;
export type GalleryType = (typeof galleryTypes)[number];

export function getGalleryType(value: unknown, fallback: GalleryType = "Web"): GalleryType {
  return galleryTypes.find((type) => type === value) ?? fallback;
}
