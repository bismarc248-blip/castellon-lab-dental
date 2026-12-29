const $ = s => document.querySelector(s);
const DBKEY = "cld_v2_data";
const blank = {orders:[],clients:[],inventory:[],expenses:[],employees:[]};
let db = load();
let currentType = "";

function load(){try{return {...blank,...JSON.parse(localStorage.getItem(DBKEY)||"{}")};}catch{return {...blank};}}
function save(){localStorage.setItem(DBKEY,JSON.stringify(db));render();}
function money(n){return "C$ "+Number(n||0).toLocaleString("es-NI",{minimumFractionDigits:2,maximumFractionDigits:2});}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function id(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7);}
function field(label,name,type="text",required=true,opts=[]){let input=type==="select"?`<select name="${name}" ${required?"required":""}>${opts.map(x=>`<option>${esc(x)}</option>`).join("")}</select>`:type==="textarea"?`<textarea name="${name}" ${required?"required":""}></textarea>`:`<input name="${name}" type="${type}" ${required?"required":""} ${type==="number"?'min="0" step="0.01"':""}>`;return `<label class="field">${label}${input}</label>`;}
function showForm(type){
 currentType=type; const cfg={
 order:["Nueva orden",[field("Clínica o dentista","client"),field("Paciente","patient"),field("Trabajo solicitado","work"),field("Fecha de entrega","due","date",false),`<div class="two">${field("Total (C$)","total","number")}${field("Anticipo (C$)","paid","number",false)}</div>`,field("Estado","status","select",true,["Recibido","Preparación","Producción","Revisión","Terminado","Entregado"])].join("")],
 client:["Nuevo cliente",[field("Nombre de clínica o dentista","name"),field("Teléfono","phone","tel",false),field("Dirección","address","textarea",false)].join("")],
 inventory:["Agregar material",[field("Material","name"),`<div class="two">${field("Existencia","qty","number")}${field("Unidad","unit","text",false)}</div>`,field("Nivel mínimo de alerta","min","number",false)].join("")],
 expense:["Registrar gasto",[field("Categoría","category","select",true,["Materiales","Combustible","Transporte","Mantenimiento","Otros"]),field("Descripción","description"),`<div class="two">${field("Monto (C$)","amount","number")}${field("Fecha","date","date")}</div>`,field("Método de pago","method","select",true,["Efectivo","Transferencia","Depósito","Otros"])].join("")],
 employee:["Agregar empleado",[field("Nombre completo","name"),field("Puesto o especialidad","role"),field("Teléfono","phone","tel",false),field("Salario (C$)","salary","number",false)].join(""))
 };
 $("#formTitle").textContent=cfg[type][0];$("#formFields").innerHTML=cfg[type][1];$("#formDialog").showModal();
}
function renderList(target,arr,mapper,empty){const el=$(target);el.innerHTML=arr.length?arr.slice().reverse().map(mapper).join(""):`<div class="empty">${empty}</div>`;}
function render(){
 const orders=db.orders, bal=orders.reduce((s,o)=>s+Math.max(0,Number(o.total)-Number(o.paid)),0);
 $("#ordersCount").textContent=orders.length;$("#processCount").textContent=orders.filter(o=>!["Terminado","Entregado"].includes(o.status)).length;
 $("#doneCount").textContent=orders.filter(o=>["Terminado","Entregado"].includes(o.status)).length;$("#balanceTotal").textContent=money(bal);
 $("#clientsCount").textContent=db.clients.length;$("#expensesCount").textContent=db.expenses.length;
 const orderCard=o=>`<div class="order"><div><b>${esc(o.number)} · ${esc(o.patient)}</b><small>${esc(o.client)} · ${esc(o.work)} · Saldo: ${money(o.total-o.paid)}</small></div><div class="record-actions"><span class="badge">${esc(o.status)}</span><button class="small-btn" data-detail="order:${o.id}">Ver</button></div></div>`;
 renderList("#ordersList",orders.slice(-8),orderCard,"Todavía no hay órdenes registradas.");
 const q=($("#orderSearch")?.value||"").toLowerCase();
 renderList("#allOrdersList",orders.filter(o=>[o.number,o.patient,o.client,o.work].join(" ").toLowerCase().includes(q)),orderCard,"No hay órdenes que mostrar.");
 renderList("#clientsList",db.clients,(x)=>`<div class="record"><div><b>${esc(x.name)}</b><small>${esc(x.phone||"Sin teléfono")} · ${esc(x.address||"")}</small></div></div>`,"Todavía no hay clientes.");
 renderList("#inventoryList",db.inventory,x=>`<div class="record"><div><b>${esc(x.name)}</b><small>${Number(x.qty)} ${esc(x.unit||"unidades")} · Mínimo: ${Number(x.min||0)}</small></div><span class="badge">${Number(x.qty)<=Number(x.min||0)?"Stock bajo":"Disponible"}</span></div>`,"Todavía no hay materiales.");
 renderList("#expensesList",db.expenses,x=>`<div class="record"><div><b>${esc(x.category)} · ${esc(x.description)}</b><small>${esc(x.date)} · ${esc(x.method)}</small></div><b>${money(x.amount)}</b></div>`,"Todavía no hay gastos.");
 renderList("#employeesList",db.employees,x=>`<div class="record"><div><b>${esc(x.name)}</b><small>${esc(x.role)} · ${esc(x.phone||"")}</small></div><b>${money(x.salary)}</b></div>`,"Todavía no hay empleados.");
 $("#reportSales").textContent=money(orders.reduce((s,x)=>s+Number(x.total),0));
 $("#reportPaid").textContent=money(orders.reduce((s,x)=>s+Number(x.paid),0));
 $("#reportExpenses").textContent=money(db.expenses.reduce((s,x)=>s+Number(x.amount),0));$("#reportBalance").textContent=money(bal);
}
$("#dataForm").addEventListener("submit",e=>{
 e.preventDefault();const d=Object.fromEntries(new FormData(e.currentTarget).entries());
 if(currentType==="order"){const total=Number(d.total||0),paid=Number(d.paid||0);if(paid>total){alert("El anticipo no puede ser mayor que el total.");return;}
 db.orders.push({id:id(),number:"CLD-"+String(db.orders.length+1).padStart(4,"0"),...d,total,paid});}
 else if(currentType==="inventory"){db.inventory.push({...d,qty:Number(d.qty||0),min:Number(d.min||0),id:id()});}
 else if(currentType==="expense"){db.expenses.push({...d,amount:Number(d.amount||0),id:id()});}
 else if(currentType==="client"){db.clients.push({...d,id:id()});}
 else if(currentType==="employee"){db.employees.push({...d,salary:Number(d.salary||0),id:id()});}
 save();e.currentTarget.reset();$("#formDialog").close();
});
function detailOrder(oid){
 const o=db.orders.find(x=>x.id===oid);if(!o)return;
 $("#detailTitle").textContent=`Orden ${o.number}`;
 $("#detailBody").innerHTML=`<p><b>Paciente:</b> ${esc(o.patient)}</p><p><b>Clínica:</b> ${esc(o.client)}</p><p><b>Trabajo:</b> ${esc(o.work)}</p><p><b>Entrega:</b> ${esc(o.due||"No indicada")}</p><p><b>Total:</b> ${money(o.total)}</p><p><b>Pagado:</b> ${money(o.paid)}</p><p><b>Saldo:</b> ${money(o.total-o.paid)}</p><p><b>Estado:</b> ${esc(o.status)}</p><div class="actions"><button class="secondary" id="changeStatus">Cambiar estado</button><button class="secondary" id="addPayment">Registrar pago</button><button class="secondary" id="printOrder">Imprimir</button></div>`;
 $("#detailDialog").showModal();
 $("#changeStatus").onclick=()=>{const st=prompt("Nuevo estado: Recibido, Preparación, Producción, Revisión, Terminado o Entregado",o.status);if(st&&["Recibido","Preparación","Producción","Revisión","Terminado","Entregado"].includes(st)){o.status=st;save();$("#detailDialog").close();}};
 $("#addPayment").onclick=()=>{const n=Number(prompt("Monto del pago recibido (C$):","0"));if(n>0&&o.paid+n<=o.total){o.paid+=n;save();$("#detailDialog").close();}else if(n>0)alert("El pago supera el saldo pendiente.");};
 $("#printOrder").onclick=()=>{const w=window.open("","_blank");w.document.write(`<h2>Castellón Lab Dental</h2><h3>Orden ${esc(o.number)}</h3><p>Clínica: ${esc(o.client)}</p><p>Paciente: ${esc(o.patient)}</p><p>Trabajo: ${esc(o.work)}</p><p>Total: ${money(o.total)}</p><p>Pagado: ${money(o.paid)}</p><p>Saldo: ${money(o.total-o.paid)}</p>`);w.document.close();w.print();};
}
document.addEventListener("click",e=>{const b=e.target.closest("[data-detail]");if(b){const [t,i]=b.dataset.detail.split(":");if(t==="order")detailOrder(i);}});
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".tab").forEach(x=>x.classList.remove("active"));document.querySelectorAll(".view").forEach(x=>x.classList.remove("active"));b.classList.add("active");$("#view-"+b.dataset.view).classList.add("active");}));
$("#newOrderBtn").onclick=$("#newOrderBtn2").onclick=()=>showForm("order");
$("#newClientBtn").onclick=()=>showForm("client");$("#newItemBtn").onclick=()=>showForm("inventory");$("#newExpenseBtn").onclick=()=>showForm("expense");$("#newEmployeeBtn").onclick=()=>showForm("employee");
$("#closeDialog").onclick=()=>$("#formDialog").close();$("#closeDetail").onclick=()=>$("#detailDialog").close();
$("#orderSearch").addEventListener("input",render);
$("#exportBtn").onclick=()=>{const blob=new Blob([JSON.stringify(db,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="respaldo-castellon-lab-dental.json";a.click();URL.revokeObjectURL(a.href);};
$("#importFile").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const data=JSON.parse(await f.text());if(!data||!Array.isArray(data.orders))throw Error();db={...blank,...data};save();alert("Respaldo restaurado en este navegador.");}catch{alert("El archivo no parece ser un respaldo válido.");}e.target.value="";};
$("#menuBtn").onclick=()=>document.querySelector(".tabs").scrollIntoView({behavior:"smooth"});
render();
