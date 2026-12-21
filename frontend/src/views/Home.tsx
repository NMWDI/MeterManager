import {
  Box,
  CardActionArea,
  Card,
  CardMedia,
  Skeleton,
  Stack,
  Typography,
} from "@mui/material";
import { Link } from "@tanstack/react-router";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import AssignmentTurnedInOutlinedIcon from "@mui/icons-material/AssignmentTurnedInOutlined";
import AutorenewOutlinedIcon from "@mui/icons-material/AutorenewOutlined";
import BuildCircleOutlinedIcon from "@mui/icons-material/BuildCircleOutlined";
import FactCheckOutlinedIcon from "@mui/icons-material/FactCheckOutlined";
import MonitorHeartIcon from "@mui/icons-material/MonitorHeart";
import ScienceIcon from "@mui/icons-material/Science";
import { BackgroundBox } from "@/components";
import pvacd_logo from "@/img/pvacd_logo.png";
import meter_field from "@/img/meter_field.jpg";
import { useGetHomeSummary } from "@/service";

const formatStat = (value?: number) =>
  typeof value === "number" ? value.toLocaleString("en-US") : "0";

const statCards = [
  {
    key: "completed_work_orders",
    label: "Work Orders Completed",
    icon: AssignmentTurnedInOutlinedIcon,
    color: "#1f4d3a",
  },
  {
    key: "repairs_processed",
    label: "Repairs",
    icon: BuildCircleOutlinedIcon,
    color: "#7c3f00",
  },
  {
    key: "reinstallations_processed",
    label: "Meter Reinstallations",
    icon: AutorenewOutlinedIcon,
    color: "#0f4c81",
  },
  {
    key: "preventative_maintenance_processed",
    label: "Preventative Maintenance Visits",
    icon: FactCheckOutlinedIcon,
    color: "#6a1b3f",
  },
] as const;

const publicLinks = [
  {
    title: "Chlorides",
    description:
      "Browse chloride measurements by region and review recent sampling data.",
    to: "/chlorides",
    icon: ScienceIcon,
    accent:
      "linear-gradient(135deg, rgba(16, 76, 129, 0.12) 0%, rgba(24, 197, 244, 0.22) 100%)",
  },
  {
    title: "Monitoring Wells",
    description:
      "Explore monitoring well readings, trends, and public well data in one place.",
    to: "/monitoringwells",
    icon: MonitorHeartIcon,
    accent:
      "linear-gradient(135deg, rgba(31, 77, 58, 0.12) 0%, rgba(105, 181, 93, 0.22) 100%)",
  },
] as const;

export const Home = () => {
  const summaryQuery = useGetHomeSummary();

  return (
    <BackgroundBox
      sx={{
        maxWidth: 1320,
        bgcolor: "#f5f8fb",
        borderRadius: 3,
        p: { xs: 2, md: 3 },
      }}
    >
      <Stack spacing={3}>
        <Box
          component="header"
          sx={{
            display: "flex",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 2.5,
            bgcolor: "#123958",
            color: "white",
            borderRadius: 3,
            overflow: "hidden",
          }}
        >
          <Box
            component="img"
            src={pvacd_logo}
            alt="PVACD"
            sx={{
              width: { xs: 88, sm: 116 },
              bgcolor: "white",
              borderRadius: 2,
              p: 1,
              ml: 3,
              my: { xs: 0, sm: 3 },
              mt: 3,
            }}
          />
          <Box
            sx={{
              flex: "1 1 250px",
              px: { xs: 3, sm: 0 },
              pr: 2,
              py: { xs: 0, sm: 3 },
            }}
          >
            <Typography component="h1" variant="h4" fontWeight={750}>
              Meter Manager
            </Typography>
            <Typography sx={{ mt: 1, color: "#d6e9f5" }}>
              Meter, well and field operations
            </Typography>
          </Box>
          <CardMedia
            component="img"
            image={meter_field}
            alt="Field meter"
            sx={{
              alignSelf: "stretch",
              width: { xs: "100%", md: "32%" },
              height: { xs: 140, md: "auto" },
              minHeight: 170,
              maxHeight: 210,
              objectFit: "cover",
            }}
          />
        </Box>
        <Stack component="section" spacing={1.5}>
          <Typography component="h2" variant="h6" fontWeight={700}>
            Public Data
          </Typography>
          <Box
            sx={{
              display: "grid",
              gap: 2,
              gridTemplateColumns:
                "repeat(auto-fit,minmax(min(100%,320px),1fr))",
            }}
          >
            {publicLinks.map(
              ({ title, to, description, icon: Icon, accent }) => (
                <Card key={to} variant="outlined" sx={{ borderRadius: 2 }}>
                  <CardActionArea
                    component={Link}
                    to={to}
                    sx={{
                      height: "100%",
                      display: "flex",
                      gap: 2,
                      p: 2.5,
                      justifyContent: "flex-start",
                      "&:focus-visible": {
                        outline: "3px solid #176bb3",
                        outlineOffset: -3,
                      },
                    }}
                  >
                    <Box
                      sx={{
                        display: "grid",
                        placeItems: "center",
                        p: 1.25,
                        borderRadius: 2,
                        background: accent,
                        color: "#123958",
                      }}
                    >
                      <Icon />
                    </Box>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="h6" component="h3" fontWeight={700}>
                        {title}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {description}
                      </Typography>
                    </Box>
                    <ArrowForwardIcon color="primary" />
                  </CardActionArea>
                </Card>
              ),
            )}
          </Box>
        </Stack>
        <Stack component="section" spacing={1.5}>
          <Typography component="h2" variant="h6" fontWeight={700}>
            Since Launch
          </Typography>
          <Box
            sx={{
              display: "grid",
              gap: { xs: 1, sm: 2 },
              gridTemplateColumns: "repeat(2,minmax(0,1fr))",
              "@media (min-width: 1100px)": {
                gridTemplateColumns: "repeat(4,minmax(0,1fr))",
              },
            }}
          >
            {statCards.map(({ key, label, icon: Icon, color }) => (
              <Card
                key={key}
                variant="outlined"
                sx={{
                  p: { xs: 1.5, sm: 2 },
                  borderRadius: 2,
                  overflowWrap: "anywhere",
                }}
              >
                <Icon sx={{ color }} />
                <Typography
                  variant="h4"
                  component="div"
                  sx={{
                    fontSize: { xs: 24, sm: 30 },
                    fontWeight: 750,
                    my: 0.5,
                  }}
                >
                  {summaryQuery.isLoading ? (
                    <Skeleton width="70%" />
                  ) : summaryQuery.isError ? (
                    "—"
                  ) : (
                    formatStat(summaryQuery.data?.[key])
                  )}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {label}
                </Typography>
              </Card>
            ))}
          </Box>
        </Stack>
      </Stack>
    </BackgroundBox>
  );
};
