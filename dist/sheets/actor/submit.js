/**
 * Treinamentos personalizados são uma lista: o formulário envia "custom.0.trained" etc.
 * O modelo de dados troca listas inteiras, então montamos a lista completa antes de salvar.
 * Recebe os dados planos do formulário (chave com pontos) e altera no lugar.
 */
export const collapseCustomSkills = (actor, formData) => {
    const prefix = "system.player.skills.custom.";
    const keys = Object.keys(formData).filter((key) => key.startsWith(prefix));
    if (!keys.length)
        return formData;
    const current = actor?._source?.system?.player?.skills?.custom;
    const custom = Array.isArray(current) ? current.map((entry) => ({ ...entry })) : [];
    for (const key of keys) {
        const [rawIndex, ...rest] = key.slice(prefix.length).split(".");
        const index = Number(rawIndex);
        const value = formData[key];
        delete formData[key];
        if (!Number.isInteger(index) || index < 0 || !rest.length)
            continue;
        custom[index] ??= {};
        foundry.utils.setProperty(custom[index], rest.join("."), value);
    }
    formData["system.player.skills.custom"] = custom;
    return formData;
};
