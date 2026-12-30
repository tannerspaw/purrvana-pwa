const savedRow=$id('savedRow'), removeTrack=$id('removeTrack')
const libraryNotice=$id('libraryNotice')
const builtInCount=tracks.length
let libraryDB=null
function transaction(mode,operation){
 return new Promise((resolve,reject)=>{
  const tx=libraryDB.transaction('tracks',mode)
  const request=operation(tx.objectStore('tracks'))
  tx.oncomplete=()=>resolve(request.result)
  tx.onabort=()=>reject(tx.error)
 })
}
function appendRecord(record,state){
 const source=record.video
 // Older libraries used the raw video ID as the label.
 if(record.video&&!record.author)record.name='Saved video '+(tracks.length-builtInCount+1)
 const labels=[record.name,record.author||'YouTube']
 const row=[source,...labels,{key:record.key,state}]
 tracks.push(row)
 if(record.video)row[3].videoRecord=record
 addOption(row,tracks.length-1)
 renderMatches()
 return row
}
const libraryReady=(async()=>{
 try{
  libraryDB=await new Promise((resolve,reject)=>{
   const request=indexedDB.open('purrvana-pwa-videos',1)
   request.onupgradeneeded=()=>request.result.createObjectStore('tracks',{keyPath:'key'})
   request.onsuccess=()=>resolve(request.result)
   request.onerror=()=>reject(request.error)
  })
  const rows=[]
  await new Promise((resolve,reject)=>{
   const tx=libraryDB.transaction('tracks','readonly')
   tx.onabort=()=>reject(tx.error)
   tx.oncomplete=resolve
   const cursor=tx.objectStore('tracks').openCursor()
   cursor.onsuccess=()=>{
    const item=cursor.result
    if(!item)return
    const record=item.value
    if(record.video)rows.push(record)
    item.continue()
   }
  })
  rows.sort((a,b)=>a.added-b.added).forEach(row=>appendRecord(row,'Saved on device'))
 }catch{
  libraryDB=null
  libraryNotice.textContent='Storage unavailable. New links will only last this session.'
 }
})()
function updateLibraryControls(){
 const info=tracks[current][3]
 savedRow.hidden=current<builtInCount
 removeTrack.textContent='Remove'
 removeTrack.disabled=info?.state==='Saving…'
 $id('saveState').textContent=info?.state||''
}
async function saveRecord(record,row){
 const info=row[3]
 try{
  await transaction('readwrite',store=>store.put(record))
  info.state='Saved on device'
 }catch{
  info.state='Session only'
  libraryNotice.textContent='Could not save '+record.name+'. Check available storage and try again.'
 }
 if(tracks[current]===row)updateLibraryControls()
}
function importRecord(record){
 const existing=tracks.find(row=>row[3]?.key===record.key)
 const row=existing||appendRecord(record,'Saving…')
 if(!existing||row[3].state==='Session only'){
  row[3].state='Saving…'
  record.added=Date.now()
  saveRecord(record,row)
 }
 return tracks.indexOf(row)
}
linkForm.onsubmit=async e=>{
 e.preventDefault()
 const u=new URL(videoUrl.value),host=u.hostname.replace(/^(www\.|m\.|music\.)/,'')
 const id=host==='youtu.be'?u.pathname.slice(1):host==='youtube.com'?(u.pathname==='/watch'?u.searchParams.get('v'):u.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1]):''
 if(!/^https?:$/.test(u.protocol)||!id||!/^[-\w]{11}$/.test(id)){msg.textContent='Enter a valid YouTube video link.';return}
 await libraryReady
 libraryNotice.textContent=''
 const preset=tracks.slice(0,builtInCount).findIndex(t=>t[0]===id)
 const index=preset>=0?preset:importRecord({key:'video:'+id,video:id,name:'Saved video'})
 linkForm.hidden=true
 linkForm.reset()
 selectTrack(index)
}
removeTrack.onclick=async()=>{
 const row=tracks[current],info=row[3]
 if(!info)return
 if(removeTrack.textContent==='Remove'){
  removeTrack.textContent='Confirm removal'
  return
 }
 removeTrack.disabled=true
 info.deleting=true
 try{
  if(info.state!=='Session only')await transaction('readwrite',store=>store.delete(info.key))
  const index=tracks.indexOf(row)
  if(current===index)selectTrack(0,false)
  if(current>index)current--
  tracks.splice(index,1)
  choice.remove(index)
  for(let i=index;i<tracks.length;i++)choice.options[i].value=i
  choice.value=current
  renderMatches()
  libraryNotice.textContent=''
 }catch{
  info.deleting=false
  libraryNotice.textContent='Could not remove this track. Please try again.'
 }
 updateLibraryControls()
}
player.addEventListener('close',updateLibraryControls)

