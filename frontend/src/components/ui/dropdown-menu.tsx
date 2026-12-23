import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { styled } from "@mui/material/styles";
import type { ComponentPropsWithoutRef } from "react";

export const DropdownMenu = DropdownMenuPrimitive.Root;
export const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;

const Content = styled(DropdownMenuPrimitive.Content)(({ theme }) => ({
  zIndex: theme.zIndex.modal,
  minWidth: 192,
  maxHeight: "var(--radix-dropdown-menu-content-available-height)",
  overflowY: "auto",
  padding: 4,
  borderRadius: 8,
  border: "1px solid " + theme.palette.divider,
  backgroundColor: theme.palette.background.paper,
  color: theme.palette.text.primary,
  boxShadow: theme.shadows[4],
}));

export function DropdownMenuContent({
  sideOffset = 4,
  ...props
}: ComponentPropsWithoutRef<typeof Content>) {
  return (
    <DropdownMenuPrimitive.Portal>
      <Content sideOffset={sideOffset} {...props} />
    </DropdownMenuPrimitive.Portal>
  );
}

export const DropdownMenuItem = styled(DropdownMenuPrimitive.Item)(({ theme }) => ({
  ...theme.typography.body2,
  display: "flex",
  alignItems: "center",
  gap: 8,
  padding: 8,
  borderRadius: 4,
  cursor: "pointer",
  color: "inherit",
  textDecoration: "none",
  outline: "none",
  "&[aria-current=page]": {
    color: "darkblue",
    fontWeight: 600,
    backgroundColor: theme.palette.action.selected,
  },
  "&[data-highlighted]": {
    backgroundColor: theme.palette.action.focus,
  },
}));
