import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import { AddExpenseModal } from "../components/AddExpenseModal";
import { getExpensePageConfig } from "../configs/expense.page.config";

import { AddEggModal } from "@/modules/egg/components/AddEggModal";
import { AddPartyExpenseModal } from "@/modules/party-expense/components/modla/AddPartyExpenseModal";
import { AddRiceModal } from "@/modules/rice/components/AddRiceModal";

import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { AddButton } from "@/shared/components/ui/Button/AddButton";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { PermissionGuard } from "@/shared/guards/permission.guard";

import { ExpenseRouteTabs } from "../components/ExpenseRouteTabs";

export const ExpensePage = () => {
  const [expenseModalPath, setExpenseModalPath] = useState<string | null>(null);
  const [partyExpenseModalPath, setPartyExpenseModalPath] = useState<
    string | null
  >(null);
  const [eggExpenseModalPath, setEggExpenseModalPath] = useState<string | null>(
    null,
  );
  const [riceExpenseModalPath, setRiceExpenseModalPath] = useState<
    string | null
  >(null);

  const location = useLocation();
  const pathname = location.pathname;

  const isExpenseOpen = expenseModalPath === pathname;
  const isPartyExpenseOpen = partyExpenseModalPath === pathname;
  const isEggExpenseOpen = eggExpenseModalPath === pathname;
  const isRiceExpenseOpen = riceExpenseModalPath === pathname;

  const currentPage = getExpensePageConfig({
    pathname,
    onAddExpense: () => setExpenseModalPath(pathname),
    onAddPartyExpense: () => setPartyExpenseModalPath(pathname),
    onAddEggExpense: () => setEggExpenseModalPath(pathname),
    onAddRiceExpense: () => setRiceExpenseModalPath(pathname),
  });

  return (
    <PermissionGuard permission={PERMISSIONS.EXPENSE_VIEW}>
      <ExpenseRouteTabs />

      <ManagementPage
        title={currentPage.title}
        description={currentPage.description}
        action={
          <AddButton
            label={currentPage.actionText}
            onClick={currentPage.onAction}
            permission={PERMISSIONS.EXPENSE_CREATE}
          />
        }
      >
        <Outlet />
      </ManagementPage>

      <AddExpenseModal
        isOpen={isExpenseOpen}
        onClose={() => setExpenseModalPath(null)}
      />

      <AddPartyExpenseModal
        isOpen={isPartyExpenseOpen}
        onClose={() => setPartyExpenseModalPath(null)}
      />

      <AddEggModal
        isOpen={isEggExpenseOpen}
        onClose={() => setEggExpenseModalPath(null)}
      />

      <AddRiceModal
        isOpen={isRiceExpenseOpen}
        onClose={() => setRiceExpenseModalPath(null)}
      />
    </PermissionGuard>
  );
};
