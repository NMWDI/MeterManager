import { Card, type CardProps } from "@mui/material";
import { useContext, useState } from "react";
import { WidthHandle, CardSurface } from "./ResizeContext";

export function ResizableCard({ children, sx, ...props }: CardProps) {
  const [surface, setSurface] = useState<HTMLDivElement | null>(null);
  const handle = useContext(WidthHandle);
  return (
    <Card
      {...props}
      ref={setSurface}
      sx={[{ position: "relative" }, ...(Array.isArray(sx) ? sx : [sx ?? {}])]}
    >
      <CardSurface.Provider value={surface}>{children}</CardSurface.Provider>
      {handle}
    </Card>
  );
}
