const icons={
 close:"M6 6l12 12M18 6L6 18",
 search:'M17 17l5 5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0',
 back:'M20 12H4m7-7-7 7 7 7',
 minimize:'M5 12h14',
 speaker:'M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6M19 6q6 6 0 12',
 silent:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',
 expand:'M4 10V4h6M14 4h6v6M20 14v6h-6M10 20H4v-6',
 home:'M3 10 12 3l9 7v10H15v-7H9v7H3Z',
 zoom:'M16 16l5 5M10.5 7v7M7 10.5h7M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0Z',
 pause:'M7 5h3v14H7zM14 5h3v14h-3z',
 music:'M9 17V6l11-3v11M9 10l11-3M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM20 14a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
 play:'M7 4l13 8-13 8Z',prev:'M6 5v14M18 5 8 12l10 7Z',next:'M18 5v14M6 5l10 7-10 7Z',
 add:'M12 4v16M4 12h16',link:'M9 15l6-6M7 12l-2 2a4 4 0 0 0 6 6l3-3M10 7l3-3a4 4 0 0 1 6 6l-2 2'
}
function icon(key){
 return '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" fill="'+(['play','pause','prev','next'].includes(key)?'currentColor':'none')+'"><path d="'+icons[key]+'"/></svg>'
}
document.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon))
function setView(close){
 home.setAttribute('aria-pressed',!close)
 near.setAttribute('aria-pressed',close)
}
function updatePause(){
 play.querySelector('i').innerHTML=icon(playing?'pause':'play')
 play.querySelector('span').textContent=playing?'Pause':'Resume'
 orb.setAttribute('aria-label',playing?'Pause breathing':'Resume breathing')
}
const prefs=document.getElementById('preferences')
function closeSheet(){
 if(prefs.open)prefs.close()
 if(settings.open)dismiss.click()
 if(player.open)player.close()
}
// Only the handle captures gestures. The sheet body keeps native scrolling.
for(const handle of document.querySelectorAll('.sheetHandle')){
 const sheet=handle.closest('dialog')
 let drag, motion
 function reset(){
  drag=null
  motion?.cancel()
  motion=null
  sheet.style.transform=''
 }
 sheet.addEventListener('close',reset)
 handle.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||motion)return
  handle.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,y:e.clientY,time:e.timeStamp}
 }
 handle.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  sheet.style.transform='translateY('+Math.max(0,e.clientY-drag.y)+'px)'
 }
 function release(e){
  if(drag?.id!==e.pointerId)return
  const distance=Math.max(0,e.clientY-drag.y)
  const fling=distance>=32 && distance>(e.timeStamp-drag.time)*0.65
  const dismiss=e.type==='pointerup' && (fling||distance>=Math.min(96,sheet.offsetHeight*0.25))
  drag=null
  const finish=()=>{
   reset()
   if(dismiss&&sheet.open)sheet.querySelector('.cross').click()
  }
  if(!distance||matchMedia('(prefers-reduced-motion: reduce)').matches)return finish()
  motion=sheet.animate([
   {transform:'translateY('+distance+'px)'},
   {transform:dismiss?'translateY(100%)':'translateY(0)'}
  ],{duration:165,easing:'ease-out',fill:'forwards'})
  motion.onfinish=finish
 }
 handle.onpointerup=handle.onpointercancel=handle.onlostpointercapture=release
}
shade.onclick=closeSheet
for(const button of [home,near])button.addEventListener('click',closeSheet)
// WebKit may treat focus moved by dialog.show() as keyboard focus after a tap.
document.addEventListener('pointerdown',()=>{
 document.documentElement.classList.add('pointer-focus')
},true)
document.addEventListener('keydown',event=>{
 if(!['Shift','Control','Alt','Meta'].includes(event.key))
  document.documentElement.classList.remove('pointer-focus')
},true)
document.addEventListener('keydown',event=>{
 if(event.key==='Escape')closeSheet()
})
function syncSheets(){
 sound.setAttribute('aria-expanded',player.open)
 openGuide.inert=session.inert=player.open||prefs.open
 youtubeAudio.syncPanel()
 if(!dock.hidden)setCompactVideo(!player.open)
}
player.addEventListener('close',syncSheets)
let current=0,streaming=false,ready=false,blocked=false
const localSong=new Audio()
localSong.loop=true
localSong.volume=.25
// The scene animates even when idle. Only an active guide or music needs the display.
let screenPort,videoPlaying=false
function syncScreen(){
 if(!screenPort)return
 const breathing=playing&&$id('breathUI').classList.contains('active')
 screenPort.postMessage(breathing||streaming||videoPlaying?'active':'idle')
}
if(location.origin==='https://appassets.androidplatform.net'){
 window.addEventListener('message',event=>{
  if(event.data!=='purrvana-screen'||(event.source&&event.source!==window)||!event.ports.length)return
  screenPort=event.ports[0]
  syncScreen()
 })
}
function addOption([id,title,artist],i){
 choice.add(new Option(title+' · '+artist,i))
}
tracks.forEach(addOption)
function refreshTrack(){
 syncScreen()
 const [,title,artist]=tracks[current]
 nowTitle.textContent=title
 byline.textContent=artist
 transport.innerHTML=icon(streaming?'pause':'play')
 transport.setAttribute('aria-label',streaming?'Pause music':'Play music')
}
function openMusic(){
 if(prefs.open)prefs.close()
 if(settings.open)dismiss.click()
 player.show()
 if(current===0&&loadBundledTrack)loadBundledTrack().catch(()=>{
  if(current===0)msg.textContent='Could not load the bundled track. Tap play to retry.'
 })
 refreshVideoLabels()
 syncSheets()
 placeVideo()
}
sound.onclick=()=>player.open?player.close():openMusic()
function timerLabel(t){
 const seconds=Math.floor(t||0)
 return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
}
function progress(){
 seek.max=localSong.duration||1
 seek.value=localSong.currentTime
 elapsed.textContent=timerLabel(localSong.currentTime)
 total.textContent=timerLabel(localSong.duration)
}
localSong.ontimeupdate=localSong.onloadedmetadata=progress
localSong.onplaying=()=>{streaming=!localSong.paused;refreshTrack()}
localSong.onpause=localSong.onended=localSong.onerror=localSong.onemptied=()=>{streaming=false;refreshTrack()}
seek.oninput=()=>{if(Number.isFinite(localSong.duration))localSong.currentTime=+seek.value}
musicSlider.oninput=()=>{
 musicSlider.nextElementSibling.value=musicSlider.value+'%'
 localSong.volume=+musicSlider.value/100
}
let initialSrc,loadBundledTrack,releaseBundledTrack
async function prepareLocal(row){
 if(row===tracks[0]&&!localSong.src)await loadBundledTrack()
}
let pendingPlay, resumeLocal=false
async function playSong(){
 resumeLocal=false
 const request=pendingPlay={}
 msg.textContent=''
 try{
  const row=tracks[current]
  if(!localSong.src)await prepareLocal(row)
  if(request===pendingPlay&&localSong.src)await localSong.play()
 }catch(e){
  if(request===pendingPlay&&e.name!=='AbortError')msg.textContent='Could not play the bundled track. Check your connection or browser audio support.'
 }finally{
  if(request===pendingPlay)pendingPlay=null
 }
}
transport.onclick=()=>localSong.paused?playSong():localSong.pause()
// The scene toggles playing first. Only resume music this control paused.
play.addEventListener('click',()=>{
 if(tracks[current][0]!=='local')return
 if(!playing){
  resumeLocal=!localSong.paused||!!pendingPlay
  pendingPlay=null
  localSong.pause()
 }else if(resumeLocal)playSong()
})
function selectTrack(i,autoplay=true){
 pendingPlay=null
 resumeLocal=false
 localSong.pause()
 localSong.removeAttribute('src')
 localSong.load()
 if(i!==0)releaseBundledTrack?.()
 seek.value=0
 elapsed.textContent=total.textContent='0:00'
 current=i
 updateLibraryControls()
 choice.value=i
 msg.textContent=''
 streaming=false
 refreshTrack()
 const id=tracks[i][0], online=id!=='local'
 if(online)lookupVideo(tracks[i])
 if(online && dock.dataset.track===id)return
 youtubeAudio.detach()
 dock.dataset.track=online?id:''
 dock.hidden=!online
 setCompactVideo(online&&!player.open)
 for(const el of [$id('localTimeline'),transport,musicSlider.closest('.volume')])el.hidden=online
 if(online){
  const frame=document.createElement('iframe')
  frame.title='YouTube player'
  frame.allow='autoplay; fullscreen; encrypted-media'
  const params=new URLSearchParams({playsinline:'1',enablejsapi:'1'})
  if(location.origin!=='null')params.set('origin',location.origin)
  frame.src='https://www.youtube.com/embed/'+id+'?'+params
  dock.append(frame)
  youtubeAudio.attach(frame)
  placeVideo()
 }else if(autoplay)playSong()
 else if(i!==0||player.open||!loadBundledTrack){
  prepareLocal(tracks[i]).catch(()=>{if(current===i)msg.textContent='Could not load this track.'})
 }
}

