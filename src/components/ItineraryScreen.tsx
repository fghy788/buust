'use client';
import { useEffect, useState } from 'react';
import type { Category, Itinerary, Place, Product, Stop } from '@/lib/types';
import { products, productsForRestaurant, findProduct, findPlace, formatSol } from '@/lib/data';
import { celebrityDetails } from '@/lib/celebrity-courses';
import { foodThemes } from '@/lib/catalog';
import { distanceToProduct, formatStopDistance, stopLocation, type StopDistance } from '@/lib/itinerary-distance';
import { useBuust } from '@/lib/store';
import { RouteMap } from './BusanMap';
import { RouteSnapshot } from './RouteSnapshot';
import { Icon } from './Icon';
import { MerchantOfferCard } from './MerchantOfferCard';
import { RouteDeleteButton } from './RouteDeleteButton';
import { AttractionPicker } from './AttractionPicker';
import { RouteCostSummary } from './RouteCostSummary';
import './itinerary-celebrity.css';
import './itinerary-distance.css';
import './voucher-flow.css';
import './itinerary-delete.css';
import './itinerary-attractions.css';
import './itinerary-avatar.css';

function attractionStop(place: Place): Stop {
 return {id:`visit-${crypto.randomUUID()}`,placeId:place.id,name:place.name,minutes:45,note:place.description,productIds:[]};
}

export function EmptyItineraryScreen({onNavigate}:{onNavigate:(path:string)=>void}) {
 const store=useBuust();
 const [adding,setAdding]=useState(false);
 function start(place:Place) {
  store.setCurrentRoute({id:`my-${crypto.randomUUID()}`,title:'나의 부산 여행',subtitle:'직접 고른 관광지를 따라 떠나는 부산 여행',author:store.profile.name,avatar:store.profile.name.slice(0,1)||'나',nation:'🌏',duration:'45분',review:'',source:'saved',image:place.photo,tags:['나만의 코스'],stops:[attractionStop(place)]});
  setAdding(false);
 }
 if(!store.ready)return <div className="empty-state">나의 일정을 불러오고 있어요.</div>;
 return <div className="page-content itinerary-empty"><div className="empty-state"><span className="itinerary-empty-icon glass"><Icon name="pin" size={30}/></span><h2>가고 싶은 곳부터 담아보세요.</h2><p>관광지를 골라 나만의 부산 일정을 만들어요.<br/>식당과 카페도 일정마다 추가할 수 있어요.</p><button className="btn btn-primary" onClick={()=>setAdding(true)}><Icon name="plus" size={17}/>관광지 추가</button><button className="text-button" onClick={()=>onNavigate('/travel')}><Icon name="sparkles" size={15}/>AI에게 루트 추천받기</button></div>{adding&&<AttractionPicker stops={[]} onAdd={start} onClose={()=>setAdding(false)}/>}</div>;
}

function MerchantDistance({distance,showOrigin=false}:{distance:StopDistance;showOrigin?:boolean}){
 return <span className={`merchant-distance${distance.kilometres==null?' is-unknown':''}`}><Icon name="pin" size={12}/><span>{showOrigin&&`${distance.originName} 기준 · `}{formatStopDistance(distance.kilometres)}</span></span>;
}

