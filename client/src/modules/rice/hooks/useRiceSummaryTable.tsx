import { useState } from "react";

import { useTableSearchParams } from "@/shared/hooks/useTableSearchParams";

import type { IRice } from "../types/rice.types";

import { useRice } from "./useRice";

const PAGE_LIMIT = 10;
const EMPTY_RICE: IRice[] = [];
const EMPTY_DUE_SUMMARY = {
  dueCount: 0,
  totalDue: 0,
  totalAmount: 0,
  totalPaid: 0,
};

export const useRiceSummaryTable = () => {
  const { page, search, handleSearch, handlePage } = useTableSearchParams();

  const [payingRice, setPayingRice] = useState<IRice | null>(null);
  const [editingRice, setEditingRice] = useState<IRice | null>(null);
  const [isPayAllOpen, setIsPayAllOpen] = useState(false);

  const {
    data,
    isPending,
    isFetching,
    isFetchingInBackground,
    isError,
    refetch,
  } = useRice({ page, limit: PAGE_LIMIT, search });

  const rice: IRice[] = data?.data ?? EMPTY_RICE;

  const openPayModal = (rice: IRice) => {
    setPayingRice(rice);
  };

  const closePayModal = () => {
    setPayingRice(null);
  };

  const openEditModal = (rice: IRice) => {
    setEditingRice(rice);
  };

  const closeEditModal = () => {
    setEditingRice(null);
  };

  // Total of ALL due purchases, calculated by the backend
  const dueSummary = data?.dueSummary ?? EMPTY_DUE_SUMMARY;

  return {
    rice,
    meta: data?.meta,
    page,
    isPending,
    isFetching,
    isFetchingInBackground,
    isError,
    refetch,

    search,
    handleSearch,
    handlePage,

    payingRice,
    openPayModal,
    closePayModal,

    editingRice,
    openEditModal,
    closeEditModal,

    isPayAllOpen,
    openPayAll: () => setIsPayAllOpen(true),
    closePayAll: () => setIsPayAllOpen(false),
    dueSummary,
  };
};
