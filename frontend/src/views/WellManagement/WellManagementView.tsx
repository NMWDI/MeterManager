import { Route } from "@/routes/manage/wells";
import { ManagementPanels } from "@/components/ManagementPanels";
import { BackgroundBox } from "@/components";

import { WellDetailsCard } from "@/views/WellManagement/WellDetailsCard";
import { WellsTable } from "@/views/WellManagement/WellsTable";
import { useGetWellById } from "@/service";

export const WellManagementView = () => {
  const search = Route.useSearch();
  const selectedWellQuery = useGetWellById(search.well_id);

  return (
    <BackgroundBox>
      <ManagementPanels
        matchLeftHeight
        section="wells"
        columns={7}
        left={<WellsTable />}
        right={
          <WellDetailsCard
            selectedWell={selectedWellQuery?.data}
            wellAddMode={search.add}
          />
        }
      />
    </BackgroundBox>
  );
};
