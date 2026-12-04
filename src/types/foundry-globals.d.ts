declare const CONFIG: any;
declare const Hooks: any;
declare const foundry: any;
declare const game: any;
declare const canvas: any;
declare const ui: any;
/** Wrapper de DOM próprio (src/ui/dom.ts): as fichas não dependem do jQuery do Foundry. */
type JQuery = import("../ui/dom.js").DomQuery;
