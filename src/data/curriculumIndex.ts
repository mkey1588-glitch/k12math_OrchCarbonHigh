import { MathNode, RealmId, StrandId } from '../types/curriculum';
import { NODES_K2 } from './nodesK2';
import { NODES_G35 } from './nodesG35';
import { NODES_G68 } from './nodesG68';
import { NODES_G912A } from './nodesG912A';
import { NODES_G912B } from './nodesG912B';

export const ALL_NODES: MathNode[] = [
  ...NODES_K2,
  ...NODES_G35,
  ...NODES_G68,
  ...NODES_G912A,
  ...NODES_G912B,
];

export const NODE_BY_ID: Record<string, MathNode> = Object.fromEntries(
  ALL_NODES.map((n) => [n.id, n])
);

export function getNode(nodeId: string): MathNode | undefined {
  return NODE_BY_ID[nodeId];
}

export function getNodesByRealm(realmId: RealmId): MathNode[] {
  return ALL_NODES.filter((n) => n.realmId === realmId);
}

export function getNodesByStrand(strandId: StrandId): MathNode[] {
  return ALL_NODES.filter((n) => n.strand === strandId);
}
