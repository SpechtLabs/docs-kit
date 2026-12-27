import type { RoadmapData, RoadmapsData } from "../shared/types.js";
export type RoadmapOptions = Record<string, string>;
export declare function parseRoadmap(source: unknown, file: string): RoadmapData;
export declare function loadRoadmaps(options: RoadmapOptions, sourceDir: string): Promise<RoadmapsData>;
