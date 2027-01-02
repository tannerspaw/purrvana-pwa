// Both layouts share one toolbar and one YouTube player. No device volume changes.
const youtubeAudio=(()=>{
 const slider=$id('ytVolume'), mute=$id('ytMute'), warning=$id('ytWarning')
 const controls=[$id('ytToggle'),$id('ytTransport')]
 const timeline=$id('ytTimeline'), scrubber=$id('ytSeek')
 const elapsedLabel=$id('ytElapsed'), durationLabel=$id('ytDuration')
 let progressTimer, scrubbing=false, seekUntil=0
 function showTime(seconds){
  const label=timerLabel(seconds)
  elapsedLabel.textContent=label
  scrubber.setAttribute('aria-valuetext',label+' of '+durationLabel.textContent)
 }
 function syncTime(){
  if(!ready||!player.open||scrubbing||document.hidden||performance.now()<seekUntil)return
  const duration=controller.getDuration?.()
  const available=Number.isFinite(duration)&&duration>0&&!controller.getVideoData?.()?.isLive
  scrubber.disabled=!available
  scrubber.max=available?duration:1
  durationLabel.textContent=available?timerLabel(duration):'–:––'
  scrubber.value=available?controller.getCurrentTime()||0:0
  showTime(+scrubber.value)
 }
 function watchTime(){
  clearInterval(progressTimer)
  scrubbing=false
  if(!frame||!player.open)return
  syncTime()
  progressTimer=setInterval(syncTime,400)
 }
 function syncPanel(){
  const row=$id('ytLevelRow'), percent=$id('ytPercent')
  row.hidden=!player.open||!frame
  if(!row.hidden)row.append(slider,percent)
  else $id('minimizeVideo').before(slider,percent)
  watchTime()
 }
 scrubber.oninput=()=>{
  scrubbing=true
  showTime(+scrubber.value)
 }
 scrubber.onchange=()=>{
  scrubbing=false
  if(!ready||scrubber.disabled)return
  // Keep the preview steady while YouTube processes the seek.
  seekUntil=performance.now()+800
  try{controller.seekTo(+scrubber.value,true)}catch{playbackHint()}
 }
 scrubber.onpointercancel=scrubber.onblur=()=>{scrubbing=false}
 const key='purrvana.youtube.volume'
 let level=25, muted=false, frame, controller, ready=false, script
 let verifyTimer, loadTimer, noticeTimer
 try{
  const saved=JSON.parse(localStorage.getItem(key))
  if(Number.isInteger(saved?.level)&&saved.level>=1&&saved.level<=100){
   level=saved.level
   muted=saved.muted===true
  }
 }catch{}
 function render(){
  slider.value=muted?0:level
  $id('ytPercent').value=slider.value+'%'
  slider.setAttribute('aria-valuetext',muted?'Muted':level+'%')
  mute.innerHTML=icon(muted?'silent':'speaker')
  mute.setAttribute('aria-pressed',String(muted))
  mute.setAttribute('aria-label',muted?'Unmute YouTube':'Mute YouTube')
 }
 let resumeVideo=false
 const isActive=state=>state===1||state===3 // Playing or buffering
 function syncPlayback(state){
  syncTime()
  videoPlaying=state===1
  syncScreen()
  const active=isActive(state)
  if(state===1||state===0||state===-1)resumeVideo=false
  for(const button of controls){
   button.disabled=!ready
   button.innerHTML=icon(active?'pause':'play')
   button.setAttribute('aria-label',active?'Pause YouTube':'Play YouTube')
  }
 }
 function playbackHint(message="Tap the video itself to control playback."){
  if(!frame)return
  warning.textContent=message
  warning.hidden=false
  clearTimeout(noticeTimer)
  noticeTimer=setTimeout(()=>warning.hidden=true,4000)
 }
 function togglePlayback(){
  if(!ready)return
  resumeVideo=false
  try{
   const state=controller.getPlayerState()
   if(isActive(state))controller.pauseVideo()
   else controller.playVideo()
  }catch{playbackHint()}
 }
 for(const button of controls)button.onclick=togglePlayback
 play.addEventListener('click',()=>{
  if(!ready)return
  try{
   if(!playing){
    resumeVideo=isActive(controller.getPlayerState())
    if(resumeVideo)controller.pauseVideo()
   }else if(resumeVideo){
    resumeVideo=false
    controller.playVideo()
   }
  }catch{resumeVideo=false;playbackHint()}
 })
 const issue=$id('videoIssue'),reason=$id('videoReason')
 function loadIssue(message){
  if(!frame)return
  resumeVideo=false
  videoPlaying=false
  syncScreen()
  clearTimeout(loadTimer)
  clearTimeout(verifyTimer)
  loadTimer=null
  warning.hidden=true
  reason.textContent=message
  issue.hidden=false
  if(!player.open)playbackHint(message+' Open Music to retry.')
 }
 window.addEventListener('youtube-http-error',({detail})=>{
  if(frame&&detail.video===dock.dataset.track){
   loadIssue(detail.status===503?'YouTube is temporarily unavailable (HTTP 503). Try again later.':
    'Could not load YouTube (HTTP '+detail.status+').')
  }
 })
 $id('retryVideo').onclick=()=>{
  if(!frame)return
  if(!window.YT?.Player){script?.remove();script=null}
  dock.dataset.track=''
  selectTrack(current,false)
 }
 function fallback(){
  if(!frame)return
  warning.textContent='YouTube didn’t confirm the change. Try your device’s volume buttons.'
  warning.hidden=false
  clearTimeout(noticeTimer)
  noticeTimer=setTimeout(()=>warning.hidden=true,4500)
 }
 function apply(){
  if(!ready)return
  clearTimeout(verifyTimer)
  warning.hidden=true
  try{
   if(muted)controller.mute()
   else{
    controller.setVolume(level)
    controller.unMute()
   }
   verifyTimer=setTimeout(()=>{
    try{
     if(controller.isMuted()!==muted||(!muted&&controller.getVolume()!==level))fallback()
    }catch{fallback()}
   },900)
  }catch{fallback()}
 }
 function change(){
  render()
  try{localStorage.setItem(key,JSON.stringify({level,muted}))}catch{}
  if(ready)apply()

 }
 slider.oninput=()=>{
  muted=+slider.value===0
  if(!muted)level=+slider.value
  change()
 }
 mute.onclick=()=>{muted=!muted;change()}
 function readLabel(){
  const data=controller?.getVideoData?.()
  if(data?.video_id===tracks[current][0])labelVideo(tracks[current],data.title,data.author)
 }
 function connect(){
  if(!frame||controller||!window.YT?.Player)return
  const target=frame
  try{
   controller=new YT.Player(target,{events:{
    onReady:e=>{
     if(target!==frame)return
     if(loadTimer===null)issue.hidden=true
     controller=e.target
     ready=true
     syncPlayback(controller.getPlayerState?.())
     clearTimeout(loadTimer)
     apply()
     readLabel()
    },
    onStateChange:e=>{
     if(target!==frame)return
     syncPlayback(e.data)
     if(e.data===1){issue.hidden=true;apply();readLabel()}
    },
    onError:e=>{
     if(target!==frame)return
     const messages={
      100:'This video is unavailable.',
      101:'The owner does not allow embedded playback.',
      150:'The owner does not allow embedded playback.',
      153:'YouTube could not verify the player’s origin (error 153).'
     }
     loadIssue(messages[e.data]||'YouTube player error '+e.data+'.')

    },
    onAutoplayBlocked:()=>{
     if(target===frame)playbackHint('Tap Play in the video once. Then you can use Purrvana’s controls.')
    }
   }})
  }catch{loadIssue("YouTube controls could not start.")}
 }
 function attach(target){
  frame=target
  timeline.hidden=false
  syncPanel()
  controls[1].hidden=false
  syncPlayback(-1)
  loadTimer=setTimeout(()=>loadIssue('YouTube is taking longer than expected.'),15000)
  if(window.YT?.Player)return connect()
  if(script)return
  window.onYouTubeIframeAPIReady=connect
  script=document.createElement('script')
  script.src='https://www.youtube.com/iframe_api'
  script.onerror=event=>{
   if(event.target!==script)return
   script.remove()
   script=null
   if(issue.hidden)loadIssue('Could not load YouTube controls. Check your connection.')
  }
  document.head.append(script)
 }
 function detach(){
  issue.hidden=true
  clearInterval(progressTimer)
  scrubbing=false
  seekUntil=0
  timeline.hidden=true
  scrubber.disabled=true
  scrubber.value=0
  durationLabel.textContent='–:––'
  showTime(0)
  clearTimeout(verifyTimer)
  clearTimeout(loadTimer)
  clearTimeout(noticeTimer)
  warning.hidden=true
  const old=frame
  frame=null
  ready=false
  syncPanel()
  controls[1].hidden=true
  syncPlayback(-1)
  try{controller?.destroy()}catch{}
  controller=null
  old?.remove()
 }
 render()
 return {attach,detach,syncPanel}
})()
