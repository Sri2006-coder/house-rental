const b64chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function base64Decode(str: string): string {
  // Clean up URL-safe characters and sanitize
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4) {
    base64 += '=';
  }
  
  // Use global atob if available (e.g. in web environment)
  if (typeof atob === 'function') {
    try {
      return atob(base64);
    } catch (e) {
      // Fallback to manual decoding if atob fails
    }
  }

  let result = '';
  let buffer = 0;
  let bits = 0;

  for (let i = 0; i < base64.length; i++) {
    const char = base64[i];
    if (char === '=') break;
    const value = b64chars.indexOf(char);
    if (value === -1) continue;

    buffer = (buffer << 6) | value;
    bits += 6;

    if (bits >= 8) {
      bits -= 8;
      const byte = (buffer >> bits) & 0xff;
      result += String.fromCharCode(byte);
    }
  }
  return result;
}

export function decodeJwt(token: string): any {
  try {
    if (!token) return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    
    const payloadSegment = parts[1];
    const rawPayload = base64Decode(payloadSegment);
    
    // Support UTF-8 multi-byte characters
    const jsonPayload = decodeURIComponent(
      rawPayload
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    
    return JSON.parse(jsonPayload);
  } catch (error) {
    console.error('Failed to decode JWT:', error);
    return null;
  }
}
