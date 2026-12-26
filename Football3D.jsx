import React,{useEffect,useRef} from 'react';
import * as THREE from 'three';
const SHIRTS={real:0xf5f5f5,realblue:0x183e9c,portugal:0xc41c32,portugalblack:0x171b22};
const BOOTS={bootsblue:0x1875ec,bootsgold:0xe9bd3d,bootsred:0xe62e43,bootsblack:0x17191e};
const BALLS={ballclassic:[0xffffff,0x151d2b],ballgold:[0xffd24b,0xb87b0a],ballchampions:[0xf6f8ff,0x195ac2],ballportugal:[0xffffff,0xcc2036]};
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
export default function Football3D({equipped,phase='',shotKey=0,compact=false}){
 const mount=useRef(null),state=useRef(null),props=useRef({equipped,phase,shotKey});
 props.current={equipped,phase,shotKey};
 useEffect(()=>{
  const host=mount.current;if(!host)return;
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x102e56);
  const camera=new THREE.PerspectiveCamera(38,1,.1,100);camera.position.set(0,3.35,9.3);camera.lookAt(0,1.35,0);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;host.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xc9e7ff,0x314d32,2.1));const sun=new THREE.DirectionalLight(0xffffff,2.4);sun.position.set(-3,8,6);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);
  const mat=(c,rough=.8)=>new THREE.MeshStandardMaterial({color:c,roughness:rough});
  const green=mat(0x287a3e);const ground=new THREE.Mesh(new THREE.PlaneGeometry(35,25),green);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
  const lineMat=new THREE.MeshBasicMaterial({color:0xffffff});const fieldLine=new THREE.Mesh(new THREE.BoxGeometry(7,.015,.045),lineMat);fieldLine.position.set(0,.012,-2.5);scene.add(fieldLine);
  const goalMat=mat(0xfafafa);function bar(w,h,d,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),goalMat);m.position.set(x,y,z);scene.add(m)}
  bar(.08,2.5,.08,-2.15,1.25,-3.3);bar(.08,2.5,.08,2.15,1.25,-3.3);bar(4.38,.08,.08,0,2.5,-3.3);
  const net=new THREE.Group();for(let i=0;i<=12;i++){const x=-2.15+i*4.3/12;const g=new THREE.Mesh(new THREE.BoxGeometry(.012,2.45,.012),mat(0xa6c8dd));g.position.set(x,1.25,-3.37);net.add(g)}for(let i=0;i<=7;i++){const g=new THREE.Mesh(new THREE.BoxGeometry(4.3,.012,.012),mat(0xa6c8dd));g.position.set(0,i*2.45/7,-3.37);net.add(g)}scene.add(net);
  const root=new THREE.Group();root.position.set(-.65,0,1);scene.add(root);
  const skin=mat(0xe4aa82),hair=mat(0x51331f),shorts=mat(0x192a3b),socks=mat(0xf7f7f7);
  const shirtMat=mat(SHIRTS.real),bootsMat=mat(BOOTS.bootsblue);
  function mesh(parent,geo,material,x,y,z){const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m}
  mesh(root,new THREE.CapsuleGeometry(.29,.62,5,12),shirtMat,0,1.53,0);
  mesh(root,new THREE.BoxGeometry(.53,.32,.35),shorts,0,1.05,0);
  mesh(root,new THREE.SphereGeometry(.29,24,16),skin,0,2.25,.04);
  mesh(root,new THREE.SphereGeometry(.295,24,12,0,Math.PI*2,0,Math.PI*.48),hair,0,2.35,.04);
  const eyes=mat(0x202c36);for(const x of [-.105,.105])mesh(root,new THREE.SphereGeometry(.025,8,8),eyes,x,2.29,.3);
  const legs=[],arms=[];
  for(const side of [-1,1]){
   const hip=new THREE.Group();hip.position.set(side*.16,1.04,0);root.add(hip);
   mesh(hip,new THREE.CapsuleGeometry(.105,.47,4,10),skin,0,-.37,0);
   mesh(hip,new THREE.CylinderGeometry(.113,.108,.28,12),socks,0,-.76,0);
   mesh(hip,new THREE.BoxGeometry(.22,.15,.4),bootsMat,0,-.95,.12);legs.push(hip);
   const shoulder=new THREE.Group();shoulder.position.set(side*.36,1.91,0);root.add(shoulder);
   mesh(shoulder,new THREE.CapsuleGeometry(.09,.43,4,10),skin,side*.02,-.35,0);arms.push(shoulder);
  }
  // Number 7 on the back-facing part of the kit, drawn on an actual 3D plane.
  const labelCanvas=document.createElement('canvas');labelCanvas.width=128;labelCanvas.height=128;const ctx=labelCanvas.getContext('2d');ctx.fillStyle='white';ctx.font='bold 92px Arial';ctx.textAlign='center';ctx.fillText('7',64,95);const labelTexture=new THREE.CanvasTexture(labelCanvas);
  const seven=mesh(root,new THREE.PlaneGeometry(.26,.3),new THREE.MeshBasicMaterial({map:labelTexture,transparent:true,side:THREE.DoubleSide}),0,1.63,.304);
  const ballGroup=new THREE.Group();scene.add(ballGroup);const ballBase=mat(0xffffff,.5),ballAccent=mat(0x1c2433,.5);
  mesh(ballGroup,new THREE.SphereGeometry(.24,32,24),ballBase,0,0,0);
  for(let i=0;i<8;i++){const theta=i*Math.PI*2/8;const patch=mesh(ballGroup,new THREE.SphereGeometry(.245,10,8,theta,.46,.9,.42),ballAccent,0,0,0);patch.rotation.x=i*.44}
  ballGroup.position.set(.2,.25,1.7);
  let raf=0,lastShot=shotKey,shotAt=performance.now(),currentPhase=phase;
  function resize(){const w=Math.max(host.clientWidth,1),h=Math.max(host.clientHeight,1);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
  const ro=new ResizeObserver(resize);ro.observe(host);resize();
  function frame(now){raf=requestAnimationFrame(frame);const p=props.current;
   shirtMat.color.setHex(SHIRTS[p.equipped?.shirt]??SHIRTS.real);bootsMat.color.setHex(BOOTS[p.equipped?.boots]??BOOTS.bootsblue);
   const colors=BALLS[p.equipped?.ball]||BALLS.ballclassic;ballBase.color.setHex(colors[0]);ballAccent.color.setHex(colors[1]);
   if(p.shotKey!==lastShot||p.phase!==currentPhase){lastShot=p.shotKey;currentPhase=p.phase;shotAt=now}
   const t=(now-shotAt)/1000,goal=p.phase==='goal',save=p.phase==='save',action=goal||save;
   const running=action&&t<.72,step=running?Math.sin(t*23)*.63:Math.sin(now*.0018)*.025;
   root.position.x=-.65+(running?smooth(t/.65)*.75:action?.75:0);
   root.position.y=running?Math.abs(Math.sin(t*23))*.065:0;
   legs[0].rotation.x=step;legs[1].rotation.x=-step;
   arms[0].rotation.x=-step*.7;arms[1].rotation.x=step*.7;
   root.rotation.y=running?-.13:0;
   if(action&&t>=.66&&t<1.12){const swing=Math.sin((t-.66)/.46*Math.PI);legs[1].rotation.x=-1.05*swing;arms[0].rotation.x=-.4*swing}
   if(goal&&t>1.45){arms[0].rotation.z=-1.7;arms[1].rotation.z=1.7;root.position.y=Math.abs(Math.sin((t-1.45)*8))*.13}else{arms[0].rotation.z=0;arms[1].rotation.z=0}
   const flight=action?smooth((t-.88)/.85):0;
   ballGroup.position.set(.2+flight*(goal?.3:2.4),.25+(action?Math.sin(flight*Math.PI)*1.3:0),1.7-flight*5.2);
   if(action&&t>1.75&&goal){ballGroup.position.set(.5,.3,-3.35)}
   ballGroup.rotation.x=flight*11;ballGroup.rotation.z=flight*3;
   renderer.render(scene,camera)
  }
  raf=requestAnimationFrame(frame);state.current={renderer};
  return()=>{cancelAnimationFrame(raf);ro.disconnect();scene.traverse(o=>{if(o.geometry)o.geometry.dispose()});renderer.dispose();labelTexture.dispose();renderer.domElement.remove();state.current=null};
 },[]);
 return <div ref={mount} className={'football3d'+(compact?' compact':'')} role="img" aria-label="Trójwymiarowy piłkarz z wybranym strojem, korkami i piłką"/>;
}
