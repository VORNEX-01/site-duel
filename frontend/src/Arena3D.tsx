import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { useEffect, useRef, useState } from 'react'

function ArenaScene({ youScore, rivalScore, visible }: { youScore:number; rivalScore:number; visible:boolean }) {
  const { invalidate } = useThree()
  useEffect(() => { if (visible) invalidate() }, [visible,invalidate])
  const heightA = Math.max(.35, youScore / 100 * 3.2)
  const heightB = Math.max(.35, rivalScore / 100 * 3.2)
  return <>
    <ambientLight intensity={1.3} />
    <directionalLight position={[4,7,5]} intensity={2.1} />
    <gridHelper args={[12,24,'#55524a','#34332f']} position={[0,-.03,0]} />
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.08,0]}><planeGeometry args={[12,12]} /><meshStandardMaterial color="#1a1a19" /></mesh>
    <mesh position={[-1.6,heightA/2,0]}><boxGeometry args={[1.25,heightA,1.25]} /><meshStandardMaterial color="#c99a2e" metalness={.4} roughness={.32} emissive="#5b3e0a" emissiveIntensity={.18} /></mesh>
    <mesh position={[1.6,heightB/2,0]}><boxGeometry args={[1.25,heightB,1.25]} /><meshStandardMaterial color="#e5482d" metalness={.35} roughness={.3} emissive="#5e180e" emissiveIntensity={.18} /></mesh>
    <OrbitControls enablePan={false} minDistance={5} maxDistance={10} minPolarAngle={.8} maxPolarAngle={1.7} />
  </>
}

export default function Arena3D({ youScore, rivalScore }: { youScore:number; rivalScore:number }) {
  const host = useRef<HTMLDivElement>(null)
  const [visible,setVisible] = useState(false)
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin:'120px' })
    if (host.current) observer.observe(host.current)
    return () => observer.disconnect()
  },[])
  return <div ref={host} className="arena-3d" aria-label="Interactive 3D duel arena">
    <Canvas frameloop={visible ? 'always' : 'never'} dpr={[1,1.5]} camera={{position:[0,4.8,7],fov:42}} gl={{antialias:true,alpha:false}}>
      <ArenaScene youScore={youScore} rivalScore={rivalScore} visible={visible} />
    </Canvas>
    <div className="arena-3d-labels"><b>YOU <strong>{youScore}</strong></b><span>VS</span><b>RIVAL <strong>{rivalScore}</strong></b></div>
    <span className="arena-3d-hint">DRAG TO ORBIT / SCROLL TO ZOOM</span>
  </div>
}
