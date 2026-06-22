import { createContext, useContext, useState, useCallback, type ReactNode } from 'react'

type ConfirmFn = (message: string) => Promise<boolean>

const ConfirmContext = createContext<ConfirmFn>(null!)

export function useConfirm() {
  return useContext(ConfirmContext)
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ message: string; resolve: (v: boolean) => void } | null>(null)

  const confirm: ConfirmFn = useCallback((message: string) => {
    return new Promise<boolean>(resolve => {
      setState({ message, resolve })
    })
  }, [])

  const handleClose = (result: boolean) => {
    state?.resolve(result)
    setState(null)
  }

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {state && (
        <div className="dialog-overlay" onClick={() => handleClose(false)}>
          <div className="dialog-box" onClick={e => e.stopPropagation()}>
            <div className="dialog-icon">!</div>
            <p className="dialog-message">{state.message}</p>
            <div className="dialog-actions">
              <button className="btn-dialog btn-dialog-cancel" onClick={() => handleClose(false)}>Cancelar</button>
              <button className="btn-dialog btn-dialog-confirm" onClick={() => handleClose(true)}>Confirmar</button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  )
}
