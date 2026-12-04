import { bindReorderList, setItemDragData } from "../drag.js";
export const bindActorDragReorderListeners = (sheet, html) => {
    html.find(".feat-row").each((_, row) => {
        row.addEventListener("dragstart", (event) => {
            const dragEvent = event;
            const id = String(row.dataset.id ?? "");
            if (!id)
                return;
            setItemDragData(sheet, dragEvent, { id, group: "feats" });
        });
    });
    const featList = html.find(".feats-list").get(0);
    if (featList) {
        bindReorderList(sheet, featList, ".feat-row", "feats");
    }
    html.find(".ability-row").each((_, row) => {
        row.addEventListener("dragstart", (event) => {
            const dragEvent = event;
            const id = String(row.dataset.id ?? "");
            if (!id)
                return;
            setItemDragData(sheet, dragEvent, { id, group: "abilities" });
        });
    });
    const abilityList = html.find(".abilities-table").get(0);
    if (abilityList) {
        bindReorderList(sheet, abilityList, ".ability-row", "abilities");
    }
    html.find(".equipment-table").each((_, table) => {
        const listElement = table;
        const group = String(listElement.dataset.category ?? "");
        if (!group)
            return;
        bindReorderList(sheet, listElement, ".equipment-row", `equip:${group}`);
    });
    html.find(".action-list").each((_, list) => {
        const listElement = list;
        const group = String(listElement.dataset.group ?? "");
        if (!group)
            return;
        bindReorderList(sheet, listElement, ".action-item-row", `actions:${group}`);
        listElement.addEventListener("dragstart", (event) => {
            const dragEvent = event;
            const target = dragEvent.target?.closest(".action-item-row");
            if (!target)
                return;
            const id = String(target.dataset.id ?? "");
            if (!id)
                return;
            setItemDragData(sheet, dragEvent, { id, group: `actions:${group}` });
        });
    });
    html.find(".action-item-row").each((_, row) => {
        row.addEventListener("dragstart", (event) => {
            const dragEvent = event;
            const id = String(row.dataset.id ?? "");
            const list = row.closest(".action-list");
            const group = String(list?.dataset.group ?? "");
            if (!id || !group)
                return;
            setItemDragData(sheet, dragEvent, { id, group: `actions:${group}` });
        });
    });
    html.find(".equipment-row").each((_, row) => {
        row.addEventListener("dragstart", (event) => {
            const dragEvent = event;
            const id = String(row.dataset.id ?? "");
            const group = String(row.dataset.category ?? "");
            if (!id || !group)
                return;
            setItemDragData(sheet, dragEvent, { id, group: `equip:${group}` });
        });
    });
};
