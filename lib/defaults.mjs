export const papers = [
  "NET · Paper II",
  "NET · Paper I",
  "NET · Combined",
  "UPSC · Paper I",
  "UPSC · Paper II",
];
export const units = [
  "Research Methods",
  "Primatology",
  "Human Genetics",
  "Human Growth and Development",
  "European Archaeology",
  "Indian Archaeology",
  "Social Institutions",
  "Social Theories",
  "Indian Anthropology",
  "Concepts and Theories",
];
export const roman = "I II III IV V VI VII VIII IX X".split(" ");
export const syllabus = [
  units.map(
    (x, i) =>
      roman[i] +
      "  " +
      x +
      " | " +
      [
        "Fieldwork,Ethnography,Sampling",
        "Primate classification,Human evolution",
        "Genetic drift,Inheritance",
        "Growth curves,Development",
        "Lithic technology,Prehistory",
        "Stone tools,Pottery,Excavation",
        "Kinship,Marriage,Descent",
        "Functionalism,Structuralism",
        "Village studies,Tribal studies",
        "Applied anthropology,Culture",
      ][i],
  ),
  [
    "Teaching aptitude",
    "Research aptitude | Research design,Sampling",
    "Comprehension",
    "Communication",
    "Mathematical reasoning",
    "Logical reasoning",
    "Data interpretation | Reading tables",
    "ICT",
    "People and environment",
    "Higher education",
  ],
  [
    "Paper I + Paper II | Research aptitude,Data interpretation,Indian Archaeology",
  ],
  [
    "Social anthropology | Kinship,Descent,Marriage",
    "Archaeological anthropology | Stone tools,Pottery",
    "Biological anthropology | Human evolution,Genetic drift",
    "Anthropological theories | Scholars,Functionalism",
    "Research methods | Fieldwork,Ethnography",
  ],
  [
    "Indian prehistory | Stone tools,Pottery",
    "Indian society | Village studies,Caste",
    "Tribal India | Tribal studies,Development,Case studies",
  ],
];
export const defaults = {
  brand: "AnthroEdge",
  subbrand: "Academy",
  title: "Anthropology,\nfrom fieldwork\nto exam day.",
  subtitle:
    "Prepare for UGC NET/JRF and UPSC Anthropology Optional with topic-wise notes, timed mocks and guided answer writing.",
  menu: "UGC NET|net\nUPSC|upsc\nMock Tests|mocks\nNotes|notes\nPYQs|pyqs",
  announcement: "",
  footer:
    "Independent learning platform. No affiliation with UGC, NTA or UPSC.",
  sections: "Pathways,Recent,Daily,Syllabus,FAQs",
  faq: "Can I try a test for free?|Yes. Open the free mock to practise with instant explanations or choose a timed examination.\nIs the two-hour Paper II timer official?|It is an academy practice duration. Consult the examination authority for current rules.\nHow do I get feedback on my writing?|Open UPSC, select a writing task and submit your answer. A reviewer will return comments to your dashboard.",
  papers,
  syllabus,
  sources: [
    "https://www.ugcnetonline.in/NTA_All_R_Syllabus/07/Anthropology_English.pdf",
    "https://upsc.gov.in/uploads/2026/05/Civil-Services-Preliminary-Examination-2026-Notice-E.pdf",
  ],
  checked: "18 December 2026",
};
export const ABC = "ABCD";
export const qTypes = [
  "Single best answer",
  "Statement combination",
  "Assertion–reason",
  "Matching lists",
  "Chronology",
  "Geographical ordering",
  "Calculation",
  "Passage",
  "Diagram",
];
export const blankQ = () => ({
  id: crypto.randomUUID(),
  stem: "",
  options: ["", "", "", ""],
  answer: 0,
  explanation: "",
  topic: "",
  unit: "",
  difficulty: "Moderate",
  type: qTypes[0],
});
export const base = (kind) => ({
  kind,
  title: "",
  description: "",
  papers: [kind === "writing" ? papers[3] : papers[0]],
  topics: "",
  language: "English",
  access: "Free",
  category:
    kind === "note"
      ? "Full notes"
      : kind === "writing"
        ? "Daily writing"
        : "Mini quiz",
  durationSeconds: kind === "writing" ? 600 : 7200,
  marksPerCorrect: 2,
  negativeMarks: 0,
  release: "Submission",
  questions: [],
  body: "",
  rubric: "",
  marks: 10,
  words: 150,
  download: false,
  exportPDF: false,
});
export function validateRows(qs, quiz) {
  let stems = new Set(),
    ids = new Set();
  return qs.map((q, i) => {
    const err = [],
      req = (ok, s) => {
        if (!ok) err.push(s);
      };
    if (!q || typeof q !== "object") return ["Question object required"];
    req(typeof q.stem === "string" && q.stem.trim(), "Missing question");
    req(
      Array.isArray(q.options) &&
        q.options.length === 4 &&
        q.options.every((o) => typeof o === "string" && o.trim()),
      "Enter all four options",
    );
    if (Array.isArray(q.options))
      req(
        new Set(q.options.map((s) => String(s).trim().toLowerCase())).size ===
          4,
        "Repeated options",
      );
    req(
      Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 3,
      "Answer must be A–D",
    );
    req(
      typeof q.explanation === "string" && q.explanation.trim(),
      "Add explanation",
    );
    req(q.unit && q.topic, "Missing unit or topic");
    const key =
      String(q.stem).trim().toLowerCase() + JSON.stringify(q.passage || "");
    req(!stems.has(key) && !ids.has(String(q.id)), "Duplicate question or ID");
    stems.add(key);
    ids.add(String(q.id));
    if (q.marks != null)
      req(
        Number.isFinite(q.marks) && q.marks > 0 && q.marks <= 1000,
        "Invalid marks",
      );
    if (q.image)
      req(
        /^[0-9a-f-]{36}$/.test(q.image) && q.alt,
        "Use an uploaded image and description",
      );
    if (q.passage)
      req(
        typeof q.passage.text === "string" &&
          (!q.passage.table ||
            (Array.isArray(q.passage.table) &&
              q.passage.table.every(
                (r) =>
                  Array.isArray(r) &&
                  r.every((c) => ["number", "string"].includes(typeof c)),
              ))),
        "Invalid passage table",
      );
    return err;
  });
}
export const total = (q) =>
  q.questions.reduce((s, x) => s + (x.marks ?? q.marksPerCorrect), 0);
export const dateIST = (t) =>
  new Date(t).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  });