export function ItineraryScreen({route,editable=false,onNavigate}:{route:Itinerary;editable?:boolean;onNavigate:(path:string)=>void}){
 const store=useBuust();
 const active=editable&&store.currentRoute?store.currentRoute:route;
 const celebrity=celebrityDetails[active.id.replace(/^(?:my-|ai-)+/,'')];
 const isAi=active.source==='ai';
 const foodTheme=foodThemes.find(theme=>theme.id===active.id.replace(/^(?:my-|ai-)+/,''));
 const isCourse=!!celebrity||!!foodTheme||route.source==='course';
 const [pickerQuery,setPickerQuery]=useState('');const [pickerLimit,setPickerLimit]=useState(12);
 const [deleteNotice,setDeleteNotice]=useState('');
 const [addingAttraction,setAddingAttraction]=useState(false);
 const [showMap,setShowMap]=useState(route.source==='ai'||!isCourse);const [picker,setPicker]=useState<{stopId:string;category:Category;replaceId?:string}|null>(null);const [saved,setSaved]=useState(false);
 const selected=active.stops.flatMap(s=>s.productIds).map(findProduct).filter((p):p is NonNullable<typeof p>=>!!p);
 const pickerStop=picker?active.stops.find(stop=>stop.id===picker.stopId):undefined;
 const pickerOrigin=pickerStop?stopLocation(pickerStop):null;
 const groupedOffers=Object.values(products.filter(product=>product.category===picker?.category).reduce<Record<string,Product[]>>((groups,product)=>{(groups[product.catalogId||product.merchant]||=[]).push(product);return groups;},{}));
 const pickerGroups=pickerStop?groupedOffers.filter(offers=>`${offers[0].merchant} ${offers[0].district} ${offers.map(product=>product.title).join(' ')}`.toLowerCase().includes(pickerQuery.trim().toLowerCase())).map(offers=>({offers,distance:distanceToProduct(pickerStop,offers[0])})).sort((a,b)=>(a.distance.kilometres??Infinity)-(b.distance.kilometres??Infinity)):[];
 useEffect(()=>{if(!picker)return;const previous=document.activeElement as HTMLElement|null;const sheet=document.querySelector<HTMLElement>('.bottom-sheet');const items=()=>Array.from(sheet?.querySelectorAll<HTMLElement>('button:not(:disabled),input,select,[tabindex="0"]')||[]);items()[0]?.focus();const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){setPicker(null);return;}if(event.key==='Tab'){const nodes=items();const first=nodes[0],last=nodes[nodes.length-1];if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}}};document.addEventListener('keydown',key);return()=>{document.removeEventListener('keydown',key);previous?.focus();};},[picker]);
 const total=selected.reduce((sum,p)=>sum+Math.round(p.price*1e9),0)/1e9;
 function update(stops:Stop[]) {
  setSaved(false);
  if(!stops.length){store.deleteRoute(active.id);setPicker(null);return;}
  const match=active.duration.match(/^(예상\s*)?(?:(\d+)시간)?(?:\s*(\d+)분)?$/);
  const delta=stops.reduce((sum,stop)=>sum+stop.minutes,0)-active.stops.reduce((sum,stop)=>sum+stop.minutes,0);
  let duration=active.duration;
  if(match&&(match[2]||match[3])) {
   const minutes=Math.max(0,Number(match[2]||0)*60+Number(match[3]||0)+delta);
   const hours=Math.floor(minutes/60),remainder=minutes%60;
   duration=`${match[1]||''}${hours?`${hours}시간${remainder?` ${remainder}분`:''}`:`${minutes}분`}`;
  }
  store.setCurrentRoute({...active,stops,duration});
 }
 function addAttraction(place:Place,afterStopId:string|null) {
  if(!editable)return;
  if(active.stops.length>=24){setDeleteNotice('한 일정에는 최대 24곳까지 담을 수 있어요.');return;}
  if(active.stops.some(stop=>stop.placeId===place.id)){setDeleteNotice('이미 일정에 담은 관광지예요.');return;}
  const stops=[...active.stops];
  const afterIndex=afterStopId===null?-1:stops.findIndex(stop=>stop.id===afterStopId);
  stops.splice(afterStopId!==null&&afterIndex<0?stops.length:afterIndex+1,0,attractionStop(place));
  update(stops);setAddingAttraction(false);setDeleteNotice(`${place.name}을 일정에 추가했어요.`);
 }
 function openAttractions(){setPicker(null);setAddingAttraction(true);}
 function removeStop(stop:Stop){update(active.stops.filter(item=>item.id!==stop.id));setDeleteNotice(`${stop.name}을 일정에서 삭제했어요.`);}
 function importRoute(){store.setCurrentRoute({...route,id:`my-${route.id}`,source:'saved',stops:route.stops.map(s=>({...s,productIds:[...s.productIds]}))});onNavigate('/itinerary/current');}
 function openPicker(value:NonNullable<typeof picker>){setPickerQuery('');setPickerLimit(12);setPicker(value);}
 function buyProduct(product:Product){store.setCheckoutItems([{productId:product.id}]);setPicker(null);onNavigate('/checkout');}
 function pick(productId:string){if(!picker)return;const updated=active.stops.map(s=>s.id===picker.stopId?{...s,productIds:[...new Set([...s.productIds.filter(id=>id!==picker.replaceId),productId])]}:s);update(updated);setPicker(null);} 
 function changeMinutes(stopId:string,value:number){update(active.stops.map(s=>s.id===stopId?{...s,minutes:value}:s));}
 return <div className={`itinerary-screen page-content${celebrity?' itinerary-celebrity':''}`}>
  {celebrity&&<figure className="celebrity-course-cover">
   <img src={active.image} alt={`${celebrity.artist} · ${active.title}`} />
   <figcaption><span>{celebrity.kind}</span><strong>{celebrity.artist}</strong></figcaption>
  </figure>}
  <div className="itinerary-heading">
   <span className="eyebrow">{route.source==='travel'?'TRAVELER’S JOURNEY':isCourse?'CURATED BY BUUST':'YOUR NEXT JOURNEY'}</span>
   <h1>{active.title}</h1><p className="muted">{active.subtitle}</p>
   <div className="itinerary-meta">
    <span><Icon name="clock" size={14}/>{active.duration}</span><span><Icon name="pin" size={14}/>{active.stops.length}곳</span>
    <button className="text-button" aria-expanded={showMap} onClick={()=>setShowMap(!showMap)}><Icon name="map" size={15}/>{showMap?'지도 접기':'지도로 보기'}</button>
   </div>
  </div>
  {celebrity&&<section className="celebrity-course-intro" aria-label="코스 안내">
   <p>{celebrity.description}</p>
   {celebrity.url&&<a className="celebrity-cover-credit" href={celebrity.url} target="_blank" rel="noopener noreferrer">{celebrity.credit}<Icon name="arrow-right" size={12}/></a>}
  </section>}
  {/* Round 20: long routes (a week, a TOP 10) don't fit the landmark strip; they show the photo card with the route line instead. */}
  {showMap&&(active.stops.length>6?<div className="itinerary-snapshot"><RouteSnapshot route={active} size="hero"/></div>:<RouteMap route={active}/>)}
  {route.source==='travel'&&<div className="author-line"><span className="avatar">{route.avatar.startsWith('/')||route.avatar.startsWith('http')?<img src={route.avatar} alt=""/>:route.avatar||route.author.slice(0,1)}</span><div><strong>{route.author}의 부산</strong><p>{route.nation} · 직접 다녀온 여행 기록</p></div><button className="icon-button glass" aria-label="루트 좋아요" onClick={()=>store.toggleLike(route.id)}><Icon name="heart" className={store.likedRouteIds.includes(route.id)?'liked':''}/></button></div>}
  {/* Round 20: the AI's answer sits above the route, like a reply. */}
  {isAi&&<div className="ai-answer glass"><span className="ai-orb tiny"/><div><strong>BUUST AI</strong><p>{active.review||'요청한 지역을 바탕으로 구성한 추천이에요.'}</p><small>AI 추천 데모 · 정류장마다 식당과 카페를 바꿔 완성해요</small></div></div>}
  {(editable||route.source==='saved')&&<RouteCostSummary route={active}/>}
  <div className="section-title"><h2>{editable?'나의 이동 경로':isCourse?'코스 이동 경로':`${route.author}의 이동 경로`}</h2>{editable?<div className="itinerary-route-tools"><span>{active.stops.length}곳</span><button className="itinerary-add-place glass" onClick={openAttractions} disabled={active.stops.length>=24}><Icon name="plus" size={14}/>관광지 추가</button></div>:<span>{active.stops.length}곳</span>}</div>
  {deleteNotice&&<p className="route-delete-notice" role="status">{deleteNotice}</p>}
  <div className="timeline">{active.stops.map((stop,index)=>{
   const place=findPlace(stop.placeId);
   const scene=celebrity?.stopDetails.find(detail=>detail.id===stop.id);
   const foodStop=foodTheme?.stops.find((_,stopIndex)=>`${foodTheme.id}-${stopIndex+1}`===stop.id);
   return <article className="timeline-stop" key={stop.id}>
    {/* Stops with landmark art show the art; other stops (restaurants, photos only) keep their number. */}
    <div className="stop-number">{place?.image.startsWith('/assets/landmarks/')?<><img src={place.image} alt=""/><span className="stop-index" aria-hidden="true">{index+1}</span></>:index+1}</div>
    <div className="stop-content">
     <div className="stop-heading"><button onClick={()=>onNavigate(`/places/${stop.placeId}`)}>{stop.name}</button>{editable?<select aria-label={`${stop.name} 체류 시간`} value={stop.minutes} onChange={e=>changeMinutes(stop.id,Number(e.target.value))}>{[...new Set([15,30,45,60,90,120,stop.minutes])].sort((a,b)=>a-b).map(v=><option value={v} key={v}>{v}분</option>)}</select>:<span>{stop.minutes}분</span>}</div>
     {scene&&<figure className="celebrity-stop-photo">
      {scene.photo&&<img src={scene.photo} alt={`${stop.name} · ${scene.label}`} loading="lazy"/>}
      <figcaption>{scene.label}</figcaption>
     </figure>}
     {stop.note&&stop.note!==scene?.label&&stop.note!==scene?.tip&&<p className="stop-note">{stop.note}</p>}
     {foodStop?.optional&&<div className="optional-stop"><span>선택 방문 · 취향과 식사량에 맞춰 골라요</span></div>}
     {scene?.tip&&<p className="celebrity-stop-tip"><span>이곳에서 즐기는 법</span>{scene.tip}</p>}
     {editable&&<div className="stop-add"><button className="pill" onClick={()=>openPicker({stopId:stop.id,category:'restaurant'})}><Icon name="plus" size={12}/>식당</button><button className="pill" onClick={()=>openPicker({stopId:stop.id,category:'cafe'})}><Icon name="plus" size={12}/>카페</button><button className="stop-remove" aria-label={`${stop.name} 일정 삭제`} onClick={()=>removeStop(stop)}><Icon name="close" size={12}/>삭제</button></div>}
     {place?.dataKind==='restaurant'&&place.catalogId&&!stop.productIds.length&&<MerchantOfferCard offers={productsForRestaurant(place.catalogId)} compact onBuy={buyProduct} onAdd={editable?product=>update(active.stops.map(item=>item.id===stop.id?{...item,productIds:[product.id]}:item)):undefined}/>}
     {stop.productIds.map(productId=>{const product=findProduct(productId);if(!product)return null;return <div className="inline-merchant glass" key={productId}><div className="inline-merchant-top"><img src={product.image} alt=""/><div><small>{product.category==='restaurant'?'식당':product.category==='cafe'?'카페':'호텔'}</small><strong>{product.merchant}</strong></div><span className="mini-badge">{product.kind}</span></div><MerchantDistance distance={distanceToProduct(stop,product)} showOrigin/>{editable&&product.catalogId&&<div className="inline-kind-tabs" aria-label={`${product.merchant} 이용권 종류`}>{productsForRestaurant(product.catalogId).map(offer=><button key={offer.id} aria-pressed={offer.id===product.id} disabled={offer.id!==product.id&&stop.productIds.includes(offer.id)} onClick={()=>update(active.stops.map(item=>item.id===stop.id?{...item,productIds:item.productIds.map(id=>id===product.id?offer.id:id)}:item))}>{offer.kind}</button>)}</div>}<div className="inline-merchant-price"><span>{product.title}</span><b>{formatSol(product.price)} <small>SOL</small></b></div>{editable&&<div className="inline-merchant-actions"><span><Icon name="ticket" size={13}/> {product.benefit}</span><button onClick={()=>openPicker({stopId:stop.id,category:product.category,replaceId:productId})}>변경</button><button onClick={()=>update(active.stops.map(s=>s.id===stop.id?{...s,productIds:s.productIds.filter(p=>p!==productId)}:s))}>빼기</button></div>}<button className="inline-buy" onClick={()=>buyProduct(product)}>{product.kind} 바로 구매<Icon name="arrow-right" size={13}/></button></div>})}
    </div>
   </article>;
  })}</div>
  {editable&&<div className="itinerary-add-more"><button className="btn glass wide" onClick={openAttractions} disabled={active.stops.length>=24}><Icon name="plus" size={17}/>관광지 더 추가하기</button>{active.stops.length>=24&&<p>한 일정에는 최대 24곳까지 담을 수 있어요.</p>}</div>}
  <p className="route-duration-note"><Icon name="info" size={14}/> 체류 {active.stops.reduce((s,x)=>s+x.minutes,0)}분 · 이동·식사 시간은 별도로 여유 있게 잡아주세요.</p>
  {celebrity&&celebrity.sources.length>0&&<details className="celebrity-course-sources glass">
   <summary>코스 자료와 출처<Icon name="chevron-down" size={15}/></summary>
   <ul>{celebrity.sources.map((source,index)=><li key={`${source.url}-${index}`}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.label}<Icon name="arrow-right" size={13}/></a></li>)}</ul>
  </details>}
  {foodTheme&&<details className="catalog-sources glass food-theme-sources"><summary>미식 코스 자료와 출처<Icon name="chevron-down" size={15}/></summary><p>맛집과 관광 자료의 장소를 Buust가 연결한 추천 동선입니다.</p>{foodTheme.sourceUrls.map((url,index)=><a href={url} target="_blank" rel="noopener noreferrer" key={url}>참고 자료 {index+1} · {new URL(url).hostname}<Icon name="arrow-right" size={13}/></a>)}</details>}
  {!celebrity&&!isAi&&active.review&&<div className="route-review glass"><span className="eyebrow">{isCourse?'ABOUT THIS COURSE':'AFTER THE JOURNEY'}</span><h3>{isCourse?'코스 안내':'여행 후기'}</h3><p>{isCourse?active.review:`“${active.review}”`}</p><span>— {active.author}</span></div>}
  <div className="itinerary-footer-actions">{editable?<button className="btn glass" onClick={()=>{setSaved(!!store.saveRoute(active));}}><Icon name={saved?'check':'bookmark'} size={17}/>{saved?'내 일정에 저장했어요':'일정 저장하기'}</button>:<button className="btn btn-primary" onClick={importRoute}><Icon name="plus" size={18}/>이 루트로 일정 만들기</button>}<button className="btn glass" onClick={()=>{store.saveRoute(active);onNavigate(`/share/${active.id}`);}}><Icon name="share" size={16}/>루트 공유</button></div>
  {editable&&<div className="itinerary-delete-course"><RouteDeleteButton routeId={active.id} title={active.title} onDeleted={()=>onNavigate('/my/saved')}/></div>}
  {editable&&<div className="payment-tray glass"><div><small>이용권 {selected.length}장</small><strong>{formatSol(total)} <span>SOL</span></strong></div><button className="btn btn-primary" disabled={!selected.length} onClick={()=>{store.setCheckoutItems(selected.map(p=>({productId:p.id})),active.id);onNavigate('/checkout');}}>한 번에 결제<Icon name="arrow-right" size={18}/></button><p><span className="solana-mark">≋</span> Agentic Pay · Solana <span>DEMO</span></p></div>}
  {picker&&<div className="sheet-backdrop" onClick={()=>setPicker(null)}><section className="bottom-sheet" role="dialog" aria-modal="true" aria-labelledby="merchant-picker-title" onClick={e=>e.stopPropagation()}><div className="sheet-handle"/><div className="section-title"><h2 id="merchant-picker-title">{picker.category==='restaurant'?'식당':picker.category==='cafe'?'카페':'호텔'} {picker.replaceId?'변경하기':'추가하기'}</h2><button className="icon-button glass" onClick={()=>setPicker(null)} aria-label="매장 선택 닫기"><Icon name="close"/></button></div><div className="picker-origin"><strong>{pickerOrigin?.name||pickerStop?.name} 기준{pickerOrigin?" · 가까운 순":""}</strong><small>좌표로 계산한 직선거리예요. 실제 이동 거리는 달라요.</small></div><label className="voucher-search glass"><Icon name="search" size={15}/><input aria-label="일정에 추가할 매장 검색" placeholder="매장명, 메뉴, 지역 검색" value={pickerQuery} onChange={event=>{setPickerQuery(event.target.value);setPickerLimit(12);}}/></label><p className="voucher-picker-count">{pickerGroups.length}개 매장 · 가격과 이용권은 데모 예시</p><div className="picker-list">{pickerGroups.slice(0,pickerLimit).map(({offers,distance})=><MerchantOfferCard key={offers[0].catalogId||offers[0].merchant} offers={offers} distance={distance} compact onAdd={product=>pick(product.id)} addLabel={picker.replaceId?"이 이용권으로 변경":"일정에 담기"} onBuy={buyProduct} addedIds={pickerStop?.productIds}/>)}</div>{!pickerGroups.length&&<p className="empty-state">다른 매장이나 메뉴로 검색해 주세요.</p>}{pickerGroups.length>pickerLimit&&<button className="btn glass voucher-more" onClick={()=>setPickerLimit(value=>value+12)}>매장 12곳 더 보기</button>}</section></div>}
  {addingAttraction&&<AttractionPicker stops={active.stops} onAdd={addAttraction} onClose={()=>setAddingAttraction(false)}/>}
 </div>
}
