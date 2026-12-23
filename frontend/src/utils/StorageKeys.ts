// Use dot-separated scopes, kebab-case names and explicit units for dimensions.
const prefix = "meter-manager";
export const storageKeys = {
  token: `${prefix}.session.access-token`,
  loggedIn: `${prefix}.session.logged-in`,
  identifier: `${prefix}.session.identifier`,
  fingerprint: `${prefix}.session.fingerprint`,
  impersonation: `${prefix}.session.impersonation`,
  mapPrefix: `${prefix}.cache.map.`,
  layout: (id: number, name: LayoutName) =>
    `${prefix}.user.${id}.layout.${name}`,
};
const sections = [
  "meters",
  "meter-history",
  "wells",
  "parts",
  "meter-types",
  "users",
  "roles",
  "service-accounts",
  "settings",
] as const;
export type ManagementSection = (typeof sections)[number];
const legacyShared = {
  "sidebar.open": "wmdb.sidebar.open",
  "sidebar.width-px": "wmdb.sidebar.width",
  "sidebar.reports-open": "wmdb.sidebar.reports.open",
  "chlorides.split-percent": "chlorides-split-width",
  "monitoring-wells.split-percent": "monitoringwells-split-width",
};
export type LayoutName =
  | `${ManagementSection}.height-px`
  | keyof typeof legacyShared
  | `${ManagementSection}.split-percent`;

function valid(name: LayoutName, raw: string | null) {
  if (!raw) return false;
  if (name.endsWith(".height-px"))
    return Number.isSafeInteger(Number(raw)) && Number(raw) > 0;
  if (name === "sidebar.width-px")
    return Number.isFinite(Number(raw)) && Number(raw) > 70;
  if (name.endsWith(".split-percent")) {
    const n = Number(raw);
    return (
      n >= 35 && n <= 72 && (!(name in legacyShared) || Number.isInteger(n))
    );
  }
  return raw === "true" || raw === "false";
}

function move(old: string, key: string, check: (v: string | null) => boolean) {
  const value = localStorage.getItem(old);
  if (value === null) return;
  if (!check(localStorage.getItem(key)) && check(value))
    localStorage.setItem(key, value);
  localStorage.removeItem(old);
}

export function migrateStorage() {
  try {
    const keys = Array.from(
      { length: localStorage.length },
      (_, i) => localStorage.key(i) ?? "",
    );
    for (const key of keys)
      if (key.startsWith("wmdb:map-cache:")) localStorage.removeItem(key);
    for (const [old, key] of Object.entries({
      _auth: storageKeys.token,
      loggedIn: storageKeys.loggedIn,
      wmdb_session_identifier: storageKeys.identifier,
      wmdb_session_fingerprint: storageKeys.fingerprint,
      "wmdb.impersonation": storageKeys.impersonation,
    }))
      move(old, key, (v) => {
        if (!v) return false;
        if (key === storageKeys.loggedIn) return v === "true";
        if (key === storageKeys.impersonation) {
          try {
            return !!JSON.parse(v)?.actorToken;
          } catch {
            return false;
          }
        }
        return !!v.trim();
      });
    for (const old of keys) {
      const match = /^manage\.(\d+)\.([a-z-]+)\.split$/.exec(old);
      const section = sections.find((s) => s === match?.[2]);
      if (match && section) {
        const name: LayoutName = `${section}.split-percent`;
        move(old, storageKeys.layout(Number(match[1]), name), (v) =>
          valid(name, v),
        );
      }
    }
  } catch {
    /* Retry remaining keys on the next launch. */
  }
}

export function migrateSharedLayout(id: number) {
  try {
    for (const name of Object.keys(
      legacyShared,
    ) as (keyof typeof legacyShared)[]) {
      move(legacyShared[name], storageKeys.layout(id, name), (v) =>
        valid(name, v),
      );
    }
  } catch {
    /* Storage may be unavailable. */
  }
}

export function readLayout(id: number | undefined, name: LayoutName) {
  if (id == null) return;
  try {
    const raw = localStorage.getItem(storageKeys.layout(id, name));
    if (valid(name, raw)) return raw;
    if (name in legacyShared) {
      const old = localStorage.getItem(
        legacyShared[name as keyof typeof legacyShared],
      );
      if (valid(name, old)) return old;
    }
  } catch {
    /* Use defaults. */
  }
}

export function saveLayout(
  id: number | undefined,
  name: LayoutName,
  value: number | boolean,
) {
  if (id == null || !valid(name, String(value))) return;
  try {
    localStorage.setItem(storageKeys.layout(id, name), String(value));
  } catch {
    /* Keep in-memory state. */
  }
}
