import { WidthHandle } from "./ResizeContext";
import { ReactNode, useEffect, useRef, useState } from "react";
import { Box, useMediaQuery, useTheme } from "@mui/material";
import { alpha } from "@mui/material/styles";

type ResizableSplitPanelsProps = {
  initialLeftWidth?: number;
  matchLeftHeight?: boolean;
  compact?: boolean;
  left: ReactNode;
  right: ReactNode;
  leftWidth?: number;
  defaultLeftWidth?: number;
  minLeftWidth?: number;
  minRightWidth?: number;
  desktopBreakpoint?: "sm" | "md" | "lg" | "xl";
  onLeftWidthChange?: (leftWidth: number) => void;
};

export const ResizableSplitPanels = ({
  matchLeftHeight = false,
  compact = false,
  left,
  right,
  leftWidth: controlledLeftWidth,
  defaultLeftWidth = 58,
  initialLeftWidth = defaultLeftWidth,
  minLeftWidth = 35,
  minRightWidth = 28,
  desktopBreakpoint = "lg",
  onLeftWidthChange,
}: ResizableSplitPanelsProps) => {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up(desktopBreakpoint));
  const containerRef = useRef<HTMLDivElement | null>(null);
  const resizeStateRef = useRef<{
    startX: number;
    startLeftWidth: number;
    containerWidth: number;
  } | null>(null);
  const [uncontrolledLeftWidth, setUncontrolledLeftWidth] =
    useState(initialLeftWidth);
  const leftWidth = controlledLeftWidth ?? uncontrolledLeftWidth;

  useEffect(() => {
    if (controlledLeftWidth === undefined) {
      return;
    }

    setUncontrolledLeftWidth(controlledLeftWidth);
  }, [controlledLeftWidth]);

  useEffect(() => {
    if (!isDesktop) {
      resizeStateRef.current = null;
      return undefined;
    }

    const handleMouseMove = (event: MouseEvent) => {
      if (!resizeStateRef.current) {
        return;
      }

      const { startX, startLeftWidth, containerWidth } = resizeStateRef.current;
      const dragDelta = event.clientX - startX;
      const dragPercent = (dragDelta / containerWidth) * 100;
      const maxLeftWidth = 100 - minRightWidth;
      const nextLeftWidth = Math.min(
        maxLeftWidth,
        Math.max(minLeftWidth, startLeftWidth + dragPercent),
      );

      setUncontrolledLeftWidth(nextLeftWidth);
      onLeftWidthChange?.(nextLeftWidth);
    };

    const handleMouseUp = () => {
      resizeStateRef.current = null;
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDesktop, minLeftWidth, minRightWidth, onLeftWidthChange]);

  const handleResizeStart = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) {
      return;
    }

    event.preventDefault();
    resizeStateRef.current = {
      startX: event.clientX,
      startLeftWidth: leftWidth,
      containerWidth: containerRef.current.getBoundingClientRect().width,
    };
  };

  if (!isDesktop) {
    return (
      <Box
        sx={{
          display: "grid",
          // Wide tables must scroll inside the card, not widen the column.
          gridTemplateColumns: "minmax(0, 1fr)",
          minWidth: 0,
          gap: 2,
          mt: compact ? 0 : "1rem",
        }}
      >
        <Box>{left}</Box>
        <Box>{right}</Box>
      </Box>
    );
  }

  const handle = (
    <Box
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize panels"
      onMouseDown={handleResizeStart}
      title={compact ? "Drag to resize or double-click to reset" : undefined}
      onDoubleClick={
        compact
          ? () => {
              setUncontrolledLeftWidth(defaultLeftWidth);
              onLeftWidthChange?.(defaultLeftWidth);
            }
          : undefined
      }
      sx={{
        position: compact ? "absolute" : "relative",
        top: 0,
        right: 0,
        bottom: 0,
        zIndex: compact ? 2 : 1,
        width: compact ? 10 : 16,
        mx: compact ? 0 : 0.5,
        flexShrink: 0,
        cursor: "col-resize",
        touchAction: "none",
        "&::before": {
          content: '""',
          position: "absolute",
          top: 0,
          bottom: 0,
          left: compact ? "100%" : "50%",
          width: 2,
          transform: compact ? "translateX(-100%)" : "translateX(-50%)",
          borderRadius: 999,
          backgroundColor: alpha(theme.palette.text.primary, 0.12),
          transition: "background-color 150ms ease, width 150ms ease",
        },
        "&:hover::before": {
          width: 4,
          backgroundColor: alpha(theme.palette.primary.main, 0.35),
        },
      }}
    />
  );
  return (
    <Box
      ref={containerRef}
      sx={{
        mt: compact ? 0 : "1rem",
        display: "flex",
        alignItems: "stretch",
        width: "100%",
        minWidth: 0,
      }}
    >
      {/* Include the gutter in the Grid column share. */}
      <Box
        sx={
          compact
            ? {
                display: "flex",
                pr: 2,
                boxSizing: "border-box",
                alignSelf: matchLeftHeight ? "flex-start" : "stretch",
                width: `calc(${leftWidth}% + ${theme.spacing((2 * leftWidth) / 100)})`,
                minWidth: 0,
              }
            : { display: "contents" }
        }
      >
        <Box
          sx={
            compact
              ? { flex: 1, minWidth: 0 }
              : { width: `${leftWidth}%`, minWidth: 0, pr: 1 }
          }
        >
          <WidthHandle.Provider value={compact ? handle : null}>
            {left}
          </WidthHandle.Provider>
        </Box>
        {!compact && handle}
      </Box>
      <Box sx={{ flex: 1, minWidth: 0, pl: compact ? 0 : 1 }}>{right}</Box>
    </Box>
  );
};
