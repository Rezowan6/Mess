import { ApiError } from "@/utils/ApiError.js";

export const assertPaymentAmountMatches = (
  localAmount: string,
  gatewayAmount: string | undefined,
): void => {
  if (!gatewayAmount) {
    throw new ApiError(400, "Verified gateway amount is missing.");
  }

  const normalizedLocal = Number(localAmount).toFixed(2);
  const normalizedGateway = Number(gatewayAmount).toFixed(2);

  if (
    !Number.isFinite(Number(localAmount)) ||
    !Number.isFinite(Number(gatewayAmount)) ||
    normalizedLocal !== normalizedGateway
  ) {
    throw new ApiError(
      400,
      "Gateway payment amount does not match the subscription amount.",
    );
  }
};
