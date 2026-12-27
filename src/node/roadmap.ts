import { readFile } from "node:fs/promises";
import { isAbsolute, resolve } from "node:path";
import { load } from "js-yaml";
import MarkdownIt from "markdown-it";
import type {
  DeliverableRequirement,
  DeliverableState,
  RoadmapData,
  RoadmapsData,
} from "../shared/types.js";

// Reads road map files in the format of https://roadmap.sierrasoftworks.com
// and turns them into what the Roadmap component shows.

// A name for each road map and the path of its file. A relative path starts
// at the site's source directory, like every other page of the site.
export type RoadmapOptions = Record<string, string>;

const states: readonly DeliverableState[] = ["TODO", "DOING", "DONE", "SKIP"];
const requirements: readonly DeliverableRequirement[] = ["MUST", "SHOULD", "MAY"];

// Descriptions are Markdown. HTML in them is shown as text, and links are
// plain anchors, so the result is safe to put into a page as it is.
const markdown = new MarkdownIt({ html: false, linkify: true });

const html = (text: unknown): string =>
  typeof text === "string" && text.trim() ? markdown.render(text) : "";

const list = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value) ? value.filter((item) => item && typeof item === "object") : [];

const text = (value: unknown): string => (typeof value === "string" ? value : "");

// YAML reads an unquoted 2026-01-31 as a date
const day = (value: unknown): string =>
  value instanceof Date ? value.toISOString().slice(0, 10) : text(value);

const reference = (value: unknown): string | undefined => text(value) || undefined;

function oneOf<T extends string>(allowed: readonly T[], value: unknown, what: string, where: string): T | undefined {
  if (value === undefined || value === null) return undefined;
  if (allowed.includes(value as T)) return value as T;
  throw new Error(`${where}: ${what} is ${JSON.stringify(value)}, and has to be one of ${allowed.join(", ")}`);
}

// Turns the parsed YAML of one file into the data of the component. `file`
// is only used to say where a mistake is.
export function parseRoadmap(source: unknown, file: string): RoadmapData {
  const roadmap = (source ?? {}) as Record<string, unknown>;

  if (!text(roadmap.title)) throw new Error(`${file}: a road map needs a title`);
  if (!Array.isArray(roadmap.milestones)) throw new Error(`${file}: a road map needs milestones`);

  return {
    title: text(roadmap.title),
    description_html: html(roadmap.description),
    authors: list(roadmap.authors).map((author) => ({
      name: text(author.name),
      contact: text(author.contact),
    })),
    timeline: list(roadmap.timeline).map((marker) => ({
      date: day(marker.date),
      title: text(marker.title),
      description_html: html(marker.description),
    })),
    objectives: list(roadmap.objectives).map((objective) => ({
      title: text(objective.title),
      description_html: html(objective.description),
    })),
    milestones: list(roadmap.milestones).map((milestone, m) => ({
      title: text(milestone.title),
      description_html: html(milestone.description),
      reference: reference(milestone.reference),
      deliverables: list(milestone.deliverables).map((deliverable, d) => {
        const where = `${file}: milestone ${m + 1}, deliverable ${d + 1}`;

        return {
          title: text(deliverable.title),
          description_html: html(deliverable.description),
          reference: reference(deliverable.reference),
          state: oneOf(states, deliverable.state, "state", where) ?? "TODO",
          requirement: oneOf(requirements, deliverable.requirement, "requirement", where),
        };
      }),
    })),
  };
}

export async function loadRoadmaps(options: RoadmapOptions, sourceDir: string): Promise<RoadmapsData> {
  const roadmaps: RoadmapsData = {};

  for (const [name, file] of Object.entries(options)) {
    const path = isAbsolute(file) ? file : resolve(sourceDir, file);
    roadmaps[name] = parseRoadmap(load(await readFile(path, "utf8")), file);
  }

  return roadmaps;
}
