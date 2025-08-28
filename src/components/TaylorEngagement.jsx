import React, { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'

const W = 960
const H = 540

// Simple pixel-style character renderer using canvas drawing (no external assets)
function drawPixelChar(ctx, x, y, scale, palette){
  // palette: { skin, hair, dress, accent }
  // draw a simple blocky character
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  // body
  ctx.fillStyle = palette.dress
  ctx.fillRect(-8, -10, 16, 18)
  // head
  ctx.fillStyle = palette.skin
  ctx.fillRect(-6, -22, 12, 12)
  // hair (simple)
  ctx.fillStyle = palette.hair
  ctx.fillRect(-6, -24, 12, 6)
  // eyes
  ctx.fillStyle = palette.accent
  ctx.fillRect(-3, -18, 2, 2)
  ctx.fillRect(1, -18, 2, 2)
  ctx.restore()
}

export default function TaylorEngagement(){
  const canvasRef = useRef(null)
  const raf = useRef(null)
  const [scene, setScene] = useState('start') // start, walking, proposal, engaged
  const [step, setStep] = useState(0)
  const [animating, setAnimating] = useState(false)
  const pos = useRef({ x: 120, y: H - 110 })
  const targetX = useRef(120)
  const positions = [120, 260, 400, 540, 680, 820]
  const proposalIndex = positions.length - 1
  const proposalMusic = useRef(null)
  const audioCtx = useRef(null)
  const [showProposalUI, setShowProposalUI] = useState(false)
  const [engaged, setEngaged] = useState(false)
  const particles = useRef([])
  const bfAppear = useRef(false)

  // keyboard handler
  useEffect(()=>{
    function onKey(e){
      if (e.key === 'Enter'){
        if (scene === 'start'){
          setScene('walking')
          return
        }
        if (scene === 'walking' && !animating){
          // advance one step
          if (step < proposalIndex){
            moveToStep(step + 1)
          }
        }
      }
      // allow restart on Space after engaged
      if (e.key === ' ' && scene === 'engaged'){
        resetAll()
      }
    }
    window.addEventListener('keydown', onKey)
    return ()=> window.removeEventListener('keydown', onKey)
  }, [scene, step, animating])

  useEffect(()=>{
    const c = canvasRef.current
    if (!c) return
    const ctx = c.getContext('2d')
    // DPI
    const DPR = window.devicePixelRatio || 1
    c.width = W * DPR; c.height = H * DPR; c.style.width = W + 'px'; c.style.height = H + 'px'
    ctx.setTransform(DPR,0,0,DPR,0,0)

    let t = 0
    function loop(){
      raf.current = requestAnimationFrame(loop)
      // clear
      ctx.clearRect(0,0,W,H)
      drawBackground(ctx, t)
      drawPath(ctx)
      // garden area highlight
      drawGarden(ctx, positions[proposalIndex])
      // draw boyfriend if proposal stage reached
      if (bfAppear.current){
        drawBF(ctx, positions[proposalIndex] + 60, pos.current.y)
      }
      // draw Taylor
      drawPixelChar(ctx, pos.current.x, pos.current.y, 2.2, { skin: '#f6d9bd', hair: '#f7c6b8', dress: '#e11d48', accent: '#0ea5e9' })

      // particles
      for (let i = particles.current.length - 1; i >= 0; i--){
        const p = particles.current[i]
        ctx.save()
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife)
        ctx.fillStyle = p.color
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size, 0, Math.PI*2)
        ctx.fill()
        ctx.restore()
        p.vy += 0.12
        p.x += p.vx; p.y += p.vy; p.life -= 1
        if (p.life <= 0) particles.current.splice(i,1)
      }

      // HUD / overlays
      if (scene === 'start') drawStart(ctx)
      if (scene === 'walking') drawWalkingHint(ctx)
      if (scene === 'proposal') drawProposalOverlay(ctx)
      if (scene === 'engaged') drawEngagedOverlay(ctx)

      // simple walking interpolation
      if (animating){
        const dx = targetX.current - pos.current.x
        const stepMove = Math.sign(dx) * Math.min(Math.abs(dx), 6)
        pos.current.x += stepMove
        if (Math.abs(dx) <= 1){
          // reached
          pos.current.x = targetX.current
          setAnimating(false)
          // update step state
          setStep(s => {
            const ns = s + 1
            if (ns === proposalIndex){
              // trigger proposal
              setTimeout(()=>triggerProposal(), 350)
            }
            return ns
          })
        }
      }

      t++
    }
    raf.current = requestAnimationFrame(loop)
    return ()=> cancelAnimationFrame(raf.current)
  }, [scene, animating])

  function drawBackground(ctx, t){
    // arcade gradient
    const g = ctx.createLinearGradient(0,0,0,H)
    g.addColorStop(0, '#1e1b3a')
    g.addColorStop(0.5, '#3b1f5f')
    g.addColorStop(1, '#0f172a')
    ctx.fillStyle = g; ctx.fillRect(0,0,W,H)
    // grid lines for arcade vibe
    ctx.strokeStyle = 'rgba(255,255,255,0.02)'
    for (let i=0;i<20;i++){
      ctx.beginPath(); ctx.moveTo(0, H - i*20); ctx.lineTo(W, H - i*20); ctx.stroke()
    }
  }

  function drawPath(ctx){
    ctx.save()
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(0, H - 120, W, 120)
    // draw stepping tiles
    for (let i=0;i<positions.length;i++){
      const x = positions[i]
      ctx.fillStyle = i === step ? '#38b6ff' : 'rgba(255,255,255,0.06)'
      ctx.fillRect(x - 36, H - 98, 72, 60)
      // small flower markers except current
      ctx.fillStyle = 'rgba(255,192,203,0.9)'
      ctx.beginPath(); ctx.arc(x, H - 62, 6, 0, Math.PI*2); ctx.fill()
    }
    ctx.restore()
  }

  function drawGarden(ctx, x){
    ctx.save()
    // draw flower clusters
    for (let i = -1; i <= 1; i++){
      ctx.fillStyle = 'rgba(255,192,203,0.9)'
      ctx.beginPath(); ctx.arc(x + i*24, H - 80, 10, 0, Math.PI*2); ctx.fill()
      ctx.fillStyle = '#7c3aed'
      ctx.fillRect(x + i*24 - 2, H - 88, 4, 8)
    }
    ctx.restore()
  }

  function drawBF(ctx, x, y){
    drawPixelChar(ctx, x, y, 2.2, { skin: '#f6d9bd', hair: '#1f2937', dress: '#0f172a', accent: '#f59e0b' })
  }

  function drawStart(ctx){
    ctx.save()
    ctx.fillStyle = 'rgba(255,255,255,0.95)'
    ctx.font = '28px system-ui'
    ctx.textAlign = 'center'
    ctx.fillText('Press Enter to Walk to Recreate Something!', W/2, 120)
    ctx.font = '14px system-ui'
    ctx.fillStyle = 'rgba(255,255,255,0.6)'
    ctx.fillText('Tip: Press Enter once for each step. When Taylor reaches the garden the proposal will happen.', W/2, 150)
    ctx.restore()
  }

  function drawWalkingHint(ctx){
    ctx.save()
    ctx.fillStyle = 'rgba(255,255,255,0.9)'
    ctx.font = '18px system-ui'
    ctx.textAlign = 'center'
    ctx.fillText('Press Enter to take the next step', W/2, 120)
    ctx.restore()
  }

  function drawProposalOverlay(ctx){
    ctx.save()
    ctx.fillStyle = 'rgba(0,0,0,0.5)'
    ctx.fillRect(0,0,W,H)
    ctx.fillStyle = '#fff'
    ctx.font = '24px system-ui'
    ctx.textAlign = 'center'
    ctx.fillText("He walks up and kneels...", W/2, 120)
    ctx.restore()
  }

  function drawEngagedOverlay(ctx){
    ctx.save()
    ctx.fillStyle = 'rgba(255,255,255,0.95)'
    ctx.font = '32px system-ui'
    ctx.textAlign = 'center'
    ctx.fillText('YES! 💍 Forever & Always', W/2, 120)
    ctx.restore()
  }

  function moveToStep(i){
    if (i <= step || i >= positions.length) return
    setAnimating(true)
    targetX.current = positions[i]
  }

  function triggerProposal(){
    setScene('proposal')
    bfAppear.current = true
    setTimeout(()=>{
      setShowProposalUI(true)
      // start proposal music (user gesture happened on Enter)
      tryStartMusic()
    }, 700)
  }

  function tryStartMusic(){
    // create a simple looped 'waw' sound using WebAudio
    if (audioCtx.current) return
    try {
      const AC = window.AudioContext || window.webkitAudioContext
      audioCtx.current = new AC()
      const ctx = audioCtx.current
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(220, ctx.currentTime)
      gain.gain.setValueAtTime(0, ctx.currentTime)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      // simple pulsing
      let on = true
      proposalMusic.current = setInterval(()=>{
        const now = ctx.currentTime
        if (on){
          gain.gain.cancelScheduledValues(now)
          gain.gain.setValueAtTime(0.0001, now)
          gain.gain.exponentialRampToValueAtTime(0.25, now + 0.05)
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.7)
        }
        on = !on
      }, 900)
      // store nodes to stop later
      proposalMusic.osc = osc; proposalMusic.gain = gain
    } catch (err){
      console.warn('Audio failed:', err)
    }
  }

  function stopMusic(){
    try {
      if (proposalMusic.current) clearInterval(proposalMusic.current)
      if (proposalMusic.osc) proposalMusic.osc.stop()
      if (audioCtx.current) audioCtx.current.close()
    } catch(e){ }
    proposalMusic.current = null; audioCtx.current = null
  }

  function onClickYes(){
    setShowProposalUI(false)
    setScene('engaged')
    setEngaged(true)
    bfAppear.current = true
    // stop proposal music
    stopMusic()
    // ring animation -> spawn ring particle + confetti
    spawnConfetti(W/2, H/2, 120)
  }

  function spawnConfetti(x, y, n=60){
    for (let i=0;i<n;i++){
      particles.current.push({
        x: x + (Math.random()-0.5)*80,
        y: y + (Math.random()-0.5)*40,
        vx: (Math.random()-0.5)*6,
        vy: -Math.random()*8 - 2,
        life: 80 + Math.random()*60,
        maxLife: 80 + Math.random()*60,
        size: 3 + Math.random()*4,
        color: ['#fcd34d','#fb7185','#60a5fa','#34d399'][Math.floor(Math.random()*4)]
      })
    }
  }

  function resetAll(){
    setScene('start'); setStep(0); pos.current.x = positions[0]; targetX.current = positions[0]; setAnimating(false); particles.current = []
    bfAppear.current = false; setShowProposalUI(false); setEngaged(false); stopMusic()
  }

  return (
    <div className="relative rounded-3xl border border-sky-200 bg-white/5 backdrop-blur-xl shadow-2xl overflow-hidden">
      <canvas ref={canvasRef} className="block w-full" width={W} height={H} />

      {/* Proposal UI overlay */}
      {showProposalUI && scene === 'proposal' && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="bg-white/90 p-6 rounded-2xl shadow-xl text-center max-w-md">
            <h2 className="text-xl font-semibold">He kneels and speaks...</h2>
            <p className="mt-2 text-sm text-slate-700">"I wanted to make this moment perfect — Will you marry me?"</p>
            <div className="mt-4">
              <button onClick={onClickYes} className="px-6 py-2 bg-rose-500 text-white rounded-lg shadow">YES</button>
            </div>
          </div>
        </div>
      )}

      {/* bottom controls / info */}
      <div className="absolute left-4 bottom-4 text-xs text-white/90">
        <div>Scene: {scene} &nbsp; Step: {step}/{proposalIndex}</div>
        <div className="mt-2 text-xxs">Press Enter to start / advance. After proposal, click YES to accept.</div>
      </div>

      {/* Restart button when engaged */}
      {scene === 'engaged' && (
        <div className="absolute right-4 bottom-4">
          <button onClick={resetAll} className="px-4 py-2 bg-white/90 rounded-md shadow">Replay</button>
        </div>
      )}
    </div>
  )
}
