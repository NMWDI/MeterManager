import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { ResizableCard } from "@/components/ResizableCard";
import { MeterListPrint } from "./MeterListPrint";
import { MeterSelectionTable } from "./MeterSelectionTable";
import MeterSelectionMap from "./MeterSelectionMap";
import {
  Tabs,
  Tab,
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
  TabPanel,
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
  const handleTabChange = (_: React.SyntheticEvent, newTabIndex: number) =>
    onTabChange(newTabIndex);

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
      <CardContent sx={{ height: "100%" }}>
        <Grid container justifyContent="space-between">
          <Grid item xs={12} sm={5}>
            <Tabs
              value={currentTabIndex}
              onChange={handleTabChange}
              aria-label="Switch between Meter List & Map"
              sx={{
                width: "100%",
                maxWidth: "100rem",
              }}
            >
              <Tab label="Meter List" />
              <Tab label="Meter Map" />
            </Tabs>
          </Grid>
          <Grid
            item
            xs={12}
            sm={7}
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-end",
              gap: 1,
              flexWrap: "wrap",
            }}
          >
            <TextField
              sx={{ m: 0, flex: "1 1 170px", maxWidth: "75rem" }}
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
        <TabPanel currentTabIndex={currentTabIndex} tabIndex={0}>
          <Grid
            container
            item
            sx={{ mt: 1 }}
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
              <ButtonGroup orientation="auto" aria-label="Meter status filters">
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
          <MeterSelectionTable
            onMeterSelection={onMeterSelection}
            meterSearchQuery={meterSearchQuery}
            meterStatusFilter={meterFilters}
            setMeterAddMode={setMeterAddMode}
          />
        </TabPanel>
        <TabPanel currentTabIndex={currentTabIndex} tabIndex={1}>
          <Grid container sx={{ mt: 1, height: 550 }}>
            <Grid item xs={12} sx={{ height: "100%" }}>
              <MeterSelectionMap
                onMeterSelection={onMeterSelection}
                meterSearch={meterSearchQuery}
              />
            </Grid>
          </Grid>
        </TabPanel>
      </CardContent>
    </ResizableCard>
  );
};
