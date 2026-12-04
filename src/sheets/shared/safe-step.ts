/**
 * Executa uma etapa do desenho da ficha sem deixar um erro derrubar as seguintes
 * (abas, botões e tema são independentes).
 */
export const safeStep = (label: string, step: () => unknown) => {
  try {
    const result = step();
    if (result && typeof (result as Promise<unknown>).catch === "function") {
      (result as Promise<unknown>).catch((error) => console.error(`remasters-rpg | Falha em "${label}"`, error));
    }
  } catch (error) {
    console.error(`remasters-rpg | Falha em "${label}"`, error);
  }
};
