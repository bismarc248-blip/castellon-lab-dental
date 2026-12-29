const $ = (s) => document.querySelector(s);
const orderDialog = $("#orderDialog"), infoDialog = $("#infoDialog");
let orders = [];
try { orders = JSON.parse(localStorage.getItem("cld_orders") || "[]"); } catch { orders = []; }

function money(n){ return "C$ " + Number(n || 0).toLocaleString("es-NI",{minimumFractionDigits:2,maximumFractionDigits:2}); }
function render(){
  $("#ordersCount").textContent = orders.length;
  $("#processCount").textContent = orders.filter(o => !["Terminado","Entregado"].includes(o.status)).length;
  $("#doneCount").textContent = orders.filter(o => ["Terminado","Entregado"].includes(o.status)).length;
  $("#balanceTotal").textContent = money(orders.reduce((sum,o)=>sum + Math.max(0,Number(o.total)-Number(o.paid)),0));
  const list = $("#ordersList");
  if(!orders.length){ list.className="empty"; list.textContent="Todavía no hay órdenes registradas."; return; }
  list.className="";
  list.innerHTML = orders.slice().reverse().slice(0,8).map(o=>`
    <div class="order">
      <div><b>${escapeHtml(o.number)} · ${escapeHtml(o.patient)}</b>
      <small>${escapeHtml(o.client)} · ${escapeHtml(o.work)} · Saldo: ${money(Math.max(0,o.total-o.paid))}</small></div>
      <span class="badge">${escapeHtml(o.status)}</span>
    </div>`).join("");
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
$("#newOrderBtn").addEventListener("click",()=>orderDialog.showModal());
$("#closeDialog").addEventListener("click",()=>orderDialog.close());
$("#orderForm").addEventListener("submit",e=>{
  e.preventDefault();
  const f = new FormData(e.currentTarget);
  const next = orders.length + 1;
  orders.push({number:"CLD-"+String(next).padStart(4,"0"),client:f.get("client"),patient:f.get("patient"),work:f.get("work"),due:f.get("due"),total:Number(f.get("total")||0),paid:Number(f.get("paid")||0),status:f.get("status")});
  localStorage.setItem("cld_orders",JSON.stringify(orders));
  e.currentTarget.reset(); orderDialog.close(); render();
});
document.querySelectorAll("[data-module]").forEach(btn=>btn.addEventListener("click",()=>{
  $("#infoTitle").textContent=btn.dataset.module; infoDialog.showModal();
}));
$("#closeInfo").addEventListener("click",()=>infoDialog.close());
$("#okInfo").addEventListener("click",()=>infoDialog.close());
$("#menuBtn").addEventListener("click",()=>window.scrollTo({top:document.body.scrollHeight,behavior:"smooth"}));
if("serviceWorker" in navigator){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));}
render();