import { ACTOR_SCHEMAS, ITEM_SCHEMAS, type FieldFactory } from "./schema.js";

/**
 * Modelos de dados (TypeDataModel) do Foundry v13/v14, gerados a partir de ./schema.ts.
 * Cada campo converte valores estranhos para o padrão, sem nunca invalidar o documento.
 */

let cachedFactory: FieldFactory | null = null;

const buildFieldFactory = (): FieldFactory => {
  if (cachedFactory) return cachedFactory;
  const fields = (globalThis as any).foundry.data.fields;

  class SafeNumberField extends fields.NumberField {
    clean(value: unknown, options?: any) {
      return value === null || value === undefined ? (this as any).getInitialValue(options?.source) : (super.clean as any).call(this, value, options);
    }
    _cast(value: unknown) {
      const parsed = Number(value);
      return Number.isFinite(parsed) ? parsed : this.initial;
    }
  }

  class SafeStringField extends fields.StringField {
    clean(value: unknown, options?: any) {
      return value === null || value === undefined ? (this as any).getInitialValue(options?.source) : (super.clean as any).call(this, value, options);
    }
    _cast(value: unknown) {
      if (value === null || value === undefined) return this.initial ?? "";
      return typeof value === "string" ? value : String(value);
    }
  }

  class SafeHTMLField extends fields.HTMLField {
    clean(value: unknown, options?: any) {
      return value === null || value === undefined ? (this as any).getInitialValue(options?.source) : (super.clean as any).call(this, value, options);
    }
    _cast(value: unknown) {
      if (value === null || value === undefined) return "";
      return typeof value === "string" ? value : String(value);
    }
  }

  class SafeBooleanField extends fields.BooleanField {
    clean(value: unknown, options?: any) {
      return value === null || value === undefined ? (this as any).getInitialValue(options?.source) : (super.clean as any).call(this, value, options);
    }
    _cast(value: unknown) {
      if (value === "false" || value === "0") return false;
      return Boolean(value);
    }
  }

  /** Aceita qualquer valor (listas, objetos, textos); o código que lê normaliza. */
  class LooseField extends fields.DataField {
    _cast(value: unknown) {
      return value;
    }
    _validateType() {
      return true;
    }
    getInitialValue() {
      const initial = (this as any).initial;
      return initial && typeof initial === "object" ? structuredClone(initial) : initial;
    }
  }

  /** Objeto-mapa: valores que não são objetos viram {}. */
  class SafeObjectField extends fields.ObjectField {
    clean(value: unknown, options?: any) {
      return value === null || value === undefined ? (this as any).getInitialValue(options?.source) : (super.clean as any).call(this, value, options);
    }
    _cast(value: unknown) {
      return value && typeof value === "object" && !Array.isArray(value) ? value : {};
    }
  }

  const make = (FieldClass: any, options: Record<string, unknown>) => new FieldClass(options);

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

const makeModel = (schemaFn: (f: FieldFactory) => Record<string, any>) => {
  const TypeDataModel = (globalThis as any).foundry.abstract.TypeDataModel;
  return class extends TypeDataModel {
    static defineSchema() {
      return schemaFn(buildFieldFactory());
    }
  };
};

/** Registra os modelos de dados de atores e itens. Chamar no hook "init". */
export const registerDataModels = () => {
  const config: any = (globalThis as any).CONFIG;
  config.Actor.dataModels ??= {};
  config.Item.dataModels ??= {};
  for (const [type, schemaFn] of Object.entries(ACTOR_SCHEMAS)) {
    config.Actor.dataModels[type] = makeModel(schemaFn);
  }
  for (const [type, schemaFn] of Object.entries(ITEM_SCHEMAS)) {
    config.Item.dataModels[type] = makeModel(schemaFn as (f: FieldFactory) => Record<string, any>);
  }
};
