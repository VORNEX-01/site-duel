import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Float, OrbitControls, RoundedBox, Stars } from '@react-three/drei'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'

function Tower({ position, score, color, glow, side }: { position:[number,number,number]; score:number; color:string; glow:string; side:number }) {
  const ref=useRef<THREE.Group>(null)
  const spin=useRef<THREE.Group>(null)
  const h=1.2+score/100*2.2
  useFrame(({clock})=>{if(ref.current)ref.current.position.y=Math.sin(clock.elapsedTime*.7+side)*.05;if(spin.current)spin.current.rotation.y=clock.elapsedTime*.16*(side?-1:1)})
  return <group ref={ref} position={position}>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.06,0]}><circleGeometry args={[.9,48]}/><meshBasicMaterial color={color} transparent opacity={.12}/></mesh>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.04,0]}><ringGeometry args={[.76,.82,48]}/><meshBasicMaterial color={color}/></mesh>
    <RoundedBox args={[.82,h,.76]} radius={.06} smoothness={3} position={[0,h/2,0]}><meshStandardMaterial color={color} metalness={.5} roughness={.24} emissive={glow} emissiveIntensity={.25}/></RoundedBox>
    {Array.from({length:5},(_,i)=><mesh key={i} position={[0,.24+i*(h-.4)/5,.39]}><boxGeometry args={[.38,.025,.02]}/><meshBasicMaterial color="#f1ede4" transparent opacity={.35+i*.1}/></mesh>)}
    <group ref={spin} position={[0,h+.12,0]}><mesh rotation={[Math.PI/2,0,0]}><torusGeometry args={[.58,.012,8,64]}/><meshBasicMaterial color={color}/></mesh><mesh><torusGeometry args={[.35,.009,8,48]}/><meshBasicMaterial color={color}/></mesh></group>
    <pointLight position={[0,h+.25,0]} color={color} intensity={1.1} distance={3.5}/>
  </group>
}
function Scene({youScore,rivalScore,visible}:{youScore:number;rivalScore:number;visible:boolean}) {
 const {invalidate}=useThree()
 const group=useRef<THREE.Group>(null)
 useEffect(()=>{if(visible)invalidate()},[visible,invalidate])
 useFrame(({clock})=>{if(group.current)group.current.rotation.y=Math.sin(clock.elapsedTime*.13)*.1})
 return <>
  <color attach="background" args={['#10120f']}/><fog attach="fog" args={['#10120f',8,18]}/>
  <ambientLight intensity={.8}/><directionalLight position={[4,7,5]} intensity={2.2} color="#fff4d9"/>
  <pointLight position={[-4,3,-2]} intensity={1.8} color="#c99a2e"/><pointLight position={[4,2,1]} intensity={1.6} color="#ef553c"/>
  <Stars radius={22} depth={10} count={130} factor={1.1} saturation={0} fade speed={.16}/>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.12,0]}><planeGeometry args={[18,18]}/><meshStandardMaterial color="#121411" roughness={.85} metalness={.18}/></mesh>
  <gridHelper args={[18,36,'#5b5139','#292b27']} position={[0,-.1,0]}/>
  <group ref={group}>
   <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.07,0]}><torusGeometry args={[3.8,.018,8,96]}/><meshBasicMaterial color="#a47b27" transparent opacity={.6}/></mesh>
   <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.065,0]}><torusGeometry args={[4.5,.012,8,96]}/><meshBasicMaterial color="#e04b34" transparent opacity={.5}/></mesh>
   <Tower position={[-1.8,0,.05]} score={youScore} color="#c99a2e" glow="#725018" side={0}/>
   <Tower position={[1.8,0,-.05]} score={rivalScore} color="#e5482d" glow="#6c1d13" side={1}/>
   <mesh position={[0,.12,0]}><octahedronGeometry args={[.22,0]}/><meshStandardMaterial color="#f3eee2" emissive="#f3eee2" emissiveIntensity={.8}/></mesh>
   <Float speed={1.3} rotationIntensity={.15} floatIntensity={.12}><mesh position={[-3.5,1.2,-1.6]}><icosahedronGeometry args={[.13,0]}/><meshBasicMaterial color="#c99a2e"/></mesh></Float>
   <Float speed={1.1} rotationIntensity={.18} floatIntensity={.16}><mesh position={[3.4,1.7,-1.2]}><octahedronGeometry args={[.16,0]}/><meshBasicMaterial color="#e5482d"/></mesh></Float>
  </group>
  <OrbitControls enablePan={false} minDistance={5.3} maxDistance={10} minPolarAngle={.65} maxPolarAngle={1.65} autoRotate autoRotateSpeed={.25}/>
 </>
}
export default function Arena3D({youScore,rivalScore}:{youScore:number;rivalScore:number}) {
 const host=useRef<HTMLDivElement>(null);const [visible,setVisible]=useState(false)
 useEffect(()=>{const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting),{rootMargin:'120px'});if(host.current)observer.observe(host.current);return()=>observer.disconnect()},[])
 return <div ref={host} className="arena-3d" aria-label="Interactive 3D duel arena">
  <Canvas frameloop={visible?'always':'never'} dpr={[1,1.5]} camera={{position:[0,4.3,7.5],fov:39}} gl={{antialias:true,alpha:false}}><Scene youScore={youScore} rivalScore={rivalScore} visible={visible}/></Canvas>
  <div className="arena-3d-labels"><b><i className="arena-live-dot"/> YOU <strong>{youScore}</strong></b><span>LIVE SCORE / 05 ROUNDS</span><b>RIVAL <strong>{rivalScore}</strong><i className="arena-live-dot rival"/></b></div>
  <div className="arena-3d-center">SITE <span>DUEL</span><small>PERFORMANCE ARENA</small></div>
  <span className="arena-3d-hint">DRAG TO ORBIT <i>·</i> SCROLL TO ZOOM <i>·</i> AUTO ROTATE</span>
 </div>
}