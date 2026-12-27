<template>
  <div v-if="error" class="error">Error: {{ error }}</div>
  <div v-else-if="roadmap" class="roadmap">
    <div v-if="roadmap.authors.length" class="authors">
      <div class="authors__title">Authored by</div>
      <div v-for="author in roadmap.authors" :key="author.name" class="author">
        <div class="author__name">{{ author.name }}</div>
        <div class="author__contact">
          <a v-if="isLink(author.contact)" :href="author.contact">{{ author.contact }}</a>
          <template v-else>{{ author.contact }}</template>
        </div>
      </div>
    </div>

    <!-- Descriptions are rendered from the site's own road map file at build time, with HTML switched off -->
    <div v-if="roadmap.description_html" v-html="roadmap.description_html" />

    <template v-if="roadmap.timeline.length">
      <h2 id="important-dates">Important Dates</h2>
      <div class="timeline">
        <div v-for="marker in roadmap.timeline" :key="marker.date + marker.title" class="timeline__item">
          <div class="timeline__label">{{ marker.date }}</div>
          <h3 class="timeline__title">{{ marker.title }}</h3>
          <div v-if="marker.description_html" v-html="marker.description_html" />
        </div>
      </div>
    </template>

    <template v-if="roadmap.objectives.length">
      <h2 id="objectives">Objectives</h2>
      <template v-for="objective in roadmap.objectives" :key="objective.title">
        <h3>{{ objective.title }}</h3>
        <div v-if="objective.description_html" v-html="objective.description_html" />
      </template>
    </template>

    <h2 id="milestones">Milestones</h2>
    <div class="timeline">
      <div v-for="(milestone, m) in roadmap.milestones" :id="`milestone-${m + 1}`" :key="m" class="timeline__item">
        <div class="timeline__label">M{{ m + 1 }}</div>
        <h3 class="timeline__title">{{ milestone.title }}</h3>
        <div v-if="milestone.description_html" v-html="milestone.description_html" />
        <a v-if="milestone.reference" class="more" :href="milestone.reference">Read more &rarr;</a>

        <component
          :is="collapsed ? 'details' : 'div'"
          v-if="milestone.deliverables.length"
          class="deliverables"
        >
          <summary v-if="collapsed" class="deliverables__summary">
            {{ milestone.deliverables.length }}
            {{ milestone.deliverables.length === 1 ? "deliverable" : "deliverables" }}:
            <template v-for="(part, p) in summary(milestone)" :key="part.state">
              <span :class="`count count--${part.state}`">{{ part.count }} {{ part.label }}</span
              >{{ p < summary(milestone).length - 1 ? ", " : "" }}
            </template>
          </summary>

          <div
            v-for="(deliverable, d) in milestone.deliverables"
            :id="`milestone-${m + 1}-deliverable-${d + 1}`"
            :key="d"
            :class="`card card--${deliverable.state}`"
          >
            <h4 class="card__title">
              <span class="card__state">{{ deliverable.state }}</span>
              {{ deliverable.title }}
              <span v-if="deliverable.requirement" :class="`tablet tablet--${deliverable.requirement}`">{{
                deliverable.requirement
              }}</span>
            </h4>
            <div v-if="deliverable.description_html" v-html="deliverable.description_html" />
            <a v-if="deliverable.reference" class="more" :href="deliverable.reference">Read more &rarr;</a>
          </div>
        </component>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import roadmaps from "@temp/docs-kit/roadmaps.js";
import { computed } from "vue";
import type { DeliverableState, RoadmapMilestone } from "../dist/shared/types.js";

// Shows a road map file (https://roadmap.sierrasoftworks.com) in the layout
// of that project's own HTML renderer: the authors, the important dates, the
// objectives, and the milestones on a line with a card for each deliverable.

const props = defineProps<{
  // The name the file has in docsKitPlugin({ roadmaps }). A site with one
  // road map can leave it out.
  name?: string;
  // Fold the deliverables of each milestone behind a line that counts them
  collapsed?: boolean;
}>();

const names = Object.keys(roadmaps);

const error = computed(() => {
  if (!names.length) return "No road map. Add one to docsKitPlugin({ roadmaps }) in config.ts.";
  if (props.name && !roadmaps[props.name]) {
    return `No road map named ${props.name}. config.ts has: ${names.join(", ")}.`;
  }
  if (!props.name && names.length > 1) {
    return `Several road maps. Choose one with name: ${names.join(", ")}.`;
  }
  return "";
});

