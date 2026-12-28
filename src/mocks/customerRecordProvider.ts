import type { PrefillProvider } from "../prefill/types";

/**
 * A made-up data source used by tests. It stands in for one a developer might
 * add later, and is deliberately unknown to the rest of the app.
 */
export const customerRecordProvider: PrefillProvider = {
  id: "customer_record",
  label: "Customer record",
  getOptionGroups: () => [
    {
      id: "customer",
      label: "Customer Record",
      options: [
        { key: "customer:phone", label: "phone" },
        { key: "customer:address", label: "address" },
      ],
    },
  ],
};
