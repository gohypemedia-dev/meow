/**
 * Large site images also exist as WebP (about 90% smaller, same look,
 * transparency kept). The PNGs stay for paths already saved in the database;
 * this swaps those paths to the WebP copy when they're read.
 */
const OPTIMIZED: Record<string, string> = {
  "/product-bag.png": "/product-bag.webp",
  "/hero-cat-hills.png": "/hero-cat-hills.webp",
  "/hero-cat-hills-v2.png": "/hero-cat-hills-v2.webp",
  "/hero-cat-hills-mobile-v2.png": "/hero-cat-hills-mobile-v2.webp",
  "/showcase/meow/IMG_7598.PNG": "/showcase/meow/IMG_7598.webp",
  "/showcase/meow/IMG_7614.PNG": "/showcase/meow/IMG_7614.webp",
}

export function preferOptimizedImage<T extends string | null>(src: T): T {
  return (src ? OPTIMIZED[src] ?? src : src) as T
}
