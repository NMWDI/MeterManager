import { useMemo } from "react";
import { Box, CircularProgress, Typography } from "@mui/material";
import {
  MeasurementChart,
  type MeasurementSeries,
} from "@/components/display/MeasurementChart";

export const Plot = ({
  manual_dates,
  manual_vals,
  isLoading,
  emptyMessage,
}: {
  manual_dates: Date[];
  manual_vals: { value: number; well: string }[];
  isLoading: boolean;
  emptyMessage?: string;
}) => {
  const data = useMemo<MeasurementSeries[]>(() => {
    const wells = new Map<string, MeasurementSeries>();
    manual_vals.forEach(({ well, value }, i) => {
      if (!wells.has(well))
        wells.set(well, {
          name: "Well " + well,
          color: generateColorScale(wells.size),
          points: [],
        });
      wells.get(well)?.points.push([+new Date(manual_dates[i]), value]);
    });
    return Array.from(wells.values());
  }, [manual_dates, manual_vals]);
  const hasData = data.length > 0;

  return (
    <Box
      sx={{
        height: { xs: 300, sm: 400, md: 500, lg: 600 },
        width: "100%",
        border: 1,
        borderColor: "divider",
        borderRadius: 1,
        bgcolor: "background.paper",
        overflow: "hidden",
        p: 2,
        boxSizing: "border-box",
      }}
    >
      {isLoading && !hasData ? (
        <Box
          sx={{
            height: { xs: 300, sm: 400, md: 500, lg: 600 },
            width: "100%",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            flexDirection: "column",
          }}
        >
          <CircularProgress size={48} thickness={4} sx={{ mb: 2 }} />
          <Typography variant="body1" color="text.secondary">
            Loading plot data...
          </Typography>
        </Box>
      ) : !hasData && emptyMessage ? (
        <Box
          sx={{
            height: { xs: 300, sm: 400, md: 500, lg: 600 },
            width: "100%",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            px: 4,
          }}
        >
          <Typography
            variant="body1"
            color="text.secondary"
            sx={{ textAlign: "center", maxWidth: 360 }}
          >
            {emptyMessage}
          </Typography>
        </Box>
      ) : (
        <MeasurementChart series={data} label="Chlorides" unit="ppm" />
      )}
    </Box>
  );
};

const generateColorScale = (n: number) => {
  const colors = [
    "#1f77b4",
    "#ff7f0e",
    "#2ca02c",
    "#d62728",
    "#9467bd",
    "#8c564b",
    "#e377c2",
    "#7f7f7f",
    "#bcbd22",
    "#17becf",
  ];
  return colors[n % colors.length];
};
