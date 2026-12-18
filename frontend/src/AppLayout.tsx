import { useSidebarPreference } from "@/hooks/useSidebarPreference";
import { migrateSharedLayout } from "@/utils/StorageKeys";
import { useEffect } from "react";
import { Box, useMediaQuery, useTheme } from "@mui/material";
import { Topbar } from "@/components";
import { SessionStatusPoller } from "@/components/session/SessionStatusPoller";
import { DESKTOP_COLLAPSED_WIDTH, SidebarInset } from "@/components/ui/sidebar";
import Sidenav from "./sidenav";
import { useAuthUser } from "@/utils/AuthKitCompat";

export const AppLayout = ({ children }: { children: JSX.Element }) => {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"));
  const authUser = useAuthUser();
  const user = authUser();
  const id = user?.id;
  const [drawerOpen, setDrawerOpen] = useSidebarPreference<boolean>(
    id,
    "sidebar.open",
    isDesktop,
    isDesktop,
  );
  const [sidebarWidth, setSidebarWidth] = useSidebarPreference<number>(
    id,
    "sidebar.width-px",
    280,
  );
  const isLoggedIn = !!user;
  const shouldRenderSidebar = !isDesktop || isLoggedIn;
  const shouldShowDesktopSidebar = isDesktop && isLoggedIn;

  useEffect(() => {
    if (id != null) migrateSharedLayout(id);
  }, [id]);

  const effectiveSidebarWidth = shouldShowDesktopSidebar
    ? drawerOpen
      ? sidebarWidth
      : DESKTOP_COLLAPSED_WIDTH
    : 0;

  return (
    <Box
      sx={{
        display: "flex",
        flexGrow: 1,
        minHeight: "100vh",
        bgcolor: "#a5adb5",
      }}
    >
      {isLoggedIn ? <SessionStatusPoller /> : null}
      <Topbar
        open={drawerOpen}
        sidebarWidth={sidebarWidth}
        onMenuClick={() => setDrawerOpen((prev) => !prev)}
      />
      {shouldRenderSidebar ? (
        <Sidenav
          open={drawerOpen}
          drawerWidth={sidebarWidth}
          onClose={() => setDrawerOpen(false)}
          onOpen={() => setDrawerOpen(true)}
          onWidthChange={(width) => {
            setSidebarWidth(width);
            if (!drawerOpen) {
              setDrawerOpen(true);
            }
          }}
        />
      ) : null}

      <SidebarInset
        component="main"
        sx={{
          minHeight: "100vh",
          ml: shouldShowDesktopSidebar ? `${effectiveSidebarWidth}px` : 0,
          mt: "3.75rem",
          width: shouldShowDesktopSidebar
            ? `calc(100% - ${effectiveSidebarWidth}px)`
            : "100%",
          transition: "margin-left 180ms ease, width 180ms ease",
        }}
      >
        <Box
          sx={{
            minWidth: 0,
            p: { xs: 1, sm: 2 },
          }}
        >
          {children}
        </Box>
      </SidebarInset>
    </Box>
  );
};
