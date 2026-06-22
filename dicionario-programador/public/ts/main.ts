import { initDicionario } from './dicionario.js'
import { initTodo } from './todo.js'
import { initNotas } from './notas.js'

const accentPicker = document.getElementById('accent-picker') as HTMLInputElement

function applyAccent(color: string) {
  document.documentElement.style.setProperty('--primary', color)
  document.documentElement.style.setProperty('--primary-dim', color + '26')
}

accentPicker.addEventListener('input', () => {
  applyAccent(accentPicker.value)
  localStorage.setItem('dicionario-accent', accentPicker.value)
})

const savedAccent = localStorage.getItem('dicionario-accent')
if (savedAccent) {
  accentPicker.value = savedAccent
  applyAccent(savedAccent)
}

const tabs = document.querySelectorAll('.tab-btn')
const contents = document.querySelectorAll('.tab-content')

tabs.forEach(btn => {
  btn.addEventListener('click', () => {
    const tab = btn.getAttribute('data-tab')
    tabs.forEach(b => b.classList.remove('active'))
    btn.classList.add('active')
    contents.forEach(c => c.classList.remove('active'))
    const target = document.getElementById(`tab-${tab}`)
    if (target) target.classList.add('active')
  })
})

document.addEventListener('DOMContentLoaded', () => {
  initDicionario()
  initTodo()
  initNotas()
})
