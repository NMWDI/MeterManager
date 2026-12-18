import { useNavigate } from "@tanstack/react-router";
import { ManagementPanels } from "@/components/ManagementPanels";
import { BackgroundBox } from "@/components";
import { Route } from "@/routes/manage/serviceaccounts";
import { ServiceAccountDetailsCard } from "@/views/UserManagement/ServiceAccountDetailsCard";
import { ServiceAccountsTable } from "@/views/UserManagement/ServiceAccountsTable";

export const ServiceAccountManagementView = () => {
  const navigate = useNavigate();
  const search = Route.useSearch();

  const setSearch = (updater: (prev: typeof search) => any) => {
    navigate({
      to: "/manage/serviceaccounts",
      search: (prev) => updater(prev as any),
      replace: true,
    });
  };

  return (
    <BackgroundBox>
      <ManagementPanels
        section="service-accounts"
        columns={8}
        left={
          <ServiceAccountsTable
            onSelectServiceAccount={(id: number) =>
              setSearch((prev) => ({
                ...prev,
                service_account_id: id,
                service_account_add: false,
              }))
            }
            onCreateServiceAccount={() =>
              setSearch((prev) => ({
                ...prev,
                service_account_id: undefined,
                service_account_add: true,
              }))
            }
          />
        }
        right={
          <ServiceAccountDetailsCard
            serviceAccountId={search.service_account_id}
            serviceAccountAddMode={search.service_account_add}
          />
        }
      />
    </BackgroundBox>
  );
};
