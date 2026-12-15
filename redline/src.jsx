import React,{useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {drive} from './src/drive'
function App(){
 const ref=useRef()
 useEffect(()=>{
 let state={progress:0,x:0,y:0,reduce:false,held:false,tick:()=>document.querySelector("main").dataset.ready="yes"}
 window.onscroll=()=>state.progress=scrollY/(document.documentElement.scrollHeight-innerHeight)
 drive(ref.current,state)
 },[])
 return <main style={{height:'1200vh'}}><canvas style={{position:'fixed',inset:0,width:'100%',height:'100%'}} ref={ref}/></main>
}
createRoot(document.getElementById('root')).render(<App/>)
