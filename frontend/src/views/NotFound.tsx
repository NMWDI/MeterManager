import { Button } from "@/components/ui/button";
import { Box, Card, CardContent, Typography } from "@mui/material";
import Home from "@mui/icons-material/Home";
import DoNotTouch from "@mui/icons-material/DoNotTouch";
import { Link } from "@tanstack/react-router";
import { BackgroundBox, CustomCardHeader } from "@/components";

export const NotFound = () => {
  return (
    <BackgroundBox>
      <Card sx={{ height: "fit-content" }}>
        <CustomCardHeader title="Not Found" icon={DoNotTouch} />
        <CardContent sx={{ textAlign: "center" }}>
          <Typography variant="body1" sx={{ mb: 2 }}>
            Sorry, the page you are looking for does not exist or may have been
            moved.
          </Typography>

          <Box sx={{ display: "flex", justifyContent: "center" }}>
            <Button asChild variant="default">
              <Link to="/">
                <Home /> Back to Home
              </Link>
            </Button>
          </Box>
        </CardContent>
      </Card>
    </BackgroundBox>
  );
};
