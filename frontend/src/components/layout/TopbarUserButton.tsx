import { ButtonProps, IconButton } from "@/components/ui/button";

import { getRoleColor } from "@/utils";
import { UserAvatar } from "@/components/media/UserAvatar";

export const TopbarUserButton = ({
  full_name,
  role,
  src,
  ...buttonProps
}: {
  full_name: string;
  role: string;
  src?: string;
} & ButtonProps) => {
  const buttonColor = getRoleColor(role);

  return (
    <IconButton
      aria-label="User menu"
      size="sm"
      color={buttonColor}
      sx={{
        ...buttonProps.sx,
        width: { xs: 35, md: 40, lg: 44 },
        height: { xs: 35, md: 40, lg: 44 },
        bgcolor: buttonColor,
        "&:hover": {
          bgcolor: buttonColor,
          opacity: 0.85,
        },
        m: undefined,
      }}
      {...buttonProps}
    >
      <UserAvatar
        full_name={full_name}
        role={role}
        src={src}
        sx={{
          width: { xs: 35, md: 40 },
          height: { xs: 35, md: 40 },
        }}
      />
    </IconButton>
  );
};
