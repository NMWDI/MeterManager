import * as TabsPrimitive from "@radix-ui/react-tabs";
import { styled } from "@mui/material/styles";

export const Tabs = TabsPrimitive.Root;

export const TabsList = styled(TabsPrimitive.List)({
  display: "inline-flex",
  alignItems: "stretch",
  maxWidth: "100%",
  gap: 4,
});

export const TabsTrigger = styled(TabsPrimitive.Trigger)(({ theme }) => ({
  position: "relative",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 6,
  "& > svg": { fontSize: 18, flexShrink: 0 },
  border: 0,
  borderRadius: 6,
  background: "transparent",
  padding: "8px 12px",
  minHeight: 40,
  cursor: "pointer",
  fontFamily: theme.typography.fontFamily,
  fontSize: 14,
  fontWeight: 500,
  color: theme.palette.text.secondary,
  "&:hover, &[data-state=active]": { color: theme.palette.text.primary },
  "&:focus-visible": { outline: "2px solid " + theme.palette.primary.main },
  "&[data-state=active]::after": {
    content: '""',
    position: "absolute",
    inset: "auto 0 0",
    height: 2,
    borderRadius: 2,
    backgroundColor: "currentColor",
  },
}));

export const TabsContent = styled(TabsPrimitive.Content)({
  minWidth: 0,
  height: "100%",
});
