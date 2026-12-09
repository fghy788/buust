'use client';

import { useMemo, useState } from 'react';
import { create as createQr } from 'qrcode';
import { nationForProfile } from '@/lib/map-nations';
import { VERIFY_ORIGIN } from '@/lib/solana-demo';
import { passContactTypes, useBuust } from '@/lib/store';
import type { TravelPass } from '@/lib/types';
import { Icon } from './Icon';
import { FlagIcon } from './MapOccupation';
import './travel-pass.css';

type Navigate = { onNavigate: (path: string) => void };

/** Where a traveller usually gets asked for a Korean phone number or an ID card. */
const usedFor = [
  { icon: 'food', label: '식당 예약·대기', note: '한국 번호 대신' },
  { icon: 'hotel', label: '숙소 체크인', note: '숙소·날짜 확인' },
  { icon: 'shield', label: '주류·나이 확인', note: '생년월일 없이 성인만' },
  { icon: 'ticket', label: '체험·대여 예약', note: '외국인등록증 대신' },
];

const shortDate = (value: string) => { const [, m, d] = value.split('-'); return `${Number(m)}.${Number(d)}`; };
const nights = (pass: TravelPass) => Math.max(0, Math.round((Date.parse(pass.checkOut) - Date.parse(pass.checkIn)) / 86_400_000));

/** What a shop or hotel scans: a check page that shows only the three facts below. Never a payment request. */
function PassQr({ value }: { value: string }) {
  const { path, size } = useMemo(() => {
    const modules = createQr(value, { errorCorrectionLevel: 'M' }).modules;
    let d = '';
    for (let row = 0; row < modules.size; row++) for (let col = 0; col < modules.size; col++) if (modules.get(row, col)) d += `M${col} ${row}h1v1h-1z`;
    return { path: d, size: modules.size };
  }, [value]);
  return <svg className="tp-qr-code" viewBox={`-2 -2 ${size + 4} ${size + 4}`} shapeRendering="crispEdges" role="img" aria-label="여행자 패스 확인 QR"><rect x={-2} y={-2} width={size + 4} height={size + 4} fill="#fff" /><path d={path} fill="#231d2c" /></svg>;
}

/** The pass card itself, also used small on the My screen. */
export function TravelPassCard({ compact = false }: { compact?: boolean }) {
  const { profile, pass } = useBuust();
  const nation = nationForProfile(profile.nation);
  const n = nights(pass);
  return <section className={`tp-card ${compact ? 'is-compact' : ''}`}>
    <div className="tp-card-top"><span className="tp-eyebrow">BUUST TRAVEL PASS</span><span className="tp-demo">DEMO</span></div>
    <div className="tp-holder"><span className="tp-avatar"><img src="/assets/brand/symbol-lift.png" alt="" /></span><div><h2>{profile.name}</h2><p><FlagIcon nation={nation} size={15} />{profile.nation} 여행자</p></div>{pass.verified && <span className="tp-verified"><Icon name="check" size={13} strokeWidth={2.4} />확인됨</span>}</div>
    <dl className="tp-rows">
      <div><dt><Icon name="idcard" size={17} />신분</dt><dd>{pass.verified ? <><b>여권 확인 완료</b>{pass.adult && <em>만 19세 이상</em>}</> : <b className="tp-missing">여권 확인 전</b>}</dd></div>
      <div><dt><Icon name="home" size={17} />숙소</dt><dd>{pass.stay ? <><b>{pass.stay}</b><small>{pass.stayArea && `${pass.stayArea} · `}{shortDate(pass.checkIn)}–{shortDate(pass.checkOut)}{n > 0 && ` · ${n}박`}</small></> : <b className="tp-missing">숙소 등록 전</b>}</dd></div>
      <div><dt><Icon name="chat" size={17} />연락</dt><dd>{pass.contact ? <><b>{pass.contactType} · {pass.contact}</b><small>한국 전화번호 대신 이 연락처로</small></> : <b className="tp-missing">연락처 등록 전</b>}</dd></div>
    </dl>
  </section>;
}

