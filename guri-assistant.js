/* Guri Finanças — Assistente IA. A chave fica somente nesta sessão do navegador. */
(function(){
"use strict";
var KEY="guri_gemini_key_session", HISTORY_PREFIX="guri_assistant_history_", MODEL="gemini-3.5-flash-lite";
var messages=[],busy=false,opened=false,includeFinance=false,uid="";
var style=document.createElement("style");
style.textContent=`
#guriAiFab{position:fixed;right:18px;bottom:calc(20px + env(safe-area-inset-bottom));z-index:8000;border:1px solid #65717e;background:#d7dee5;color:#111820;border-radius:999px;padding:13px 17px;font:700 14px/1.2 system-ui;box-shadow:0 8px 28px #0008}
#guriAiPanel{position:fixed;z-index:8001;inset:0;background:#090d12;color:#eef2f6;display:none;flex-direction:column;font:14px/1.45 system-ui}
#guriAiPanel.open{display:flex}
#guriAiHead{display:flex;align-items:center;gap:10px;padding:13px 15px;border-bottom:1px solid #303943;background:#141a21}
#guriAiHead strong{font-size:16px;flex:1}
#guriAiClose,#guriAiSettings{background:#202832;color:#eaf0f5;border:1px solid #3b4652;border-radius:9px;padding:8px 11px}
#guriAiMessages{flex:1;overflow:auto;padding:16px;display:flex;flex-direction:column;gap:12px}
.guri-ai-msg{max-width:88%;padding:11px 13px;border-radius:14px;white-space:pre-wrap;overflow-wrap:anywhere}
.guri-ai-user{align-self:flex-end;background:#d7dee5;color:#101820;border-bottom-right-radius:4px}
.guri-ai-bot{align-self:flex-start;background:#1a222b;border:1px solid #303b47;border-bottom-left-radius:4px}
.guri-ai-meta{color:#98a5b2;font-size:11px;margin-top:5px}
#guriAiComposer{padding:12px 14px calc(14px + env(safe-area-inset-bottom));border-top:1px solid #303943;background:#11171d}
#guriAiForm{display:flex;gap:8px;align-items:flex-end}
#guriAiInput{flex:1;min-height:46px;max-height:120px;resize:vertical;background:#202832;color:#f3f6f8;border:1px solid #3a4652;border-radius:12px;padding:11px;font:14px system-ui}
#guriAiSend{background:#d7dee5;color:#111820;border:0;border-radius:12px;min-width:68px;height:46px;font-weight:700}
#guriAiSend:disabled{opacity:.5}
#guriAiOptions{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:9px 2px 0;color:#aab5c0;font-size:12px;flex-wrap:wrap}
#guriAiOptions label{display:flex;align-items:center;gap:6px;margin:0;color:#aab5c0}
#guriAiSettingsBox{display:none;padding:12px 15px;background:#18212a;border-bottom:1px solid #303943}
#guriAiSettingsBox.show{display:block}
#guriAiKey{width:100%;margin-top:7px;padding:11px;background:#0d1319;color:#fff;border:1px solid #3a4652;border-radius:9px}
#guriAiSettingsBox button{margin:8px 7px 0 0;padding:8px 10px;border-radius:8px;border:1px solid #465361;background:#25303a;color:#fff}
#guriAiNotice{color:#b8c3cd;font-size:12px;margin:8px 0 0}
#guriAiWelcome{color:#aeb9c4;text-align:center;margin:auto;max-width:330px;padding:20px}
@media(min-width:700px){#guriAiPanel{inset:auto 22px 22px auto;width:430px;height:min(720px,calc(100dvh - 44px));border:1px solid #394653;border-radius:18px;box-shadow:0 20px 70px #000b;overflow:hidden}#guriAiFab{right:24px;bottom:24px}}
`;
document.head.appendChild(style);
var fab=document.createElement("button");fab.id="guriAiFab";fab.type="button";fab.textContent="✦ Assistente IA";
var panel=document.createElement("section");panel.id="guriAiPanel";panel.setAttribute("aria-label","Assistente IA");
panel.innerHTML='<header id="guriAiHead"><strong>✦ Assistente Guri</strong><button id="guriAiSettings" type="button">Configurar</button><button id="guriAiClose" type="button" aria-label="Fechar">✕</button></header><div id="guriAiSettingsBox"><label for="guriAiKey">Chave pessoal da API Gemini</label><input id="guriAiKey" type="password" autocomplete="off" placeholder="Cole sua chave do Google AI Studio"><button id="guriAiSaveKey" type="button">Usar nesta sessão</button><button id="guriAiClearKey" type="button">Apagar chave</button><p id="guriAiNotice">A chave fica apenas na memória da sessão deste navegador e não é enviada ao Firebase. As mensagens e, se ativado, seus dados financeiros são enviados ao Google Gemini. A API pode ter limites gratuitos e condições próprias; não há garantia de uso ilimitado.</p></div><div id="guriAiMessages" aria-live="polite"></div><div id="guriAiComposer"><form id="guriAiForm"><textarea id="guriAiInput" rows="1" maxlength="4000" placeholder="Converse com o assistente..."></textarea><button id="guriAiSend" type="submit">Enviar</button></form><div id="guriAiOptions"><label><input id="guriAiFinance" type="checkbox"> Incluir meus dados financeiros nesta conversa</label><button id="guriAiNew" type="button">Nova conversa</button></div></div>';
document.body.appendChild(fab);document.body.appendChild(panel);
var $=function(id){return document.getElementById(id)};
function historyKey(){return HISTORY_PREFIX+(uid||"guest")}
function saveHistory(){try{localStorage.setItem(historyKey(),JSON.stringify(messages.slice(-40)))}catch(e){}}
function loadHistory(){try{var v=JSON.parse(localStorage.getItem(historyKey())||"[]");messages=Array.isArray(v)?v:[]}catch(e){messages=[]}render()}
function render(){
 var box=$("guriAiMessages");box.textContent="";
 if(!messages.length){var w=document.createElement("div");w.id="guriAiWelcome";w.textContent="Olá! Sou o assistente do Guri Finanças. Posso conversar sobre qualquer assunto e ajudar a entender seu orçamento. Configure sua chave Gemini para ativar as respostas de IA.";box.appendChild(w)}
 messages.forEach(function(m){var item=document.createElement("div");item.className="guri-ai-msg "+(m.role==="user"?"guri-ai-user":"guri-ai-bot");item.textContent=m.text;box.appendChild(item)});
 box.scrollTop=box.scrollHeight;
}
function add(role,text){messages.push({role:role,text:text});messages=messages.slice(-40);saveHistory();render()}
function open(){opened=true;panel.classList.add("open");uid=window.currentUser&&currentUser.uid||"guest";loadHistory();$("guriAiInput").focus()}
function close(){opened=false;panel.classList.remove("open")}
fab.addEventListener("click",open);$("guriAiClose").addEventListener("click",close);
$("guriAiSettings").addEventListener("click",function(){$("guriAiSettingsBox").classList.toggle("show");$("guriAiKey").value=sessionStorage.getItem(KEY)||""});
$("guriAiSaveKey").addEventListener("click",function(){var k=$("guriAiKey").value.trim();if(!k){alert("Cole uma chave Gemini válida.");return}sessionStorage.setItem(KEY,k);alert("Chave disponível nesta sessão. Ela será apagada ao fechar a sessão do navegador.")});
$("guriAiClearKey").addEventListener("click",function(){sessionStorage.removeItem(KEY);$("guriAiKey").value="";alert("Chave apagada desta sessão.")});
$("guriAiFinance").addEventListener("change",function(){includeFinance=this.checked});
$("guriAiNew").addEventListener("click",function(){if(!confirm("Começar uma conversa nova? O histórico local desta conversa será apagado."))return;messages=[];saveHistory();render()});
function financialContext(){
 if(!includeFinance)return "";
 if(!window.db||!window.myPerson||!window.currentUser)return "Dados financeiros não disponíveis: usuário não autenticado.";
 return db.ref("spaces/"+myPerson).once("value").then(function(snap){
  var data=snap.val()||{},txs=Array.isArray(data.tx)?data.tx:Object.keys(data.tx||{}).map(function(k){return data.tx[k]});
  var valid=txs.filter(function(x){return x&&x.date&&Number.isFinite(Number(x.val))});
  var now=new Date(),month=now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0");
  var current=valid.filter(function(x){return String(x.date).slice(0,7)===month});
  var sum=function(a,t){return a.filter(function(x){return x.type===t}).reduce(function(s,x){return s+(Number(x.val)||0)},0)};
  var expenses=current.filter(function(x){return x.type==="g"}),by={};
  expenses.forEach(function(x){var c=x.cat||"Outros";by[c]=(by[c]||0)+Number(x.val||0)});
  var top=Object.keys(by).sort(function(a,b){return by[b]-by[a]}).map(function(c){return c+": R$ "+by[c].toFixed(2)});
  return "CONTEXTO FINANCEIRO PESSOAL (somente espaço de "+myPerson+", mês "+month+"):\nEntradas: R$ "+sum(current,"e").toFixed(2)+"\nDespesas: R$ "+sum(current,"g").toFixed(2)+"\nSaldo do mês: R$ "+(sum(current,"e")-sum(current,"g")).toFixed(2)+"\nGastos por categoria: "+(top.join("; ")||"sem gastos")+".\nQuantidade de lançamentos no mês: "+current.length+".";
 }).catch(function(){return "Não foi possível ler seus dados financeiros. Não invente valores."});
}
function send(){
 if(busy)return;
 var prompt=$("guriAiInput").value.trim();if(!prompt)return;
 var key=sessionStorage.getItem(KEY);
 if(!key){$("guriAiSettingsBox").classList.add("show");add("assistant","Para conversar com IA, primeiro configure sua chave pessoal do Gemini em Configurar. Você pode criar uma chave no Google AI Studio. A integração não usa a chave do Firebase.");return}
 $("guriAiInput").value="";add("user",prompt);busy=true;$("guriAiSend").disabled=true;$("guriAiSend").textContent="...";
 Promise.resolve(financialContext()).then(function(context){
  var history=messages.slice(-12).map(function(m){return {role:m.role==="assistant"?"model":"user",parts:[{text:m.text}]}});
  var system="Você é o Assistente do Guri Finanças, fala português brasileiro, é claro, amigável e objetivo. Ajude com finanças pessoais e perguntas gerais. Nunca invente dados nem diga que fez alterações no banco. Ao receber contexto financeiro, use apenas os números fornecidos, explique cálculos e preserve privacidade. Não peça senhas, códigos ou dados bancários completos. Não é consultor financeiro. Se não houver contexto financeiro, não finja conhecer os gastos.\n"+context;
  var body={system_instruction:{parts:[{text:system}]},contents:history,generationConfig:{temperature:0.65,maxOutputTokens:1200}};
  return fetch("https://generativelanguage.googleapis.com/v1beta/models/"+MODEL+":generateContent",{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":key},body:JSON.stringify(body)}).then(function(r){return r.json().then(function(data){if(!r.ok){var msg=data&&data.error&&data.error.message||"Erro na API Gemini ("+r.status+").";throw new Error(msg)}return data})});
 }).then(function(data){
  var answer=data&&data.candidates&&data.candidates[0]&&data.candidates[0].content&&data.candidates[0].content.parts?data.candidates[0].content.parts.map(function(p){return p.text||""}).join("\n").trim():"Não recebi uma resposta válida do Gemini.";
  add("assistant",answer);
 }).catch(function(err){add("assistant","Não consegui responder: "+err.message+"\nConfira sua chave, conexão e limite gratuito da API.")})
 .finally(function(){busy=false;$("guriAiSend").disabled=false;$("guriAiSend").textContent="Enviar";$("guriAiInput").focus()});
}
$("guriAiForm").addEventListener("submit",function(e){e.preventDefault();send()});
window.addEventListener("guri:logout",function(){messages=[];uid="";close()});
if(window.currentUser){uid=currentUser.uid}
window.addEventListener("storage",function(e){if(e.key===KEY&&!e.newValue)$("guriAiKey").value=""});
render();
})();