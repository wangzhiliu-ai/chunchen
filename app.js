'use strict'
const $ = (s, root = document) => root.querySelector(s)
const all = (s, root = document) => [...root.querySelectorAll(s)]
const page = document.documentElement
const eng = () => page.lang === 'en'
const tr = (zh, en) => eng() ? en : zh
const menu = $('.menu'), nav = $('nav'), langButton = $('.language'), languages = $('#choices')
const inquiry = $('#inquiry'), fields = inquiry.elements
const assistant = $('#assistant'), draft = $('#draft'), ask = $('#ask input')
const email = $('#email').textContent
const title = document.title
const lanOptions = all('[data-en]').map(el => {
  const attribute = el.matches('option') ? null : el.matches('input,textarea') && !el.readOnly ? 'placeholder' : 'aria-label'
  return { el, attribute, zh: attribute ? el.getAttribute(attribute) : el.textContent }
})
function setLanguage(locale) {
  page.lang = locale
  document.title = tr(title, 'Chunchen Electronics | Chip sourcing and system integration in China')
  for (const {el, attribute, zh} of lanOptions) {
    const val = tr(zh, el.dataset.en)
    if (attribute) el.setAttribute(attribute, val)
    else el.textContent = val
  }
  ask.setAttribute('aria-label',ask.placeholder)
  all('[data-locale]').forEach(el=>el.setAttribute('aria-pressed', String(el.dataset.locale === locale)))
  all('input,textarea',inquiry).forEach(el=>el.setCustomValidity(''))
  updateHeader()
}
function setMenu(on) {
  menu.setAttribute('aria-expanded', String(on))
  nav.classList.toggle('open', on)
}
function setChoices(on) {
  langButton.setAttribute('aria-expanded', String(on))
  languages.hidden = !on
}
menu.onclick = () => setMenu(!nav.classList.contains('open'))
langButton.onclick = () => setChoices(languages.hidden)
all('[data-locale]').forEach(button => button.onclick = () => {
  setLanguage(button.dataset.locale)
  setChoices(false)
  langButton.focus({preventScroll:true})
})
document.addEventListener('click', event => {
  if (!event.target.closest('.locale')) setChoices(false)
  if (!event.target.closest('.menu')) setMenu(false)
})
document.addEventListener('keydown', event=>{
  if(event.key==='Escape') {
    if(!languages.hidden) langButton.focus()
    if(nav.classList.contains('open')) menu.focus()
    setMenu(false)
    setChoices(false)
  }
})
document.addEventListener('focusin', e=>{
  if (!e.target.closest('.locale')) setChoices(false)
  if (!e.target.closest('header')) setMenu(false)
})
const navLinks = all('nav a, .contact-btn')
const sections = navLinks.map(a=>$(a.hash))
const floating = $('.float')
function updateHeader() {
  const index = sections.findLastIndex(section => section.getBoundingClientRect().top <= innerHeight*.3)
  navLinks.forEach((link,i)=>{
    if (i === index) link.setAttribute('aria-current','location')
    else link.removeAttribute('aria-current')
  })
  floating.hidden = scrollY < $('.hero').offsetHeight*.88
}
addEventListener('scroll',updateHeader,{passive:true})
addEventListener('resize',updateHeader)
setLanguage('zh-CN')

const stories=all('.story'), scenes=all('.scene'), bars=all('.progress button')
let active = 0
function slide(i) {
  active = (i + stories.length) % stories.length
  stories.forEach((story,id)=>{
    story.hidden = active!==id
    scenes[id].classList.toggle('active', active===id)
    bars[id].setAttribute('aria-current',String(active===id))
  })
  $('.progress b').textContent = String(active+1).padStart(2,'0')
}
$('.prev').onclick=()=>slide(active-1)
$('.next').onclick=()=>slide(active+1)
bars.forEach((el,i)=>el.onclick=()=>slide(i))
$('.hero').addEventListener('keydown',event=>{
  if(event.key==='ArrowRight'||event.key==='ArrowLeft'){
    event.preventDefault()
    slide(active+(event.key==='ArrowRight'?1:-1))
    if(event.target.closest('.progress')) bars[active].focus()
  }
})
let start
$('.hero').addEventListener('touchstart',e=>start=e.touches.length===1?e.touches[0]:null,{passive:true})
$('.hero').addEventListener('touchend',e=>{
  if(!start) return
  const x=e.changedTouches[0].clientX-start.clientX
  const y=e.changedTouches[0].clientY-start.clientY
  if(Math.abs(x)>48 && Math.abs(x)>1.6*Math.abs(y)) slide(active+(x<0?1:-1))
  start=null
},{passive:true})

all('dialog').forEach(dialog=>{
  $('.close',dialog).onclick=()=>dialog.close()
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog) return
    const {top,right,bottom,left}=dialog.getBoundingClientRect()
    if(e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom)dialog.close()
  })
})
all('.service').forEach(el=>el.onclick=()=>el.nextElementSibling.showModal())
all('.request').forEach(el=>el.onclick=()=>{
  fields.topic.value=el.dataset.id
  el.closest('dialog').close()
})
$('.chat-contact').onclick=()=>assistant.close()

