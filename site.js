const menu = document.querySelector('.menu')
const nav = document.querySelector('nav')
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open))
  nav.classList.toggle('open',open)
}
menu.onclick = () => toggleMenu(!nav.classList.contains('open'))
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) toggleMenu(false)
})
document.addEventListener('keydown', e => {
  if(e.key === 'Escape' && nav.classList.contains('open')){
    toggleMenu(false)
    menu.focus()
  }
})

if(document.querySelector('.switch')){
  function switchReport(){
    const selected = location.hash === '#competitors' ? '#competitors' : '#audit'
    for(const link of document.querySelectorAll('.switch a')){
      const active = link.hash === selected
      document.querySelector(link.hash).hidden = !active
      if(active) link.setAttribute('aria-current','page')
      else link.removeAttribute('aria-current')
    }
  }
  document.querySelector('.switch').onclick = e => {
    const link = e.target.closest('a')
    if(!link) return
    e.preventDefault()
    history.pushState(null,'',link.hash)
    switchReport()
  }
  window.addEventListener('hashchange',switchReport)
  switchReport()
}
const form = document.querySelector('form')
if(form){
  const fields = form.elements
  const service = fields.service
  const url = fields.website_url
  const submit = form.querySelector('button')
  const statusBox = document.querySelector('[role=status]')
  const save = document.querySelector('.download')
  const descriptions = {
    free:'We’ll look for one issue on your site and suggest a practical fix.',
    audit:'Get a prioritised review of site performance, SEO and usability.',
    competitors:'Compare three to five businesses. Suggest competitors below or tell us your market and location.',
    complete:'Combine the website audit and competitor report in one action plan.',
    monthly:'Tell us which site changes and competitor offers you want to track.',
    question:'What can we help you with?'
  }
  const param = new URLSearchParams(location.search).get('service')
  const choice = ({seo:'audit',ci:'competitors'})[param] || param
  if(Object.hasOwn(descriptions,choice)) service.value = choice
  function configure(){
    const id = service.value
    document.querySelector('#scope').textContent = descriptions[id]
    document.querySelector('#rivals').hidden = !['competitors','complete','monthly'].includes(id)
    document.querySelector('#url').hidden = id === 'question'
    url.required = id !== 'question'
    url.disabled = !url.required
    fields.message.required = !url.required
    document.querySelector('#notes').textContent = url.required ? 'Anything else? (optional)' : 'Your question'
  }
  service.onchange = configure
  configure()
  url.oninput = () => url.setCustomValidity('')
  submit.disabled = false
  form.onsubmit = async e => {
    e.preventDefault()
    if(submit.disabled) return
    const data = Object.fromEntries(new FormData(form))
    if(url.required){
      try {
        const site = new URL(/^https?:\/\//i.test(url.value) ? url.value : 'https://' + url.value.trim())
        if(!/^[\w-]+(\.[\w-]+)+$/.test(site.hostname) || site.username || site.password || /:\/\//.test(site.pathname)) throw Error()
        data.website_url = site.origin + site.pathname
      } catch {
        url.setCustomValidity('Enter a website address such as example.co.uk')
        url.reportValidity()
        return
      }
    }
    if(document.querySelector('#rivals').hidden) delete data.competitors
    data.service = service.selectedOptions[0].textContent
    data.your_business = data.website_url || ''
    data.message = [data.service,data.website_url,data.competitors,data.message].filter(Boolean).join('\n')
    if(save.href) URL.revokeObjectURL(save.href)
    save.href = URL.createObjectURL(new Blob([[data.name,data.email,data.message].join('\n')],{type:'text/plain'}))
    save.hidden = false
    statusBox.textContent = 'Sending your request…'
    for(const control of fields) control.disabled = true
    try {
      const response = await fetch('https://script.google.com/macros/s/AKfycbzIJOm1qdHZukTk9BJkvYuLDuoLr0xelVjq0Ty8axcxGSoEBX7aQdr4ocnpEusMcdznGw/exec', {
        method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},
        body:JSON.stringify(data),signal:AbortSignal.timeout(20000)
      })
      const result = await response.json()
      if(!response.ok || ![true,'success'].includes(result.success ?? result.status ?? result.result)) throw Error()
      statusBox.textContent = 'Thank you. Your request was received. We’ll reply by email.'
      form.hidden = true
    } catch {
      statusBox.textContent = 'We couldn’t confirm delivery. Your request may have reached us. Save a copy below and try again later if you don’t hear from us.'
      for(const control of fields) control.disabled = false
      configure()
    }
  }
}
