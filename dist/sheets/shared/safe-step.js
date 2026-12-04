/**
 * Executa uma etapa do desenho da ficha sem deixar um erro derrubar as seguintes
 * (abas, botões e tema são independentes).
 */
export const safeStep = (label, step) => {
    try {
        const result = step();
        if (result && typeof result.catch === "function") {
            result.catch((error) => console.error(`remasters-rpg | Falha em "${label}"`, error));
        }
    }
    catch (error) {
        console.error(`remasters-rpg | Falha em "${label}"`, error);
    }
};
