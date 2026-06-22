export function showConfirm(message: string): Promise<boolean> {
  return new Promise(resolve => {
    const overlay = document.getElementById('dialog-overlay') as HTMLElement
    const msgEl = document.getElementById('dialog-message') as HTMLElement
    const confirmBtn = document.getElementById('dialog-confirm') as HTMLButtonElement
    const cancelBtn = document.getElementById('dialog-cancel') as HTMLButtonElement

    msgEl.textContent = message
    overlay.hidden = false

    function cleanup(result: boolean) {
      overlay.hidden = true
      confirmBtn.removeEventListener('click', onConfirm)
      cancelBtn.removeEventListener('click', onCancel)
      overlay.removeEventListener('click', onOverlay)
      resolve(result)
    }

    function onConfirm() { cleanup(true) }
    function onCancel() { cleanup(false) }
    function onOverlay(e: MouseEvent) {
      if (e.target === overlay) cleanup(false)
    }

    confirmBtn.addEventListener('click', onConfirm)
    cancelBtn.addEventListener('click', onCancel)
    overlay.addEventListener('click', onOverlay)

    confirmBtn.focus()
  })
}
