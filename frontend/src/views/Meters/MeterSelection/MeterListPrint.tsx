import { Button } from "@/components/ui/button";
import { useState } from "react";
import Print from "@mui/icons-material/Print";
import {
  Alert,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Stack,
  TextField,
} from "@mui/material";
import { getRoleLabel } from "@/utils/UserRoleGrouping";
import { API_URL } from "@/config";
import { useAuthHeader, useAuthUser } from "@/utils/AuthKitCompat";

export function MeterListPrint({ visible }: { visible: boolean }) {
  const user = useAuthUser()();
  const authHeader = useAuthHeader();
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const role = user && getRoleLabel(user);
  if (role !== "Admin" && role !== "Technician") return null;

  const reversed = !!from && !!to && Number(to) < Number(from);
  const valid = !!from && !!to && !reversed;

  function close() {
    setOpen(false);
    setFrom("");
    setTo("");
    setError("");
  }

  async function download() {
    if (!valid || busy) return;
    setBusy(true);
    setError("");
    try {
      const params = new URLSearchParams({
        from_township: from,
        to_township: to,
      });
      const response = await fetch(`${API_URL}/meters/list/pdf?${params}`, {
        headers: { Authorization: authHeader() },
      });
      if (response.status === 404) {
        setError("No installed meters found in this township range.");
        return;
      }
      if (!response.ok) throw new Error("PDF generation failed");
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = `installed_meters_${Number(from)}_to_${Number(to)}.pdf`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      close();
    } catch {
      setError("Unable to download the PDF. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button
        variant="default"
        sx={{ minHeight: 40, visibility: visible ? "visible" : "hidden" }}
        startIcon={<Print />}
        onClick={() => setOpen(true)}
      >
        Print PDF
      </Button>
      <Dialog
        open={visible && open}
        onClose={busy ? undefined : close}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Print Meter List</DialogTitle>
        <DialogContent>
          <DialogContentText id="township-help">
            Only installed meters will be printed. Enter both township numbers
            (the first part of TRSS). Use the same number for one township.
          </DialogContentText>
          <Stack direction="row" spacing={2} sx={{ mt: 2 }}>
            {(["From", "To"] as const).map((label) => (
              <TextField
                key={label}
                label={label}
                required
                fullWidth
                autoFocus={label === "From"}
                disabled={busy}
                value={label === "From" ? from : to}
                inputProps={{
                  inputMode: "numeric",
                  pattern: "[0-9]*",
                  "aria-describedby": "township-help",
                }}
                onChange={({ target: { value } }) => {
                  if (
                    /^[0-9]*$/.test(value) &&
                    Number.isSafeInteger(Number(value))
                  ) {
                    (label === "From" ? setFrom : setTo)(value);
                    setError("");
                  }
                }}
                error={label === "To" && reversed}
                helperText={
                  label === "To" && reversed
                    ? "Must be at least the From value."
                    : undefined
                }
              />
            ))}
          </Stack>
          {error && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {error}
            </Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button variant="ghost" disabled={busy} onClick={close}>
            Cancel
          </Button>
          <Button
            variant="default"
            disabled={!valid || busy}
            onClick={download}
            startIcon={busy ? <CircularProgress size={16} /> : <Print />}
          >
            Print PDF
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
