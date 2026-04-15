"use client";

import { useEffect, useRef, useCallback } from "react";

// ─── Types ─────────────────────────────────────────────────────────────────────

interface Seg  { x1:number; y1:number; x2:number; y2:number }
interface Bolt { segs:Seg[]; alpha:number; born:number; life:number; ck:CK }
interface Spark{ x:number; y:number; vx:number; vy:number; born:number; life:number; size:number; ck:CK }
interface Wave { x:number; y:number; r:number; maxR:number; born:number; life:number; ck:CK }
type CK = "red"|"gold"|"teal"

const C:Record<CK,{b:string;g:string;c:string}> = {
  red : { b:"rgba(230,57,70,1)",   g:"rgba(230,57,70,1)",   c:"rgba(255,210,200,1)" },
  gold: { b:"rgba(255,209,102,1)", g:"rgba(255,209,102,1)", c:"rgba(255,248,215,1)" },
  teal: { b:"rgba(6,214,160,1)",   g:"rgba(6,214,160,1)",   c:"rgba(190,255,245,1)" },
}
const pickCK = (v:number):CK => {
  const r = Math.random()
  if(v>20){ return r<0.52?"red":r<0.78?"gold":"teal" }
  return r<0.68?"red":r<0.88?"gold":"teal"
}

// ─── Recursive fractal bolt builder ───────────────────────────────────────────

function buildBolt(
  x1:number, y1:number, x2:number, y2:number,
  depth:number, segs:Seg[], spread=0.42, branchP=0.45
){
  if(depth===0){ segs.push({x1,y1,x2,y2}); return }
  const dx=x2-x1, dy=y2-y1, d=Math.sqrt(dx*dx+dy*dy)
  const mx=(x1+x2)/2+(Math.random()-0.5)*spread*d
  const my=(y1+y2)/2+(Math.random()-0.5)*spread*d
  buildBolt(x1,y1,mx,my, depth-1,segs,spread,branchP)
  buildBolt(mx,my,x2,y2, depth-1,segs,spread,branchP)
  if(depth>=2&&Math.random()<branchP){
    const ang=Math.atan2(y2-y1,x2-x1)+(Math.random()-0.5)*1.35
    const len=d*(0.25+Math.random()*0.42)
    buildBolt(mx,my, mx+Math.cos(ang)*len, my+Math.sin(ang)*len, depth-2,segs,spread,branchP*0.5)
  }
}

// ─── Draw helpers ─────────────────────────────────────────────────────────────

