// @ts-check
// MoneBot: confere o extrato do banco com os lançamentos já feitos. Tudo acontece no aparelho.
"use strict";
/** Valores em centavos: saída é negativa. @typedef {{data:string,c:number,desc:string,cobra:boolean}} Mov */
/** @typedef {{periodo:[string,string],total:number,bateram:number,faltam:Mov[],sobram:Mov[],diferem:{banco:Mov,app:Mov[]}[],voltas:Mov[],depois:number,efeito:number}} Conc */

/** O que foi lançado no app e deveria aparecer no extrato da conta. @param {MesKey[]} ks @returns {Mov[]} */
function movsDoApp(ks){
  /** @type {Mov[]} */
  const out=[];
  ks.forEach(k=>{
    const m=normMonth(state.months[k]||{}), dim=diasMes(k);
    const poe=(dia,valor,sinal,desc,cobra,iso)=>{ const c=Math.round((Number(valor)||0)*100); if(c) out.push({data:iso||k+"-"+pad2(Math.min(dim,Math.max(1,Number(dia)||1))),c:sinal*c,desc,cobra}); };
    // dinheiro vivo não passa pelo banco; compra no cartão cadastrado sai na fatura
    m.gastos.filter(g=>!noCartao(g)&&g.forma!=="dinheiro").forEach(g=>poe(g.dia,g.valor,-1,g.desc||catName(g.cat),true));
    parcelasDoMes(k).filter(p=>!p.cartao&&p.forma!=="dinheiro").forEach(p=>poe(p.dia,p.valor,-1,p.desc||"Parcela",!!p.pago,p.pagoEm));
    // fatura paga sai do banco de uma vez; sem isso, vale o que foi marcado como pago item a item
    if(cartaoAtivo()) state.config.cartoes.forEach(cc=>{ const itens=faturaDoMes(k,cc.id); if(!itens.length) return; const venc=Math.min(cc.vence,dim);
      if(faturaPaga(state.months[k],cc.id)) poe(venc,soma(itens,x=>x.valor),-1,"Fatura "+cc.nome,true);
      else itens.filter(x=>x.pago).forEach(x=>poe(venc,x.valor,-1,x.desc||"Compra no cartão",true,/** @type {any} */(x).pagoEm)); });
    fixosDoMes(k).filter(f=>!f.pular&&f.forma!=="dinheiro").forEach(f=>poe(f.dia,f.valor,-1,f.desc,!!f.pago));
    m.avulsos.forEach(x=>poe(x.dia,x.valor,1,x.desc||(x.sal?"Salário":"Receita"),true));
    rendasDoMes(k).filter(r=>!r.pular).forEach(r=>poe(r.dia,r.valor,1,r.nome,false));
    const sal=calc(k).salario; if(sal) poe(cfgSal().dia,sal,1,"Salário",false);
  });
  return out;
}
const diasEntre=(/** @type {string} */ a,/** @type {string} */ b)=>Math.round(Math.abs(Date.parse(a)-Date.parse(b))/864e5);
/** Combinações de n itens. @template T @param {T[]} xs @param {number} n @returns {T[][]} */
function combina(xs,n){ return n===0?[[]]:xs.flatMap((x,i)=>combina(xs.slice(i+1),n-1).map(r=>[x,...r])); }
/** Compara o extrato com o app. @param {{data:string,valor:number,desc:string}[]} itens @returns {Conc} */
function conciliar(itens){
  const banco=itens.map(x=>({data:x.data,c:Math.round(x.valor*100),desc:x.desc,cobra:true})).sort((a,b)=>a.data.localeCompare(b.data));
  const ini=banco[0].data, fim=banco[banco.length-1].data;
  /** @type {MesKey[]} */ const ks=[]; for(let k=/** @type {MesKey} */(ini.slice(0,7));k<=fim.slice(0,7)&&ks.length<24;k=shiftKey(k,1)) ks.push(k);
  const livreB=new Set(banco), livreA=new Set(movsDoApp(ks));
  const perto=(a,b)=>diasEntre(a.data,b.data);
  let bateram=0;
  const casa=(bs,as)=>{ bs.forEach(b=>livreB.delete(b)); as.forEach(a=>livreA.delete(a)); bateram+=bs.length; };
  // 1) mesmo valor, o de data mais próxima (no app a data costuma ser a do lançamento, não a do banco)
  for(const b of banco){ const a=[...livreA].filter(a=>a.c===b.c).sort((x,y)=>perto(x,b)-perto(y,b))[0]; if(a) casa([b],[a]); }
  // 2) um lançamento de um lado somando 2 ou 3 do outro
  const junta=(de,para,usa)=>{ for(const n of [2,3]) for(const um of [...de]){
    const cand=[...para].filter(x=>Math.sign(x.c)===Math.sign(um.c)&&Math.abs(x.c)<Math.abs(um.c)&&perto(x,um)<=10).sort((x,y)=>perto(x,um)-perto(y,um)).slice(0,20);
    const g=combina(cand,n).find(g=>g.reduce((s,x)=>s+x.c,0)===um.c); if(g) usa(um,g); } };
  junta(livreB,livreA,(b,as)=>casa([b],as));
  junta(livreA,livreB,(a,bs)=>casa(bs,[a]));
  // 3) quase o mesmo valor (diferença de centavos, até R$ 0,50)
  /** @type {Conc["diferem"]} */ const diferem=[];
  for(const b of [...livreB]){ const a=[...livreA].filter(a=>Math.sign(a.c)===Math.sign(b.c)&&Math.abs(a.c-b.c)<=50&&perto(a,b)<=10).sort((x,y)=>Math.abs(x.c-b.c)-Math.abs(y.c-b.c))[0];
    if(a){ livreB.delete(b); livreA.delete(a); diferem.push({banco:b,app:[a]}); } }
  // 4) dinheiro que saiu e voltou (ou o contrário) no mesmo dia, para a mesma pessoa
  /** @type {Mov[]} */ const voltas=[];
  const quem=(/** @type {string} */ d)=>(norm(d).split(" - ")[0]||"").replace(/^transferencia (enviada|recebida)( pelo pix)? /,"");
  for(const b of [...livreB]){ if(!livreB.has(b)||b.c>0) continue; const v=[...livreB].find(x=>x.c===-b.c&&perto(x,b)<=1&&quem(x.desc)===quem(b.desc)); if(v){ livreB.delete(b); livreB.delete(v); voltas.push(b); bateram+=2; } }
  const faltam=[...livreB];
  // só cobra do app o que foi marcado como pago e está dentro do período do extrato
  const resto=[...livreA].filter(a=>a.cobra&&a.data>=ini);
  const sobram=resto.filter(a=>a.data<=fim).sort((a,b)=>a.data.localeCompare(b.data));
  const efeito=soma(sobram,a=>a.c)-soma(faltam,b=>b.c)+soma(diferem,d=>d.app[0].c-d.banco.c);
  return {periodo:[ini,fim],total:banco.length,bateram,faltam,sobram,diferem,voltas,depois:resto.length-sobram.length,efeito};
}
const ddmm=(/** @type {string} */ iso)=>iso.slice(8,10)+"/"+iso.slice(5,7);
/** Nome curto para a lista: sem o tipo da operação nem os dados da outra conta. */
const nomeCurto=(/** @type {string} */ d)=>(String(d).replace(/^(Transfer[eê]ncia (enviada|recebida)( pelo Pix)?|Compra no d[eé]bito)\s+/i,"").split(" - ")[0]||d).slice(0,40);
/** @param {Conc} r */
function htmlConc(r){
  const linha=(data,desc,c,obs)=>`<li><span><small>${ddmm(data)}</small> ${esc(nomeCurto(desc))}${obs?`<small>${esc(obs)}</small>`:""}</span><b class="num ${c>0?"mais":""}">${c>0?"+":"−"}${brl(Math.abs(c)/100)}</b></li>`;
  const bloco=(tit,itens)=>itens.length?`<h3>${esc(tit)} (${itens.length})</h3><ul class="conc-lista">${itens.join("")}</ul>`:"";
  const iguais=!r.faltam.length&&!r.sobram.length&&!r.diferem.length;
  return `<div class="assist conc" role="status"><div class="as-corpo">
    <b class="as-tit">${iguais?"Está tudo batendo":"Encontrei divergências"}</b>
    <p>Extrato de ${ddmm(r.periodo[0])} a ${ddmm(r.periodo[1])}: ${r.bateram} de ${r.total} lançamentos conferem.</p>
    ${r.efeito?`<p>Nesse período, o saldo do app está <b>${brl(Math.abs(r.efeito)/100)} ${r.efeito>0?"acima":"abaixo"}</b> do que o extrato mostra.</p>`:""}
    ${bloco("Falta lançar no Monetra",r.faltam.map(b=>linha(b.data,b.desc,b.c)))}
    ${bloco("Está no Monetra e não no extrato",r.sobram.map(a=>linha(a.data,a.desc,a.c)))}
    ${bloco("Valor diferente",r.diferem.map(d=>linha(d.banco.data,d.banco.desc,d.banco.c,"no app: "+brl(Math.abs(d.app[0].c)/100))))}
    ${r.voltas.length?`<p class="muted">${r.voltas.length} envio${r.voltas.length>1?"s voltaram":" voltou"} no mesmo dia e não muda${r.voltas.length>1?"m":""} o saldo.</p>`:""}
    ${r.depois?`<p class="muted">${r.depois} lançamento${r.depois>1?"s":""} do app ${r.depois>1?"são":"é"} posterior${r.depois>1?"es":""} ao extrato e ficou de fora.</p>`:""}
    ${r.faltam.length?`<button type="button" class="btn mini" data-conclancar="1">Revisar e lançar os que faltam</button>`:""}
  </div></div>`;
}
/** Abre a tela de importação só com o que falta, para conferir antes de salvar. */
function lancarFaltantes(){
  const msg=[...mbLog].reverse().find(m=>m.conc); if(!msg||!msg.conc) return;
  const itens=preparaImportacao(msg.conc.faltam.map(b=>({data:b.data,valor:b.c/100,desc:b.desc,fitid:""})),false);
  openSheet("importar",null,{itens,arquivo:msg.arquivo,cartaoArq:false});
}
/** Lê o arquivo escolhido na conversa e responde com as diferenças. @param {File} file */
async function mbExtrato(file){
  const diz=(/** @type {any} */ m)=>{ mbLog.push(m); if(mbLog.length>40) mbLog=mbLog.slice(-40); if(!ui.sheet||ui.sheet.tipo!=="monebot") return; renderSheet(); const c=document.getElementById("mb-chat"), u=c&&/** @type {HTMLElement|null} */(c.lastElementChild); if(c&&u) c.scrollTop=u.offsetTop-c.offsetTop; };
  const falha=(/** @type {string} */ t)=>{ diz({eu:false,r:{tit:"Não consegui conferir",linhas:[t]}}); anunciar(t); };
  diz({eu:true,t:"Conferir extrato: "+file.name.slice(0,60)});
  const ehPDF=/\.pdf$/i.test(file.name)||file.type==="application/pdf";
  if(file.size>(ehPDF?EXTRATO_PDF_MB:EXTRATO_TXT_MB)*1024*1024) return falha("O arquivo é grande demais. Exporte um período menor no app do banco.");
  anunciar("Lendo o extrato.");
  try{
    let r;
    if(ehPDF) r=parsePDF(await textoPDF(await file.arrayBuffer()));
    else { const t=await lerArquivoTexto(file); r=/<OFX>|OFXHEADER|<STMTTRN>/i.test(t)?{itens:parseOFX(t),cartao:false}:parseCSV(t); }
    if(r.cartao) return falha("Por enquanto eu confiro o extrato da conta, não a fatura do cartão.");
    if(!r.itens.length) return falha(r.erro||"Não encontrei lançamentos neste arquivo.");
    const conc=conciliar(r.itens);
    diz({eu:false,conc,arquivo:file.name});
    anunciar(conc.faltam.length+" faltando no app, "+conc.sobram.length+" sobrando.");
  }catch(e){
    const nome=/** @type {any} */(e)?.name;
    falha(nome==="PasswordException"?"Este PDF tem senha. Baixe o extrato em OFX ou CSV no app do banco.":nome==="PdfjsLoad"?"Não consegui carregar o leitor de PDF. Confira a internet e tente de novo.":"Não consegui ler o arquivo.");
  }
}
