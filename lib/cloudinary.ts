// Adds q_auto,f_auto so Cloudinary picks the best quality/format for each browser.
export const optimizeCloudinaryUrl = (url: string): string =>
  url.replace('/upload/', '/upload/q_auto,f_auto/');