function stroke(ctx:CanvasRenderingContext2D, segs:Seg[], alpha:number, lw:number, color:string, blur:number){
  if(segs.length===0) return
  ctx.beginPath()
  for(const s of segs){ ctx.moveTo(s.x1,s.y1); ctx.lineTo(s.x2,s.y2) }
  ctx.strokeStyle=color; ctx.lineWidth=lw; ctx.globalAlpha=alpha
  ctx.shadowColor=color; ctx.shadowBlur=blur
  ctx.stroke()
  ctx.shadowBlur=0; ctx.globalAlpha=1
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function CursorLight() {
  // Canvas
  const canvasRef = useRef<HTMLCanvasElement>(null)
  // Cursor DOM elements
  const dotRef    = useRef<HTMLDivElement>(null)   // exact position — core glow dot
  const ringRef   = useRef<HTMLDivElement>(null)   // lagged ring
  const outerRef  = useRef<HTMLDivElement>(null)   // very slow background blob

  // State
  const mouse   = useRef({x:-999,y:-999})
  const prev    = useRef({x:-999,y:-999})
  const lRing   = useRef({x:-999,y:-999})   // lerp for ring (fast)
  const lBlob   = useRef({x:-999,y:-999})   // lerp for blob (slow)
  const vel     = useRef(0)
  const visible = useRef(false)

  const bolts   = useRef<Bolt[]>([])
  const sparks  = useRef<Spark[]>([])
  const waves   = useRef<Wave[]>([])
  const trail   = useRef<{x:number;y:number;t:number}[]>([])

  const rafId      = useRef<number>(0)
  const lastBolt   = useRef<number>(0)
  const lastWave   = useRef<number>(0)
  const lastSpark  = useRef<number>(0)
  const reduced    = useRef(false)

  // ── Spawn helpers ──────────────────────────────────────────────────────────

  const addSparks = useCallback((x:number,y:number,n:number,ck:CK)=>{
    for(let i=0;i<n;i++){
      const ang=Math.random()*Math.PI*2, spd=1.2+Math.random()*4.5
      sparks.current.push({
        x,y,vx:Math.cos(ang)*spd,vy:Math.sin(ang)*spd-0.7,
        born:performance.now(), life:260+Math.random()*380,
        size:0.8+Math.random()*2.8, ck
      })
    }
    if(sparks.current.length>260) sparks.current=sparks.current.slice(-210)
  },[])

  const addBolt = useCallback((x:number,y:number,speed:number,ck?:CK)=>{
    const colorKey=ck??pickCK(speed)
    const depth=speed>24?4:3
    const ang=Math.random()*Math.PI*2
    const len=58+speed*3.2+Math.random()*90
    const tx=x+Math.cos(ang)*len, ty=y+Math.sin(ang)*len
    const segs:Seg[]=[]
    buildBolt(x,y,tx,ty,depth,segs)
    bolts.current.push({ segs, ck:colorKey, alpha:0.74+Math.random()*0.26, born:performance.now(), life:115+Math.random()*125 })
    addSparks(tx,ty,4+Math.floor(speed*0.38),colorKey)
    if(bolts.current.length>16) bolts.current.shift()
  },[addSparks])

  // ── Main RAF loop ──────────────────────────────────────────────────────────

  useEffect(()=>{
    reduced.current=window.matchMedia("(prefers-reduced-motion: reduce)").matches

    // Hide system cursor
    document.body.style.cursor="none"

    const show=(v:boolean)=>{
      visible.current=v
      if(dotRef.current)  dotRef.current.style.opacity=v?"1":"0"
      if(ringRef.current) ringRef.current.style.opacity=v?"1":"0"
    }

    const onMove=(e:MouseEvent)=>{
      if(!visible.current) show(true)
      prev.current={...mouse.current}
      mouse.current={x:e.clientX,y:e.clientY}
      const dx=mouse.current.x-prev.current.x, dy=mouse.current.y-prev.current.y
      vel.current=Math.min(Math.sqrt(dx*dx+dy*dy),70)
      trail.current.push({x:e.clientX,y:e.clientY,t:performance.now()})
      if(trail.current.length>38) trail.current.shift()
    }
    const onLeave=()=>show(false)
    const onEnter=()=>show(true)

    const onResize=()=>{
      const c=canvasRef.current
      if(c){ c.width=window.innerWidth; c.height=window.innerHeight }
    }

    document.addEventListener("mousemove",onMove)
    document.addEventListener("mouseleave",onLeave)
    document.addEventListener("mouseenter",onEnter)
    window.addEventListener("resize",onResize)
    onResize()

    // ── tick ──────────────────────────────────────────────────────────────
    const tick=()=>{
      if(reduced.current){ rafId.current=requestAnimationFrame(tick); return }

      const now=performance.now()
      const speed=vel.current

      // Lerp cursor layers
      lRing.current.x+=(mouse.current.x-lRing.current.x)*0.22
      lRing.current.y+=(mouse.current.y-lRing.current.y)*0.22
      lBlob.current.x+=(mouse.current.x-lBlob.current.x)*0.05
      lBlob.current.y+=(mouse.current.y-lBlob.current.y)*0.05

      // Size ring up with velocity
      const ringScale=1+Math.min(speed*0.018,0.55)

      if(dotRef.current)
        dotRef.current.style.transform=`translate3d(${mouse.current.x-7}px,${mouse.current.y-7}px,0)`
      if(ringRef.current)
        ringRef.current.style.transform=`translate3d(${lRing.current.x-24}px,${lRing.current.y-24}px,0) scale(${ringScale})`
      if(outerRef.current)
        outerRef.current.style.transform=`translate3d(${lBlob.current.x-520}px,${lBlob.current.y-520}px,0)`

      // Passive sparks dripping from cursor
      if(now-lastSpark.current>75){
        addSparks(mouse.current.x,mouse.current.y, 1+Math.floor(speed*0.12), "red")
        lastSpark.current=now
      }

      // Outward fractal bolts
      const interval=Math.max(35,108-speed*2.7)
      if(now-lastBolt.current>interval){
        const cnt=speed>30?3:speed>15?2:1
        for(let i=0;i<cnt;i++) addBolt(mouse.current.x,mouse.current.y,speed)
        lastBolt.current=now
      }

      // Shockwave rings
      if(speed>13&&now-lastWave.current>185){
        waves.current.push({
          x:mouse.current.x,y:mouse.current.y,r:6,maxR:88+speed*4.2,
          born:now,life:560, ck:pickCK(speed)
        })
        if(waves.current.length>8) waves.current.shift()
        lastWave.current=now
      }

      // Spark physics
      for(const s of sparks.current){ s.x+=s.vx; s.y+=s.vy; s.vy+=0.07; s.vx*=0.967; s.vy*=0.967 }

      // ── Canvas ──────────────────────────────────────────────────────────
      const canvas=canvasRef.current
      if(!canvas){ rafId.current=requestAnimationFrame(tick); return }
      const ctx=canvas.getContext("2d")
      if(!ctx){ rafId.current=requestAnimationFrame(tick); return }
      ctx.clearRect(0,0,canvas.width,canvas.height)
      ctx.lineCap="round"; ctx.lineJoin="round"

      // ── TRAIL LIGHTNING — cursor tail ─────────────────────────────────
      const tLen=trail.current.length
      if(tLen>=2){
        for(let i=1;i<tLen;i++){
          const p=trail.current[i-1], q=trail.current[i]
          const age=now-q.t
          if(age>600) continue
          const headFrac = i/tLen          // 0=oldest tail, 1=newest head
          const timeFade = 1 - age/600
          const alpha    = headFrac * timeFade
          if(alpha<0.015) continue

          const dx=q.x-p.x, dy=q.y-p.y
          const d=Math.sqrt(dx*dx+dy*dy)
          const depth=d>35?2:d>14?1:0
          const segs:Seg[]=[]
          buildBolt(p.x,p.y,q.x,q.y,depth,segs,0.32)

          // 3-layer trail lightning
          stroke(ctx,segs, alpha*0.40, 6,   "rgba(230,57,70,1)",   22)
          stroke(ctx,segs, alpha*0.80, 1.6, "rgba(230,57,70,1)",   9)
          stroke(ctx,segs, alpha*0.65, 0.6, "rgba(255,220,210,1)", 2)

          // Gold highlight on head segment
          if(i===tLen-1){
            stroke(ctx,segs, alpha*0.35, 3, "rgba(255,209,102,1)", 14)
          }
        }
      }

      // ── SHOCKWAVE RINGS ───────────────────────────────────────────────
      waves.current=waves.current.filter(w=>now-w.born<w.life)
      for(const w of waves.current){
        const t=(now-w.born)/w.life
        const r=w.r+(w.maxR-w.r)*Math.pow(t,0.44)
        const a=(1-t)*0.65
        ctx.beginPath(); ctx.arc(w.x,w.y,r,0,Math.PI*2)
        ctx.strokeStyle=C[w.ck].b; ctx.lineWidth=2*(1-t)
        ctx.globalAlpha=a; ctx.shadowColor=C[w.ck].g; ctx.shadowBlur=16
        ctx.stroke()
        if(r>22){
          ctx.beginPath(); ctx.arc(w.x,w.y,r*0.5,0,Math.PI*2)
          ctx.lineWidth=1.2*(1-t); ctx.globalAlpha=a*0.42; ctx.shadowBlur=8
          ctx.stroke()
        }
        ctx.shadowBlur=0; ctx.globalAlpha=1
      }

      // ── OUTWARD FRACTAL BOLTS ─────────────────────────────────────────
      bolts.current=bolts.current.filter(b=>now-b.born<b.life)
      for(const bolt of bolts.current){
        const t=(now-bolt.born)/bolt.life
        const fi=t<0.07?t/0.07:1
        const fo=t>0.28?1-(t-0.28)/0.72:1
        const a=bolt.alpha*fi*fo
        if(a<0.02) continue
        stroke(ctx,bolt.segs, a*0.33, 5.5, C[bolt.ck].b, 24)
        stroke(ctx,bolt.segs, a*0.72, 1.8, C[bolt.ck].b, 11)
        stroke(ctx,bolt.segs, a*0.55, 0.7, C[bolt.ck].c, 3)
      }

      // ── SPARKS ────────────────────────────────────────────────────────
      sparks.current=sparks.current.filter(s=>now-s.born<s.life)
      for(const s of sparks.current){
        const t=(now-s.born)/s.life
        const a=(1-t)*0.88
        ctx.beginPath()
        ctx.arc(s.x,s.y,Math.max(s.size*(1-t*0.55),0.3),0,Math.PI*2)
        ctx.fillStyle=C[s.ck].g; ctx.globalAlpha=a
        ctx.shadowColor=C[s.ck].g; ctx.shadowBlur=9
        ctx.fill()
        ctx.shadowBlur=0; ctx.globalAlpha=1
      }

      rafId.current=requestAnimationFrame(tick)
    }

    rafId.current=requestAnimationFrame(tick)
    return ()=>{
      document.body.style.cursor=""
      document.removeEventListener("mousemove",onMove)
      document.removeEventListener("mouseleave",onLeave)
      document.removeEventListener("mouseenter",onEnter)
      window.removeEventListener("resize",onResize)
      cancelAnimationFrame(rafId.current)
    }
  },[addBolt,addSparks])

  return <>
    {/* ── Background blob — very slow parallax ─────────────────────────── */}
    <div
      aria-hidden="true"
      style={{
        position:"fixed", inset:0, pointerEvents:"none", zIndex:0, overflow:"hidden",
      }}
    >
      <div ref={outerRef} style={{
        position:"absolute", top:0, left:0,
        width:"1040px", height:"1040px", borderRadius:"50%",
        background:"radial-gradient(circle, rgba(230,57,70,0.13) 0%, rgba(230,57,70,0.055) 33%, transparent 64%)",
        willChange:"transform", transform:"translate3d(-999px,-999px,0)",
      }}/>
    </div>

    {/* ── Canvas — trail + bolts + sparks + rings ───────────────────────── */}
    <canvas
      aria-hidden="true"
      ref={canvasRef}
      style={{ position:"fixed", inset:0, pointerEvents:"none", zIndex:1, overflow:"hidden" }}
    />

    {/* ── Cursor overlays — always on top ───────────────────────────────── */}
    <div aria-hidden="true" style={{ position:"fixed", inset:0, pointerEvents:"none", zIndex:9999 }}>

      {/* Outer lagged ring */}
      <div ref={ringRef} style={{
        position:"absolute", top:0, left:0,
        width:"48px", height:"48px",
        willChange:"transform",
        transform:"translate3d(-999px,-999px,0)",
        opacity:0, transition:"opacity 0.2s",
      }}>
        {/* Main ring */}
        <svg viewBox="0 0 48 48" fill="none" style={{
          position:"absolute", inset:0, width:"100%", height:"100%",
          animation:"cur-ring-pulse 1.8s ease-in-out infinite",
          filter:"drop-shadow(0 0 6px rgba(230,57,70,0.9))",
        }}>
          {/* 4-arc segmented ring with gaps */}
          <path d="M24 3 A21 21 0 0 1 45 24"  stroke="rgba(230,57,70,0.9)" strokeWidth="1.5" strokeLinecap="round"/>
          <path d="M45 24 A21 21 0 0 1 24 45" stroke="rgba(255,209,102,0.8)" strokeWidth="1.5" strokeLinecap="round"/>
          <path d="M24 45 A21 21 0 0 1 3 24"  stroke="rgba(230,57,70,0.9)" strokeWidth="1.5" strokeLinecap="round"/>
          <path d="M3 24 A21 21 0 0 1 24 3"   stroke="rgba(255,209,102,0.8)" strokeWidth="1.5" strokeLinecap="round"/>
          {/* Crosshair ticks */}
          <line x1="24" y1="8"  x2="24" y2="17" stroke="rgba(230,57,70,0.8)" strokeWidth="1" strokeLinecap="round"/>
          <line x1="24" y1="31" x2="24" y2="40" stroke="rgba(230,57,70,0.8)" strokeWidth="1" strokeLinecap="round"/>
          <line x1="8"  y1="24" x2="17" y2="24" stroke="rgba(230,57,70,0.8)" strokeWidth="1" strokeLinecap="round"/>
          <line x1="31" y1="24" x2="40" y2="24" stroke="rgba(230,57,70,0.8)" strokeWidth="1" strokeLinecap="round"/>
        </svg>

        {/* Slowly spinning outer dashed ring */}
        <svg viewBox="0 0 48 48" fill="none" style={{
          position:"absolute", inset:0, width:"100%", height:"100%",
          animation:"cur-ring-spin 4s linear infinite",
          opacity:0.4,
        }}>
          <circle cx="24" cy="24" r="23" stroke="rgba(230,57,70,0.6)" strokeWidth="0.8"
            strokeDasharray="3 7" strokeLinecap="round"/>
        </svg>
      </div>

      {/* Center glow dot — exact cursor position */}
      <div ref={dotRef} style={{
        position:"absolute", top:0, left:0,
        width:"14px", height:"14px", borderRadius:"50%",
        background:"radial-gradient(circle, #fff 0%, rgba(230,57,70,0.95) 45%, transparent 100%)",
        willChange:"transform",
        transform:"translate3d(-999px,-999px,0)",
        animation:"cur-dot-glow 1.2s ease-in-out infinite",
        opacity:0, transition:"opacity 0.2s",
      }}/>
    </div>
  </>
}
