import type { Plugin } from "vuepress/core";
import { type GitHubOptions } from "./github.js";
import { type RoadmapOptions } from "./roadmap.js";
export type * from "../shared/types.js";
export type { GitHubOptions } from "./github.js";
export type { RoadmapOptions } from "./roadmap.js";
export interface DocsKitOptions {
    github?: GitHubOptions;
    roadmaps?: RoadmapOptions;
}
export declare const docsKitPlugin: (options?: DocsKitOptions) => Plugin;
