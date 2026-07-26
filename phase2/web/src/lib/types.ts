/**
 * Product type matching Supabase schema
 */
export interface Product {
  id: string;
  name: string;
  image_path: string;
  category: string | null;
  sub_category: string | null;
  gender?: string | null;
  color?: string | null;
  season?: string | null;
  usage?: string | null;
  similarity?: number; // Optional, set by search results
}

/**
 * Utility to convert product image_path to full Supabase storage URL
 */
export function productImageUrl(imagePath: string): string {
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!baseUrl) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL not configured");
  }
  return `${baseUrl}/storage/v1/object/public/product-images/${imagePath}`;
}
