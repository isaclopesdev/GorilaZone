// Adapted from Spell UI's CopyButton (MIT). See docs/SPELL_UI_LICENSE.txt.
import { useEffect, useRef, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import styles from './spell-ui.module.css'

export function CopyButton({ value, label }: { value: string; label: string }) {
  const [state, setState] = useState<'idle' | 'copying' | 'copied' | 'error'>('idle')
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false; clearTimeout(timer.current) }
  }, [])

  async function copy() {
    if (state === 'copying' || state === 'copied') return
    clearTimeout(timer.current)
    setState('copying')
    try {
      await navigator.clipboard.writeText(value)
      if (!mounted.current) return
      setState('copied')
      timer.current = setTimeout(() => setState('idle'), 2000)
    } catch {
      if (mounted.current) setState('error')
    }
  }

  return (
    <span className={styles.copyControl}>
      <button type="button" className={styles.copyButton}
        aria-label={state === 'copied' ? 'Matrícula copiada' : label}
        title={state === 'copied' ? 'Copiado!' : 'Copiar matrícula'}
        disabled={state === 'copying' || state === 'copied'} onClick={() => void copy()}>
        {state === 'copied' ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
      </button>
      <span role="status" className={state === 'error' ? styles.copyError : styles.srOnly}>
        {state === 'copied' ? 'Matrícula copiada.' : state === 'error' ? 'Não foi possível copiar. Selecione a matrícula e copie manualmente.' : ''}
      </span>
    </span>
  )
}
