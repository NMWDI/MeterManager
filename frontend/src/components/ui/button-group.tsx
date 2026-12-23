import { styled } from "@mui/material/styles";
import type { ComponentPropsWithoutRef } from "react";

const vertical = {
  flexDirection: "column",
  width: "100%",
  "& > [data-slot=button]:not(:first-child)": {
    marginTop: -1,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
  },
  "& > [data-slot=button]:not(:last-child)": {
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
} as const;

const horizontal = {
  "& > [data-slot=button]:not(:first-child)": {
    marginLeft: -1,
    borderTopLeftRadius: 0,
    borderBottomLeftRadius: 0,
  },
  "& > [data-slot=button]:not(:last-child)": {
    borderTopRightRadius: 0,
    borderBottomRightRadius: 0,
  },
};

const Group = styled("div")({
  display: "flex",
  width: "fit-content",
  "& > [data-slot=button]": { minWidth: 0, overflowWrap: "anywhere" },
  "& > [aria-pressed=true]": { zIndex: 1 },
  "& > :focus-visible": { zIndex: 2 },
  "&[data-full-width=true]": {
    width: "100%",
    "& > [data-slot=button]": { flex: "1 1 0" },
  },
  "&[data-orientation=vertical]": vertical,
  "&[data-orientation=horizontal]": horizontal,
  "&[data-orientation=auto]": {
    "@container (width < 400px)": vertical,
    "@container (width >= 400px)": horizontal,
  },
});

type ButtonGroupProps = ComponentPropsWithoutRef<"div"> & {
  /** Auto stacks the buttons in a narrow inline-size container. */
  orientation?: "horizontal" | "vertical" | "auto";
  fullWidth?: boolean;
};

export function ButtonGroup({
  orientation = "horizontal",
  fullWidth = false,
  ...props
}: ButtonGroupProps) {
  return (
    <Group
      role="group"
      data-slot="button-group"
      data-orientation={orientation}
      data-full-width={fullWidth}
      {...props}
    />
  );
}
