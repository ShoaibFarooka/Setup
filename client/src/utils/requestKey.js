// A request key: made once when a form opens (or a wizard starts) and sent with its create request, so the server makes
// one record however often it is sent (server utils/create-once.util.js). A new form gets a new key.
// crypto.randomUUID exists only on HTTPS and localhost; elsewhere the same kind of UUID (version 4) is built from
// crypto.getRandomValues, which every browser has.
export const newRequestKey = () => {
    if (globalThis.crypto.randomUUID) {
        return globalThis.crypto.randomUUID();
    }
    const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};
