// Independent of the timed bank. Rotate by calendar date in India.
const prompts = [
  [
    "Which process changes allele frequencies by chance alone?",
    ["Natural selection", "Genetic drift", "Assortative mating", "Gene flow"],
    1,
    "Chance sampling can change the proportion of an allele. The effect is strongest in small populations.",
    "kinship/2",
  ],
  [
    "What can the surviving arc of a circular vessel rim help reconstruct?",
    ["Firing temperature", "Clay origin", "Opening diameter", "Date of burial"],
    2,
    "An arc can be matched to a circle to estimate the diameter.",
    "stone-tools/2",
  ],
  [
    "Which question is about postmarital residence?",
    [
      "Who inherits a house?",
      "Where does a couple settle?",
      "Which relatives share a lineage?",
      "Who leads the lineage?",
    ],
    1,
    "Residence concerns where people live after marriage. Trace descent and inheritance separately.",
    "kinship/1",
  ],
  [
    "One flake removal cuts across a second scar. Which came first?",
    [
      "The scar that was cut",
      "The cutting removal",
      "Both together",
      "The longest scar",
    ],
    0,
    "A surface must already exist before it can be cut by a later flake removal.",
    "stone-tools/1",
  ],
  [
    "Two trenches contain 30 and 48 flakes in 2 and 4 cubic metres. Which density comparison is correct?",
    ["12 and 15", "30 and 48", "15 and 12", "60 and 192"],
    2,
    "Divide each raw count by its corresponding excavated volume.",
    "stone-tools/2",
  ],
  [
    "Founders settle on an island with a small subset of the original gene pool. What is this an example of?",
    ["Inbreeding alone", "Mutation", "Directional selection", "Founder effect"],
    3,
    "A new group can carry different allele frequencies by chance at the moment of founding.",
    "kinship/2",
  ],
  [
    "Which evidence would help test a hypothesis about a handaxe’s use?",
    [
      "Its silhouette alone",
      "Microscopic edge wear",
      "The display label",
      "Its mass alone",
    ],
    1,
    "Use-wear and residue evidence can help test a proposed function.",
    "stone-tools/1",
  ],
];
export function daily(now) {
  const day = Math.floor((now + 19800000) / 86400000);
  const [stem, options, answer, explanation, note] =
    prompts[day % prompts.length];
  return { day, stem, options, answer, explanation, note };
}
