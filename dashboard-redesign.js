/* Reorganiza ferramentas secundárias sem apagar dados nem remover seus controles. */
(function(){
 "use strict";
 function simplify(){
  var mine=document.getElementById("mine");
  if(!mine||document.getElementById("advancedTools"))return;
  var advanced=document.createElement("details");
  advanced.id="advancedTools";
  var summary=document.createElement("summary");
  summary.textContent="Mais ferramentas";
  var description=document.createElement("p");
  description.className="advanced-description";
  description.textContent="Metas, limite mensal, importação de extratos, contas e relatórios.";
  var content=document.createElement("div");
  content.className="advanced-content";
  advanced.appendChild(summary);
  advanced.appendChild(description);
  advanced.appendChild(content);
  var nodes=[];
  ["goalCard","budgetCard","statementImport","recurringCard","netWorthCard"].forEach(function(id){
   var node=document.getElementById(id);if(node&&node.parentNode===mine)nodes.push(node);
  });
  Array.prototype.forEach.call(mine.querySelectorAll(":scope > details"),function(node){
   if(node.id!=="statementImport"&&node!==advanced){
    var label=node.querySelector("summary");
    if(label&&/Relatórios e gráficos|Exportar/i.test(label.textContent))nodes.push(node);
   }
  });
  nodes.forEach(function(node){content.appendChild(node)});
  mine.appendChild(advanced);
  var tabs=document.getElementById("tb");
  if(tabs&&!document.getElementById("groupSwitchLabel")){
   var label=document.createElement("div");
   label.id="groupSwitchLabel";label.className="group-switch-label";
   var left=document.createElement("span");left.textContent="Seu grupo";
   var right=document.createElement("span");right.textContent="Selecione uma pessoa";
   label.appendChild(left);label.appendChild(right);tabs.parentNode.insertBefore(label,tabs);
  }
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",simplify,{once:true});
 else simplify();
})();
