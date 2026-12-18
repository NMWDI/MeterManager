import { Box, BoxProps } from "@mui/material";
import { ReactNode } from "react";
import { useAuthUser } from "@/utils/AuthKitCompat";
import { ResizableSplitPanels } from "./ResizableSplitPanels";

type Props = {
  matchLeftHeight?: boolean;
  section: string;
  columns: number;
  left: ReactNode;
  right: ReactNode;
  sx?: BoxProps["sx"];
};

export function ManagementPanels({
  matchLeftHeight,
  section,
  columns,
  left,
  right,
  sx,
}: Props) {
  const authUser = useAuthUser();
  const user = authUser();
  const key = `manage.${user?.id}.${section}.split`;
  const defaultWidth = (columns / 12) * 100;
  let initialWidth = defaultWidth;
  try {
    const saved = Number(localStorage.getItem(key));
    if (saved >= 35 && saved <= 72) initialWidth = saved;
  } catch {
    // Storage can be disabled in the browser.
  }
  return (
    <Box
      sx={[
        { display: "grid", gridTemplateColumns: "minmax(0, 1fr)" },
        ...(Array.isArray(sx) ? sx : [sx ?? {}]),
      ]}
    >
      <ResizableSplitPanels
        key={key}
        compact
        matchLeftHeight={matchLeftHeight}
        defaultLeftWidth={defaultWidth}
        initialLeftWidth={initialWidth}
        onLeftWidthChange={(width) => {
          try {
            localStorage.setItem(key, String(width));
          } catch {
            // Keep resizing available even when preferences cannot be saved.
          }
        }}
        left={left}
        right={right}
      />
    </Box>
  );
}
