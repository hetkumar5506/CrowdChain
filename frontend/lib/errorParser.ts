/**
 * @file errorParser.ts
 * @notice Decodes 4-byte EVM custom error selectors and RPC rejection reasons
 * into actionable, user-friendly UI error notifications.
 */

export const ERROR_MAP: Record<string, { title: string; message: string }> = {
  "0x6507689f": {
    title: "Funds Already Withdrawn",
    message: "The campaign funds have already been successfully disbursed to the owner wallet.",
  },
  "0x5fc483c5": {
    title: "Unauthorized Action",
    message: "Only the verified campaign creator wallet is authorized to execute this call.",
  },
  "0x271c87d9": {
    title: "Withdrawal Locked",
    message: "Cannot withdraw yet. The campaign must either reach its goal or pass its deadline.",
  },
  "0xd0d04f60": {
    title: "Vault Balance Empty",
    message: "There are currently no funds in the contract vault to withdraw.",
  },
  "0x553ae054": {
    title: "Campaign Concluded",
    message: "This crowdfunding campaign has already ended. New contributions are no longer accepted.",
  },
  "0xd73ab2e1": {
    title: "Amount Required",
    message: "Contribution amount must be greater than 0 ETH.",
  },
  "0x0b4d6981": {
    title: "Refund Not Available",
    message: "Refunds only unlock when the campaign deadline expires without reaching the goal.",
  },
  "0xc696cfea": {
    title: "No Contribution Found",
    message: "This wallet has no active recorded contributions to refund.",
  },
  "0x90b8ec18": {
    title: "Transfer Failed",
    message: "The Ether transfer failed on-chain. Please verify receiver balance and gas limits.",
  },
  "0xbf2cfade": {
    title: "Invalid Goal",
    message: "The funding goal target must be strictly greater than 0.",
  },
  "0xcf478f23": {
    title: "Invalid Duration",
    message: "The campaign duration must be greater than 0 days.",
  },
};

/**
 * Parses raw ethers error or revert data into human-readable messages
 */
export function parseContractError(err: unknown): { title: string; message: string } {
  if (!err) {
    return { title: "Transaction Error", message: "An unexpected error occurred." };
  }

  // Check if error object carries raw revert data (e.g. data="0x6507689f")
  const rawData =
    (err as { data?: string })?.data ||
    (err as { error?: { data?: string } })?.error?.data ||
    (err as { info?: { error?: { data?: string } } })?.info?.error?.data ||
    (err as { transaction?: { data?: string } })?.transaction?.data;

  if (rawData && typeof rawData === "string") {
    const selector = rawData.slice(0, 10).toLowerCase();
    if (ERROR_MAP[selector]) {
      return ERROR_MAP[selector];
    }
  }

  const message =
    (err as { shortMessage?: string })?.shortMessage ||
    (err as { reason?: string })?.reason ||
    (err instanceof Error ? err.message : String(err));

  // Extract from string if selector is in text: e.g. data="0x6507689f"
  const match = message.match(/data="(0x[0-9a-fA-F]{8})"/);
  if (match && match[1]) {
    const selector = match[1].toLowerCase();
    if (ERROR_MAP[selector]) {
      return ERROR_MAP[selector];
    }
  }

  // User rejected transaction in wallet
  if (
    message.includes("user rejected") ||
    message.includes("ACTION_REJECTED") ||
    message.includes("User denied")
  ) {
    return {
      title: "Transaction Cancelled",
      message: "You cancelled the transaction request in your MetaMask wallet.",
    };
  }

  // Insufficient balance for value + gas
  if (message.includes("insufficient funds")) {
    return {
      title: "Insufficient ETH Balance",
      message: "Your wallet balance is insufficient to cover the transaction value and network gas fee.",
    };
  }

  // Clean generic message
  const cleanedMessage = message
    .replace(/\(action="[^"]*",.*version=[^)]*\)/, "")
    .replace(/execution reverted:?/, "")
    .trim();

  return {
    title: "Execution Error",
    message: cleanedMessage || "Transaction could not be executed on Sepolia.",
  };
}
