import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import {
  forwardRef,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from "react";
import { styled, type SxProps, type Theme } from "@mui/material/styles";

// shadcn Button variants, styled with the app's Emotion theme instead of Tailwind.
const buttonVariants = cva("ui-button", {
  variants: {
    variant: {
      default: "solid",
      destructive: "destructive",
      outline: "outline",
      secondary: "secondary",
      ghost: "ghost",
      link: "link",
    },
    size: {
      default: "regular",
      sm: "small",
      lg: "large",
      icon: "icon",
      "icon-sm": "icon small",
    },
  },
  defaultVariants: { variant: "default", size: "default" },
});

const Root = styled("button")(({ theme }) => ({
  "--action": theme.palette.primary.main,
  "--on-action": theme.palette.primary.contrastText,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  verticalAlign: "middle",
  boxSizing: "border-box",
  cursor: "pointer",
  flexShrink: 0,
  fontFamily: theme.typography.fontFamily,
  fontSize: 14,
  fontWeight: 500,
  lineHeight: 1.25,
  minHeight: 36,
  padding: "8px 16px",
  border: "1px solid transparent",
  borderRadius: 6,
  background: "transparent",
  color: "var(--action)",
  textDecoration: "none",
  transition: "background-color 150ms, box-shadow 150ms, color 150ms",
  "&:focus-visible": {
    outline: "3px solid " + theme.palette.primary.light,
    outlineOffset: 2,
  },
  "&:disabled, &[aria-disabled=true]": { opacity: 0.5, pointerEvents: "none" },
  "&:hover": { backgroundColor: theme.palette.action.hover },
  "&:where(.solid,.destructive,.secondary)": {
    backgroundColor: "var(--action)",
    color: "var(--on-action)",
    boxShadow: "0 1px 2px #00000010",
    "&:hover": {
      backgroundColor: "color-mix(in srgb, var(--action) 90%, black)",
    },
  },
  "&.destructive": {
    "--action": theme.palette.error.main,
    "--on-action": theme.palette.error.contrastText,
  },
  "&.secondary": {
    "--action": theme.palette.action.selected,
    "--on-action": theme.palette.text.primary,
  },
  "&.outline": {
    borderColor: "color-mix(in srgb, var(--action) 35%, transparent)",
    boxShadow: "0 1px 2px #0000000d",
  },
  "&.link:hover": { textDecoration: "underline", textUnderlineOffset: 4 },
  "&:where(.small)": {
    minHeight: 32,
    padding: "5px 12px",
    fontSize: 13,
    gap: 6,
  },
  "&.large": { minHeight: 40, padding: "8px 24px" },
  "&:where(.icon)": {
    width: 36,
    height: 36,
    padding: 0,
    color: theme.palette.text.secondary,
  },
  "&:where(.icon.small)": { width: 32, height: 32 },
  "& > svg": { width: 16, height: 16, flexShrink: 0, pointerEvents: "none" },
  "&.icon > svg": { width: 18, height: 18 },
  ...Object.fromEntries(
    (
      ["primary", "secondary", "error", "success", "warning", "info"] as const
    ).map((key) => {
      const shade = theme.palette[key];
      return [
        `&[data-color="${key}"]`,
        { "--action": shade.main, "--on-action": shade.contrastText },
      ];
    }),
  ),
  '&[data-color="inherit"]': { color: "inherit" },
  "&.icon[data-color]:not([data-color=inherit])": { color: "var(--action)" },
}));

export type ButtonProps = Omit<ComponentPropsWithoutRef<"button">, "color"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    color?:
      | "inherit"
      | "primary"
      | "secondary"
      | "warning"
      | "error"
      | "success"
      | "info";
    startIcon?: ReactNode;
    endIcon?: ReactNode;
    sx?: SxProps<Theme>;
  };

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      asChild,
      variant,
      size,
      className,
      color,
      startIcon,
      endIcon,
      children,
      type = "button",
      ...props
    },
    ref,
  ) {
    return (
      <Root
        as={asChild ? Slot : "button"}
        ref={ref}
        type={asChild ? undefined : type}
        data-slot="button"
        data-color={color}
        className={buttonVariants({ variant, size, className })}
        {...props}
      >
        {asChild ? (
          children
        ) : (
          <>
            {startIcon}
            {children}
            {endIcon}
          </>
        )}
      </Root>
    );
  },
);

export const IconButton = forwardRef<HTMLButtonElement, ButtonProps>(
  function IconButton({ size, ...props }, ref) {
    return (
      <Button
        ref={ref}
        variant="ghost"
        size={size === "sm" ? "icon-sm" : "icon"}
        {...props}
      />
    );
  },
);
