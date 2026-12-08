import type { RiceFormValues } from "../schemas/rice.schema";

interface RiceFieldConfig {
  name: keyof RiceFormValues;
  label: string;
  type?: string;
  placeholder?: string;
  valueAsNumber?: boolean;
  showRequiredIndicator?: boolean;
}

export const riceFields = {
  quantity: {
    name: "quantity" as const,
    label: "Rice Quantity",
    type: "number",
    placeholder: "Enter rice quantity",
    valueAsNumber: true,
    showRequiredIndicator: true,
  },
  unitPrice: {
    name: "unitPrice" as const,
    label: "Unit Price",
    type: "number",
    placeholder: "Enter unit price",
    valueAsNumber: true,
    showRequiredIndicator: true,
  },
  supplierName: {
    name: "supplierName" as const,
    label: "Supplier Name",
    type: "text",
    placeholder: "Enter supplier name",
    showRequiredIndicator: true,
  },
  supplierPhone: {
    name: "supplierPhone" as const,
    label: "Supplier Phone",
    type: "text",
    placeholder: "Enter supplier phone",
    showRequiredIndicator: true,
  },
  purchaseDate: {
    name: "purchaseDate" as const,
    label: "Purchase Date",
    type: "date",
    showRequiredIndicator: true,
  },
  dueDate: {
    name: "dueDate" as const,
    label: "Due Date",
    type: "date",
    showRequiredIndicator: true,
  },
  initialPaymentDate: {
    name: "initialPaymentDate" as const,
    label: "Payment Date",
    type: "date",
    showRequiredIndicator: true,
  },
  initialPaymentNote: {
    name: "initialPaymentNote" as const,
    label: "Payment Note",
    type: "text",
    placeholder: "Enter payment note",
  },
  note: {
    name: "note" as const,
    label: "Note",
    type: "text",
    placeholder: "Enter note",
  },
} satisfies Record<string, RiceFieldConfig>;

// Always visible, plain inputs
export const riceBasicFieldList: RiceFieldConfig[] = [
  riceFields.quantity,
  riceFields.unitPrice,
  riceFields.supplierName,
  riceFields.supplierPhone,
];

// Shown only for a paid purchase on create
export const riceInitialPaymentFieldList: RiceFieldConfig[] = [
  riceFields.initialPaymentDate,
  riceFields.initialPaymentNote,
];
