const $=s=>document.querySelector(s),all=s=>document.querySelectorAll(s)
const video=$('video'),motion=$('#motion'),preview=$('#preview'),modal=$('dialog')
let paused=matchMedia('(prefers-reduced-motion:reduce)').matches,visible=true
function playback(){
 if(paused||document.hidden||!visible)video.pause()
 else video.play().catch(()=>{})
}
function effects(){
 document.body.classList.toggle('paused',paused)
 motion.textContent=paused?'▶':'Ⅱ'
 motion.setAttribute('aria-label',paused?'Bật hiệu ứng':'Tạm dừng hiệu ứng')
 preview.removeAttribute('style')
 playback()
}
motion.onclick=()=>{paused=!paused;effects()}
document.addEventListener('visibilitychange',playback)
new IntersectionObserver(([e])=>{visible=e.isIntersecting;playback()}).observe($('.scene'))
for(let i=0;i<58;i++){
 const dot=document.createElement('i')
 dot.style.left=Math.random()*100+'%'
 dot.style.animationDuration=6+Math.random()*12+'s'
 dot.style.animationDelay=-Math.random()*18+'s'
 $('#dust').append(dot)
}
effects()
preview.onpointermove=e=>{
 if(paused||e.pointerType!=='mouse')return
 const r=preview.getBoundingClientRect()
 preview.style.setProperty('--x',(0.5-(e.clientY-r.top)/r.height)*5+'deg')
 preview.style.setProperty('--y',((e.clientX-r.left)/r.width-.5)*6+'deg')
}
preview.onpointerleave=()=>preview.removeAttribute('style')
preview.onclick=()=>{$('dialog img').src=$('#preview img').src;modal.showModal()}
modal.onclick=()=>modal.close()
all('.switch button').forEach((button,i)=>button.onclick=()=>{
 all('.switch button').forEach(b=>b.setAttribute('aria-pressed',b===button))
 const img=$('#preview img')
 img.src=i?'view2.png':'home.png'
 img.alt='AcousticForge · '+button.textContent
 if(!paused)img.animate([{opacity:.35},{opacity:1}],{duration:360})
})
const observer=new IntersectionObserver(items=>items.forEach(e=>{
 if(e.isIntersecting){e.target.classList.add('reveal');observer.unobserve(e.target)}
}))
all('article,#download,#faq').forEach(el=>observer.observe(el))
async function latest(){
 const repo='gbetokuon-stack/AcousticLauncher'
 const response=await fetch('https://api.github.com/repos/'+repo+'/releases/latest',{signal:AbortSignal.timeout(7000)})
 if(!response.ok)return
 const release=await response.json(),tag=release.tag_name
 if(!/^v\d+\.\d+\.\d+$/.test(tag)||release.prerelease||release.draft)return
 const files=['Setup','Portable'].map(type=>{
  const name='AcousticForge-'+type+'-'+tag.slice(1)+'.exe'
  const url='https://github.com/'+repo+'/releases/download/'+tag+'/'+name
  const asset=release.assets.find(a=>a.name===name&&a.browser_download_url===url&&a.size>0)
  return asset&&{type,url,size:(asset.size/1048576).toLocaleString('vi-VN',{maximumFractionDigits:1})+' MiB'}
 })
 if(files.some(f=>!f))return
 for(const f of files){
  all('[data-type='+f.type+']').forEach(a=>a.href=f.url)
  all('[data-size='+f.type+']').forEach(a=>a.textContent=f.size)
 }
 all('[data-version]').forEach(a=>a.textContent=tag)
}
latest().catch(()=>{})
