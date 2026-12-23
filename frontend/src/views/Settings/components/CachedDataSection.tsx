import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { Box, Divider, Stack, Typography } from "@mui/material";
import { enqueueSnackbar } from "notistack";
import { useQueryClient } from "react-query";
import { invalidateMapDataCaches } from "@/service/mapCache";
import {
  listSavedMaps,
  MAP_CACHE_TTL_MS,
  removeSavedMap,
} from "@/utils/MapCache";
import { storageKeys } from "@/utils/StorageKeys";
import { formatDateTime } from "./SessionShared";

type MapEntry = ReturnType<typeof listSavedMaps>[number];

const mapTypes = [
  "Meter Locations",
  "Well Locations",
  "Chloride Well Locations",
] as const;

function mapName(entry: MapEntry) {
  if (entry.route === "meters_locations") return mapTypes[0];
  if (entry.chloride === false) return "Wells Without a Chloride Group";
  return entry.chloride === true ? mapTypes[2] : mapTypes[1];
}

function mapRows(entries: MapEntry[]) {
  const rows: { label: string; entry?: MapEntry }[] = [];
  for (const label of mapTypes) {
    const matches = entries.filter(
      (entry) => !entry.search && mapName(entry) === label,
    );
    if (!matches.length) rows.push({ label });
    for (const entry of matches) rows.push({ label, entry });
  }
  for (const entry of entries) {
    const name = mapName(entry);
    if (entry.search || name === "Wells Without a Chloride Group") {
      rows.push({
        label: entry.search ? `${name} — “${entry.search}”` : name,
        entry,
      });
    }
  }
  return rows;
}

function loadEntries() {
  try {
    return listSavedMaps();
  } catch {
    return null;
  }
}

export function CachedDataSection() {
  const client = useQueryClient();
  const [entries, setEntries] = useState<ReturnType<
    typeof listSavedMaps
  > | null>();

  useEffect(() => {
    setEntries(loadEntries());
    const onStorage = (event: StorageEvent) => {
      if (!event.key || event.key.startsWith(storageKeys.mapPrefix)) {
        setEntries(loadEntries());
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!entries?.length) return;
    const expires = entries[entries.length - 1].updatedAt + MAP_CACHE_TTL_MS;
    const timer = window.setTimeout(
      () => setEntries(loadEntries()),
      expires - Date.now() + 1,
    );
    return () => window.clearTimeout(timer);
  }, [entries]);

  function clear(queryKey?: readonly unknown[]) {
    try {
      if (queryKey) {
        removeSavedMap(queryKey);
        client.removeQueries(queryKey, { exact: true });
      } else {
        invalidateMapDataCaches(client);
      }
      enqueueSnackbar("Cached map data cleared.", { variant: "success" });
    } catch {
      enqueueSnackbar("Could not clear cached map data.", { variant: "error" });
    } finally {
      setEntries(loadEntries());
    }
  }

  return (
    <Stack spacing={2} divider={<Divider />}>
      {entries === null && (
        <Typography color="error">
          Unable to read cached data in this browser.
        </Typography>
      )}
      {entries &&
        mapRows(entries).map(({ label, entry }) => {
          return (
            <Stack
              key={entry?.key ?? label}
              direction={{ xs: "column", sm: "row" }}
              spacing={1}
              sx={{ alignItems: { xs: "flex-start", sm: "center" } }}
            >
              <Box sx={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
                <Typography fontWeight={600}>{label}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {entry
                    ? `${entry.count.toLocaleString()} ${entry.count === 1 ? "record" : "records"} · Last cached ${formatDateTime(new Date(entry.updatedAt).toISOString())}`
                    : "Not cached"}
                </Typography>
              </Box>
              <Button
                size="sm"
                variant="outline"
                disabled={!entry}
                color="error"
                aria-label={`Clear ${label}`}
                onClick={() => entry && clear(entry.queryKey)}
              >
                Clear
              </Button>
            </Stack>
          );
        })}
      <Box>
        <Button
          variant="outline"
          color="error"
          disabled={!entries?.length}
          onClick={() => clear()}
        >
          Clear all cached data
        </Button>
      </Box>
    </Stack>
  );
}
