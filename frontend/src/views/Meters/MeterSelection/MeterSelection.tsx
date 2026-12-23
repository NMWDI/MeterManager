import FormatListBulleted from "@mui/icons-material/FormatListBulleted";
import MapOutlined from "@mui/icons-material/MapOutlined";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ResizableTableContainer } from "@/components/ResizableTableContainer";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { ResizableCard } from "@/components/ResizableCard";
import { MeterListPrint } from "./MeterListPrint";
import { MeterSelectionTable } from "./MeterSelectionTable";
import MeterSelectionMap from "./MeterSelectionMap";
import {
  Box,
  TextField,
  Grid,
  CardContent,
  InputAdornment,
} from "@mui/material";
import Search from "@mui/icons-material/Search";
import SpeedOutlined from "@mui/icons-material/SpeedOutlined";
import { MeterStatusNames } from "@/enums";
import {
  CustomCardHeader,
  ManageBreadcrumbTitle,
  TristateToggle,
} from "@/components";
import { useMemo } from "react";
import type { TriString } from "@/components";

const meterStatuses = [
  ["installed", "Installed"],
  ["stored", "Stored"],
  ["sold", "Sold"],
  ["scrapped", "Scrapped"],
  ["unknown", "Unknown"],
] as const;

type MeterFilterKey = (typeof meterStatuses)[number][0];

export const MeterSelection = ({
  onMeterSelection,
  setMeterAddMode,
  currentTabIndex,
  onTabChange,
  meterSearchQuery,
  onSearchQueryChange,
  meterFilterButtons,
  onFilterButtonsChange,
  meterSizeSort,
  onMeterSizeSortChange,
}: {
  onMeterSelection: (meterId?: number) => void;
  setMeterAddMode: (addMode: boolean) => void;
  currentTabIndex: number;
  onTabChange: (index: number) => void;
  meterSearchQuery: string;
  onSearchQueryChange: (query: string) => void;
  meterFilterButtons: MeterFilterKey[];
  onFilterButtonsChange: (filters: MeterFilterKey[]) => void;
  meterSizeSort: TriString;
  onMeterSizeSortChange: (value: TriString) => void;
}) => {
  const handleFilterSelect = (status: MeterFilterKey) => {
    const next = meterFilterButtons.includes(status)
      ? meterFilterButtons.filter((value) => value !== status)
      : [...meterFilterButtons, status];
    onFilterButtonsChange(next.length ? next : ["installed"]);
  };

  const meterFilters: MeterStatusNames[] = useMemo(() => {
    const out: MeterStatusNames[] = [];
    if (meterFilterButtons.includes("installed"))
      out.push(MeterStatusNames.Installed);
    if (meterFilterButtons.includes("stored"))
      out.push(MeterStatusNames.Warehouse);
    if (meterFilterButtons.includes("sold")) out.push(MeterStatusNames.Sold);
    if (meterFilterButtons.includes("scrapped"))
      out.push(MeterStatusNames.Scrapped, MeterStatusNames.Returned);
    if (meterFilterButtons.includes("unknown"))
      out.push(MeterStatusNames.Unknown);
    return out;
  }, [meterFilterButtons]);

  return (
    <ResizableCard sx={{ height: "100%" }}>
      <CustomCardHeader
        title={<ManageBreadcrumbTitle current="Meters" />}
        icon={SpeedOutlined}
      />
      <CardContent>
        <Tabs
          value={currentTabIndex === 0 ? "list" : "map"}
          onValueChange={(value) => onTabChange(value === "map" ? 1 : 0)}
        >
          <Grid container gap={1} justifyContent="space-between">
            <Grid item sx={{ maxWidth: "100%" }}>
              <TabsList aria-label="Meter view">
                <TabsTrigger value="list">
                  <FormatListBulleted aria-hidden="true" />
                  Meter List
                </TabsTrigger>
                <TabsTrigger value="map">
                  <MapOutlined aria-hidden="true" />
                  Meter Map
                </TabsTrigger>
              </TabsList>
            </Grid>
            <Grid
              item
              sx={{
                flex: "1 1 300px",
                minWidth: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-end",
                gap: 1,
                flexWrap: "wrap",
              }}
            >
              <TextField
                sx={{
                  m: 0,
                  flex: "1 1 170px",
                  maxWidth: currentTabIndex === 0 ? "75rem" : "none",
                }}
                placeholder="Search Meter..."
                variant="outlined"
                size="small"
                value={meterSearchQuery}
                onChange={(e) => {
                  onSearchQueryChange(e.target.value);
                }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search />
                    </InputAdornment>
                  ),
                }}
              />
              {currentTabIndex === 0 && <MeterListPrint />}
            </Grid>
          </Grid>
          <Box sx={{ position: "relative", display: "flow-root" }}>
            {/* Reserve the responsive filter height so the map can fill the same card. */}
            <Grid
              container
              item
              sx={{
                mt: 1,
                visibility: currentTabIndex === 0 ? "visible" : "hidden",
              }}
              spacing={1}
              alignItems="center"
              justifyContent="space-between"
            >
              <Grid
                item
                sx={{
                  flex: "1 1 410px",
                  minWidth: 0,
                  containerType: "inline-size",
                }}
              >
                <ButtonGroup
                  orientation="auto"
                  aria-label="Meter status filters"
                >
                  {meterStatuses.map(([status, label]) => {
                    const selected = meterFilterButtons.includes(status);
                    return (
                      <Button
                        key={status}
                        size="sm"
                        variant={selected ? "default" : "outline"}
                        aria-pressed={selected}
                        onClick={() => handleFilterSelect(status)}
                      >
                        {label}
                      </Button>
                    );
                  })}
                </ButtonGroup>
              </Grid>
              <Grid item>
                <TristateToggle
                  label="Size Sort"
                  value={meterSizeSort}
                  onToggle={onMeterSizeSortChange}
                  stateLabels={{
                    all: "Size Sort: None",
                    true: "Size Sort: Ascending",
                    false: "Size Sort: Descending",
                  }}
                />
              </Grid>
            </Grid>
            <ResizableTableContainer section="meters">
              <TabsContent value="list">
                <MeterSelectionTable
                  onMeterSelection={onMeterSelection}
                  meterSearchQuery={meterSearchQuery}
                  meterStatusFilter={meterFilters}
                  setMeterAddMode={setMeterAddMode}
                />
              </TabsContent>
            </ResizableTableContainer>
            <TabsContent
              value="map"
              sx={{
                position: "absolute",
                inset: 0,
                pt: 1,
                boxSizing: "border-box",
              }}
            >
              <MeterSelectionMap
                onMeterSelection={onMeterSelection}
                meterSearch={meterSearchQuery}
              />
            </TabsContent>
          </Box>
        </Tabs>
      </CardContent>
    </ResizableCard>
  );
};
