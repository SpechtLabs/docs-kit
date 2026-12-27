import { readFile } from "node:fs/promises";
import { isAbsolute, resolve } from "node:path";
import { load } from "js-yaml";
import MarkdownIt from "markdown-it";
const states = ["TODO", "DOING", "DONE", "SKIP"];
const requirements = ["MUST", "SHOULD", "MAY"];
// Descriptions are Markdown. HTML in them is shown as text, and links are
// plain anchors, so the result is safe to put into a page as it is.
const markdown = new MarkdownIt({ html: false, linkify: true });
const html = (text) => typeof text === "string" && text.trim() ? markdown.render(text) : "";
const list = (value) => Array.isArray(value) ? value.filter((item) => item && typeof item === "object") : [];
const text = (value) => (typeof value === "string" ? value : "");
// YAML reads an unquoted 2026-01-31 as a date
const day = (value) => value instanceof Date ? value.toISOString().slice(0, 10) : text(value);
const reference = (value) => text(value) || undefined;
function oneOf(allowed, value, what, where) {
    if (value === undefined || value === null)
        return undefined;
    if (allowed.includes(value))
        return value;
    throw new Error(`${where}: ${what} is ${JSON.stringify(value)}, and has to be one of ${allowed.join(", ")}`);
}
// Turns the parsed YAML of one file into the data of the component. `file`
// is only used to say where a mistake is.
export function parseRoadmap(source, file) {
    const roadmap = (source ?? {});
    if (!text(roadmap.title))
        throw new Error(`${file}: a road map needs a title`);
    if (!Array.isArray(roadmap.milestones))
        throw new Error(`${file}: a road map needs milestones`);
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
export async function loadRoadmaps(options, sourceDir) {
    const roadmaps = {};
    for (const [name, file] of Object.entries(options)) {
        const path = isAbsolute(file) ? file : resolve(sourceDir, file);
        roadmaps[name] = parseRoadmap(load(await readFile(path, "utf8")), file);
    }
    return roadmaps;
}
