<p align="center">
  <img src="public/assets/brand/logo-lift.png" alt="Buust" width="190" />
</p>

<h1 align="center">부산 여행을, 발견부터 결제까지.</h1>

<p align="center">
  <strong>PROMPT. PLAN. PAY.</strong><br />
  가고 싶은 부산을 말하면, 여행 코스와 이용권이 하나로 이어집니다.
</p>

<p align="center">
  <a href="https://buust-five.vercel.app/"><strong>데모 둘러보기 ↗</strong></a>
  &nbsp; · &nbsp;
  <a href="#a-journey-with-buust">화면으로 살펴보기</a>
  &nbsp; · &nbsp;
  <a href="#when-live">When Live</a>
</p>

<p align="center">
  <img src="docs/images/hero.jpg" alt="Buust 실제 데모 화면: 부산 여행 소개와 광안리 3시간 일정, 이용권 묶음 결제" width="1100" />
</p>

> **Hackathon Prototype** · 지금은 여행 탐색부터 이용권 결제·발급까지의 경험을 데모로 체험할 수 있습니다. AI 에이전트 API와 실제 Solana 결제·NFT 쿠폰 발급은 [When Live](#when-live)의 확장 구상입니다.

## Why Buust

여행 계획은 지도에서 시작하지만, 준비는 여러 서비스로 흩어집니다. 맛집을 찾고, 방문 순서를 정하고, 식사·카페·숙박 이용권을 구매하는 과정도 따로 이어가야 합니다.

**Buust는 발견한 장소를 일정으로, 일정에 담은 경험을 구매로 연결합니다.** 여행자는 원하는 부산을 고르고, 자신에게 맞게 코스를 바꾸고, 필요한 이용권을 한 번에 준비합니다.

## Busan, ready to explore

| **376곳** | **201곳** | **9개** | **8개** |
| :---: | :---: | :---: | :---: |
| 식당·카페 데이터 | 개별 관광 명소 | 미식 코스 | 아티스트·팬 테마 코스 |
| 식당 340 · 카페 36 | 여행 기사 11건 별도 | 밀면·국밥·시장·카페 | 촬영지·공연 장소·팬 테마 |

공식 관광 자료를 바탕으로 장소·메뉴·지역·출처를 연결했습니다. **맛집 TOP 100**에서 여행의 시작점을 찾고, **미식·아티스트 코스**를 가져와 나만의 일정으로 바꿀 수 있습니다.

<sub>2026-12-03 데이터 기준. 관광 자료는 명소 201곳과 기사 11건을 합쳐 총 212건입니다. 매장 수는 수록 데이터 규모이며 제휴 매장 수를 뜻하지 않습니다. TOP 100은 Buust 자체 탐색 순위입니다. <a href="data/catalog/README.txt">데이터와 출처 보기</a></sub>

## A journey with Buust

**“광안리에서 3시간, 식사와 카페까지 준비해줘.”**

좋아하는 장소를 찾는 순간부터 여행 중 사용할 이용권을 준비하는 순간까지, 하나의 흐름으로 경험해 보세요.

<table>
  <tr>
    <td width="50%" align="center" valign="top">
      <h3>01 · Discover</h3>
      <p><strong>마음이 향하는 부산을 찾으세요.</strong><br />지도와 맛집 가이드에서 장소·메뉴·지역을 탐색합니다.</p>
      <img src="docs/images/discover.jpg" alt="식당·카페 376곳, 관광 자료 212건, TOP 100을 탐색하는 실제 맛집 가이드 화면" width="330" />
    </td>
    <td width="50%" align="center" valign="top">
      <h3>02 · Plan</h3>
      <p><strong>좋은 코스를 나의 일정으로 바꾸세요.</strong><br />방문지·체류 시간·식당·카페를 원하는 대로 조합합니다.</p>
      <img src="docs/images/plan.jpg" alt="광안리 여행의 방문지, 체류 시간, 이용권 합계를 편집하는 실제 일정 화면" width="330" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <h3>03 · Pay</h3>
      <p><strong>선택한 이용권을 한 번에 준비하세요.</strong><br />식사권과 음료권의 합계를 확인하고 묶음 결제를 체험합니다.</p>
      <img src="docs/images/pay.jpg" alt="식사권과 음료권 2장, 합계 0.098 SOL을 결제하는 데모 화면" width="330" />
    </td>
    <td width="50%" align="center" valign="top">
      <h3>04 · Enjoy</h3>
      <p><strong>내 이용권으로 여행을 이어가세요.</strong><br />발급된 이용권 확인부터 사용·후기까지 체험합니다.</p>
      <img src="docs/images/ticket.jpg" alt="데모로 발급된 카페 이용권과 이용권 사용 체험 버튼" width="330" />
    </td>
  </tr>
</table>

여행이 끝나면 **경로·사진·후기·이용권 정보를 담은 여행 카드**를 PNG로 저장할 수 있습니다. 위 이미지는 실제 데모 화면이며, 가격·혜택·결제·발급은 시연용입니다.

## When Live

### AI 에이전트가 추천한 여행을, 바로 결제 가능한 여행으로.

정식 서비스에서는 **외부 AI 에이전트가 간단한 Buust API 호출로 구매 가능한 이용권이 연결된 여행 루트와 결제 금액을 조회**할 수 있도록 확장할 계획입니다. 에이전트가 사용자의 취향·시간·예산에 맞는 루트를 제안하면, 여행자는 선택한 루트의 이용권을 바로 결제합니다.

**사용자가 결제를 승인하면, 선택한 이용권은 Solana NFT 쿠폰으로 결제에 사용한 해당 지갑에 발급됩니다.** 여행자는 그 지갑에 담긴 쿠폰을 제휴 식당·카페·숙소에서 사용하고, 매장은 쿠폰의 유효 여부와 사용 상태를 확인합니다.

<p align="center">
  <img src="docs/images/when-live.png" alt="상용화 구상: 여행 요청과 지갑 → AI 에이전트의 Buust API 호출 → 결제 가능한 루트 → 사용자 결제 승인 → 같은 지갑에 NFT 쿠폰 발급 → 현지 매장 사용" width="1100" />
</p>

| 여행자에게 | AI 에이전트에게 | 지역 매장에게 |
| :--- | :--- | :--- |
| 원하는 여행과 이용권을 한 번에 준비 | 여행 루트·이용권·결제를 API로 연결 | 여행 일정에 연결되는 상품과 쿠폰 확인 |

### Today → When Live

| 지금 체험할 수 있는 데모 | 상용화 시 연결할 경험 |
| :--- | :--- |
| 지역·테마에 맞춘 샘플 코스와 일정 편집 | AI 에이전트의 API 기반 루트·상품 조회 |
| 데모 잔액으로 이용권 묶음 결제 | 사용자 승인에 따른 실제 SOL 결제 |
| 브라우저에 저장되는 데모 이용권 | 같은 지갑에 NFT 쿠폰 발급·제휴 매장 사용 |

## Try Buust

1. **[데모 열기](https://buust-five.vercel.app/)** → `광안리 3시간 코스 짜줘`를 입력합니다.
2. 방문지와 식당·카페를 살펴보고 원하는 이용권을 선택합니다.
3. **한 번에 결제 → 데모 지갑 연결 → 데모 결제**로 발급 흐름을 체험합니다.
4. **마이**에서 이용권을 확인하거나, 일정에서 **루트 공유**를 눌러 여행 카드를 저장합니다.

<sub>실제 지갑이나 자산은 필요하지 않습니다. 데모 이용권은 현장에서 사용할 수 없습니다.</sub>

<details>
<summary>로컬에서 실행하기</summary>

Node.js 22 기준으로 실행할 수 있습니다.

```sh
npm ci
npm run dev
```

</details>

---

<p align="center"><strong>BUSAN, AT YOUR PACE.</strong><br />나만의 부산을 발견하고, 준비하고, 즐기세요.</p>