const preview=$('#draft textarea'), note=$('#draft .note')
const noteOriginal=note.innerHTML
all('input,textarea',inquiry).forEach(el=>el.oninput=()=>el.setCustomValidity(''))
inquiry.onsubmit = event=>{
  event.preventDefault()
  const name=fields.person.value.trim(), reply=fields.reply.value.trim(), message=fields.message.value.trim()
  if(!name||!message) {
    const invalid=name ? fields.message : fields.person
    invalid.setCustomValidity(tr('请填写有效内容。','Please enter a value.'))
    invalid.reportValidity()
    return
  }
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(reply) && !(/^[+\d()\s.\-]+$/.test(reply)&&/^\d{6,18}$/.test(reply.replace(/\D/g,'')))) {
    fields.reply.setCustomValidity(tr('请填写有效的电话或邮箱。','Please enter a valid phone or email address.'))
    fields.reply.reportValidity()
    return
  }
  const topic=fields.topic.selectedOptions[0].textContent
  const subject=tr('商务咨询 · ','Inquiry · ')+topic+' — '+name
  const body=[tr('春辰电子，您好！','Hello Chunchen Electronics,'),'',topic,message,'',name,reply].join('\r\n')
  preview.value=body
  note.innerHTML=noteOriginal
  const url='mailto:'+email+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body)
  $('#mailto').href=url
  if(url.length>1900) note.textContent=tr('邮件较长，建议复制全文到邮箱后再发送。','For long messages, copy the full text into your mail app before sending.')
  draft.showModal()
}
$('#copy').onclick=async()=>{
  let copied=false
  try{await navigator.clipboard.writeText(preview.value);copied=true}
  catch{
    preview.focus();preview.select()
    try{copied=document.execCommand('copy')}catch{}
  }
  note.textContent=copied?tr('询价内容已复制，请粘贴到邮箱并发送。','Copied. Paste the inquiry into your email and send.'):tr('已选中全文，请手动复制。','Text selected. Copy it manually.')
}

const answers=[
 [/联系|电话|邮箱|地址|工作时间|contact|phone|email|office|hours/i, '商务热线 023-8888-8888，邮箱 '+email+'。我们在重庆，工作时间为周一至周五 09:00–18:00。','In Chongqing, call +86 23 8888 8888 or email '+email+'. Office hours are 09:00–18:00 (UTC+8), Monday to Friday.'],
 [/报价|询价|价格|费用|多少钱|quote|cost|pric/i,'请准备型号、数量、期望交期和交付地点。如有物料清单，可在邮件中附上。点击下方“联系商务团队”生成询价邮件。','Please include part numbers, quantities, target dates and destination. You can attach your BOM in your mail app. Select “Contact our team” to prepare an inquiry.'],
 [/服务范围|业务范围|哪些地区|哪些地方|哪里配送|配送范围|覆盖范围|service area|where do you|coverage/i,'春辰电子服务中国境内的企业。请提供收货城市、器件型号和需求数量，方便商务团队核实交期。','We serve businesses within China. Please provide your delivery city, part numbers and quantities so our team can check lead times.'],
 [/仓储|配送|物流|运输|到货|合规|认证|shipping|delivery|freight|logistics|warehouse/i,'我们按批次备货，核对数量和出库单据，安排中国境内配送并跟踪签收。请提供收货城市和期望到货时间。','We prepare each batch, check dispatch documents and track deliveries within China. Please provide your delivery city and target date.'],
 [/集成|整机|BOM|integration|system/i,'可从整机需求或 BOM 清单开始，协助方案设计、器件选配、验证和统一供货，跟踪各批次的质量。','We use your equipment requirements or bill of materials to select parts, validate the design, consolidate deliveries and track quality by batch.'],
 [/国产|替代|chinese-made|alternatives/i,'我们可为国产芯片安排现货调配、提前备货和分批供货。评估替代方案时，请提供原型号、关键参数和应用要求。','We can arrange stock and scheduled deliveries of Chinese-made chips. To assess alternatives, please share the original part number, key specifications and application requirements.'],
 [/品类|型号|货源|现货|备货|库存|渠道|能供|components|stock|sources|available/i,'我们从中国境内的原厂、授权代理商和现货供应商采购主控、存储、功率、模拟及射频芯片。请提供型号与数量，由商务团队确认库存。','We source controllers, memory, power, analog and RF chips from suppliers within China. Please share your part numbers and quantities so we can check stock.'],
 [/采购|供货|调配|境内|国内|sourcing|purchase|supply|domestic/i,'我们在中国境内采购和调配芯片。确认型号、数量和交期后，我们会核实库存、匹配货源并安排分批交付。','We source and distribute chips within China. Once you confirm part numbers, quantities and deadlines, we check availability and schedule deliveries.'],
 [/你好|您好|^hi\b|hello/i,'您好！我们在中国境内提供芯片采购、配送与整机配套服务。您想了解哪一项？','Hello! Ask us about chip sourcing, delivery or system integration within China.']
]
const historyBox=$('.messages')
function say(text,question=false){
  const p=document.createElement('p')
  p.textContent=text
  if(question)p.className='question'
  historyBox.append(p)
  historyBox.scrollTop=historyBox.scrollHeight
}
function respond(q) {
  q=q.trim()
  if(!q)return
  say(q,true)
  const answer=answers.find(([regex])=>regex.test(q))
  say(answer?tr(answer[1],answer[2]):tr('春辰电子的服务范围为中国境内。其他问题请点击下方“联系商务团队”咨询。','Our services cover locations within China. For more information, select “Contact our team”.'))
  ask.value=''
}
all('.assistant').forEach(el=>el.onclick=()=>{
  assistant.showModal()
  historyBox.scrollTop=historyBox.scrollHeight
})
all('.topics button').forEach(el=>el.onclick=()=>respond(el.innerText))
$('#ask').onsubmit=e=>{e.preventDefault();respond(ask.value)}

