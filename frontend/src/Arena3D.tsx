import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Float, OrbitControls, RoundedBox, Stars } from '@react-three/drei'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
const GOLD='#d2a43b', RED='#ef553b'
function Tower({position,score,color,glow,side}:{position:[number,number,number];score:number;color:string;glow:string;side:number}) {
 const ref=useRef<THREE.Group>(null),spin=useRef<THREE.Group>(null),height=1.15+score/100*2.35
 useFrame(({clock})=>{if(ref.current)ref.current.position.y=Math.sin(clock.elapsedTime*.8+side)*.045;if(spin.current)spin.current.rotation.y=clock.elapsedTime*.2*(side?-1:1)})
 return <group ref={ref} position={position}>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.055,0]}><circleGeometry args={[1.02,64]}/><meshBasicMaterial color={color} transparent opacity={.13}/></mesh>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.035,0]}><ringGeometry args={[.88,.96,64]}/><meshBasicMaterial color={color}/></mesh>
  <RoundedBox args={[.9,height,.82]} radius={.075} smoothness={4} position={[0,height/2,0]}><meshStandardMaterial color={color} metalness={.68} roughness={.22} emissive={glow} emissiveIntensity={.32}/></RoundedBox>
  {Array.from({length:6},(_,i)=><mesh key={i} position={[0,.22+i*(height-.3)/6,.416]}><boxGeometry args={[.52,.022,.012]}/><meshBasicMaterial color="#fff4dc" transparent opacity={.28+i*.08}/></mesh>)}
  <group ref={spin} position={[0,height+.16,0]}><mesh rotation={[Math.PI/2,0,0]}><torusGeometry args={[.66,.014,8,72]}/><meshBasicMaterial color={color}/></mesh><mesh><torusGeometry args={[.4,.009,8,64]}/><meshBasicMaterial color="#f4eee2"/></mesh></group>
  <pointLight position={[0,height+.35,0]} color={color} intensity={1.35} distance={4}/>
 </group>
}
function Track({beam}:{beam:React.RefObject<THREE.Group|null>}) {
 return <group>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.16,0]}><planeGeometry args={[22,22]}/><meshStandardMaterial color="#111510" roughness={.9} metalness={.18}/></mesh>
  <gridHelper args={[22,44,'#55482d','#242923']} position={[0,-.145,0]}/>
  {[3.65,4.15,4.7,5.25].map((radius,index)=><mesh key={radius} rotation={[-Math.PI/2,0,0]} position={[0,-.12+index*.002,0]}><torusGeometry args={[radius,index===1?.035:.012,8,128]}/><meshBasicMaterial color={index===1?GOLD:RED} transparent opacity={index===1?.8:.36}/></mesh>)}
  {Array.from({length:48},(_,i)=>{const a=i/48*Math.PI*2;return <mesh key={i} position={[Math.cos(a)*4.45,-.105,Math.sin(a)*4.45]} rotation={[0,-a,0]}><boxGeometry args={[.22,.018,.045]}/><meshBasicMaterial color={i%2?GOLD:RED} transparent opacity={.65}/></mesh>})}
  <group ref={beam}><mesh position={[0,.015,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[5.55,5.62,128,1,0,Math.PI*.34]}/><meshBasicMaterial color="#f2dfad" transparent opacity={.8} side={THREE.DoubleSide}/></mesh></group>
  {Array.from({length:12},(_,i)=>{const a=i/12*Math.PI*2;return <group key={i} position={[Math.cos(a)*6.1,0,Math.sin(a)*6.1]}><mesh position={[0,.72,0]}><cylinderGeometry args={[.035,.075,1.45,8]}/><meshStandardMaterial color="#555044" metalness={.7} roughness={.28}/></mesh><mesh position={[0,1.48,0]}><sphereGeometry args={[.075,12,8]}/><meshBasicMaterial color={i%2?RED:GOLD}/></mesh><pointLight position={[0,1.5,0]} color={i%2?RED:GOLD} intensity={.35} distance={2.3}/></group>})}
 </group>
}
function Scene({youScore,rivalScore,visible}:{youScore:number;rivalScore:number;visible:boolean}) {
 const {invalidate}=useThree(),group=useRef<THREE.Group>(null),beam=useRef<THREE.Group>(null)
 useEffect(()=>{if(visible)invalidate()},[visible,invalidate])
 useFrame(({clock})=>{if(group.current)group.current.rotation.y=Math.sin(clock.elapsedTime*.11)*.055;if(beam.current)beam.current.rotation.y=-clock.elapsedTime*.13})
 return <>
  <color attach="background" args={['#0d100d']}/><fog attach="fog" args={['#0d100d',10,21]}/>
  <ambientLight intensity={.62}/><directionalLight position={[4,8,5]} intensity={2.4} color="#fff2d4"/><pointLight position={[-5,4,-3]} intensity={2.2} color={GOLD}/><pointLight position={[5,3,2]} intensity={2} color={RED}/>
  <Stars radius={26} depth={18} count={220} factor={1.2} saturation={0} fade speed={.22}/><Track beam={beam}/>
  <group ref={group}><mesh rotation={[-Math.PI/2,0,0]} position={[0,-.105,0]}><torusGeometry args={[2.85,.018,8,96]}/><meshBasicMaterial color="#e7dfcc" transparent opacity={.28}/></mesh>
   <Tower position={[-1.8,0,.12]} score={youScore} color={GOLD} glow="#725018" side={0}/><Tower position={[1.8,0,-.12]} score={rivalScore} color={RED} glow="#6c1d13" side={1}/>
   <Float speed={1.1} rotationIntensity={.12} floatIntensity={.1}><mesh position={[0,.48,0]}><octahedronGeometry args={[.2,0]}/><meshStandardMaterial color="#f3eee2" emissive="#f3eee2" emissiveIntensity={1.2}/></mesh></Float>
   <mesh position={[0,.05,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.48,.012,8,64]}/><meshBasicMaterial color="#f2eee4" transparent opacity={.7}/></mesh></group>
  <OrbitControls enablePan={false} minDistance={6.2} maxDistance={10.5} minPolarAngle={.62} maxPolarAngle={1.55} autoRotate autoRotateSpeed={.18} enableDamping dampingFactor={.06}/>
 </>
}
export default function Arena3D({youScore,rivalScore}:{youScore:number;rivalScore:number}) {
 const host=useRef<HTMLDivElement>(null),[visible,setVisible]=useState(false)
 useEffect(()=>{const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting),{rootMargin:'140px'});if(host.current)observer.observe(host.current);return()=>observer.disconnect()},[])
 return <div ref={host} className="arena-3d" aria-label="Interactive 3D website duel stadium">
  <Canvas frameloop={visible?'always':'never'} dpr={[1,1.5]} camera={{position:[0,5.1,8.7],fov:38}} gl={{antialias:true,alpha:false,powerPreference:'high-performance'}}><Scene youScore={youScore} rivalScore={rivalScore} visible={visible}/></Canvas>
  <div className="arena-3d-labels"><b><i className="arena-live-dot"/><span>YOU</span><strong>{youScore}</strong></b><span>LIVE ARENA / FIVE ROUNDS</span><b><i className="arena-live-dot rival"/><span>RIVAL</span><strong>{rivalScore}</strong></b></div>
  <div className="arena-3d-center">SITE <span>DUEL</span><small>NO SHORTCUTS. JUST PROOF.</small></div><span className="arena-3d-hint">DRAG TO ORBIT <i>•</i> SCROLL TO ZOOM <i>•</i> LIVE ARENA</span>
 </div>
}
