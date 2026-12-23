import { ButtonProps } from "@/components/ui/button";

export const getRoleColor = (role?: string): ButtonProps['color'] => {
  switch (role) {
    case "Admin":
      return "primary";
    case "Technician":
      return "secondary";
    default:
      return "warning";
  }
};
