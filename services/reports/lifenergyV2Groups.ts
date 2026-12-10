/**
 * Enquadramento editorial de grupos de padrões Lifenergy V2.
 * Os padrões são interpretativos, mas a atribuição G1/G2/G3 deve
 * respeitar o fractal que fornece as evidências; não misturar temas
 * de fractais diferentes para preencher os quadros.
 *
 * A calibração V4 abaixo usa sinais de linguagem, não ID de pessoa,
 * empresa ou aplicação. Não altera cálculo, codificação ou banco.
 */
import type { AutomaticFractalRow } from '../mathV2/automaticCodingEngine';
import type { calculateLifenergyV2 } from '../mathV2/core';
import type { V2EditorialNarrative } from './lifenergyV2Narrative';
import { CONNECTION_POINTS } from '../mathV2/matrix';

type Calculation = ReturnType<typeof calculateLifenergyV2>;
export type V2GroupFrame = {
  position:number;
  activity:string;
  appliedPoint:string;
  responses:Array<{order:number;answer:string;justification:string;hierarchy:number}>;
  intendedFocus:string;
  calibrated: boolean;
  title?:string;
  points?:string[];
  descriptor?:string;
  shortText?:string;
  force?:string;
  attention?:string;
  analysis?:string;
};

const plain=(value:unknown):string=>String(value??'')
  .normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  .toLowerCase().replace(/\s+/g,' ').trim();

