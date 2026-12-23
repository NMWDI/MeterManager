import { useMemo } from "react";
import { Box, CircularProgress, Typography } from "@mui/material";
import {
  MeasurementChart,
  type MeasurementSeries,
} from "@/components/display/MeasurementChart";

export const Plot = ({
  manual_dates,
  manual_vals,
  logger_dates,
  logger_vals,
  sensor_dates,
  sensor_vals,
  isLoading,
  emptyMessage,
  loadingSources = [],
}: {
  manual_dates: Date[];
  manual_vals: number[];
  logger_dates: Date[];
  logger_vals: number[];
  sensor_dates?: Date[];
  sensor_vals?: number[];
  isLoading: boolean;
  emptyMessage?: string;
  loadingSources?: string[];
}) => {
  const data = useMemo<MeasurementSeries[]>(() => {
    const series: MeasurementSeries[] = [];
    function add(
      name: string,
      color: string,
      dates: Date[],
      values: number[],
      line = false,
    ) {
      if (!dates.length) return;
      series.push({
        name,
        color,
        line,
        points: dates.map((date, i) => [+new Date(date), values[i]]),
      });
    }
    add("Manual", "red", manual_dates, manual_vals);
    add("Continuous", "blue", logger_dates, logger_vals, true);
    if (sensor_dates && sensor_vals)
      add("Woodpecker Sensor", "purple", sensor_dates, sensor_vals);
    return series;
  }, [
    manual_dates,
    manual_vals,
    logger_dates,
    logger_vals,
    sensor_dates,
    sensor_vals,
  ]);
  const hasData = data.length > 0;
  const hasLoadingOverlay = hasData && loadingSources.length > 0;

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
        <Box sx={{ width: "100%", height: "100%", position: "relative" }}>
          <MeasurementChart
            series={data}
            label="Depth to Water"
            unit="ft"
            inverse
          />
          {hasLoadingOverlay && (
            <Box
              sx={{
                position: "absolute",
                top: 37.5,
                right: 10,
                zIndex: 2,
                px: 1.5,
                py: 1,
                display: "flex",
                alignItems: "center",
                gap: 1.5,
                borderRadius: 1.5,
                border: 1,
                borderColor: "divider",
                backgroundColor: "rgba(255, 255, 255, 0.92)",
                boxShadow: 2,
                maxWidth: 260,
                pointerEvents: "none",
              }}
            >
              <CircularProgress size={18} thickness={5} />
              <Box>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  Loading additional data
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {loadingSources.join(", ")} still querying.
                </Typography>
              </Box>
            </Box>
          )}
        </Box>
      )}
    </Box>
  );
};