const roadmap = computed(() => (error.value ? undefined : roadmaps[props.name ?? names[0]]));

const isLink = (contact: string) => /^https?:\/\//.test(contact);

const labels: [DeliverableState, string][] = [
  ["DONE", "done"],
  ["DOING", "in progress"],
  ["TODO", "to do"],
  ["SKIP", "skipped"],
];

function summary(milestone: RoadmapMilestone) {
  return labels
    .map(([state, label]) => ({
      state,
      label,
      count: milestone.deliverables.filter((deliverable) => deliverable.state === state).length,
    }))
    .filter(({ count }) => count > 0);
}
</script>

<style scoped lang="scss">
// The colors of states and requirements are the ones of the road map
// project's own renderers, so a road map looks the same wherever it is shown.
$todo: #aaa;
$doing: #63b2eb;
$done: #3eaf7c;
$skip: #f65bd2;
$must: #e06446;
$should: #e0af2f;
$may: #3abde0;

.error {
  color: var(--vp-c-danger-1);
}

.authors {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1rem;
  margin: 1rem 0 2rem;
  padding: 1rem;
  border-radius: 6px;
  background: var(--vp-c-bg-soft);
}

.authors__title {
  font-size: 0.8rem;
  color: var(--vp-c-text-2);
}

.author {
  padding-left: 1rem;
  border-left: 1px solid var(--vp-c-divider);
}

.author__name {
  font-size: 0.9rem;
  font-weight: 600;
}

.author__contact {
  font-size: 0.8rem;
  color: var(--vp-c-text-2);
}

.timeline {
  position: relative;
  margin: 2rem 0 2rem 7rem;
  padding: 1rem 1.5rem 0.25rem 2rem;
  border-left: 4px solid var(--vp-c-divider);
  border-radius: 0 4px 4px 0;
  background: var(--vp-c-bg-soft);
}

.timeline__item {
  position: relative;
  padding-bottom: 1rem;
  margin-bottom: 1rem;

  // The point on the line
  &::before {
    content: "";
    position: absolute;
    top: 7px;
    left: calc(-2rem - 2px - 5.5px);
    width: 11px;
    height: 11px;
    border-radius: 50%;
    background: var(--vp-c-text-1);
    box-shadow: 0 0 0 4px var(--vp-c-divider);
  }
}

.timeline__label {
  position: absolute;
  top: 2px;
  right: calc(100% + 3rem);
  white-space: nowrap;
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--vp-c-text-2);
}

.timeline__title {
  margin: 0 0 0.5rem;
  padding: 0;
  border: 0;
}

.more {
  display: inline-block;
  margin-top: 0.25rem;
  font-weight: 500;
}

.deliverables__summary {
  cursor: pointer;
  padding: 0.5rem 0;
  font-size: 0.9rem;
  color: var(--vp-c-text-2);
}

.count--DONE {
  color: $done;
}

.count--DOING {
  color: $doing;
}

.count--SKIP {
  color: $skip;
}

.card {
  position: relative;
  margin: 1.25rem 0;
  padding: 0.75rem 1rem 0.75rem 1.5rem;
  border-radius: 4px;
  background: var(--vp-c-bg);
  box-shadow: var(--vp-shadow-2, 0 1px 6px rgba(0, 0, 0, 0.15));

  // The state, as a bar on the left edge
  &::before {
    content: "";
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    width: 8px;
    border-radius: 4px 0 0 4px;
    background: $todo;
  }

  &--DOING::before {
    background: $doing;
  }

  &--DONE::before {
    background: $done;
  }

  &--SKIP::before {
    background: $skip;
  }

  :deep(p) {
    margin: 0.5rem 0 0;
  }
}

.card__title {
  margin: 0;
  font-size: 1rem;
  line-height: 1.5;
}

.card__state {
  float: right;
  margin-left: 1rem;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--vp-c-text-2);
}

.tablet {
  display: inline-block;
  margin: 0 2px;
  padding: 0 6px;
  border-radius: 4px;
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.6;
  vertical-align: middle;
  // Dark text reads on all three colors, white does not on the yellow
  color: #1b1b1f;

  &--MUST {
    background: $must;
  }

  &--SHOULD {
    background: $should;
  }

  &--MAY {
    background: $may;
  }
}

// On a phone there is no room beside the line, so the label goes above the title
@media (max-width: 640px) {
  .timeline {
    margin-left: 0.5rem;
    padding-right: 1rem;
  }

  .timeline__label {
    position: static;
    margin-bottom: 0.25rem;
  }
}
</style>
