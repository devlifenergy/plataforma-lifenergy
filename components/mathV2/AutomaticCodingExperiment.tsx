'use client';
import { useState } from 'react';

type AppItem={id:string;code:string;date:string};
type Decision={fractalPosition:number;responseOrder:number;principal:string|null;secondary:string|null;evidence:string;rationale:string;confidence:string;outcome:string};
type Result={error?:string;status?:string;model?:string;automaticGate?:{expected:number;received:number;decisions:Decision[]};issues?:{code:string;key:string|null;detail:string}[];result?:{measuredFraction:number;clarityMean:number;transformationMean:number;totalRevealed:number;totalProjected:number};notice?:string;usage?:{inputTokens:number|null;outputTokens:number|null}|null};

export function AutomaticCodingExperiment({applications}:{applications:AppItem[]}){
  const [selected,setSelected]=useState(applications[0]?.id??'');
  const [busy,setBusy]=useState(false);
  const [result,setResult]=useState<Result|null>(null);
  const [error,setError]=useState('');
  const run=async()=>{
    if(busy||!selected)return;
    setBusy(true);setError('');setResult(null);
    try{
      const resp=await fetch('/api/math-v2/automatic-coding',{
        method:'POST',credentials:'same-origin',cache:'no-store',
        headers:{'Content-Type':'application/json'},body:JSON.stringify({responseId:selected}),
      });
      const data=await resp.json() as Result;
      if(!resp.ok)throw new Error(data.error||`Erro HTTP ${resp.status}`);
      setResult(data);
    }catch(e){setError(e instanceof Error?e.message:'Não foi possível classificar.');}
    finally{setBusy(false);}
  };
  const pct=(v:number)=>`${(v*100).toLocaleString('pt-BR',{maximumFractionDigits:1})}%`;
  return <div className="max-w-5xl space-y-5">
    <header className="space-y-2">
      <h1 className="text-2xl font-bold text-[#173A40]">Motor automático Lifenergy V2 — experimento</h1>
      <p className="text-sm leading-6 text-slate-600">O sistema interpreta as respostas e justificativas sem revisão humana por aplicação. Esta página NÃO gera laudo, NÃO grava classificações e não altera o motor V1. Uma execução faz uma chamada à OpenAI e pode gerar custo.</p>
    </header>
    <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
      <label htmlFor="automatic-v2-source" className="block text-sm font-semibold">Aplicação de teste</label>
      <select id="automatic-v2-source" className="w-full rounded-lg border border-slate-300 px-3 py-3 text-sm" value={selected}
        onChange={e=>{setSelected(e.target.value);setResult(null);setError('');}}>
        {applications.length===0&&<option value="">Nenhuma aplicação autorizada</option>}
        {applications.map(a=><option value={a.id} key={a.id}>{a.code} — {a.date}</option>)}
      </select>
      <button type="button" onClick={run} disabled={!selected||busy}
        className="rounded-xl bg-[#173A40] px-5 py-3 font-semibold text-white disabled:opacity-50">
        {busy?'Classificando...':'Executar codificação automática experimental'}
      </button>
      <p className="text-xs text-amber-800">A execução é deliberada neste protótipo. Após calibração, a classificação poderá ser incorporada automaticamente ao fluxo do sistema.</p>
    </div>
    {error&&<div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
    {result&&<div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm">
        <p><strong>Status:</strong> {result.status}</p><p><strong>Modelo:</strong> {result.model||'-'}</p>
        <p><strong>Respostas classificadas:</strong> {result.automaticGate?.received??0}/{result.automaticGate?.expected??0}</p>
        <p><strong>Ocorrências:</strong> {result.issues?.length??0}</p>
        <p className="mt-2 text-xs text-slate-500">{result.notice}</p>
      </div>
      {result.automaticGate?.decisions.map(d=><div key={`${d.fractalPosition}-${d.responseOrder}`}
        className="rounded-xl border border-slate-200 bg-white p-4 text-sm space-y-1">
        <p className="font-semibold">Fractal {d.fractalPosition} · Resposta {d.responseOrder} · {d.outcome==='uncertain'?'Indeterminada':'Candidata'}</p>
        <p><strong>Principal:</strong> {d.principal??'Sem classificação'} · <strong>Secundário:</strong> {d.secondary??'Não atribuído'}</p>
        <p><strong>Confiança declarada:</strong> {d.confidence}</p>
        <p><strong>Evidência literal:</strong> {d.evidence||'Não identificada'}</p>
        <p><strong>Fundamentação:</strong> {d.rationale}</p>
      </div>)}
      {!!result.issues?.length&&<div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
        <p className="font-semibold text-amber-900">Cálculo bloqueado ou pendências de classificação</p>
        <ul className="mt-2 list-disc pl-5 text-sm text-amber-900 space-y-1">
          {result.issues.map((i,index)=><li key={index}>{i.key?`${i.key}: `:''}{i.detail}</li>)}
        </ul>
      </div>}
      {result.result&&<div className="rounded-xl border border-slate-200 bg-white p-5 text-sm space-y-2">
        <h2 className="font-bold text-lg">Cálculo numérico experimental — NÃO validado para relatórios</h2>
        <p>Medida: {pct(result.result.measuredFraction)}</p><p>Nitidez: {pct(result.result.clarityMean)}</p>
        <p>Transformação: {pct(result.result.transformationMean)}</p>
        <p>Energia revelada: {result.result.totalRevealed.toFixed(3)} · Total: {result.result.totalProjected.toFixed(3)}</p>
      </div>}
    </div>}
  </div>;
}