// Refresh missing entries when Music opens, keeping startup offline.
function labelVideo(row,title,author){
 const info=row?.[3], record=info?.videoRecord
 const index=tracks.indexOf(row)
 if(!record||index<0||info.deleting||record.author)return
 if(typeof title!=='string'||typeof author!=='string'||!title.trim()||!author.trim())return
 row[1]=record.name=title.trim()
 row[2]=record.author=author.trim()
 choice.options[index].textContent=row[1]+' · '+row[2]
 if(row===tracks[current])refreshTrack()
 renderMatches()
 if(libraryDB&&info.state!=='Session only'){
  transaction('readwrite',store=>store.put(record)).catch(()=>{
   libraryNotice.textContent='The video name could not be saved. Your link is still available.'
  })
 }
}
async function lookupVideo(row){
 const info=row[3], record=info?.videoRecord
 if(!record||record.author||info.loading||info.deleting)return
 info.loading=true
 const abort=new AbortController()
 const timeout=setTimeout(()=>abort.abort(),9000)
 try{
  const url=location.origin==='https://appassets.androidplatform.net'
   ? '/metadata/'+record.video
   : 'https://www.youtube.com/oembed?'+new URLSearchParams({
      url:'https://www.youtube.com/watch?v='+record.video,format:'json'})
  const response=await fetch(url,{signal:abort.signal,credentials:'omit'})
  if(response.ok){
   const data=await response.json()
   labelVideo(row,data.title,data.author_name)
  }
 }catch{
  // Offline or restricted videos retain a readable numbered label.
 }finally{
  clearTimeout(timeout)
  info.loading=false
 }
}
async function refreshVideoLabels(){
 await libraryReady
 for(const row of tracks.slice(builtInCount)){
  if(!player.open)break
  await lookupVideo(row)
 }
}

// Keep the full playlist intact so filtering cannot affect playback or track indices.
const searchPanel=$id('librarySearch'),queryBox=$id('trackQuery'),results=$id('trackResults')
const searchButton=$id('findTrack')
function setSearch(open){
 searchPanel.hidden=!open
 $id('musicControls').hidden=open
 searchButton.setAttribute('aria-expanded',open)
 queryBox.value=''
 if(open)renderMatches()
 if(player.open)(open?queryBox:searchButton).focus()
 player.scrollTop=0
}
function searchText(value){
 return value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
}
function renderMatches(){
 if(searchPanel.hidden)return
 const terms=searchText(queryBox.value).trim().split(/\s+/)
 const list=document.createDocumentFragment()
 for(const row of tracks){
  const [id,title,artist]=row
  const text=searchText([title,artist].join(' '))
  if(!terms.every(term=>text.includes(term)))continue
  const button=document.createElement('button')
  const details=document.createElement('span'),name=document.createElement('strong')
  const credit=document.createElement('small'),source=document.createElement('small')
  name.textContent=title
  credit.textContent=artist
  details.append(name,credit)
  source.textContent=id==='local'?'Audio':'YouTube'
  button.append(details,source)
  if(row===tracks[current])button.setAttribute('aria-current','true')
  button.onclick=()=>{
   const index=tracks.indexOf(row)
   if(index>=0&&index!==current)selectTrack(index)
   setSearch(false)
  }
  list.append(button)
 }
 const count=list.childElementCount
 $id('resultCount').textContent=count?count+(count===1?' track':' tracks'):'No matching tracks'
 results.replaceChildren(list)
 results.scrollTop=0
}
searchButton.onclick=()=>setSearch(true)
$id('backToMusic').onclick=()=>setSearch(false)
queryBox.oninput=renderMatches
queryBox.onkeydown=e=>{
 if(e.key==='Enter'&&!e.isComposing){e.preventDefault();results.firstElementChild?.click()}
 if(e.key==='ArrowDown')results.firstElementChild?.focus()
}
player.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!searchPanel.hidden){
  e.preventDefault()
  e.stopPropagation()
  setSearch(false)
 }
})
player.addEventListener('close',()=>{if(!searchPanel.hidden)setSearch(false)})