export function TravelPassScreen({ onNavigate }: Navigate) {
  const { pass, setPass } = useBuust();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<TravelPass>(pass);
  const [notice, setNotice] = useState('');
  const open = () => { setDraft(pass); setEditing(true); setNotice(''); };
  const save = () => { setPass(draft); setEditing(false); setNotice('여행자 패스를 저장했어요.'); };
  return <div className="page-content tp-page">
    <p className="tp-lead">여권·숙소·연락처를 <b>한 번만</b> 등록하고,<br />가게와 숙소에서는 이 화면만 보여주세요.</p>
    <TravelPassCard />
    <section className="tp-qr glass">
      <b>가게·숙소에서 이 QR을 보여주세요</b>
      <div className="tp-qr-box"><PassQr value={`${VERIFY_ORIGIN}/my/pass?verify=1`} /></div>
      <p>찍으면 위의 세 가지만 보여요. 여권번호와 생년월일은 보여주지 않아요.</p>
    </section>
    <div className="ex-section-heading"><h2>이럴 때 꺼내 쓰세요</h2></div>
    <div className="tp-uses">{usedFor.map(item => <div className="tp-use glass" key={item.label}><span><Icon name={item.icon} size={19} /></span><b>{item.label}</b><small>{item.note}</small></div>)}</div>
    {editing ? <form className="glass ex-profile-form tp-form" onSubmit={event => { event.preventDefault(); save(); }}>
      <div className="tp-form-id"><div><b>여권 확인</b><small>{draft.verified ? '확인 완료 · 만 19세 이상' : '여권을 찍으면 성인 여부만 남겨요'}</small></div>{draft.verified ? <button type="button" className="btn" onClick={() => setDraft({ ...draft, verified: false, adult: false })}>다시 하기</button> : <button type="button" className="btn btn-primary" onClick={() => setDraft({ ...draft, verified: true, adult: true })}>여권으로 확인 · 데모</button>}</div>
      <label>숙소 이름<input value={draft.stay} maxLength={40} placeholder="예: 아난티 코브" onChange={event => setDraft({ ...draft, stay: event.target.value })} /></label>
      <label className="tp-gap">숙소 지역<input value={draft.stayArea} maxLength={40} placeholder="예: 부산 기장군" onChange={event => setDraft({ ...draft, stayArea: event.target.value })} /></label>
      <div className="ex-form-columns"><label>체크인<input type="date" value={draft.checkIn} onChange={event => setDraft({ ...draft, checkIn: event.target.value })} /></label><label>체크아웃<input type="date" value={draft.checkOut} min={draft.checkIn} onChange={event => setDraft({ ...draft, checkOut: event.target.value })} /></label></div>
      <div className="ex-form-columns"><label>연락 방법<select value={draft.contactType} onChange={event => setDraft({ ...draft, contactType: event.target.value })}>{passContactTypes.map(type => <option key={type}>{type}</option>)}</select></label><label>아이디·번호<input value={draft.contact} maxLength={60} placeholder="예: yuki.busan" onChange={event => setDraft({ ...draft, contact: event.target.value })} /></label></div>
      <div className="ex-form-actions"><button type="button" className="btn" onClick={() => setEditing(false)}>취소</button><button className="btn btn-primary" type="submit">저장</button></div>
    </form> : <button className="btn tp-edit glass" onClick={open}><Icon name="edit" size={16} />등록 정보 고치기</button>}
    {notice && <p className="tp-notice" role="status">{notice}</p>}
    <button className="btn btn-primary tp-back" onClick={() => onNavigate('/my')}>마이로 돌아가기</button>
    <p className="ex-footnote">데모 화면입니다. 여권은 실제로 확인하지 않고,<br />등록한 내용은 이 브라우저에만 저장됩니다.</p>
  </div>;
}

/** Entry on the My screen. */
export function TravelPassEntry({ onNavigate }: Navigate) {
  const { pass } = useBuust();
  const done = [pass.verified, Boolean(pass.stay), Boolean(pass.contact)].filter(Boolean).length;
  return <button className="tp-entry glass" onClick={() => onNavigate('/my/pass')}>
    <span className="tp-entry-icon"><Icon name="idcard" size={22} /></span>
    <span className="tp-entry-text"><strong>여행자 패스</strong><small>여권 확인·숙소·연락처를 한 번에 보여줘요</small></span>
    <span className={`tp-entry-state ${done === 3 ? 'is-done' : ''}`}>{done === 3 ? '등록 완료' : `${done}/3`}</span>
    <Icon name="chevron-right" size={17} />
  </button>;
}
