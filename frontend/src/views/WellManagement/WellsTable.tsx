import FormatListBulleted from "@mui/icons-material/FormatListBulleted";
import MapOutlined from "@mui/icons-material/MapOutlined";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ResizableTableContainer } from "@/components/ResizableTableContainer";
import { ResizableCard } from "@/components/ResizableCard";
import { useEffect, useState } from "react";
import { CardContent, Grid, TextField, InputAdornment } from "@mui/material";
import WaterDrop from "@mui/icons-material/WaterDrop";
import { useNavigate } from "@tanstack/react-router";
import Search from "@mui/icons-material/Search";
import { Route } from "@/routes/manage/wells";
import { CustomCardHeader, ManageBreadcrumbTitle } from "@/components";

import WellSelectionTable from "@/views/WellManagement/WellSelectionTable";
import WellSelectionMap from "@/views/WellManagement/WellSelectionMap";

export const WellsTable = () => {
  const navigate = useNavigate();
  const search = Route.useSearch();

  const [qInput, setQInput] = useState(search.q ?? "");
  useEffect(() => setQInput(search.q ?? ""), [search.q]);

  const handleTabChange = (value: string) => {
    navigate({
      to: "/manage/wells",
      search: (prev) => ({ ...prev, tab: value === "map" ? "map" : "list" }),
      replace: true,
    });
  };

  const applySearch = (value: string) => {
    const next = value.trim();
    navigate({
      to: "/manage/wells",
      search: (prev) => ({
        ...prev,
        q: next || undefined,
        page: 0, // reset paging on new search
      }),
      replace: true,
    });
  };

  return (
    <ResizableCard
      sx={{
        height: "100%",
        minHeight: "fit-content",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <CustomCardHeader
        title={<ManageBreadcrumbTitle current="Wells" />}
        icon={WaterDrop}
      />
      <CardContent>
        <Tabs value={search.tab} onValueChange={handleTabChange}>
          <Grid container gap={1} justifyContent="space-between">
            <Grid item sx={{ maxWidth: "100%" }}>
              <TabsList aria-label="Well view">
                <TabsTrigger value="list">
                  <FormatListBulleted aria-hidden="true" />
                  Well List
                </TabsTrigger>
                <TabsTrigger value="map">
                  <MapOutlined aria-hidden="true" />
                  Well Map
                </TabsTrigger>
              </TabsList>
            </Grid>
            <Grid
              item
              sx={{
                flex: "1 1 180px",
                minWidth: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-end",
              }}
            >
              <TextField
                sx={{ m: 0, width: "100%", maxWidth: "75rem" }}
                placeholder="Search Wells..."
                variant="outlined"
                size="small"
                value={qInput}
                onChange={(e) => setQInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") applySearch(qInput);
                }}
                helperText="Press Enter to apply"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search />
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
          </Grid>
          <ResizableTableContainer section="wells">
            <TabsContent value="list">
              <WellSelectionTable wellSearchQueryProp={search.q ?? ""} />
            </TabsContent>
            <TabsContent value="map">
              <WellSelectionMap wellSearchQueryProp={search.q ?? ""} />
            </TabsContent>
          </ResizableTableContainer>
        </Tabs>
      </CardContent>
    </ResizableCard>
  );
};
