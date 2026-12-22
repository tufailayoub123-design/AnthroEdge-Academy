import fs from 'node:fs'
import {cols} from '../lib/imports.mjs'
import {base} from '../lib/defaults.mjs'
import Papa from 'papaparse'
const s={...base('mock'),title:'Practice template · field methods',durationSeconds:300,topics:'Fieldwork, Sampling',questions:[
['Which method combines taking part in community life with systematic observation?',['Participant observation','Pedigree analysis','Stratified sampling','Seriation'],0,'Participation and observation are combined in this field method.'],
['A researcher draws a random sample within each age group. Which method is used?',['Snowball sampling','Stratified random sampling','Quota sampling','Cluster sampling'],1,'Age groups define the strata and selection is random inside each.'],
['Which technique recruits further participants through referrals?',['Systematic sampling','Simple random sampling','Snowball sampling','Area sampling'],2,'Existing participants refer the researcher to others.']
].map(([stem,options,answer,explanation],i)=>({id:i+1,unit:'I · Research Methods',topic:i?'Sampling':'Fieldwork',stem,options,answer,explanation,type:'Single best answer',difficulty:'Moderate',marks:2}))}
fs.writeFileSync('public/questions.json',JSON.stringify(s,null,2))
fs.writeFileSync('public/questions.csv',Papa.unparse([cols,...s.questions.map(q=>[q.unit,q.topic,q.type,q.difficulty,q.stem,...q.options,'ABCD'[q.answer],q.explanation,2,'','','',''])]))

