import test from "node:test";
import assert from "node:assert/strict";
import {
  migrateStorage,
  migrateSharedLayout,
  readLayout,
  saveLayout,
  storageKeys,
} from "../src/utils/StorageKeys.ts";

function setup(entries) {
  const data = new Map(Object.entries(entries));
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      get length() {
        return data.size;
      },
      key: (i) => [...data.keys()][i],
      getItem: (key) => data.get(key) ?? null,
      setItem: (key, value) => data.set(key, value),
      removeItem: (key) => data.delete(key),
    },
  });
  return data;
}

test("session migration is repeatable, preserves newer values and clears only old cache", () => {
  const data = setup({
    _auth: "old",
    [storageKeys.token]: "current",
    loggedIn: "true",
    wmdb_session_identifier: "id",
    wmdb_session_fingerprint: "hash",
    "wmdb.impersonation": '{"actorToken":"actor"}',
    "wmdb:map-cache:[]": "cached",
    authkit: "library",
  });
  migrateStorage();
  migrateStorage();
  assert.deepEqual(Object.fromEntries(data), {
    [storageKeys.token]: "current",
    [storageKeys.loggedIn]: "true",
    [storageKeys.identifier]: "id",
    [storageKeys.fingerprint]: "hash",
    [storageKeys.impersonation]: '{"actorToken":"actor"}',
    authkit: "library",
  });
});

test("first user inherits shared layout and personal widths remain isolated", () => {
  setup({
    "wmdb.sidebar.open": "false",
    "wmdb.sidebar.width": "310",
    "chlorides-split-width": "51",
    "manage.1.meters.split": "52.5",
    "manage.2.meters.split": "66",
    "manage.2.roles.split": "999",
  });
  migrateStorage();
  migrateSharedLayout(1);
  migrateSharedLayout(2);
  assert.equal(readLayout(1, "sidebar.open"), "false");
  assert.equal(readLayout(1, "sidebar.width-px"), "310");
  assert.equal(readLayout(1, "chlorides.split-percent"), "51");
  assert.equal(readLayout(2, "chlorides.split-percent"), undefined);
  assert.equal(readLayout(1, "meters.split-percent"), "52.5");
  assert.equal(readLayout(2, "roles.split-percent"), undefined);
  saveLayout(1, "meters.split-percent", 50);
  assert.equal(readLayout(2, "meters.split-percent"), "66");
  assert.equal(
    localStorage.getItem("meter-manager.user.1.layout.meters.split-percent"),
    "50",
  );
});

test("blocked storage does not break migration or layout defaults", () => {
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    get() {
      throw Error("blocked");
    },
  });
  migrateStorage();
  migrateSharedLayout(1);
  saveLayout(1, "sidebar.open", false);
  assert.equal(readLayout(1, "sidebar.open"), undefined);
});
