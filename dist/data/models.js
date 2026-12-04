import { ACTOR_SCHEMAS, ITEM_SCHEMAS } from "./schema.js";
/**
 * Modelos de dados (TypeDataModel) do Foundry v13/v14, gerados a partir de ./schema.ts.
 * Cada campo converte valores estranhos para o padrão, sem nunca invalidar o documento.
 */
let cachedFactory = null;
const buildFieldFactory = () => {
    if (cachedFactory)
        return cachedFactory;
    const fields = globalThis.foundry.data.fields;
    class SafeNumberField extends fields.NumberField {
        clean(value, options) {
            return value === null || value === undefined ? this.getInitialValue(options?.source) : super.clean.call(this, value, options);
        }
        _cast(value) {
            const parsed = Number(value);
            return Number.isFinite(parsed) ? parsed : this.initial;
        }
    }
    class SafeStringField extends fields.StringField {
        clean(value, options) {
            return value === null || value === undefined ? this.getInitialValue(options?.source) : super.clean.call(this, value, options);
        }
        _cast(value) {
            if (value === null || value === undefined)
                return this.initial ?? "";
            return typeof value === "string" ? value : String(value);
        }
    }
    class SafeHTMLField extends fields.HTMLField {
        clean(value, options) {
            return value === null || value === undefined ? this.getInitialValue(options?.source) : super.clean.call(this, value, options);
        }
        _cast(value) {
            if (value === null || value === undefined)
                return "";
            return typeof value === "string" ? value : String(value);
        }
    }
    class SafeBooleanField extends fields.BooleanField {
        clean(value, options) {
            return value === null || value === undefined ? this.getInitialValue(options?.source) : super.clean.call(this, value, options);
        }
        _cast(value) {
            if (value === "false" || value === "0")
                return false;
            return Boolean(value);
        }
    }
    /** Aceita qualquer valor (listas, objetos, textos); o código que lê normaliza. */
    class LooseField extends fields.DataField {
        _cast(value) {
            return value;
        }
        _validateType() {
            return true;
        }
        getInitialValue() {
            const initial = this.initial;
            return initial && typeof initial === "object" ? structuredClone(initial) : initial;
        }
    }
    /** Objeto-mapa: valores que não são objetos viram {}. */
    class SafeObjectField extends fields.ObjectField {
        clean(value, options) {
            return value === null || value === undefined ? this.getInitialValue(options?.source) : super.clean.call(this, value, options);
        }
        _cast(value) {
            return value && typeof value === "object" && !Array.isArray(value) ? value : {};
        }
    }
    const make = (FieldClass, options) => new FieldClass(options);
    cachedFactory = {
        number: (initial) => make(SafeNumberField, { required: true, nullable: false, initial }),
        string: (initial) => make(SafeStringField, { required: true, nullable: false, blank: true, initial }),
        html: () => make(SafeHTMLField, { required: true, nullable: false, blank: true, initial: "" }),
        boolean: (initial) => make(SafeBooleanField, { required: true, initial }),
        any: (initial) => make(LooseField, { required: true, nullable: true, initial }),
        object: () => make(SafeObjectField, { required: true, nullable: false, initial: {} }),
        schema: (shape) => new fields.SchemaField(shape)
    };
    return cachedFactory;
};
const makeModel = (schemaFn) => {
    const TypeDataModel = globalThis.foundry.abstract.TypeDataModel;
    return class extends TypeDataModel {
        static defineSchema() {
            return schemaFn(buildFieldFactory());
        }
    };
};
/** Registra os modelos de dados de atores e itens. Chamar no hook "init". */
export const registerDataModels = () => {
    const config = globalThis.CONFIG;
    config.Actor.dataModels ??= {};
    config.Item.dataModels ??= {};
    for (const [type, schemaFn] of Object.entries(ACTOR_SCHEMAS)) {
        config.Actor.dataModels[type] = makeModel(schemaFn);
    }
    for (const [type, schemaFn] of Object.entries(ITEM_SCHEMAS)) {
        config.Item.dataModels[type] = makeModel(schemaFn);
    }
};
