/* Importador validado do resumo mensal do Pierre. */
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
  if(!window.XLSX){say("Leitor Excel não carregou. Atualize a página.");return;}
  say("Validando valores do Excel...");
  var reader=new FileReader();
  reader.onload=function(e){
   try{
    var wb=XLSX.read(e.target.result,{type:"array",cellDates:false}),sheet=wb.Sheets["Novembro"]||wb.Sheets[wb.SheetNames[0]];
    if(!sheet)throw new Error("A planilha não tem uma aba legível.");
    var rows=XLSX.utils.sheet_to_json(sheet,{header:1,raw:true,defval:null});
    var header=rows.findIndex(function(r){return String(r[0]||"").trim().toLowerCase()==="categoria"&&String(r[1]||"").trim().toLowerCase()==="total";});
    if(header<0)throw new Error("Não encontrei a tabela Categoria/Total.");
    var items=[];
    for(var i=header+1;i<rows.length;i++){
     var cat=String(rows[i][0]||"").trim(),raw=rows[i][1];
     if(!cat||/^total$/i.test(cat))break;
     if(raw===null||raw==="")continue;
     var val=typeof raw==="number"?raw:Number(String(raw).replace(/R\$\s?/g,"").replace(/\./g,"").replace(",","."));
     if(!isFinite(val)||val<=0)continue;
     items.push({cat:cat,amount:Math.round(val*100)/100});
    }
    if(!items.length)throw new Error("Nenhum valor positivo encontrado na tabela.");
    var total=Math.round(items.reduce(function(a,x){return a+x.amount;},0)*100)/100;
    if(total>100000)throw new Error("Total lido fora do esperado (R$ "+total.toFixed(2)+"). Importação cancelada para não gravar valores errados.");
    var date="2026-11-30",account=(window.S.accounts||[])[0];
    if(!account)throw new Error("Não há conta cadastrada.");
    var monthBefore=(window.S.tx||[]).filter(function(x){return x&&x.date&&x.date.slice(0,7)==="2026-11";});
    var incomeBefore=monthBefore.filter(function(x){return x.type==="e";}).reduce(function(a,x){return a+(Number(x.val)||0);},0);
    var spentBefore=monthBefore.filter(function(x){return x.type==="g"&&!String(x.imp||"").startsWith("pierre-");}).reduce(function(a,x){return a+(Number(x.val)||0);},0);
    var oldPierre=(window.S.tx||[]).filter(function(x){return x&&x.date&&x.date.slice(0,7)==="2026-11"&&String(x.imp||"").startsWith("pierre-");});
    var details=items.map(function(x){return x.cat+": R$ "+x.amount.toFixed(2).replace(".",",");}).join("\n");
    var expected= Math.round((spentBefore+total)*100)/100;
    if(!confirm("Resumo do Pierre lido:\n"+details+"\n\nTotal do Excel: R$ "+total.toFixed(2).replace(".",",")+"\n\nAntes da importação (novembro):\nEntradas: R$ "+incomeBefore.toFixed(2).replace(".",",")+"\nSaídas sem importação Pierre: R$ "+spentBefore.toFixed(2).replace(".",",")+"\n\nApós importar, a dashboard deverá mostrar entradas R$ "+incomeBefore.toFixed(2).replace(".",",")+" e saídas R$ "+expected.toFixed(2).replace(".",",")+".\n\n"+oldPierre.length+" lançamentos de importações Pierre anteriores serão substituídos. Continuar?"))return;
    window.S.tx=(window.S.tx||[]).filter(function(x){return !(x&&x.date&&x.date.slice(0,7)==="2026-11"&&String(x.imp||"").startsWith("pierre-"));});
    var batch="pierre-2026-11";
    items.forEach(function(x){var t=window.tx(date,"Pierre · "+x.cat,x.cat,account.id,"g",x.amount);t.imp=batch;window.S.tx.push(t);});
    if(!Array.isArray(window.S.imports))window.S.imports=[];
    window.S.imports=window.S.imports.filter(function(x){return !(x&&String(x.id||"").startsWith("pierre-2026-11"));});
    window.S.imports.push({id:batch,at:new Date().toISOString().slice(0,16),file:file.name,bank:"Pierre Excel · resumo categorizado",count:items.length,total:total});
    window.sel="2026-11";window.save();window.render();
    var after=(window.S.tx||[]).filter(function(x){return x&&x.date&&x.date.slice(0,7)==="2026-11";});
    var incomeAfter=after.filter(function(x){return x.type==="e";}).reduce(function(a,x){return a+(Number(x.val)||0);},0);
    var spentAfter=after.filter(function(x){return x.type==="g";}).reduce(function(a,x){return a+(Number(x.val)||0);},0);
    say("Importação validada: "+items.length+" categorias · Excel R$ "+total.toFixed(2).replace(".",",")+" · Dashboard: entradas R$ "+incomeAfter.toFixed(2).replace(".",",")+" / saídas R$ "+spentAfter.toFixed(2).replace(".",",")+".");
    input.value="";
   }catch(err){say("Importação cancelada: "+(err&&err.message||err));}
  };
  reader.onerror=function(){say("Não foi possível ler o Excel.");};
  reader.readAsArrayBuffer(file);
 },true);
})();