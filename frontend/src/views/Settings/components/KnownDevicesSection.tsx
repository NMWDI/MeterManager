import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useMutation, useQueryClient } from "react-query";
import { enqueueSnackbar } from "notistack";
import { useFetchWithAuth } from "@/hooks";
import {
  Dialog,
  DialogTitle,
  DialogActions,
  DialogContent,
  DialogContentText,
  Alert,
  Box,
  Skeleton,
  Stack,
  Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import { KnownDeviceSummary } from "@/interfaces";
import {
  SessionDeviceIdentity,
  StatusChip,
  formatDateTime,
  getDeviceIcon,
} from "./SessionShared";

function KnownDeviceRow({
  device,
  onRemove,
}: {
  device: KnownDeviceSummary;
  onRemove: () => void;
}) {
  const DeviceIcon = getDeviceIcon(device.device_type);

  return (
    <Box
      sx={{
        p: 1.5,
        borderRadius: 2.5,
        border: "1px solid",
        borderColor: alpha("#13324b", 0.1),
        backgroundColor: device.is_current_device
          ? alpha("#0b5fa5", 0.08)
          : alpha("#ffffff", 0.72),
      }}
    >
      <Stack spacing={1.25}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1}
          justifyContent="space-between"
          alignItems={{ xs: "flex-start", sm: "center" }}
        >
          <SessionDeviceIdentity
            icon={DeviceIcon}
            title={device.device_label || "Unknown device"}
            subtitle={
              [device.browser, device.operating_system, device.device_type]
                .filter(Boolean)
                .join(" • ") || "No device details available"
            }
          />
          {device.is_current_device ? (
            <StatusChip
              color="primary"
              label="Current device"
              variant="filled"
            />
          ) : (
            <Button
              variant="outline"
              size="sm"
              color="error"
              onClick={onRemove}
              sx={{ flexShrink: 0 }}
            >
              Remove device
            </Button>
          )}
        </Stack>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(18, minmax(0, 1fr))",
            gap: 1,
          }}
        >
          <Box sx={{ gridColumn: "1 / 4", gridRow: "1 / 2" }}>
            <Box sx={{ color: "text.secondary", fontSize: 12 }}>Sessions</Box>
            <Typography component="span">{device.session_count}</Typography>
          </Box>
          <Box sx={{ gridColumn: "4 / 7", gridRow: "1 / 2" }}>
            <Box sx={{ color: "text.secondary", fontSize: 12 }}>Active now</Box>
            <Typography component="span">
              {device.active_session_count}
            </Typography>
          </Box>
          <Box sx={{ gridColumn: "7 / 13", gridRow: "1 / 2" }}>
            <Box sx={{ color: "text.secondary", fontSize: 12 }}>First seen</Box>
            <Typography component="span">
              {formatDateTime(device.signed_in_at_first)}
            </Typography>
          </Box>
          <Box sx={{ gridColumn: "13 / 19", gridRow: "1 / 2" }}>
            <Box sx={{ color: "text.secondary", fontSize: 12 }}>Last seen</Box>
            <Typography component="span">
              {formatDateTime(device.last_seen_at)}
            </Typography>
          </Box>
        </Box>
      </Stack>
    </Box>
  );
}

export function KnownDevicesSection({
  isLoading,
  isError,
  knownDevices,
}: {
  isLoading: boolean;
  isError: boolean;
  knownDevices: KnownDeviceSummary[];
}) {
  const [selected, setSelected] = useState<KnownDeviceSummary | null>(null);
  const fetchWithAuth = useFetchWithAuth();
  const client = useQueryClient();
  const remove = useMutation({
    mutationFn: (deviceKey: string) =>
      fetchWithAuth({
        method: "DELETE",
        route: "/known-devices",
        body: { device_key: deviceKey },
      }),
    onSuccess: async () => {
      setSelected(null);
      enqueueSnackbar("Device removed.", { variant: "success" });
      await client.invalidateQueries(["userSessions"]);
    },
    onError: () => {
      enqueueSnackbar(
        "Could not remove this device. Refresh Settings and try again.",
        { variant: "error" },
      );
    },
  });

  return (
    <>
      {isLoading ? (
        <Stack spacing={1}>
          <Skeleton variant="rounded" height={120} sx={{ borderRadius: 2.5 }} />
          <Skeleton variant="rounded" height={120} sx={{ borderRadius: 2.5 }} />
          <Skeleton variant="rounded" height={120} sx={{ borderRadius: 2.5 }} />
          <Skeleton variant="rounded" height={120} sx={{ borderRadius: 2.5 }} />
        </Stack>
      ) : isError ? (
        <Alert severity="error">Unable to load known devices right now.</Alert>
      ) : knownDevices.length === 0 ? (
        <Alert severity="info">No known devices were found.</Alert>
      ) : (
        <Stack spacing={1}>
          {knownDevices.map((device) => (
            <KnownDeviceRow
              key={device.device_key}
              device={device}
              onRemove={() => setSelected(device)}
            />
          ))}
        </Stack>
      )}
      <Dialog
        open={!!selected}
        onClose={() => !remove.isLoading && setSelected(null)}
        aria-labelledby="remove-device-title"
      >
        <DialogTitle id="remove-device-title">Remove device?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Removing {selected?.device_label || "this device"} will sign out all
            your sessions on it. Past sign-ins will remain in Session History.
            The device will appear again if you sign in on it.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button variant="ghost" disabled={remove.isLoading} onClick={() => setSelected(null)}>
            Cancel
          </Button>
          <Button
            variant="outline"
            color="error"
            disabled={remove.isLoading || !selected}
            onClick={() => selected && remove.mutate(selected.device_key)}
          >
            {remove.isLoading ? "Removing…" : "Remove device"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
