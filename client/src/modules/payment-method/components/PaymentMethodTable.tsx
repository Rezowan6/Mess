import { DataTableSection } from "@/shared/components/ui/DataTableSection";
import { useTableSearchParams } from "@/shared/hooks/useTableSearchParams";

import { useEffect, useState } from "react";
import { usePaymentMethodColumns } from "../configs/paymentMethod.columns";
import { PAYMENT_METHOD_MESSAGES } from "../configs/paymentMethod.messages";
import { usePaymentMethods } from "../hooks/usePaymentMethods";
import type { IPaymentMethod } from "../types/paymentMethod.types";
import { AddPaymentMethodModal } from "./AddPaymentMethodModal";
import { PaymentMethodTableSkeleton } from "./skeleton/PaymentMethodTableSkeleton";

const PAGE_LIMIT = 10;

export const PaymentMethodTable = () => {
  const [selectedPaymentMethod, setSelectedPaymentMethod] =
    useState<IPaymentMethod | null>(null);

  const [isEditOpen, setIsEditOpen] = useState(false);

  const { page, search, handleSearch, handlePage } = useTableSearchParams();

  const { data, isPending, isFetching, isError, refetch } = usePaymentMethods();

  const paymentMethods = (data?.data ?? []).filter((item) => {
    const searchTerm = search.toLowerCase();

    return (
      item.provider.toLowerCase().includes(searchTerm) ||
      item.accountName.toLowerCase().includes(searchTerm) ||
      item.maskedAccountNumber.includes(searchTerm)
    );
  });

  const totalPages = Math.ceil(paymentMethods.length / PAGE_LIMIT);
  const currentPage = Math.min(page, Math.max(totalPages, 1));
  const paginatedData = paymentMethods.slice(
    (currentPage - 1) * PAGE_LIMIT,
    currentPage * PAGE_LIMIT,
  );
  const meta =
    paymentMethods.length > 0
      ? {
          page: currentPage,
          totalPages,
        }
      : undefined;

  useEffect(() => {
    if (page !== currentPage) {
      handlePage(currentPage);
    }
  }, [currentPage, handlePage, page]);

  const handleEdit = (paymentMethod: IPaymentMethod) => {
    setSelectedPaymentMethod(paymentMethod);
    setIsEditOpen(true);
  };

  const columns = usePaymentMethodColumns(handleEdit);

  return (
    <>
      <DataTableSection
        columns={columns}
        data={paginatedData}
        meta={meta}
        isPending={isPending}
        isFetching={isFetching}
        isError={isError}
        skeleton={<PaymentMethodTableSkeleton />}
        refetch={refetch}
        search={search}
        onSearch={handleSearch}
        onPageChange={handlePage}
        message={PAYMENT_METHOD_MESSAGES}
      />
      {selectedPaymentMethod && (
        <AddPaymentMethodModal
          isOpen={isEditOpen}
          onClose={() => {
            setIsEditOpen(false);
            setSelectedPaymentMethod(null);
          }}
          paymentMethod={selectedPaymentMethod}
        />
      )}
    </>
  );
};
