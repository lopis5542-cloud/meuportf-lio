// Pegamos o elemento da tela
const display = document.getElementById("display");

// Adiciona números e operadores na tela
function adicionar(valor) { display.value += valor; }

// Limpa toda a calculadora
function limpar() { display.value = ""; }

// Apaga o último caractere
 function apagar() { display.value = display.value.slice(0, -1); }
 
 // Faz o cálculo 
 function calcular() { try { display.value = eval(display.value); } catch (erro) { display.value = "Erro"; } }