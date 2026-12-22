"use client";
import {useEffect,useRef,useState} from 'react';
import {api,useApp,useLoad,Load,saveAs} from './shared';
import {JUNE_WORKSHEET_KEY as KEY,JUNE_QUESTION_COUNT as COUNT,JUNE_SOURCE,normaliseWorksheet,worksheetSummary,worksheetExport} from '../lib/pyq-worksheet.mjs';
import './pyq-worksheet.css';
export default function PyqWorksheet(){
  const [initial,,error]=useLoad('init',{});
  return initial?<Worksheet initial={initial}/>:<Load error={error}/>;
}
function Worksheet({initial}){
  const {go,guard}=useApp();
  const [state,Set]=useState(()=>normaliseWorksheet(initial.saved?.[KEY]));
  const [status,Status]=useState('Saved'),[problem,Problem]=useState('');
  const current=useRef(state),saved=useRef(JSON.stringify(state)),worker=useRef(null),mounted=useRef(true);
  const summary=worksheetSummary(state),number=state.cursor,complete=!!state.submittedAt;
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
  function change(patch){const next=normaliseWorksheet({...current.current,...patch});current.current=next;Set(next);Status('Unsaved changes');Problem('');}
  async function persist(){
    if(worker.current)return worker.current;
    const task=(async()=>{
      try{
        while(JSON.stringify(current.current)!==saved.current){
          const snapshot=JSON.stringify(current.current);
          if(mounted.current){Status('Saving...');Problem('');}
          await api('remember',{id:KEY,value:JSON.parse(snapshot)});
          saved.current=snapshot;
        }
        if(mounted.current)Status('Saved');
        return true;
      }catch(error){if(mounted.current){Status('Not saved');Problem(error.message+' Your answers are still in this page. Retry saving or export before leaving.');}return false;}
    })();
    worker.current=task;try{return await task;}finally{worker.current=null;}
  }
  useEffect(()=>{if(JSON.stringify(state)===saved.current || problem)return;const timer=setTimeout(persist,750);return()=>clearTimeout(timer);},[state,problem]);
  useEffect(()=>{const before=e=>{if(JSON.stringify(current.current)!==saved.current){e.preventDefault();e.returnValue='';}};addEventListener('beforeunload',before);return()=>removeEventListener('beforeunload',before);},[]);
  function choose(choice){if(complete)return;change({answers:{...current.current.answers,[number]:choice}});}
  function clear(){const answers={...current.current.answers};delete answers[number];change({answers});}
  async function finish(){if(!window.confirm('Finish this personal practice sheet? It will be saved without a score because no verified answer key is loaded.'))return;change({submittedAt:Date.now()});await persist();}
  return <section className="stack pyq-worksheet" aria-labelledby="worksheet-title">
    <div className="between"><div><p className="over">UGC NET PYQs / June 2026</p><h1 id="worksheet-title">Official paper + interactive answer sheet</h1></div><button onClick={()=>guard(async()=>{if(await persist())go('/pyqs?exam=ugc-net&session=june-2026');})}>Back to June papers</button></div>
    <div className="card stack"><p><strong>Ungraded practice.</strong> Read the official NTA Anthropology and General Paper dated 30 June 2026, Shift 1, and record the numbered option for each question. This is not a scored mock test: no verified answer key has been loaded.</p><p className="meta">Source: National Testing Agency, Government of India. Question numbering follows the official PDF: 1-50 General Paper and 51-150 Anthropology. Your choices are separate personal study data, not an official response sheet.</p><div className="row"><a className="btn primary" href={JUNE_SOURCE} target="_blank" rel="noopener noreferrer">Open official paper in a new tab</a><button onClick={()=>saveAs('ugc-net-june-2026-my-answers.json',worksheetExport(current.current))}>Export my answers</button><button onClick={persist}>Save answers</button><span role="status" aria-live="polite">{status}</span></div>{!initial.me && <p className="meta">Guest answers belong to this browser session. Sign in before beginning for account-based access across devices. Edit in one tab at a time.</p>}{initial.me && <p className="meta">Answers are saved to your account. Edit in one tab or device at a time.</p>}{problem && <p role="alert">{problem}</p>}</div>
    <div className="worksheet-layout"><div className="stack"><details className="card" open><summary>Read the official question paper</summary><p className="meta">The embedded PDF is supplied by NTA. On devices that do not display it, use the new-tab link above. Scroll the PDF to the question number selected in your answer sheet; selecting a question does not scroll this external document.</p><iframe className="worksheet-pdf" src={JUNE_SOURCE+'#view=FitH'} title="Official UGC NET June 2026 Anthropology and General Paper" referrerPolicy="no-referrer"/></details><div className="card stack"><h2>Question {number}</h2><p className="meta">{number<=50?'General Paper':'Anthropology'} | Select the option numbered in the official paper.</p><div className="worksheet-options" role="group" aria-label={'Answer for question '+number}>{[1,2,3,4].map(choice=><button key={choice} disabled={complete} className={state.answers[number]===choice?'primary':''} aria-pressed={state.answers[number]===choice} onClick={()=>choose(choice)}>Option {choice}</button>)}</div><div className="row"><button disabled={complete || !state.answers[number]} onClick={clear}>Clear answer</button><button disabled={complete} aria-pressed={!!state.flagged[number]} onClick={()=>change({flagged:{...state.flagged,[number]:!state.flagged[number]}})}>{state.flagged[number]?'Unmark review':'Mark for review'}</button><button disabled={number===1} onClick={()=>change({cursor:number-1})}>Previous question</button><button disabled={number===COUNT} onClick={()=>change({cursor:number+1})}>Next question</button></div></div></div>
      <aside className="card stack worksheet-progress"><h2>Answer sheet</h2><p aria-live="polite">{summary.answered} answered | {summary.remaining} unanswered | {summary.flagged} for review</p><progress aria-label="Questions answered" max={COUNT} value={summary.answered}/><div className="row"><button onClick={()=>change({cursor:1})}>General Paper</button><button onClick={()=>change({cursor:51})}>Anthropology</button></div><div className="worksheet-palette" aria-label="Question navigation">{Array.from({length:COUNT},(_,i)=>i+1).map(n=><button key={n} className={(state.answers[n]?'answered ':'')+(state.flagged[n]?'flagged ':'')} aria-current={n===number?'step':undefined} aria-label={'Question '+n+(state.answers[n]?', answered':'')+(state.flagged[n]?', marked for review':'')} onClick={()=>change({cursor:n})}>{n}{state.flagged[n]?'*':''}</button>)}</div>{complete?<div className="stack"><h3>Practice sheet saved for review</h3><p>{summary.answered} responses recorded. No score or correctness judgement has been calculated.</p><button onClick={()=>change({submittedAt:null})}>Continue editing answers</button></div>:<button className="primary" onClick={finish}>Finish practice sheet</button>}<button onClick={()=>{if(window.confirm('Clear all choices and review marks for this worksheet? Export your answers first to retain a copy.')){change({answers:{},flagged:{},cursor:1,submittedAt:null});persist();}}}>Reset worksheet</button></aside>
    </div>
  </section>;
}
