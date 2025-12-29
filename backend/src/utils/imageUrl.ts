export const normalizeImageUrl = (url: string | undefined): string => {
  if (!url) return '';
  
  // Nếu đã là full URL (http/https), return luôn
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  
  // Remove leading slashes và "uploads/" prefix
  let cleanUrl = url.replace(/^\/+/, '').replace(/^uploads\//, '');
  
  // Đảm bảo có /uploads/ ở đầu
  return `/uploads/${cleanUrl}`;
};

export const getImagePath = (filename: string, folder: 'images' | 'audio' = 'images'): string => {
  return `/uploads/${folder}/${filename}`;
};