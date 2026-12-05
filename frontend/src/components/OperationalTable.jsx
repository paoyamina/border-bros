import React,{useEffect,useRef,useState} from 'react';
import './OperationalTable.css';
export default function OperationalTable({children,style,label='Registros', ...props}){
 const viewport=useRef(null),top=useRef(null),track=useRef(null);
 const [overflow,setOverflow]=useState(false);
 useEffect(()=>{
  const view=viewport.current,bar=top.current,spacer=track.current;if(!view||!bar||!spacer)return;
  const measure=()=>{spacer.style.width=`${Math.max(bar.clientWidth,view.scrollWidth-view.clientWidth+bar.clientWidth)}px`;setOverflow(view.scrollWidth>view.clientWidth+1);if(Math.abs(bar.scrollLeft-view.scrollLeft)>1)bar.scrollLeft=view.scrollLeft;};
  const table=view.querySelector('table');const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(measure):null;observer?.observe(view);observer?.observe(bar);if(table)observer?.observe(table);
  window.addEventListener('resize',measure);measure();return()=>{observer?.disconnect();window.removeEventListener('resize',measure);};
 },[]);
 const scroll=(target,source)=>{if(target&&source&&Math.abs(target.scrollLeft-source.scrollLeft)>1)target.scrollLeft=source.scrollLeft;};
 const move=dir=>viewport.current?.scrollBy({left:dir*Math.max(150,viewport.current.clientWidth*.65),behavior:'smooth'});
 return <div className="bosse-ot" {...props}>
   <div className="bosse-ot-controls" hidden={!overflow}><button type="button" onClick={()=>move(-1)} aria-label={`Desplazar ${label} a la izquierda`}>←</button><div ref={top} className="bosse-ot-top" role="region" aria-label="Barra de desplazamiento horizontal superior" tabIndex={0} onScroll={()=>scroll(viewport.current,top.current)}><div ref={track} className="bosse-ot-track"/></div><button type="button" onClick={()=>move(1)} aria-label={`Desplazar ${label} a la derecha`}>→</button></div>
   <div ref={viewport} className="bosse-ot-viewport" style={style} role="region" aria-label={`Tabla de ${label}`} tabIndex={0} onScroll={()=>scroll(top.current,viewport.current)}>{children}</div>
 </div>;
}
