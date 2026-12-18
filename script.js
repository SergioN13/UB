(() => {
  "use strict";
  const KEY = "controleGanhos_v1";
  const $ = id => document.getElementById(id);
  const money = n => (Number(n)||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
  const num = id => Math.max(0, Number($(id).value) || 0);
  const today = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
  const dateBR = s => s ? new Date(s+"T12:00:00").toLocaleDateString("pt-BR") : "—";
  const monthNow = () => today().slice(0,7);
  const defaults = {settings:{name:"",bike:"",consumption:40,price:6.60,daily:80,weekly:400,monthly:1800,hours:4,reserve:0,reserveType:"fixed"},entries:[]};
  let db = load();
  function load(){try{const x=JSON.parse(localStorage.getItem(KEY));return x&&Array.isArray(x.entries)?{settings:{...defaults.settings,...x.settings},entries:x.entries}:structuredClone(defaults)}catch(e){return structuredClone(defaults)}}
  function save(){localStorage.setItem(KEY,JSON.stringify(db));}
  function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2400)}
  function calc(e){
    const gross=+e.uber+(+e.ninetyNine)+(+e.otherIncome), expenses=+e.fuel+(+e.otherExpenses)+(db.settings.reserveType==="fixed"?Math.min(+db.settings.reserve||0,gross):gross*(+db.settings.reserve||0)/100);
    const minutes=e.start&&e.end?(()=>{let [h,m]=e.start.split(":").map(Number),[eh,em]=e.end.split(":").map(Number);let v=eh*60+em-(h*60+m);return v<0?v+1440:v})():0;
    const hours=minutes/60, km=Math.max(0,+e.kmEnd-(+e.kmStart));
    return {gross,expenses,profit:gross-expenses,hours,km,perHour:hours?(gross-expenses)/hours:0,grossHour:hours?gross/hours:0,perRide:e.rides?gross/e.rides:0,fuelKm:km?+e.fuel/km:0};
  }
  function rating(c){if(c.gross===0)return "Sem dados";let goal=+db.settings.daily||0;if(c.profit<0)return "Dia ruim";if(goal&&c.gross>=goal*1.15&&c.profit>0)return "Excelente";if(goal&&c.gross>=goal)return "Dia bom";if(goal&&c.gross>=goal*.7)return "Razoável";return c.profit>0?"Razoável":"Dia ruim"}
  function getToday(){return db.entries.find(e=>e.date===today())}
  function sum(arr,key){return arr.reduce((a,e)=>a+(calc(e)[key]||0),0)}
  function setText(id,value){$(id).textContent=value}
  function nav(page){
    document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id==="page-"+page));
    document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
    if(page==="home")renderHome();if(page==="history")renderHistory();if(page==="reports")renderReports();
    window.scrollTo({top:0,behavior:"smooth"});
  }
  document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>nav(b.dataset.page)));
  document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>nav(b.dataset.go)));
  $("open-settings").addEventListener("click",()=>nav("settings"));
  function renderHome(){
    const e=getToday(),c=e?calc(e):{gross:0,expenses:0,profit:0,hours:0,km:0,perHour:0};
    setText("home-date",new Date().toLocaleDateString("pt-BR",{weekday:"long",day:"2-digit",month:"long"}));
    setText("today-profit",money(c.profit));setText("today-gross",money(c.gross));setText("today-expenses",money(c.expenses));setText("today-rating",rating(c));
    setText("metric-gross",money(c.gross));setText("metric-fuel",money(e?e.fuel:0));setText("metric-hour",money(c.perHour));setText("metric-rides",e?e.rides:0);setText("metric-hours",c.hours.toFixed(1).replace(".",",")+"h");setText("metric-km",c.km.toFixed(1).replace(".",",")+" km");
    const month=db.entries.filter(x=>x.date.startsWith(monthNow()));const mg=sum(month,"gross"),mp=sum(month,"profit"),mh=sum(month,"hours");
    setText("month-label",new Date().toLocaleDateString("pt-BR",{month:"long",year:"numeric"}));setText("month-gross",money(mg));setText("month-profit",money(mp));setText("month-average",money(month.length?mg/month.length:0));setText("month-hour",money(mh?mp/mh:0));setText("month-fuel",money(month.reduce((a,x)=>a+(+x.fuel||0),0)));
    const goal=+db.settings.daily||0,pct=goal?Math.min(100,c.gross/goal*100):0;$("goal-progress").style.width=pct+"%";setText("goal-label",money(goal));setText("goal-caption",goal?`${money(c.gross)} de ${money(goal)} — ${Math.round(pct)}% da meta`:"Defina sua meta diária nas configurações.");
    $("today-profit").style.color=c.profit<0?"var(--red)":"#fff";
  }
  const entryFields=["date","uber","ninetyNine","otherIncome","rides","fuel","otherExpenses","start","end","kmStart","kmEnd","notes"];
  function readForm(){return {id:$("edit-id").value||String(Date.now()),date:$("date").value,uber:num("uber"),ninetyNine:num("ninetyNine"),otherIncome:num("otherIncome"),rides:num("rides"),fuel:num("fuel"),otherExpenses:num("otherExpenses"),start:$("start").value,end:$("end").value,kmStart:num("kmStart"),kmEnd:num("kmEnd"),notes:$("notes").value.trim()}}
  function preview(){const e=readForm(),c=calc(e);setText("preview-gross",money(c.gross));setText("preview-expenses",money(c.expenses));setText("preview-profit",money(c.profit));setText("preview-hour",money(c.perHour))}
  entryFields.forEach(id=>$(id).addEventListener("input",preview));
  function resetForm(){ $("entry-form").reset();$("edit-id").value="";$("date").value=today();["uber","ninetyNine","otherIncome","rides","fuel","otherExpenses","kmStart","kmEnd"].forEach(id=>$(id).value=0);$("save-entry").textContent="Salvar lançamento";$("cancel-edit").classList.add("hidden");preview();}
  $("entry-form").addEventListener("submit",ev=>{
    ev.preventDefault();const e=readForm();if(!e.date){toast("Informe a data do lançamento.");return}if(e.kmEnd&&e.kmStart&&e.kmEnd<e.kmStart){toast("A quilometragem final não pode ser menor que a inicial.");return}
    if(e.start&&e.end&&e.start===e.end){toast("Confira os horários: início e fim estão iguais.");return}
    const old=db.entries.find(x=>x.date===e.date&&x.id!==e.id);
    if(old){if(!confirm("Já existe um lançamento para esta data. Deseja abrir o registro existente para editar?"))return;editEntry(old.id);return}
    const idx=db.entries.findIndex(x=>x.id===e.id);if(idx>=0)db.entries[idx]=e;else db.entries.push(e);
    db.entries.sort((a,b)=>b.date.localeCompare(a.date));save();resetForm();renderHome();toast("Fechamento salvo com sucesso.");nav("home");
  });
  $("cancel-edit").addEventListener("click",resetForm);
  function editEntry(id){const e=db.entries.find(x=>x.id===id);if(!e)return;nav("entry");$("edit-id").value=e.id;entryFields.forEach(k=>{if($(k))$(k).value=e[k]??""});$("save-entry").textContent="Atualizar lançamento";$("cancel-edit").classList.remove("hidden");preview()}
  function renderHistory(){
    const month=$("filter-month").value,from=$("filter-from").value,to=$("filter-to").value;
    const list=db.entries.filter(e=>(!month||e.date.startsWith(month))&&(!from||e.date>=from)&&(!to||e.date<=to)).sort((a,b)=>b.date.localeCompare(a.date));
    setText("history-count",`${list.length} ${list.length===1?"registro":"registros"}`);setText("history-profit",money(sum(list,"profit")));
    const root=$("history-list");root.innerHTML="";
    if(!list.length){root.innerHTML='<div class="empty-state">Ainda não há lançamentos neste período.<br>Registre seu primeiro fechamento para começar.</div>';return}
    list.forEach(e=>{const c=calc(e),item=document.createElement("article");item.className="history-item";const title=document.createElement("div");title.className="history-head";title.innerHTML=`<b>${dateBR(e.date)}</b><strong class="${c.profit<0?"negative":"positive"}">${money(c.profit)}</strong>`;const meta=document.createElement("div");meta.className="history-meta";meta.textContent=`Faturamento ${money(c.gross)} · Despesas ${money(c.expenses)} · ${c.hours.toFixed(1)}h · ${e.rides} corridas · ${rating(c)}`;const actions=document.createElement("div");actions.className="history-actions";const edit=document.createElement("button");edit.className="mini-btn";edit.textContent="Editar";edit.onclick=()=>editEntry(e.id);const del=document.createElement("button");del.className="mini-btn delete";del.textContent="Excluir";del.onclick=()=>{if(confirm("Excluir o lançamento de "+dateBR(e.date)+"?")){db.entries=db.entries.filter(x=>x.id!==e.id);save();renderHistory();renderHome();toast("Registro excluído.")}};actions.append(edit,del);item.append(title,meta,actions);root.append(item)})
  }
  ["filter-month","filter-from","filter-to"].forEach(id=>$(id).addEventListener("change",renderHistory));
  function periodEntries(){const p=$("report-period").value,now=new Date();let start="";if(p==="month")start=monthNow()+"-01";else if(p!=="all"){const d=new Date();d.setDate(d.getDate()-Number(p)+1);start=d.toISOString().slice(0,10)}return db.entries.filter(e=>!start||e.date>=start).sort((a,b)=>a.date.localeCompare(b.date))}
  function renderReports(){
    const arr=periodEntries(),gross=sum(arr,"gross"),profit=sum(arr,"profit"),hours=sum(arr,"hours"),fuel=arr.reduce((a,e)=>a+(+e.fuel||0),0),expenses=sum(arr,"expenses");
    setText("report-gross",money(gross));setText("report-profit",money(profit));setText("report-average",money(arr.length?gross/arr.length:0));setText("report-hour",money(hours?profit/hours:0));setText("report-fuel",money(fuel));setText("report-expense-pct",(gross?expenses/gross*100:0).toFixed(1).replace(".",",")+"%");
    setText("report-days",arr.length);setText("report-rides",arr.reduce((a,e)=>a+(+e.rides||0),0));setText("report-km",sum(arr,"km").toFixed(1).replace(".",",")+" km");
    const sorted=[...arr].sort((a,b)=>calc(b).profit-calc(a).profit);setText("report-best",sorted.length?`${dateBR(sorted[0].date)} · ${money(calc(sorted[0]).profit)}`:"—");setText("report-worst",sorted.length?`${dateBR(sorted[sorted.length-1].date)} · ${money(calc(sorted[sorted.length-1]).profit)}`:"—");
    const chart=$("chart");chart.innerHTML="";if(!arr.length){chart.innerHTML='<p class="empty-state">Sem lançamentos no período selecionado.</p>';return}
    const recent=arr.slice(-14),max=Math.max(1,...recent.map(e=>Math.max(calc(e).gross,Math.max(0,calc(e).profit))));
    recent.forEach(e=>{const c=calc(e),g=document.createElement("div");g.className="bar-group";const b1=document.createElement("div"),b2=document.createElement("div"),lab=document.createElement("small");b1.className="bar";b2.className="bar profit";b1.style.height=Math.max(2,c.gross/max*100)+"%";b2.style.height=Math.max(2,Math.max(0,c.profit)/max*100)+"%";lab.className="bar-label";lab.textContent=e.date.slice(8,10)+"/"+e.date.slice(5,7);g.append(b1,b2,lab);g.title=`${dateBR(e.date)}: ${money(c.gross)} faturado, ${money(c.profit)} líquido`;chart.append(g)})
  }
  $("report-period").addEventListener("change",renderReports);
  function sim(){const fuel=num("sim-fuel"),price=Math.max(.01,num("sim-price")),cons=Math.max(.1,num("sim-consumption")),income=num("sim-income"),liters=fuel/price,range=liters*cons,left=income-fuel;setText("sim-left",money(left));setText("sim-liters",liters.toFixed(2).replace(".",",")+" L");setText("sim-range",range.toFixed(0)+" km");setText("sim-break",money(fuel));setText("sim-percent",(income?fuel/income*100:0).toFixed(1).replace(".",",")+"%");$("sim-left").style.color=left<0?"var(--red)":"#fff"}
  ["sim-fuel","sim-price","sim-consumption","sim-income"].forEach(id=>$(id).addEventListener("input",sim));
  document.querySelectorAll("[data-amount]").forEach(b=>b.addEventListener("click",()=>{$("sim-fuel").value=b.dataset.amount;sim()}));
  function loadSettings(){const s=db.settings;const map={name:"setting-name",bike:"setting-bike",consumption:"setting-consumption",price:"setting-price",daily:"setting-daily",monthly:"setting-monthly",weekly:"setting-weekly",hours:"setting-hours",reserve:"setting-reserve",reserveType:"setting-reserve-type"};Object.entries(map).forEach(([k,id])=>$(id).value=s[k]??"")}
  $("settings-form").addEventListener("submit",e=>{e.preventDefault();db.settings={name:$("setting-name").value.trim(),bike:$("setting-bike").value.trim(),consumption:Math.max(.1,num("setting-consumption")),price:Math.max(.01,num("setting-price")),daily:num("setting-daily"),monthly:num("setting-monthly"),weekly:num("setting-weekly"),hours:num("setting-hours"),reserve:num("setting-reserve"),reserveType:$("setting-reserve-type").value};save();$("sim-consumption").value=db.settings.consumption;$("sim-price").value=db.settings.price;sim();renderHome();setText("settings-message","Configurações salvas.");toast("Configurações atualizadas.")});
  function download(name,content,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();URL.revokeObjectURL(url)}
  $("export-csv").addEventListener("click",()=>{const cols=["data","uber","ninetyNine","otherIncome","rides","start","end","kmStart","kmEnd","fuel","otherExpenses","gross","expenses","profit","hours","perHour","km","notes"];const rows=[cols.join(";"),...db.entries.map(e=>{const c=calc(e);return [e.date,e.uber,e.ninetyNine,e.otherIncome,e.rides,e.start,e.end,e.kmStart,e.kmEnd,e.fuel,e.otherExpenses,c.gross,c.expenses,c.profit,c.hours,c.perHour,c.km,e.notes].map(v=>`"${String(v??"").replace(/"/g,'""')}"`).join(";")})];download("controle-de-ganhos.csv","\uFEFF"+rows.join("\n"),"text/csv;charset=utf-8")});
  $("backup-json").addEventListener("click",()=>download("backup-controle-de-ganhos.json",JSON.stringify(db,null,2),"application/json"));
  $("restore-json").addEventListener("change",async ev=>{const file=ev.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());if(!data||!Array.isArray(data.entries)||!data.settings)throw Error();if(!confirm("A restauração substituirá os dados atuais. Deseja continuar?"))return;db={settings:{...defaults.settings,...data.settings},entries:data.entries};save();loadSettings();renderHome();renderHistory();renderReports();toast("Backup restaurado.")}catch(err){alert("Arquivo inválido. Selecione um backup JSON exportado pelo Controle de Ganhos.")}ev.target.value=""});
  $("clear-data").addEventListener("click",()=>{if(confirm("Tem certeza que deseja apagar TODOS os lançamentos? Recomenda-se baixar um backup antes.")){db.entries=[];save();renderHome();renderHistory();renderReports();toast("Todos os lançamentos foram apagados.")}});
  $("date").value=today();$("filter-month").value=monthNow();loadSettings();$("sim-consumption").value=db.settings.consumption;$("sim-price").value=db.settings.price;preview();sim();renderHome();
})();