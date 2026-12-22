import { base, papers } from "./defaults.mjs";
const note = (title, topics, body) => ({
  ...base("note"),
  title,
  topics,
  body,
  author: "AnthroEdge Academy",
  category: "Short revision notes",
  papers: [papers[0], papers[3]],
  sample: true,
});
const passage = {
  title: "A field inventory",
  text: "Two trenches were sampled with the same recovery method. The counts below are illustrative. Use the excavated volume to compare densities.",
  table: [
    ["Trench", "Volume (m³)", "Flakes", "Potsherds"],
    ["North", 2, 36, 12],
    ["South", 3, 45, 24],
  ],
};
function q(id, topic, stem, options, answer, explanation, page, extra = {}) {
  return {
    id,
    topic,
    unit:
      page === 3
        ? "VII · Social Institutions"
        : page === 4
          ? "III · Human Genetics"
          : "VI · Indian Archaeology",
    stem,
    options,
    answer,
    explanation,
    note: page > 2 ? "kinship" : "stone-tools",
    page: page > 2 ? page - 2 : page,
    type: "Single best answer",
    difficulty: "Moderate",
    ...extra,
  };
}
export const seed = {
  "stone-tools": note(
    "Reading stone tools and pottery",
    "Stone tools, Pottery, Indian Archaeology, Lithic technology, Excavation, Reading tables",
    `## How to read a handaxe
A handaxe is a shaped stone tool. Many Acheulean examples were worked on both faces. Look for the negative impressions where flakes were struck away. A series of overlapping scars can reveal the order of removals.
### Flake scars and cutting edges
Follow a ridge between two scars. Where one removal truncates another, the truncated scar is earlier. Removing flakes alternately from either face can create a long, thin cutting edge. The wider butt sometimes retains the original weathered surface, called cortex.
### A fieldwork caution
Shape alone cannot identify an exact activity. Compare use-wear, residues and the tool’s archaeological context before proposing a function.
---
## Pottery in context
A rim sherd preserves the mouth of a vessel. The lip, curvature and angle of the rim help reconstruct its profile. Fabric is the clay matrix together with inclusions. Deliberately added material is called temper. Some inclusions occur naturally.
### Reading an excavation table
Compare finds per unit of excavated volume. If 36 flakes came from 2 cubic metres and 45 from 3 cubic metres, the densities are 18 and 15 respectively. A larger raw count can hide a lower density.
|Trench|Volume|Flakes|Density|
|North|2 m³|36|18 per m³|
|South|3 m³|45|15 per m³|
Sampling strategy, mixing and preservation affect the inference. Record layer, location and recovery method with every count.`,
  ),
  kinship: note(
    "Kinship, descent and genetic drift",
    "Kinship, Descent, Social Institutions, Genetic drift, Human Genetics",
    `## Reading a kinship diagram
Start at Ego, the person whose relationships you are tracing. A horizontal line between partners represents a union in many conventions. A vertical line leads to descendants. Check the legend before interpreting any diagram.
### Descent and residence
Descent describes how people recognise group membership through generations. Residence describes where people live. A matrilineal group traces membership through women. This alone does not tell us where a couple settles.
### Example
A person belongs to their mother’s lineage but lives near their spouse’s parents. Record membership and residence separately. Ask about inheritance before assuming that it follows either rule.
---
## Genetic drift
Genetic drift is random change in allele frequencies across generations. Chance sampling has a larger effect in smaller populations. A bottleneck reduces an existing population, while a founder event starts a new one with a subset of individuals.
### Distinguish the mechanism
After a flood, a neutral allele may become more frequent purely by chance. Natural selection requires a systematic association between a heritable difference and reproductive success. Gene flow involves movement of alleles across populations.
Do not read a social kinship chart as a genetic pedigree without separate evidence.`,
  ),
  sample: {
    ...base("mock"),
    title: "Anthropology essentials",
    description: "Explore stone tools, field data, kinship and genetics.",
    topics: "Stone tools, Pottery, Kinship, Genetic drift, Reading tables",
    sample: true,
    durationSeconds: 480,
    exportPDF: true,
    questions: [
      q(
        1,
        "Stone tools",
        "What most directly indicates bifacial working on a stone handaxe?",
        [
          "Flake removals on both faces",
          "Cortex retained at the butt",
          "A pointed outline in plan",
          "Polish restricted to one edge",
        ],
        0,
        "Bifacial working leaves scars on both faces. The outline, surviving cortex and use polish describe other features.",
        1,
      ),
      q(
        2,
        "Pottery",
        "Which fragment best helps an archaeologist estimate the original diameter of a pot’s mouth?",
        [
          "A flat basal sherd",
          "A curved rim sherd",
          "A detached handle",
          "A decorated body sherd",
        ],
        1,
        "A surviving arc of the rim can be fitted to a circle. This estimates the opening diameter if the mouth was circular.",
        2,
      ),
      q(
        3,
        "Kinship",
        "A community assigns lineage membership through mothers. What can be inferred from this alone?",
        [
          "Couples live near the wife’s family",
          "Women hold political authority",
          "Descent is matrilineal",
          "Property passes only to daughters",
        ],
        2,
        "Descent concerns group membership. Residence, authority and inheritance need independent evidence.",
        3,
      ),
      q(
        4,
        "Genetic drift",
        "A flood sharply reduces an isolated population. Survivors carry a neutral variant at a higher frequency by chance. Which process fits best?",
        [
          "Directional selection",
          "Gene flow",
          "Assortative mating",
          "Genetic drift after a bottleneck",
        ],
        3,
        "Random survival changes the sample of alleles. A population contraction makes the effect of drift especially pronounced.",
        4,
      ),
      q(
        5,
        "Reading tables",
        "How many more flakes per cubic metre were recovered in the North trench than in the South trench?",
        ["3", "9", "6", "1"],
        0,
        "North has 36 ÷ 2 = 18 and South has 45 ÷ 3 = 15. The difference is 3 flakes per cubic metre.",
        2,
        { type: "Calculation", passage },
      ),
      q(
        6,
        "Pottery",
        "Which conclusion is supported by the recovery figures alone?",
        [
          "The North trench is older",
          "The South trench has more sherds per cubic metre",
          "The South trench was a pottery workshop",
          "Both trenches have identical flake densities",
        ],
        1,
        "South yields 8 sherds per cubic metre and North 6. Dating and site function require other evidence.",
        2,
        { type: "Passage", passage },
      ),
    ],
  },
  descent: {
    ...base("writing"),
    sample: true,
    title: "Descent and residence",
    description: "Daily answer writing · Social anthropology",
    topics: "Kinship, Descent",
    body: "Distinguish matrilineal descent from matrilocal residence. Use an example to show why one cannot be inferred from the other.",
    rubric:
      "Definitions · 4 marks\nAn example separating residence from descent · 4 marks\nStructure and clarity · 2 marks",
    model:
      "Matrilineal descent assigns membership through the maternal line. Matrilocal residence describes a couple living with or near the wife’s relatives. In a hypothetical matrilineal community, a woman might retain her maternal lineage membership and move to her husband’s village. Her children would still belong to her lineage. Ask separately about membership and the location of the household.",
    release: "Graded",
    note: "kinship",
  },
};
