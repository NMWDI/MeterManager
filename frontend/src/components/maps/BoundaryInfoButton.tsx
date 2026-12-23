import { Button } from "@/components/ui/button";
import { useState } from "react";
import InfoOutlined from "@mui/icons-material/InfoOutlined";
import {
  Box,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from "@mui/material";
import type { ChloridesReportGeometry } from "@/service/chloridesReport";

export function BoundaryInfoButton({
  geometry,
}: {
  geometry?: ChloridesReportGeometry;
}) {
  const [boundaryInfoOpen, setBoundaryInfoOpen] = useState(false);
  return (
    <>
      <Button
        variant="outline"
        startIcon={<InfoOutlined />}
        disabled={!geometry}
        onClick={() => setBoundaryInfoOpen(true)}
        aria-haspopup="dialog"
      >
        {geometry
          ? `Boundary version: ${geometry.version} info`
          : "Boundary info"}
      </Button>
      <Dialog
        open={boundaryInfoOpen}
        onClose={() => setBoundaryInfoOpen(false)}
        aria-labelledby="boundary-info-title"
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle id="boundary-info-title">
          Boundary version: {geometry?.version} info
        </DialogTitle>
        <DialogContent dividers>
          {geometry && (
            <Box>
              <Typography variant="body2">{geometry.description}</Typography>
              <Typography variant="body2">
                Boundary version: {geometry.version}. Dividers follow Hwy. 285
                via Main Street and Hwy. 380, including the US 70 overlap.
                Counts represent measurements.
              </Typography>
              <Box component="ul" sx={{ my: 1, pl: 3 }}>
                {geometry.features
                  .filter((f) => f.properties.kind === "anchor")
                  .map((f) => (
                    <Typography
                      component="li"
                      variant="body2"
                      key={f.properties.id}
                    >
                      {f.properties.label}: {f.properties.coordinate_label}
                    </Typography>
                  ))}
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button variant="ghost" onClick={() => setBoundaryInfoOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
