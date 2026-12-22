export const JUNE_WORKSHEET_KEY = 'pyq-worksheet:ugc-net:june-2026:anthropology';
export const JUNE_QUESTION_COUNT = 150;
export const JUNE_SOURCE = 'https://nta.ac.in/Download/ExamPaper/Paper_20261106163116.pdf';
export function normaliseWorksheet(value) {
  const source = value && typeof value === 'object' ? value : {};
  const answers = {}, flagged = {};
  for (let n=1;n<=JUNE_QUESTION_COUNT;n++) {
    const choice=source.answers?.[n];
    if (Number.isInteger(choice) && choice>=1 && choice<=4) answers[n]=choice;
    if (source.flagged?.[n]===true) flagged[n]=true;
  }
  return {schema:1,answers,flagged,cursor:Number.isInteger(source.cursor) && source.cursor>=1 && source.cursor<=JUNE_QUESTION_COUNT?source.cursor:1,submittedAt:Number.isSafeInteger(source.submittedAt) && source.submittedAt>0?source.submittedAt:null};
}
export function worksheetSummary(value) {
  const state=normaliseWorksheet(value),answered=Object.keys(state.answers).length;
  return {answered,remaining:JUNE_QUESTION_COUNT-answered,flagged:Object.keys(state.flagged).length,total:JUNE_QUESTION_COUNT};
}
export function worksheetExport(value) {
  const state=normaliseWorksheet(value);
  return {exam:'UGC NET June 2026',subject:'Anthropology and General Paper',source:JUNE_SOURCE,attribution:'Source: National Testing Agency, Government of India',grading:'Ungraded personal practice. No verified answer key has been loaded.',...state};
}
