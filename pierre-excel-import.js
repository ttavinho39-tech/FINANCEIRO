/* Importador de resumo mensal gerado pelo Pierre (Excel .xlsx). */
(function(){
 "use strict";
 document.addEventListener("click",function(ev){
  var btn=ev.target&&ev.target.closest?ev.target.closest("#importStatement"):null;
  if(!btn)return;
  var input=document.getElementById("statementFile"),file=input&&input.files&&input.files[0];
  if(!file||!(/\.xlsx$/i.test(file.name)))return;
  ev.preventDefault();ev.stopPropagation();ev.stopImmediatePropagation();
  var msg=document.getElementById("importMsg");
  function say(s){if(msg)msg.textContent=s;}
  if(!window.currentUser||window.activePerson!==window.myPerson){say("Entre no seu próprio espaço para importar.");return;}
  if(!window.XLSX){say("Leitor Excel não carregou. Atualize a página e tente novamente.");return;}
  say("Lendo resumo do Pierre...");
  var reader=new FileReader();
  reader.onload=function(e){
   try{
    var wb=XLSX.read(e.target.result,{type:"array"}),sheet=wb.Sheets["Novembro"]||wb.Sheets[wb.SheetNames[0]];
    var rows=XLSX.utils.sheet_to_json(sheet,{header:1,raw:true}),items=[];
    var header=rows.findIndex(function(r){return String(r[0]||"").trim().toLowerCase()==="categoria"&&String(r[1]||"").trim().toLowerCase()==="total";});
    if(header<0)throw new Error("Não encontrei a tabela Categoria/Total na aba Novembro. Esse importador espera o resumo do Pierre.");
    for(var i=header+1;i<rows.length;i++){
     var cat=String(rows[i][0]||"").trim(),val=Number(rows[i][1]);
     if(!cat||/^total$/i.test(cat))break;
     if(!isFinite(val)||val<=0)continue;
     items.push({cat:cat,amount:Math.round(val*100)/100});
    }
    if(!items.length)throw new Error("A planilha não contém totais por categoria para importar.");
    var total=items.reduce(function(a,x){return a+x.amount;},0);
    var targetMonth=(String(rows[0][0]||"").match(/(\d{4})/)||[])[1]||"2026";
    var date=targetMonth+"-11-30";
    var account=(window.S.accounts||[])[0];
    if(!account)throw new Error("Não há conta cadastrada para receber os lançamentos.");
    var details=items.map(function(x){return x.cat+": R$ "+x.amount.toFixed(2).replace(".",",");}).join("\n");
    if(!confirm("Importar resumo de novembro como "+items.length+" lançamentos de categoria (não os 68 gastos individuais)?\n\n"+details+"\n\nTotal: R$ "+total.toFixed(2).replace(".",",")+"\nConta: "+account.name+"\nData usada: 30/11/"+targetMonth+"\n\nIsso adicionará registros à sua conta. Evite importar novamente para não duplicar."))return;
    var batch="pierre-"+Date.now();
    if(!Array.isArray(window.S.tx))window.S.tx=[];
    if(!Array.isArray(window.S.imports))window.S.imports=[];
    items.forEach(function(x){
     var t=window.tx(date,"Pierre · resumo novembro · "+x.cat,x.cat,account.id,"g",x.amount);
     t.imp=batch;window.S.tx.push(t);
    });
    window.S.imports.push({id:batch,at:new Date().toISOString().slice(0,16),file:file.name,bank:"Pierre Excel · resumo categorizado",count:items.length});
    window.S.imports=window.S.imports.slice(-30);window.sel=date.slice(0,7);window.save();window.render();
    say(items.length+" categorias importadas do Excel · total R$ "+total.toFixed(2).replace(".",",")+". Importação resumida; não representa 68 lançamentos individuais.");
    input.value="";
   }catch(err){say("Falha ao importar Excel: "+(err&&err.message||err));}
  };
  reader.onerror=function(){say("Não foi possível ler o arquivo Excel.");};
  reader.readAsArrayBuffer(file);
 },true);
})();