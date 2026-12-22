/* Importador do resumo Pierre: substituição atômica dos lançamentos de novembro. */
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
  say("Lendo e conferindo o resumo do Pierre...");
  var reader=new FileReader();
  reader.onload=function(e){
   try{
    var wb=XLSX.read(e.target.result,{type:"array",cellDates:false});
    var sheet=wb.Sheets["Novembro"]||wb.Sheets[wb.SheetNames[0]];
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
    if(!items.length)throw new Error("Nenhum valor positivo encontrado.");
    var total=Math.round(items.reduce(function(a,x){return a+x.amount;},0)*100)/100;
    if(total>100000)throw new Error("Total fora do esperado. Importação cancelada.");
    var account=(window.S.accounts||[])[0];
    if(!account)throw new Error("Não há conta cadastrada.");
    var oldMonth=(window.S.tx||[]).filter(function(x){return x&&x.date&&String(x.date).slice(0,7)==="2026-11";});
    var oldIncome=oldMonth.filter(function(x){return x.type==="e";}).reduce(function(a,x){return a+(Number(x.val)||0);},0);
    var details=items.map(function(x){return x.cat+": R$ "+x.amount.toFixed(2).replace(".",",");}).join("\n");
    if(!confirm("Resumo lido corretamente:\n"+details+"\n\nTotal das categorias: R$ "+total.toFixed(2).replace(".",",")+"\n\nA importação substituirá TODOS os lançamentos de novembro de 2026 neste espaço. Os demais meses e os outros integrantes não serão alterados.\n\nContinuar?"))return;
    var batch="pierre-2026-11";
    var additions=items.map(function(x){var t=window.tx("2026-11-30","Pierre · "+x.cat,x.cat,account.id,"g",x.amount);t.imp=batch;return t;});
    var ref=window.db.ref("spaces/"+window.myPerson);
    say("Gravando novembro no Firebase e conferindo os totais...");
    ref.transaction(function(data){
      if(!data)return;
      var txs=Array.isArray(data.tx)?data.tx:[];
      data.tx=txs.filter(function(x){return !(x&&x.date&&String(x.date).slice(0,7)==="2026-11");}).concat(additions);
      if(!Array.isArray(data.imports))data.imports=[];
      data.imports=data.imports.filter(function(x){return !(x&&String(x.id||"")==="pierre-2026-11");});
      data.imports.push({id:batch,at:new Date().toISOString().slice(0,16),file:file.name,bank:"Pierre Excel · resumo categorizado",count:additions.length,total:total});
      data.imports=data.imports.slice(-30);
      return data;
    },function(error,committed,snapshot){
      if(error||!committed){
       say("Não foi possível confirmar a gravação no Firebase: "+(error&&error.message||"operação não confirmada")+". Nenhuma confirmação de sucesso foi dada.");
       return;
      }
      var fresh=snapshot&&snapshot.val();
      if(!fresh||!Array.isArray(fresh.tx)){say("Firebase gravou, mas não foi possível validar os lançamentos. Atualize a página antes de importar novamente.");return;}
      window.S=fresh;
      window.sel="2026-11";
      window.render();
      var nov=fresh.tx.filter(function(x){return x&&x.date&&String(x.date).slice(0,7)==="2026-11";});
      var income=nov.filter(function(x){return x.type==="e";}).reduce(function(a,x){return a+(Number(x.val)||0);},0);
      var spent=nov.filter(function(x){return x.type==="g";}).reduce(function(a,x){return a+(Number(x.val)||0);},0);
      var rounded=Math.round(spent*100)/100;
      if(Math.abs(rounded-total)>0.01){
       say("ATENÇÃO: Firebase confirmou, mas a soma gravada (R$ "+rounded.toFixed(2).replace(".",",")+") difere do Excel (R$ "+total.toFixed(2).replace(".",",")+"). Não importe novamente; envie esta mensagem para corrigirmos.");
       return;
      }
      say("Importação confirmada no Firebase: "+additions.length+" categorias · entradas R$ "+income.toFixed(2).replace(".",",")+" · saídas R$ "+rounded.toFixed(2).replace(".",",")+".");
      input.value="";
    },false);
   }catch(err){say("Importação cancelada: "+(err&&err.message||err));}
  };
  reader.onerror=function(){say("Não foi possível ler o Excel.");};
  reader.readAsArrayBuffer(file);
 },true);
})();