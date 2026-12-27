// @types/markdown-it-container is written against a different
// @types/markdown-it than the one VuePress's Markdown type comes from, and
// the two don't line up. The plugin needs no more than this.
declare module "markdown-it-container" {
  import type { PluginWithParams } from "markdown-it";

  const container: PluginWithParams;
  export default container;
}

// markdown-it ships no types, and @types/markdown-it at the top level is the
// version that doesn't line up with VuePress's. The road map reader renders
// descriptions with it and needs no more than this.
declare module "markdown-it" {
  export type PluginWithParams = (md: any, ...params: any[]) => void;

  export default class MarkdownIt {
    constructor(options?: { html?: boolean; linkify?: boolean });
    render(source: string): string;
  }
}
