// The highlighted version has separate gutters and line numbers. Only the
// contents of the code cells belong on the reader's clipboard.
const timers=new WeakMap<HTMLButtonElement,number>()
document.addEventListener('click',async event=>{
  const button=(event.target as Element)?.closest<HTMLButtonElement>('button.copy-btn')
  if(!button)return
  const block=button.closest('pre')?.querySelector('code')
  if(!block)return
  const lines=Array.from(block.querySelectorAll('.code:not(summary *)'))
  const source=lines.map(el=>el.textContent==='\n'?'':el.textContent).join('\n')
  if(!source)return
  clearTimeout(timers.get(button))
  button.classList.remove('success','copy-failed')
  let message:string
  try{
    await navigator.clipboard.writeText(source)
    button.classList.add('success')
    message='已复制'
  }catch{
    button.classList.add('copy-failed')
    message='无法复制，请手动选取代码'
  }
  button.title=message
  button.setAttribute('aria-label',message)
  timers.set(button,window.setTimeout(()=>{
    button.classList.remove('success','copy-failed')
    button.title='复制代码'
    button.setAttribute('aria-label','复制代码')
    timers.delete(button)
  },2300))
})
export {}