choice.onchange=()=>selectTrack(+choice.value)
prevSong.onclick=()=>selectTrack((current+tracks.length-1)%tracks.length)
nextSong.onclick=()=>selectTrack((current+1)%tracks.length)
refreshTrack()

// Keep the iframe mounted outside both sheets. Moving it between parents
// would reload the embed and discard the user's playback position.
const grip=$id('grip'), expandVideo=$id('expandVideo')
let videoPosition=null, videoDrag=null
const minimizeVideo=$id('minimizeVideo')
function setCompactVideo(compact){
 dirty=true
 dock.classList.toggle('compact',compact)
 const label=compact?'Restore video size':'Minimize video'
 minimizeVideo.setAttribute('aria-label',label)
 minimizeVideo.title=label
 minimizeVideo.innerHTML=icon(compact?'expand':'minimize')
 placeVideo()
}
minimizeVideo.onclick=()=>{
 if(player.open)player.close()
 else setCompactVideo(!dock.classList.contains('compact'))
}
function placeVideo(){
 if(dock.hidden)return
 const sheet=player.open||settings.open||prefs.open
 const wide=document.body.classList.contains('landscape')
 const active=!session.hidden
 const bodyRect=document.body.getBoundingClientRect()
 const gap=viewHeight<340?0:8
 const left=gap
 let right=viewWidth-dock.offsetWidth-gap
 let top=gap
 let bottom=nav.getBoundingClientRect().top-bodyRect.top-dock.offsetHeight-gap
 if(sheet){
  top=bottom=gap
  right=wide?left:(viewWidth-dock.offsetWidth)/2
 }else if(wide){
  right=Math.min(right,Math.floor(viewWidth*.54)-dock.offsetWidth)
 }else if(active){
  top=orb.getBoundingClientRect().bottom-bodyRect.top+4
  bottom=soundPanel.getBoundingClientRect().top-bodyRect.top-dock.offsetHeight-4
 }else{
  bottom=openGuide.getBoundingClientRect().top-bodyRect.top-dock.offsetHeight-gap
 }
 const x=sheet?right:videoPosition?.x??(wide?left:right)
 const y=sheet?top:videoPosition?.y??(active?bottom:top)
 dock.style.left=Math.max(left,Math.min(right,x))+'px'
 dock.style.top=Math.max(top,Math.min(bottom,y))+'px'
}
grip.onpointerdown=e=>{
 if(player.open||settings.open||prefs.open||!e.isPrimary)return
 grip.setPointerCapture(e.pointerId)
 videoDrag={x:e.clientX-dock.offsetLeft,y:e.clientY-dock.offsetTop}
}
grip.onpointermove=e=>{
 if(!videoDrag||!grip.hasPointerCapture(e.pointerId))return
 dirty=true
 videoPosition={x:e.clientX-videoDrag.x,y:e.clientY-videoDrag.y}
 placeVideo()
}
grip.onlostpointercapture=()=>videoDrag=null
expandVideo.onclick=openMusic
$id('stopVideo').onclick=()=>{
 selectTrack(0,false)
 videoPosition=null
}
const videoLayout=new ResizeObserver(placeVideo)
for(const el of [document.body,dock,orb,soundPanel,openGuide])videoLayout.observe(el)
for(const sheet of [player,settings])sheet.addEventListener('close',placeVideo)

// Both native apps serve this asset locally. Use a Blob URL for seekable playback
// even on WebViews that do not send range requests to the asset handler.
let pendingLoop
releaseBundledTrack=()=>{
 if(!initialSrc)return
 URL.revokeObjectURL(initialSrc)
 initialSrc=null
 pendingLoop=null
}
loadBundledTrack=()=>{
 if(!pendingLoop){
  pendingLoop=fetch('loop.ogg').then(response=>{
   if(!response.ok)throw new Error('Missing bundled track')
   return response.blob()
  }).then(blob=>{
   if(!blob.size)throw new Error('Empty bundled track')
   if(current!==0){pendingLoop=null;return}
   initialSrc=URL.createObjectURL(blob)
   localSong.src=initialSrc
  }).catch(error=>{
   pendingLoop=null
   throw error
  })
 }
 return pendingLoop
}
