import {
  SuiClient,
  getFullnodeUrl,
} from "@mysten/sui/client";
import type { DryRunTransactionBlockResponse } from "@mysten/sui/client";
import { Transaction } from "@mysten/sui/transactions";

export const TESTNET_RPC = getFullnodeUrl("testnet");

let _client: SuiClient | null = null;

export function getClient(): SuiClient {
  if (!_client) {
    _client = new SuiClient({ url: TESTNET_RPC });
  }
  return _client;
}

/** Parse a PTB JSON string into Transaction */
export function parsePTB(jsonStr: string): Transaction {
  const tx = Transaction.from(JSON.parse(jsonStr));
  return tx;
}

/** Dry-run a PTB against testnet. Returns effects + error info. */
export async function dryRunPTB(
  txBytes: Uint8Array
): Promise<DryRunTransactionBlockResponse> {
  const client = getClient();
  const result = await client.dryRunTransactionBlock({
    transactionBlock: txBytes,
  });
  return result;
}

/** Fetch object details */
export async function getObject(id: string) {
  const client = getClient();
  return client.getObject({ id, options: { showContent: true } });
}

/** Get transaction digest details */
export async function getTransaction(digest: string) {
  const client = getClient();
  return client.getTransactionBlock({
    digest,
    options: {
      showEffects: true,
      showEvents: true,
      showObjectChanges: true,
      showInput: true,
    },
  });
}

/** Current testnet gas price */
export async function getReferenceGasPrice(): Promise<bigint> {
  const client = getClient();
  return client.getReferenceGasPrice();
}

export const PACKAGE_ID_PLACEHOLDER = "0x__PACKAGE_ID__";

/** Build a mint ConsentReceipt transaction */
export function buildMintReceiptTx(
  packageId: string,
  ptbHash: string,
  riskScore: number,
  summaryHash: string
): Transaction {
  const tx = new Transaction();
  tx.moveCall({
    target: `${packageId}::consent_receipt::mint`,
    arguments: [
      tx.pure.string(ptbHash),
      tx.pure.u8(riskScore),
      tx.pure.string(summaryHash),
    ],
  });
  return tx;
}
