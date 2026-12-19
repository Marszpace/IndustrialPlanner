import type { SlotLinkDefinition, WorldEntity } from "@/domain/document/world-document";
import type { GridPoint } from "@/domain/shared/grid";
import type { EntityDefinition } from "@/domain/registry/types/entity-definition";
import { rotateLocalPortCell } from "@/shared/geometry/port";

const WAREHOUSE_ENTITY_ID = "warehouse";

export interface ProtocolCoreOutputItem {
  readonly itemId: string;
  /** 输出端口所在格子的世界中心（格单位）。 */
  readonly worldCenter: GridPoint;
}

/**
 * 协议核心各输出端口的取货物品。
 *
 * 输出缓存经 slotLink 指向仓库物品；按 portStorageBindings 找到对应输出端口，
 * 返回端口格中心，供画布在端口上显示物品图标。未配置物品的端口不返回。
 */
export function resolveProtocolCoreOutputItems(options: {
  readonly entity: WorldEntity;
  readonly documentEntityId: string;
  readonly definition: EntityDefinition;
  readonly slotLinks: readonly SlotLinkDefinition[];
}): ProtocolCoreOutputItem[] {
  const { entity, definition } = options;
  const result: ProtocolCoreOutputItem[] = [];
  for (const link of options.slotLinks) {
    if (link.source.entityId !== options.documentEntityId || link.target.entityId !== WAREHOUSE_ENTITY_ID) continue;
    const itemId = link.target.slotId;
    if (typeof itemId !== "string" || itemId.length === 0) continue;
    const binding = definition.portStorageBindings.find(
      (candidate) => candidate.storageSlotGroupId === link.source.storageSlotGroupId,
    );
    const group = binding && definition.portGroups.find((candidate) => candidate.id === binding.portGroupId);
    const port = group?.direction === "output" ? group.ports[0] : undefined;
    if (port === undefined) continue;
    const cell = rotateLocalPortCell({ footprint: definition.footprint, port, rotation: entity.rotation });
    result.push({
      itemId,
      worldCenter: { x: entity.position.x + cell.x + 0.5, y: entity.position.y + cell.y + 0.5 },
    });
  }
  return result;
}
