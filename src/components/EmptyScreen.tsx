'use client';

export function EmptyScreen({onNavigate,text='먼저 나만의 여행을 만들어보세요.'}:{onNavigate:(p:string)=>void;text?:string}){return <div className="empty-state"><span className="ai-orb"/><h2>{text}</h2><p>부산의 새로운 장면이 기다리고 있어요.</p><button className="btn btn-primary" onClick={()=>onNavigate('/')}>부산 둘러보기</button></div>}
