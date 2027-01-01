const $=s=>document.querySelector(s),all=s=>document.querySelectorAll(s)
const video=$('video'), motion=$('#motion'), preview=$('#preview'), modal=$('dialog')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let paused=reduced.matches || !!navigator.connection?.saveData
let visible=true, frame=0, x=0, y=0, targetX=0, targetY=0, last=0

function playback(){
 const idle=paused || document.hidden || !visible || modal.open
 $('.scene').classList.toggle('idle',idle)
 if(idle)video.pause()
 else video.play().catch(()=>{})
}
function effects(){
 document.documentElement.classList.toggle('paused',paused)
 motion.textContent=paused?'▶':'Ⅱ'
 motion.setAttribute('aria-label',paused?'Bật hiệu ứng':'Tạm dừng hiệu ứng')
 if(paused){
  cancelAnimationFrame(frame)
  x=y=targetX=targetY=frame=0
  preview.style.transform=''
 }
 playback()
}
motion.onclick=()=>{paused=!paused;effects()}
reduced.onchange=()=>{paused=reduced.matches;effects()}
document.addEventListener('visibilitychange',playback)
new IntersectionObserver(([e])=>{visible=e.isIntersecting;playback()}).observe($('.scene'))
const dust=document.createDocumentFragment()
for(let i=0;i<(innerWidth<760?12:32);i++){
 const dot=document.createElement('i')
 dot.style.left=Math.random()*100+'%'
 dot.style.animationDuration=6+Math.random()*12+'s'
 dot.style.animationDelay=-Math.random()*18+'s'
 dust.append(dot)
}
$('#dust').append(dust)
effects()

// Ease towards the pointer using elapsed time so high-refresh screens feel consistent.
function tilt(now){
 const weight=1-Math.exp(-Math.min(now-last,64)/95)
 last=now
 x+=(targetX-x)*weight
 y+=(targetY-y)*weight
 const resting=Math.abs(x-targetX)+Math.abs(y-targetY)<.006
 if(resting){x=targetX;y=targetY}
 preview.style.transform=x||y?'perspective(1400px) rotateX('+x+'deg) rotateY('+y+'deg)':''
 frame=resting?0:requestAnimationFrame(tilt)
}
function aim(a,b){
 if(paused||(!frame&&a===x&&b===y))return
 targetX=a;targetY=b
 if(!frame){last=performance.now();frame=requestAnimationFrame(tilt)}
}
let rect
preview.onpointerenter=()=>{rect=preview.getBoundingClientRect()}
preview.onpointermove=e=>{
 if(paused||e.pointerType!=='mouse')return
 rect??=preview.getBoundingClientRect()
 aim((.5-(e.clientY-rect.top)/rect.height)*3,((e.clientX-rect.left)/rect.width-.5)*4)
}
preview.onpointerleave=()=>aim(0,0)
function reset(){rect=null;aim(0,0)}
addEventListener('scroll',reset,{passive:true})
addEventListener('resize',reset)
const images=all('#preview img')
let selected=0
preview.onclick=()=>{
 $('dialog img').src=images[selected].src
 modal.showModal()
 playback()
}
modal.onclose=playback
modal.onclick=()=>modal.close()
all('.switch button').forEach((button,i)=>button.onclick=()=>{
 selected=i
 all('.switch button').forEach(b=>b.setAttribute('aria-pressed',b===button))
 preview.classList.toggle('profiles',i===1)
})
const observer=new IntersectionObserver(items=>items.forEach(e=>{
 if(e.isIntersecting){e.target.classList.add('reveal');observer.unobserve(e.target)}
}),{rootMargin:'0px 0px 48px'})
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