export function buildV2GroupFrames(
  rows:readonly AutomaticFractalRow[], calculation:Calculation,
):V2GroupFrame[]{
  const globallyRevealed=new Set<string>(calculation.points
    .filter(p=>p.revealed>1e-10).map(p=>p.name));
  const frames:V2GroupFrame[]=[];
  for(const row of [...rows].sort((a,b)=>a.position-b.position)){
    const fractal=calculation.fractals.find(f=>f.code===row.fractal_code);
    if(!fractal)throw new Error('Fractal de origem ausente na interpretação V2.');
    const fields=row as unknown as Record<string,unknown>;
    const responses=([1,2,3] as const).map(order=>({
      order,answer:String(fields['response_'+order]??''),
      justification:String(fields['justification_'+order]??''),
      hierarchy:Number(fields['hierarchy_'+order]??0)
    }));
    const combined=plain(responses.map(x=>x.answer+' '+x.justification).join(' '));
    const activity=String(row.presented_activity??'');
    const pointsForFractal=[fractal.appliedPoint,...fractal.responses.flatMap(rr=>[
      rr.principal,...(rr.secondary?[rr.secondary]:[])
    ])];
    const inThisFractal=new Set(pointsForFractal
      .map(id=>CONNECTION_POINTS.find(p=>p.id===id)?.name).filter((x):x is NonNullable<typeof x>=>!!x));
    const allPoints=[...inThisFractal];
    const frame:V2GroupFrame={
      position:row.position,activity,appliedPoint:fractal.appliedPoint,
      responses,intendedFocus:'Interprete exclusivamente as respostas deste fractal, seus vínculos e hierarquias, sem incorporar outro fractal.',
      calibrated:false
    };
    const setCalibration=(
      title:string,core:string[],descriptor:string,shortText:string,
      force:string,attention:string,analysis:string,intendedFocus:string
    )=>{
      const supported=core.filter(x=>globallyRevealed.has(x));
      // Termos da referência só se aplicam quando os pontos estão revelados.
      if(supported.length<2)return;
      Object.assign(frame,{
        calibrated:true,title,points:supported,descriptor,shortText,
        force,attention,analysis,intendedFocus
      });
    };
    // Referência: Sentimento, energia/alegria, imagem de sucesso percebida.
    // "Profissional" permanece nos dados codificados; não precisa ser
    // repetido em G1 quando o NÚCLEO interpretativo é vitalidade.
    if(fractal.appliedPoint==='v1_p3' &&
       /energia/.test(combined) && /(feliz|alegr|content)/.test(combined)){
      const success=responses.find(x=>/sucedid|sucesso/.test(plain(x.answer)));
      const successNote=success?
        ' A imagem de sucesso aparece na resposta "'+success.answer.trim().slice(0,65)+
        '", com hierarquia '+success.hierarchy+', mas não deve absorver o significado do grupo.':'';
      setCalibration(
        'Vitalidade e expressão',
        ['Físico','Sentimento','Social'],
        'Campo: Consigo + Todo · Vértice 6 (convergência)',
        'Energia e alegria organizam a expressão pessoal e a maneira como a pessoa acredita ser percebida.',
        'Presença marcante e alegria.',
        'Não reduzir a identidade à imagem percebida pelos outros.',
        'O primeiro fractal expressa vitalidade e reconhecimento: as respostas evocam energia, felicidade e a percepção de ser bem-sucedido. A leitura considera a hierarquia atribuída a cada resposta, distinguindo o primeiro impulso do significado mais valorizado.'+
        successNote+' O conjunto reúne manifestações do campo consigo e do campo todo, sem confundir uma imagem de sucesso com a classificação Financeiro. A presença de Profissional em uma resposta não significa que a realização profissional seja o tema central deste grupo.',
        'G1 deve representar vitalidade, expressão emocional e percepção social. Não misture experiências lúdicas ou vínculos de amizade do F2 neste grupo.'
      );
    }
    // Referência: atividades de lazer como meio de estar com amigos,
    // não um padrão prioritariamente corporal.
    if(fractal.appliedPoint==='v2_p4' &&
       /amig/.test(combined+' '+plain(activity)) &&
       /(futebol|jog|online|on-line|grupo|conviv|escol)/.test(combined)){
      const highest=fractal.responses.find(rr=>rr.hierarchy===3);
      const slowest=Math.max(...fractal.responses.map(rr=>rr.durationSeconds));
      const slow=highest&&highest.durationSeconds>=slowest-1e-6;
      setCalibration(
        'Pertencimento ao grupo',
        ['Amigos','Social','Processos de vida'],
        'Campo: Outro + Todo · Vértices 6 e 3',
        'Futebol, encontros e jogos são meios de convivência; a experiência de estar junto é o núcleo do relato.',
        'Capacidade de reunir e compartilhar.',
        slow?'A resposta mais valorizada foi também a mais demorada.':
          'Observar como as escolhas de convivência se relacionam à hierarquia atribuída.',
        'No segundo fractal, futebol, conversas, encontros entre amigos e jogos representam experiências partilhadas. O ponto central não é apenas a movimentação do corpo ou a prática de lazer, mas a possibilidade de pertencer ao grupo e construir momentos com outras pessoas. A leitura reúne Amigos, Social e Processos de vida quando sustentados nos dados codificados.'+
        (slow?' A resposta de maior hierarquia também exigiu o maior tempo de escrita, o que convida a investigar sua importância sem presumir causalidade psicológica.':
          ' Os pesos e os ritmos das respostas ajudam a distinguir atividade e vínculo, sem estabelecer relações causais.'),
        'G2 deve representar pertencimento, convivência e partilha, não vitalidade corporal; futebol e jogos são contexto para amizade e grupo.'
      );
    }
    // Referência: luto, memória do falecido e rede comunitária de apoio.
    if(fractal.appliedPoint==='v3_p6' &&
      /(trist|morte|mort|luto|velorio|falec)/.test(combined+' '+plain(activity)) &&
      /(uniao|histor|famil|pessoas|junt|acolh)/.test(combined)){
      const important=responses.find(x=>x.hierarchy===3);
      const importantFeeling=important&&/trist|emoc|sentim/.test(plain(important.answer));
      setCalibration(
        'Luto, memória e comunidade',
        ['Finitude','Sentimento','Social','Familiar'],
        'Campo: Todo + Consigo · Vértices 9 e 6',
        'Tristeza, memórias e união em torno da família expressam o vínculo que permanece no luto.',
        'Acolher a tristeza e reconhecer os vínculos que permanecem.',
        'Reservar espaço para elaborar o luto e as respostas de maior reflexão.',
        'O terceiro fractal articula a finitude com a experiência afetiva e a presença de uma rede de apoio. As memórias e histórias preservam a relação com quem morreu, enquanto a união de outras pessoas expressa um cuidado que ultrapassa o vínculo individual. A tristeza é reconhecida como dimensão da experiência, sem ser tratada como diagnóstico.'+
        (importantFeeling?' A resposta sobre tristeza recebeu a maior hierarquia, sinalizando sua centralidade neste relato.':
          ' As hierarquias ajudam a situar os afetos sem presumir respostas universais ao luto.')+
        ' A interpretação integra Finitude, Sentimento, Social e Familiar, evitando a redução do grupo a uma única categoria.',
        'G3 deve representar luto, memória, família enlutada e apoio social. Não misture os jogos do F2 neste grupo.'
      );
    }
    // Para outras atividades, o modelo continua interpretativo; os exemplos
    // acima são condições verificáveis, não uma classificação por pessoa.
    if(!frame.calibrated){
      frame.intendedFocus='F'+row.position+': partir do enunciado e das três respostas. '+
        'Pontos evidenciados neste fractal: '+allPoints.join(' · ')+
        '. Diferenciar ponto codificado de tema dominante do grupo. '+
        'Atribuir título e análise exclusivamente com base neste fractal.';
    }
    frames.push(frame);
  }
  return frames;
}

export function alignV2NarrativeGroups(
  narrative:V2EditorialNarrative,frames:readonly V2GroupFrame[],
):V2EditorialNarrative{
  if(frames.length!==3 || narrative.groups.length!==3)return narrative;
  return {...narrative,groups:narrative.groups.map((g,i)=>{
    const frame=frames[i];
    if(!frame.calibrated)return g;
    // A síntese documental e o gráfico recebem a MESMA interpretação.
    // Evita quadro calibrado contradito pela prosa do item 6.
    return {...g,
      title:frame.title!,points:[...frame.points!],
      shortText:frame.shortText!,force:frame.force!,
      attention:frame.attention!,analysis:frame.analysis!
    };
  })};
}

export function groupDescriptor(position:number,frames:readonly V2GroupFrame[]):string{
  return frames.find(f=>f.position===position)?.descriptor||'';
}
