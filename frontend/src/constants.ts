import AssignmentTurnedInOutlined from "@mui/icons-material/AssignmentTurnedInOutlined";
import MonitorHeart from "@mui/icons-material/MonitorHeart";
import Build from "@mui/icons-material/Build";
import Science from "@mui/icons-material/Science";
import People from "@mui/icons-material/People";
import Storage from "@mui/icons-material/Storage";
import ManageAccounts from "@mui/icons-material/ManageAccounts";
import MonitorHeartOutlined from "@mui/icons-material/MonitorHeartOutlined";
import ConstructionOutlined from "@mui/icons-material/ConstructionOutlined";
import BuildOutlined from "@mui/icons-material/BuildOutlined";
import ScienceOutlined from "@mui/icons-material/ScienceOutlined";
import WaterDrop from "@mui/icons-material/WaterDrop";
import SpeedOutlined from "@mui/icons-material/SpeedOutlined";
import Engineering from "@mui/icons-material/Engineering";
import EngineeringOutlined from "@mui/icons-material/EngineeringOutlined";
import SellOutlined from "@mui/icons-material/SellOutlined";
import MenuBookOutlined from "@mui/icons-material/MenuBookOutlined";
import { SvgIconProps } from "@mui/material";
import { ComponentType } from "react";

export const BgColor = "#F8FAFC";

type NavItem = {
  path: string;
  label: string;
  icon: ComponentType<SvgIconProps>;
  role?: "Technician" | "Admin"; // restrict by role
  parent?: string; // e.g. "reports"
  badge?: () => number | undefined; // function for live counts
};

export const navConfig: NavItem[] = [
  { path: "/chlorides", label: "Chlorides", icon: Science },
  { path: "/monitoringwells", label: "Monitoring Wells", icon: MonitorHeart },

  // Technician
  {
    path: "/workorders",
    label: "Work Orders",
    icon: AssignmentTurnedInOutlined,
    role: "Technician",
  },
  {
    path: "/activities",
    label: "Activities",
    icon: Engineering,
    role: "Technician",
  },
  {
    path: "/manage/meters",
    label: "Manage Meters",
    icon: SpeedOutlined,
    role: "Technician",
  },
  {
    path: "/manage/wells",
    label: "Manage Wells",
    icon: WaterDrop,
    role: "Technician",
  },

  // Reports
  {
    path: "/reports/chlorides",
    label: "Chlorides",
    icon: ScienceOutlined,
    role: "Technician",
    parent: "reports",
  },
  {
    path: "/reports/monitoringwells",
    label: "Monitoring Wells",
    icon: MonitorHeartOutlined,
    role: "Technician",
    parent: "reports",
  },
  {
    path: "/reports/maintenance",
    label: "Maintenance",
    icon: ConstructionOutlined,
    role: "Technician",
    parent: "reports",
  },
  {
    path: "/reports/partsused",
    label: "Parts Used",
    icon: BuildOutlined,
    role: "Technician",
    parent: "reports",
  },
  {
    path: "/reports/installedmeters",
    label: "Installed Meters",
    icon: EngineeringOutlined,
    role: "Technician",
    parent: "reports",
  },
  {
    path: "/reports/soldmeters",
    label: "Sold Meters",
    icon: SellOutlined,
    role: "Technician",
    parent: "reports",
  },
  {
    path: "/reports/storedmeters",
    label: "Stored Meters",
    icon: MenuBookOutlined,
    role: "Technician",
    parent: "reports",
  },

  // Admin
  { path: "/manage/parts", label: "Manage Parts", icon: Build, role: "Admin" },
  { path: "/manage/users", label: "Manage Users", icon: People, role: "Admin" },
  {
    path: "/manage/serviceaccounts",
    label: "Service Accounts",
    icon: ManageAccounts,
    role: "Admin",
  },
  {
    path: "/manage/backups",
    label: "Manage Backups",
    icon: Storage,
    role: "Admin",
  },
];

export const PM_SEASON_COLORS: { [key: string]: string } = {
  "2020/2021": "brown",
  "2021/2022": "green",
  "2022/2023": "purple",
  "2023/2024": "turquoise",
  "2024/2025": "red",
  "2025/2026": "white",
  "2026/2027": "yellow",
  "2027/2028": "brown",
  "2028/2029": "blue",
};
