import { bcs } from '@mysten/sui/bcs';
import { Transaction } from '@mysten/sui/transactions';
import { PACKAGE_ID, REGISTRY_ID } from './config';
import contract from './contract.json';

export interface ReportInput { patternId: Uint8Array; sketch: Uint8Array; tactics: number; domain: string; blobId: string; }

export function reportTx(r: ReportInput, packageId = PACKAGE_ID, registryId = REGISTRY_ID): Transaction {
  const tx = new Transaction();
  tx.moveCall({
    target: `${packageId}::registry::report`,
    arguments: [
      tx.object(registryId), tx.pure(bcs.byteVector().serialize(r.patternId)), tx.pure(bcs.byteVector().serialize(r.sketch)),
      tx.pure.u32(r.tactics), tx.pure.string(r.domain), tx.pure.string(r.blobId), tx.object.clock(),
    ],
  });
  return tx;
}

export function voteTx(patternId: Uint8Array, isScam: boolean, packageId = PACKAGE_ID, registryId = REGISTRY_ID): Transaction {
  const tx = new Transaction();
  tx.moveCall({
    target: `${packageId}::registry::${isScam ? 'confirm' : 'dispute'}`,
    arguments: [tx.object(registryId), tx.pure(bcs.byteVector().serialize(patternId)), tx.object.clock()],
  });
  return tx;
}

/**
 * Publishes the contract and gives up the right to upgrade it in the same
 * transaction, so nobody, including whoever published it, can change the rules later.
 */
export function publishTx(sender: string): Transaction {
  const tx = new Transaction();
  tx.setSender(sender);
  const [upgradeCap] = tx.publish({ modules: contract.modules, dependencies: contract.dependencies });
  tx.moveCall({ target: '0x2::package::make_immutable', arguments: [upgradeCap] });
  return tx;
}

/** Gives up the upgrade right of a contract that was published without doing so. */
export function lockTx(sender: string, upgradeCapId: string): Transaction {
  const tx = new Transaction();
  tx.setSender(sender);
  tx.moveCall({ target: '0x2::package::make_immutable', arguments: [tx.object(upgradeCapId)] });
  return tx;
}
