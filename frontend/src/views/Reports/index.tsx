import AssessmentOutlined from "@mui/icons-material/AssessmentOutlined";
import BuildOutlined from "@mui/icons-material/BuildOutlined";
import ConstructionOutlined from "@mui/icons-material/ConstructionOutlined";
import EngineeringOutlined from "@mui/icons-material/EngineeringOutlined";
import MonitorHeartOutlined from "@mui/icons-material/MonitorHeartOutlined";
import ScienceOutlined from "@mui/icons-material/ScienceOutlined";
import SellOutlined from "@mui/icons-material/SellOutlined";
import MenuBookOutlined from "@mui/icons-material/MenuBookOutlined";
import { Box, Card, CardContent } from "@mui/material";
import { BackgroundBox, CustomCardHeader, NavLink } from "@/components";

export const ReportsView = () => {
  return (
    <BackgroundBox>
      <Card sx={{ height: "fit-content" }}>
        <CustomCardHeader title="Reports" icon={AssessmentOutlined} />
        <CardContent>
          <Box sx={{ minWidth: "15rem", maxWidth: "15%" }} py={1}>
            <NavLink
              route="/reports/chlorides"
              label="Chlorides"
              icon={ScienceOutlined}
            />
            <NavLink
              route="/reports/monitoringwells"
              label="Monitoring Wells"
              icon={MonitorHeartOutlined}
            />
            <NavLink
              route="/reports/maintenance"
              label="Maintenance"
              icon={ConstructionOutlined}
            />
            <NavLink
              route="/reports/partsused"
              label="Parts Used"
              icon={BuildOutlined}
            />
            <NavLink
              route="/reports/installedmeters"
              label="Installed Meters"
              icon={EngineeringOutlined}
            />
            <NavLink
              route="/reports/soldmeters"
              label="Sold Meters"
              icon={SellOutlined}
            />
            <NavLink
              route="/reports/storedmeters"
              label="Stored Meters"
              icon={MenuBookOutlined}
            />
          </Box>
        </CardContent>
      </Card>
    </BackgroundBox>
  );
};
