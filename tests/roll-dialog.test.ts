// @vitest-environment jsdom
import { it, expect, vi } from "vitest";

// Janela de rolagem: adicionar modificador personalizado (Etapa 7, DialogV2).
it("adiciona modificador; sem nome usa o tipo; valor vazio avisa", async () => {
  vi.resetModules();
  const errors: string[] = [];
  (globalThis as any).ui = { notifications: { error: (m: string) => errors.push(m), warn: (m: string) => errors.push(m) } };
  (globalThis as any).game = { i18n: { localize: (k: string) => k, format: (k: string) => k }, settings: { get: () => false } };
  let rootEl: HTMLElement | null = null;
  (globalThis as any).foundry = { applications: { api: { DialogV2: { wait: (options: any) => new Promise((resolve) => {
    document.body.innerHTML = `<dialog class="application"><form class="window-content"><div class="dialog-content">${options.content}</div><footer><button data-action="roll"><span>Rolar</span></button></footer></form></dialog>`;
    rootEl = document.querySelector("dialog");
    options.render?.(new Event("render"), { element: rootEl });
    (globalThis as any).__resolve = resolve;
  }) } } } };
  const { openRollDialog } = await import("../src/sheets/player/rolls/dialog");
  void openRollDialog("Teste", [{ name: "Base", kind: "untyped", type: "", value: 2, checked: true } as any]);
  await new Promise((r) => setTimeout(r, 0));
  const name = document.querySelector("[data-role='modifier-name']") as HTMLInputElement;
  const value = document.querySelector("[data-role='modifier-value']") as HTMLInputElement;
  name.value = "Bênção"; value.value = "2";
  (document.querySelector("[data-role='modifier-add']") as HTMLElement).click();
  expect(errors).toEqual([]);
  expect(document.querySelectorAll("#modifier-table tr").length).toBe(2);
  expect(document.querySelector("button[data-action='roll']")?.textContent).toContain("+4");

  // Sem nome: entra com o nome do tipo.
  value.value = "-1";
  (document.querySelector("[data-role='modifier-add']") as HTMLElement).click();
  expect(errors).toEqual([]);
  expect(document.querySelectorAll("#modifier-table tr").length).toBe(3);

  // Valor vazio: avisa e não adiciona.
  name.value = "Sem valor";
  value.value = "";
  (document.querySelector("[data-role='modifier-add']") as HTMLElement).click();
  expect(errors).toEqual(["RMRPG.Dialogs.Roll.InvalidModifierValue"]);
  expect(document.querySelectorAll("#modifier-table tr").length).toBe(3);

  // Enter no campo de valor adiciona.
  value.value = "3";
  value.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
  expect(document.querySelectorAll("#modifier-table tr").length).toBe(4);
});
