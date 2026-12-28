import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { getFirestore, collection, doc, addDoc, updateDoc, deleteDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

// COLE AQUI a configuração do seu projeto Firebase
const firebaseConfig = {
  apiKey: "AIzaSyAFVBFBCqkW9iwfIuxI9BKaWMcgJkeSsw8",
  authDomain: "organiza-359ff.firebaseapp.com",
  projectId: "organiza-359ff",
  storageBucket: "organiza-359ff.firebasestorage.app",
  messagingSenderId: "288125139479",
  appId: "1:288125139479:web:205a60ed1d55b367e7fa52",
  measurementId: "G-CRHN15JH5N"

};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const $ = id => document.getElementById(id);
const MESES = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];
const NOMES = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
const brl = v => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const limpo = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

let ano = new Date().getFullYear(), mes = new Date().getMonth();
let itens = [], editando = null, parar = null;
const chave = () => `${ano}-${String(mes + 1).padStart(2, "0")}`;
const colecao = () => collection(db, "usuarios", auth.currentUser.uid, "movimentacoes");
const ref = id => doc(colecao(), id);
const falhou = e => alert("Algo deu errado: " + e.message);

$("entrar").onclick = () => signInWithPopup(auth, new GoogleAuthProvider()).catch(falhou);
$("sair").onclick = () => signOut(auth);

onAuthStateChanged(auth, user => {
  $("login").hidden = !!user;
  $("app").hidden = !user;
  parar?.();
  itens = [];
  $("modal").close();
  desenhar();
  if (user) parar = onSnapshot(colecao(), s => {
    itens = s.docs.map(d => ({ id: d.id, ...d.data() }));
    desenhar();
  }, falhou);
});

function desenhar() {
  const k = chave();
  $("ano").textContent = ano;
  $("meses").innerHTML = MESES.map((m, i) => `<button data-m="${i}" class="${i === mes ? "ativo" : ""}">${m}</button>`).join("");
  const doMes = itens
    .filter(x => x.inicio === k || (x.repetir && x.inicio < k && k <= x.ate))
    .sort((a, b) => (a.tipo === "despesa") - (b.tipo === "despesa") || a.dia - b.dia);
  const soma = f => doMes.filter(f).reduce((s, x) => s + Math.round(x.valor * 100), 0) / 100;
  const ent = soma(x => x.tipo === "entrada");
  const pago = soma(x => x.tipo === "despesa" && x.pagos?.[k]);
  const pagar = soma(x => x.tipo === "despesa" && !x.pagos?.[k]);
  $("tEnt").textContent = brl(ent);
  $("tPagar").textContent = brl(pagar);
  $("tPago").textContent = `${brl(pago)} já pago`;
  $("rotSaldo").textContent = `Saldo de ${NOMES[mes]}`;
  $("tSaldo").textContent = brl(ent - pago);
  $("tSaldo").className = ent - pago < 0 ? "vermelho" : "verde";
  const ultimo = new Date(ano, mes + 1, 0).getDate();
  $("lista").innerHTML = doMes.map(x => {
    const e = x.tipo === "entrada", p = x.pagos?.[k];
    return `<li data-id="${x.id}">
      <span class="${e ? "verde" : "vermelho"}">${e ? "↗" : "↙"}</span>
      <div class="info">${limpo(x.desc)}${e ? '<span class="tag fix">Fixada</span>' : ""}${x.repetir ? '<span class="tag">Mensal</span>' : ""}
        <small>${limpo(x.cat)} · ${String(Math.min(x.dia, ultimo)).padStart(2, "0")} de ${MESES[mes].toLowerCase()}.</small></div>
      ${e ? "" : `<button data-a="pagar">${p ? "✔ Paga" : "○ Marcar paga"}</button>`}
      <b class="${e ? "verde" : "vermelho"}">${e ? "+" : "−"} ${brl(x.valor)}</b>
      <button data-a="editar" aria-label="Editar">✎</button><button data-a="apagar" aria-label="Apagar">🗑</button>
    </li>`;
  }).join("") || "<li><small>Nenhuma movimentação neste mês.</small></li>";
}

$("antes").onclick = () => { ano--; desenhar(); };
$("depois").onclick = () => { ano++; desenhar(); };
$("meses").onclick = e => { if (e.target.dataset.m) { mes = +e.target.dataset.m; desenhar(); } };

const form = $("form"), campos = form.elements;
const mostrarAte = () => $("campoAte").hidden = !campos.repetir.checked;
campos.repetir.onchange = mostrarAte;
$("fechar").onclick = () => $("modal").close();

function abrir(x) {
  editando = x || null;
  form.reset();
  $("tituloModal").textContent = x ? "Editar movimentação" : "Nova movimentação";
  if (x) for (const n of ["tipo","desc","valor","dia","cat"]) campos[n].value = x[n];
  campos.repetir.checked = !!x?.repetir;
  campos.ate.value = x?.ate || `${ano}-12`;
  mostrarAte();
  $("modal").showModal();
}
$("nova").onclick = () => abrir();

form.onsubmit = e => {
  e.preventDefault();
  const inicio = editando?.inicio || chave();
  const dados = {
    tipo: campos.tipo.value, desc: campos.desc.value.trim(), valor: +campos.valor.value,
    dia: +campos.dia.value, cat: campos.cat.value.trim() || "Geral",
    repetir: campos.repetir.checked, inicio,
    ate: campos.ate.value > inicio ? campos.ate.value : inicio
  };
  (editando ? updateDoc(ref(editando.id), dados) : addDoc(colecao(), { ...dados, pagos: {} })).catch(falhou);
  $("modal").close();
};

$("lista").onclick = e => {
  const acao = e.target.dataset.a;
  if (!acao) return;
  const x = itens.find(i => i.id === e.target.closest("li").dataset.id);
  if (acao === "editar") abrir(x);
  if (acao === "apagar" && confirm(x.repetir ? "Apagar de todos os meses?" : "Apagar?")) deleteDoc(ref(x.id)).catch(falhou);
  if (acao === "pagar") updateDoc(ref(x.id), { [`pagos.${chave()}`]: !x.pagos?.[chave()] }).catch(falhou);
};
