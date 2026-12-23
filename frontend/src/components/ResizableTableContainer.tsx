import { Portal, Box, useMediaQuery, useTheme } from "@mui/material";
import { alpha } from "@mui/material/styles";
import { CardSurface } from "./ResizeContext";
import { useContext, useRef, useState, type ReactNode } from "react";
import { useAuthUser } from "@/utils/AuthKitCompat";
import {
  readLayout,
  saveLayout,
  type ManagementSection,
} from "@/utils/StorageKeys";

type Props = {
  section: ManagementSection;
  defaultHeight?: number;
  minHeight?: number;
  maxHeight?: number;
  children: ReactNode;
};

export function ResizableTableContainer(props: Props) {
  const authUser = useAuthUser();
  const userId = authUser()?.id;
  return (
    <TableHeight
      key={`${userId}.${props.section}`}
      userId={userId}
      {...props}
    />
  );
}

function TableHeight({
  userId,
  section,
  defaultHeight = 550,
  minHeight = defaultHeight,
  maxHeight = defaultHeight * 3,
  children,
}: Props & { userId?: number }) {
  const surface = useContext(CardSurface);
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up("lg"));
  const name = `${section}.height-px` as const;
  const [height, setHeight] = useState(() => {
    const saved = Number(readLayout(userId, name));
    return saved >= minHeight && saved <= maxHeight ? saved : defaultHeight;
  });
  const drag = useRef<{ id: number; y: number; height: number } | null>(null);

  function resize(value: number) {
    const next = Math.min(maxHeight, Math.max(minHeight, Math.round(value)));
    setHeight(next);
    saveLayout(userId, name, next);
  }

  return (
    <Box sx={{ position: "relative", minWidth: 0 }}>
      <Box sx={{ height: desktop ? height : defaultHeight }}>{children}</Box>
      {desktop && surface && (
        <Portal container={surface}>
          <Box
            role="separator"
            aria-label={`Resize ${section.replace(/-/g, " ")} table height`}
            aria-orientation="horizontal"
            aria-valuemin={minHeight}
            aria-valuemax={maxHeight}
            aria-valuenow={height}
            aria-valuetext={`${height} pixels`}
            tabIndex={0}
            title="Drag to resize or double-click to reset"
            onPointerDown={(event) => {
              if (!event.isPrimary || event.button !== 0) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              drag.current = { id: event.pointerId, y: event.pageY, height };
            }}
            onPointerMove={(event) => {
              const start = drag.current;
              if (start?.id === event.pointerId)
                resize(start.height + event.pageY - start.y);
            }}
            onLostPointerCapture={() => {
              drag.current = null;
            }}
            onDoubleClick={() => resize(defaultHeight)}
            onKeyDown={(event) => {
              const targets: Record<string, number> = {
                ArrowDown: height + 25,
                ArrowUp: height - 25,
                Home: minHeight,
                End: maxHeight,
                Enter: defaultHeight,
              };
              if (Object.prototype.hasOwnProperty.call(targets, event.key)) {
                event.preventDefault();
                resize(targets[event.key]);
              }
            }}
            sx={{
              position: "absolute",
              bottom: 0,
              zIndex: 1,
              left: 0,
              right: 0,
              height: 10,
              cursor: "row-resize",
              touchAction: "none",
              userSelect: "none",
              display: "flex",
              alignItems: "flex-end",
              "&::before": {
                content: '""',
                width: "100%",
                height: 2,
                borderRadius: 999,
                backgroundColor: alpha(theme.palette.text.primary, 0.12),
                transition: "background-color 150ms ease, height 150ms ease",
              },
              "&:hover::before, &:focus-visible::before": {
                height: 4,
                backgroundColor: alpha(theme.palette.primary.main, 0.35),
              },
            }}
          />
        </Portal>
      )}
    </Box>
  );
}
