// Finds Sui ids in a message: coin and NFT types such as 0x2::sui::SUI, and
// full 32-byte ids such as a package. Never looks anything up by itself.

export interface SuiId {
  raw: string;
  span: [number, number];
  /** The address part, padded to 64 hex digits, lower case. */
  address: string;
  /** address::module::Name, or null for a bare id. Type arguments are dropped. */
  type: string | null;
}

const ID = /(?<![\w])0x([0-9a-fA-F]{1,64})(?:::([A-Za-z_]\w{0,127})::([A-Za-z_]\w{0,127}))?/g;

export const normalizeAddress = (hex: string) => `0x${hex.toLowerCase().replace(/^0x/, '').padStart(64, '0')}`;

export function findSuiIds(message: string): SuiId[] {
  const ids: SuiId[] = [];
  const seen = new Set<string>();
  for (const m of message.matchAll(ID)) {
    const [raw, hex, module, name] = m;
    // A bare short number like 0x2 or 0xdead is not an id anyone can look up.
    if (!module && hex.length < 60) continue;
    const address = normalizeAddress(hex);
    const type = module ? `${address}::${module}::${name}` : null;
    const key = type ?? address;
    if (seen.has(key)) continue;
    seen.add(key);
    ids.push({ raw, span: [m.index, m.index + raw.length], address, type });
  }
  return ids;
}
