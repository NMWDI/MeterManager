import {
  readLayout,
  saveLayout,
  type ManagementSection,
} from "@/utils/StorageKeys";
import { Box, BoxProps } from "@mui/material";
import { ReactNode } from "react";
import { useAuthUser } from "@/utils/AuthKitCompat";
import { ResizableSplitPanels } from "./ResizableSplitPanels";

type Props = {
  matchLeftHeight?: boolean;
  section: ManagementSection;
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
  const name = `${section}.split-percent` as const;
  const defaultWidth = (columns / 12) * 100;
  const initialWidth = Number(readLayout(user?.id, name) ?? defaultWidth);
  return (
    <Box
      sx={[
        { display: "grid", gridTemplateColumns: "minmax(0, 1fr)" },
        ...(Array.isArray(sx) ? sx : [sx ?? {}]),
      ]}
    >
      <ResizableSplitPanels
        key={user?.id}
        compact
        matchLeftHeight={matchLeftHeight}
        defaultLeftWidth={defaultWidth}
        initialLeftWidth={initialWidth}
        onLeftWidthChange={(width) => saveLayout(user?.id, name, width)}
        left={left}
        right={right}
      />
    </Box>
  );
}
