import { describe, expect, it } from "vitest";

import type { SlotLinkDefinition, WorldEntity } from "@/domain/document/world-document";
import type { GridRotation } from "@/domain/shared/grid";
import { createRegistryContract } from "@/registry";
import { resolveProtocolCoreOutputItems } from "@/renderer/scene/decorations/ProtocolCoreOutputItems";

const registry = createRegistryContract();
const hubDefinition = registry.entityDefinitions.find((item) => item.id === "sp_hub_1")!;
const CORE_ID = "protocol-core:wuling_protocol_core";

function core(rotation: GridRotation): WorldEntity {
  return { id: CORE_ID, definitionId: "sp_hub_1", position: { x: 10, y: 20 }, rotation, config: {}, tags: [] };
}

function warehouseLink(entityId: string, storageSlotGroupId: string, itemId: string): SlotLinkDefinition {
  return {
    id: `${entityId}:${storageSlotGroupId}`,
    linkType: "share-all",
    source: { entityId, storageSlotGroupId, slotId: "slot_1" },
    target: { entityId: "warehouse", storageSlotGroupId: "warehouse", slotId: itemId },
  };
}

describe("resolveProtocolCoreOutputItems", () => {
  const links = [
    warehouseLink(CORE_ID, "unbuffer_w2", "item_iron_nugget"),
    warehouseLink(CORE_ID, "unbuffer_e8", "item_quartz_sand"),
    warehouseLink("other-unloader", "unloader_buffer", "item_originium_ore"),
  ];

  it("把已配置输出缓存映射到对应输出端口格中心，忽略其他设备的仓库连线", () => {
    const items = resolveProtocolCoreOutputItems({
      entity: core(0), documentEntityId: CORE_ID, definition: hubDefinition, slotLinks: links,
    });

    expect(items).toEqual([
      { itemId: "item_iron_nugget", worldCenter: { x: 10.5, y: 21.5 } },
      { itemId: "item_quartz_sand", worldCenter: { x: 18.5, y: 27.5 } },
    ]);
  });

  it("端口格随核心旋转", () => {
    const items = resolveProtocolCoreOutputItems({
      entity: core(90), documentEntityId: CORE_ID, definition: hubDefinition, slotLinks: links,
    });

    // 9×9 旋转 90°：本地 (0,1) → (7,0)，本地 (8,7) → (1,8)
    expect(items.map((item) => item.worldCenter)).toEqual([{ x: 17.5, y: 20.5 }, { x: 11.5, y: 28.5 }]);
  });

  it("输入缓存与未配置物品的连线不产生图标", () => {
    const items = resolveProtocolCoreOutputItems({
      entity: core(0),
      documentEntityId: CORE_ID,
      definition: hubDefinition,
      slotLinks: [warehouseLink(CORE_ID, "inbuffer_n2", "item_iron_nugget"), warehouseLink(CORE_ID, "unbuffer_w5", "")],
    });

    expect(items).toEqual([]);
  });
});
