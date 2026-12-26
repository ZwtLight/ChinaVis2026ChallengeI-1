type PlayRef = { id: string; name: string };

// Display suffixes are never lookup keys. Two editions may share all four digits.
export function createPlayLabel(plays: PlayRef[]) {
  const names = new Map(plays.map(p => [String(p.id), p.name]));
  const duplicates = new Set<string>();
  const seen = new Set<string>();
  for (const name of names.values()) {
    if (seen.has(name)) duplicates.add(name);
    seen.add(name);
  }
  return (id: string, fallback?: string, limit = Infinity) => {
    const key = String(id);
    const name = fallback ?? names.get(key) ?? '';
    const title = name.length > limit ? name.slice(0, limit) + '…' : name;
    return duplicates.has(name) ? `${title}(${key.slice(-4)})` : title;
  };
}

function uniqueIndex(plays: PlayRef[], key: (p: PlayRef) => string) {
  const index = new Map<string, PlayRef | null>();
  for (const play of plays) {
    const value = key(play);
    index.set(value, index.has(value) ? null : play);
  }
  return index;
}

export function playResolver(source: PlayRef[], target: PlayRef[]) {
  const byId = uniqueIndex(target, p => String(p.id));
  const numeric = (p: PlayRef) => String(p.id).replace(/^0+(?=\d+$)/, '');
  const byNumber = uniqueIndex(target, numeric);
  const byName = uniqueIndex(target, p => p.name);
  const original = uniqueIndex(source, p => String(p.id));
  const sourceNames = uniqueIndex(source, p => p.name);
  return (id: string) => {
    const item = original.get(String(id));
    const exact = byId.get(String(id));
    if (exact) return exact.id;
    if (!item) return;
    const padded = byNumber.get(numeric(item));
    if (padded && padded.name === item.name) return padded.id;
    // A name-only fallback must be unambiguous in both datasets.
    if (sourceNames.get(item.name)) return byName.get(item.name)?.id;
  };
}
