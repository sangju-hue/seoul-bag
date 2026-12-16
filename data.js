/* The Seoul Bag — planner data
   ------------------------------------------------------------------
   Every price, hour, exit and warning in this file comes from the
   Seoul K-Beauty & Pharmacy Kit 2027, whose facts were checked on
   12 December 2026. Prices are December shelf prices, in won.
   Change a price or a line here; nothing else needs editing.
   ------------------------------------------------------------------ */

(function (g) {
  "use strict";

  var meta = {
    appName: "The Seoul Bag",
    edition: "2027 edition",
    checked: "Prices and hours read in Seoul on 12 December 2026",
    /* Money ------------------------------------------------------- */
    krwPerUsd: 1341,          /* Woori-style mid rate on 16 December 2026 */
    fxNote: "₩1,341 = US$1, 16 December 2026",
    /* The kit ----------------------------------------------------- */
    kitUrl: "https://sangju5.gumroad.com/l/seoul-k-beauty-kit-2027",
    kitPriceUsd: 9,
    kitPages: 27,
    promoCode: "KBEAUTY50",
    promoUrl: "https://sangju5.gumroad.com/l/seoul-k-beauty-kit-2027/KBEAUTY50",
    promoPriceUsd: 4.5,
    promoEnds: "2026-12-16T23:59:00+09:00",
    promoSeats: 50,
    /* Unlocking --------------------------------------------------- */
    demoKey: "",
    /* Set this to your Cloudflare Worker after deploying it (README).
       Empty means the page cannot check a real Gumroad key.        */
    verifyEndpoint: ""
  };

  /* Refund rules, in force December 2026 ------------------------- */
  var refund = {
    minReceipt: 15000,
    maxReceipt: 1000000,
    maxStay: 5000000,
    months: 3,
    lowPct: 0.05,
    highPct: 0.08,
    vatPct: 0.10
  };

  /* ------------------------------------------------------------------
     The shelf. store: "olive" | "pharmacy"
     ------------------------------------------------------------------ */
  var products = [

    /* ---------------- Olive Young ---------------- */
    {
      id: "oy-torriden",
      store: "olive",
      role: "Serum",
      name: "Torriden Dive-In Serum",
      kr: "토리든 다이브인 세럼 50 ml 기획",
      size: "50 ml bundle · two refills, two minis",
      price: 34900,
      why: "Top of the chain’s own serum ranking in December 2026, and the bundle carries two refills and two minis, so you are paying for three bottles of serum.",
      angles: {
        glass: "Low-molecular hyaluronic acid is the whole point: the water layer that makes the dewy look, under a cream rather than instead of one.",
        barrier: "A hydration layer under the barrier cream. Add it after the cream settles, and it is the step that stops the tight feeling at three in the afternoon."
      }
    },
    {
      id: "oy-roundlab-cleanser",
      store: "olive",
      role: "Cleanser",
      name: "Round Lab 1025 Dokdo Cleanser",
      kr: "라운드랩 1025 독도 클렌저 250 ml",
      size: "250 ml",
      price: 15900,
      why: "The cheapest way to fix the first step: a low-pH gel cleanser that leaves no tight, squeaky feeling, which is what sends people looking for a richer cream.",
      angles: {
        glass: "Dewy skin starts with a cleanser that does not strip. 250 ml lasts a trip and then some.",
        pigment: "A gentle cleanse matters more than usual while you are using an acid or hydroquinone: irritation makes pigment worse, not better."
      }
    },
    {
      id: "oy-roundlab-sunscreen",
      store: "olive",
      role: "Sunscreen",
      name: "Round Lab Birch Juice Moisturising Sunscreen",
      kr: "라운드랩 자작나무 수분 선크림 50 ml 1+1",
      size: "50 ml, two for one",
      price: 24200,
      why: "Two 50 ml bottles for ₩24,200, light enough to wear every day. Sunscreen is the one product that decides whether the rest of the bag works.",
      angles: {
        glass: "The dewy finish people photograph is partly this one: a moisturising sunscreen that does not sit on top of the skin.",
        acne: "A daily sunscreen that will not clog. The one step that keeps a healing spot from leaving a mark.",
        pigment: "Non-negotiable with hydroquinone or vitamin C: without it the pigment comes back darker than it started.",
        barrier: "The barrier is rebuilt under sunscreen, not instead of it."
      }
    },
    {
      id: "oy-medihill-mask",
      store: "olive",
      role: "Mask",
      name: "Mediheal Essential Mask Pack",
      kr: "메디힐 에센셜 마스크팩 10 + 2매",
      size: "12 sheets",
      price: 10000,
      why: "Twelve flat sachets that weigh nothing in a suitcase, and the cheapest way to try a mask every night of the trip.",
      angles: {
        glass: "A sheet mask every night of the trip is the fastest way to see whether the routine is working.",
        barrier: "The one soothing step to keep while the actives do their work: twenty minutes, no decisions."
      }
    },
    {
      id: "oy-estra-cream",
      store: "olive",
      role: "Cream",
      name: "Aestura Atobarrier365 Cream",
      kr: "에스트라 아토베리어365 크림 80 ml",
      size: "80 ml, with a lip balm",
      price: 25400,
      why: "A barrier cream built for dry, irritated skin, with a lip balm in the same bundle: the one tube in the bag that repairs rather than decorates.",
      angles: {
        acne: "The buffer. A barrier cream over a drying spot treatment is what lets you keep using the treatment.",
        pigment: "Hydroquinone irritates before it fades. This is the cream that keeps the rest of the face calm.",
        barrier: "The centre of the bag: ceramides, no fragrance, and enough of it to use twice a day for a month."
      }
    },
    {
      id: "oy-illiyoon-lotion",
      store: "olive",
      role: "Lotion",
      name: "Illiyoon Ceramide Ato Lotion",
      kr: "일리윤 세라마이드 아토 로션",
      size: "600 ml, with a 334 ml refill",
      price: 25000,
      why: "Ceramide lotion in a 600 ml bottle with a 334 ml refill: cheap per millilitre, light enough to layer twice, and it doubles as a body lotion.",
      angles: {
        glass: "Layers beat one thick cream for a plump look: this one is light enough to put on twice.",
        barrier: "Nearly a litre of ceramide lotion for ₩25,000. The value line in the bag."
      }
    },
    {
      id: "oy-beplain-foam",
      store: "olive",
      role: "Cleanser",
      name: "Beplain Mung Bean pH-Balanced Cleansing Foam",
      kr: "비플레인 녹두 약산성 클렌징폼 160 ml",
      size: "160 ml",
      price: 24500,
      why: "Mung bean, low pH, no slip: the cleanser that does not add to the inflammation you are already treating.",
      angles: {
        acne: "The first thing to change when spots will not settle: a low-pH foam instead of whatever is in the hotel bathroom."
      }
    },
    {
      id: "oy-goodal-serum",
      store: "olive",
      role: "Serum",
      name: "Goodal Green Tangerine Vita C Dark Spot Serum",
      kr: "구달 청귤 비타C 잡티케어 세럼 50 ml",
      size: "50 ml, with a needle patch set",
      price: 37500,
      why: "Vitamin C in the morning is what actually fades a patch, and the set comes with needle patches for the spot that will not go.",
      angles: {
        pigment: "The morning half of a pigment routine. Vitamin C plus sunscreen is the pair the dermatology clinics here start with.",
        glass: "The brightening step, if the dullness is the part that bothers you."
      }
    },
    {
      id: "oy-romand-tint",
      store: "olive",
      role: "Colour",
      name: "Rom&nd Juicy Lasting Tint",
      kr: "롬앤 더 쥬시 래스팅 틴트 #25 베어 그레이프",
      size: "#25 Bare Grape · #23 Nucadamia",
      price: 9900,
      why: "The colour product the December ranking sells most of, and the one most often bought as a gift. #25 is the shade almost anyone can wear.",
      angles: {
        travel: "Sealed, small, under ₩10,000, and it survives a suitcase: the gift that does not need a size.",
        pigment: "One colour step for the days the routine feels like work."
      }
    },
    {
      id: "oy-lilybyred-blush",
      store: "olive",
      role: "Colour",
      name: "Lilybyred Luv Beam Cheek Balm",
      kr: "릴리바이레드 러브빔 치크밤",
      size: "01 Cheongcho Beam · 03 Gamsung Beam",
      price: 9800,
      why: "A cream blush that works with a finger, no brush needed. 01 for a cool flush, 03 for a warmer one.",
      angles: {
        travel: "A finger is the only tool it needs, which is the point on a trip."
      }
    },
    {
      id: "oy-clio-cushion",
      store: "olive",
      role: "Base",
      name: "Clio Kill Cover Founwear Cushion",
      kr: "클리오 킬 커버 파운웨어 쿠션",
      size: "02 Lingerie · 03 Linen, with a refill",
      price: 27000,
      why: "The award bundle, with a refill, so one purchase lasts a year. 02 for a cooler skin, 03 for a warmer one.",
      angles: {
        acne: "Cushion coverage over a healing spot, tested on the back of the hand in the store before you buy it.",
        barrier: "Something to even the tone on the days the barrier work is showing."
      }
    },
    {
      id: "oy-anove-hair-oil",
      store: "olive",
      role: "Hair",
      name: "Anove Silk Hair Oil Essence",
      kr: "어노브 실크 헤어 오일 에센스 70 ml 더블",
      size: "70 ml, two bottles",
      price: 28900,
      why: "Two bottles of hair oil: a category visitors rarely buy at home, and the thing that makes a hotel photo look like a holiday.",
      angles: {
        travel: "Hotel shampoo, January air and a heated room: two bottles of oil are the difference between a photo and a memory."
      }
    },
    {
      id: "oy-roundlab-sunstick",
      store: "olive",
      role: "Sunscreen",
      name: "Round Lab Birch Juice Moisturising Sun Stick",
      kr: "라운드랩 자작나무 수분 선스틱",
      size: "Double pack",
      price: 24400,
      why: "A stick travels better than a tube and comes second in the chain’s own sunscreen ranking: no hands, no spills, no excuse.",
      angles: {
        pigment: "Reapplying on a patch is the part people skip. A stick makes it a ten-second job, indoors or on a bus.",
        travel: "Reapply over makeup in a cafe bathroom without washing your face first."
      }
    },

    /* ---------------- Korean pharmacy, over the counter ---------------- */
    {
      id: "p-bepanthen",
      store: "pharmacy",
      role: "Barrier ointment",
      name: "Bepanthen Ointment 5%",
      kr: "비판텐 연고",
      rom: "bi-pan-ten yeon-go",
      size: "30 g tube",
      price: 9500,
      priceNote: "30 g from ₩9,500. A plain 5% dexpanthenol ointment, 50 g, from ₩5,500",
      ingredient: "Dexpanthenol 50 mg per gram (5%)",
      cls: "일반의약품 · over the counter",
      why: "The cheapest useful thing in a Korean pharmacy: a 5% dexpanthenol ointment for dryness, flaking and the days after a laser or a peel.",
      pregnancy: "No pregnancy restriction — the one on this shelf without one. Ask before using it on a baby.",
      angles: {
        glass: "The finishing layer on the days the skin feels tight. A thin film over the cream, not instead of it.",
        barrier: "A barrier in a tube for ₩9,500. Keep one in the hotel room and one in the bag.",
        travel: "January air, hotel heating and a long flight: hands, lips, elbows, the flaky patch beside the nose."
      },
      card: {
        useKr: "건조하거나 각질이 일어난 피부, 시술 후 피부 장벽을 위한 연고입니다.",
        useEn: "An ointment for dry, flaking skin and for the barrier after a procedure.",
        doseKr: "하루 2~3회, 환부에 얇게 바릅니다.",
        doseEn: "Twice or three times a day, a thin layer on the area.",
        cautionKr: "임신 중 사용 제한은 없습니다. 영아에게 쓰기 전에는 약사와 상의하고, 눈 주변은 피하세요.",
        cautionEn: "No pregnancy restriction. Ask before using it on a baby, and keep it out of the eyes.",
        askKr: "비판텐 연고 있어요? 피부 장벽용으로 주세요.",
        askEn: "Do you have Bepanthen ointment, for a dry, flaky barrier?"
      }
    },
    {
      id: "p-acnon",
      store: "pharmacy",
      role: "Spot treatment",
      name: "Acnon Cream",
      kr: "애크논크림",
      rom: "ae-keu-non keu-rim",
      size: "13 g tube",
      price: 10500,
      priceNote: "13 g: ₩7,700–13,000, and about ₩10,500 is typical",
      ingredient: "Ibuprofen piconol 30 mg and isopropylmethylphenol 10 mg per gram",
      cls: "일반의약품 · over the counter",
      why: "The red, tender spot: it calms the inflammation and works against the bacteria. Spot treatment only, never the eye area.",
      pregnancy: "Avoid in the last three months. Ask before using it earlier, or while nursing.",
      angles: {
        acne: "The one for a spot that is already red and sore, rather than a blackhead. A pharmacist will hand it over without a prescription.",
        travel: "A spot on the flight over, a photo the next morning: this is the tube that stops it becoming a week-long problem."
      },
      card: {
        useKr: "붉게 올라오고 아픈 여드름(염증성 트러블)에 바르는 연고입니다.",
        useEn: "A cream for a red, inflamed, tender spot.",
        doseKr: "하루 1~2회, 여드름 부위에만 얇게 바릅니다.",
        doseEn: "Once or twice a day, a thin layer on the spot only.",
        cautionKr: "눈 주변에는 바르지 마세요. 임신 마지막 3개월에는 쓰지 말고, 그 전에도 약사와 상의하세요.",
        cautionEn: "Not around the eyes. Avoid in the last three months of pregnancy; ask before that or while nursing.",
        askKr: "붉게 올라온 여드름에 바르는 연고 있어요?",
        askEn: "Something for a red, inflamed spot?"
      }
    },
    {
      id: "p-aclin",
      store: "pharmacy",
      role: "Spot treatment",
      name: "Aclean Gel 2%",
      kr: "애크린겔",
      rom: "ae-keu-rin gel",
      size: "20 g tube",
      price: 9000,
      priceNote: "20 g: ₩7,000–13,000",
      ingredient: "Salicylic acid 20 mg per gram (2%)",
      cls: "일반의약품 · over the counter",
      why: "Blackheads and whiteheads, the clogged stage before inflammation. Start once a day: it dries the skin, so peeling skin drops to every other day.",
      pregnancy: "Small areas only if you are pregnant or nursing — a pharmacist will say how small.",
      angles: {
        acne: "The step before the spot: salicylic acid on the clogged pores, twice a day at most, on the nose and chin rather than the whole face."
      },
      card: {
        useKr: "블랙헤드·화이트헤드처럼 막힌 모공(면포)에 바르는 2% 살리실산 겔입니다.",
        useEn: "A 2% salicylic gel for blackheads and whiteheads.",
        doseKr: "처음에는 하루 1회, 환부에만. 건조해지면 하루걸러 사용하세요.",
        doseEn: "Once a day at first, on the area only. If it dries, use it every other day.",
        cautionKr: "임신·수유 중에는 넓은 부위에 쓰지 말고 약사와 상의하세요. 눈 주변은 피하세요.",
        cautionEn: "If pregnant or nursing, keep it to small areas and ask first. Keep it away from the eyes.",
        askKr: "블랙헤드에 바르는 살리실산 겔 있어요?",
        askEn: "A salicylic gel for blackheads?"
      }
    },
    {
      id: "p-patima",
      store: "pharmacy",
      role: "Spot treatment",
      name: "Patima Gel 2.5%",
      kr: "파티마겔",
      rom: "pa-ti-ma gel",
      size: "30 g tube",
      price: 9500,
      priceNote: "30 g: ₩7,000–11,500",
      ingredient: "Benzoyl peroxide 2.5%",
      cls: "일반의약품 · over the counter",
      why: "Both clogged and inflamed acne. Works fast, and bleaches towels, collars and pillowcases: use white ones for the first week.",
      pregnancy: "Low risk on small areas, but ask. Keep it off the chest while nursing.",
      angles: {
        acne: "The alternative if the pharmacy is out of 애크논크림: benzoyl peroxide at 2.5% is the milder strength and works on both kinds of spot."
      },
      card: {
        useKr: "막힌 여드름과 염증성 여드름에 함께 쓰는 2.5% 벤조일퍼옥사이드 겔입니다.",
        useEn: "A 2.5% benzoyl peroxide gel for both clogged and inflamed acne.",
        doseKr: "하루 1~2회, 환부에만 얇게 바릅니다.",
        doseEn: "Once or twice a day, a thin layer on the area only.",
        cautionKr: "수건·옷깃·베갯잇이 표백될 수 있습니다. 수유 중에는 가슴 부위에 바르지 말고, 임신 중에는 약사와 상의하세요.",
        cautionEn: "It bleaches towels, collars and pillowcases. Not on the chest while nursing; ask if pregnant.",
        askKr: "벤조일퍼옥사이드 2.5% 겔 있어요?",
        askEn: "Do you have the 2.5% benzoyl peroxide gel?"
      }
    },
    {
      id: "p-noscarna",
      store: "pharmacy",
      role: "Scar gel",
      name: "Noscarna Gel",
      kr: "노스카나겔",
      rom: "no-seu-ka-na gel",
      size: "10 g tube",
      price: 11000,
      priceNote: "10 g: ₩8,500–14,000. 20 g: ₩13,900–23,000",
      ingredient: "Heparin sodium 500 IU, allantoin 50 mg, dexpanthenol 100 mg per gram",
      cls: "일반의약품 · over the counter",
      why: "Raised, keloid and acne scars. Massage it in three or four times a day and keep the scar out of the sun.",
      pregnancy: "No safety data in pregnancy: ask first, and keep it off a wide area while nursing.",
      angles: {
        acne: "For the spot that has healed and left something raised behind. It is a massage, not a dab: three or four times a day.",
        barrier: "For the scar after the wound has closed, not for the wound."
      },
      card: {
        useKr: "도톰하게 올라온 흉터와 여드름 흉터에 바르는 겔입니다.",
        useEn: "A gel for raised and keloid scars, including acne scars.",
        doseKr: "하루 3~4회, 흉터 부위에 문질러 바릅니다.",
        doseEn: "Three or four times a day, massaged into the scar.",
        cautionKr: "임신·수유 중 안전성 자료가 없어 약사와 상의하세요. 흉터 부위에 자외선 차단제를 함께 바르세요.",
        cautionEn: "No safety data in pregnancy or nursing — ask first. Wear sunscreen on the scar.",
        askKr: "흉터에 바르는 거 있어요? 노스카나겔 주세요.",
        askEn: "Something for scars — Noscarna, please."
      }
    },
    {
      id: "p-rejuvenex",
      store: "pharmacy",
      role: "Repair cream",
      name: "Rejuvenex Cream",
      kr: "리쥬비넥스크림",
      rom: "ri-ju-bi-nek-seu keu-rim",
      size: "10 g tube",
      price: 35000,
      priceNote: "10 g: ₩22,000–40,000; neighbourhood shops often ask ₩35,000–40,000",
      ingredient: "Polydeoxyribonucleotide sodium 0.8 mg per gram (PDRN)",
      cls: "일반의약품 · over the counter",
      why: "Licensed for skin and shallow wounds after a procedure. A pharmacist will tell you whether it fits what you had done — it is not a wrinkle cream.",
      pregnancy: "No data in pregnancy or nursing: use it only if a pharmacist says the benefit is worth it.",
      angles: {
        barrier: "Seoul is where people come for the laser, and this is the tube handed over afterwards. A pharmacist decides whether it fits; ask before you buy it.",
        glass: "If the trip includes a treatment, this is the post-procedure step the clinic expects you to take home."
      },
      card: {
        useKr: "시술 후 피부와 얕은 상처에 쓰도록 허가된 연고입니다. 주름 개선 크림이 아닙니다.",
        useEn: "An ointment licensed for skin after a procedure and for shallow wounds. It is not a wrinkle cream.",
        doseKr: "하루 1~2회, 환부에 얇게 바릅니다.",
        doseEn: "Once or twice a day, a thin layer on the area.",
        cautionKr: "임신·수유 중 자료가 없습니다. 사용 전에 약사와 상의하세요.",
        cautionEn: "No data in pregnancy or nursing. Ask a pharmacist before using it.",
        askKr: "시술 후 피부에 바르는 리쥬비넥스크림 있어요?",
        askEn: "Do you have Rejuvenex for skin after a procedure?"
      }
    },
    {
      id: "p-melatoning",
      store: "pharmacy",
      role: "Pigment cream",
      name: "Melatoning Cream 2%",
      kr: "멜라토닝크림",
      rom: "mel-la-to-ning keu-rim",
      size: "30 g tube",
      price: 15000,
      priceNote: "30 g from ₩15,000; a 50 g tube is also sold",
      ingredient: "Hydroquinone 20 mg per gram (2%)",
      cls: "일반의약품 · over the counter",
      why: "Fading melasma and dark patches. Korea is unusual in selling hydroquinone without a prescription, which is exactly why the warnings matter more than the price.",
      pregnancy: "Not for use in pregnancy. In nursing it is a caution rather than a ban: ask.",
      hydroquinone: true,
      angles: {
        pigment: "The 2% strength: the gentler of the two over the counter, and still a bleaching agent with a sunscreen commitment attached."
      },
      card: {
        useKr: "기미와 색소침착을 옅게 하는 2% 히드로퀴논 크림입니다.",
        useEn: "A 2% hydroquinone cream that fades melasma and dark patches.",
        doseKr: "하루 1~2회, 기미 부위에만 얇게. 2개월까지 사용하고 나아지지 않으면 중단하세요.",
        doseEn: "Once or twice a day, on the patches only. Stop after about two months without improvement.",
        cautionKr: "임신 중에는 사용하지 않습니다. 수유 중에는 약사와 상의하세요. 12세 미만은 사용하지 않습니다. 바르는 부위에 매일 자외선 차단제를 바르세요.",
        cautionEn: "Not in pregnancy. Ask while nursing. Not for children under 12. Sunscreen on the patch every day.",
        askKr: "기미 크림 있어요? 히드로퀴논 2%짜리로 주세요. 임신 중은 아닙니다.",
        askEn: "A melasma cream — the 2% hydroquinone one. I am not pregnant."
      }
    },
    {
      id: "p-domina",
      store: "pharmacy",
      role: "Pigment cream",
      name: "Domina Cream 4%",
      kr: "도미나크림",
      rom: "do-mi-na keu-rim",
      size: "50 g tube",
      price: 39000,
      priceNote: "50 g: ₩34,000–44,000; a 60 g jar ₩36,000–42,000",
      ingredient: "Hydroquinone 40 mg per gram (4%)",
      cls: "일반의약품 · over the counter",
      why: "The one visitors ask for by name. Strong, effective, and not for casual use on a whole face.",
      pregnancy: "Not for use in pregnancy. Nursing is a caution: ask first.",
      hydroquinone: true,
      angles: {
        pigment: "The stronger over-the-counter strength, for a patch that has not moved with 2%. Same warnings, twice the concentration: patches only, sunscreen daily, two months at most."
      },
      card: {
        useKr: "기미·색소침착용 4% 히드로퀴논 크림입니다. 2%보다 강합니다.",
        useEn: "A 4% hydroquinone cream for melasma — stronger than the 2%.",
        doseKr: "하루 1~2회, 기미 부위에만 얇게. 2개월까지 사용하세요.",
        doseEn: "Once or twice a day, on the patches only, for up to two months.",
        cautionKr: "임신 중에는 사용하지 않습니다. 처음에는 작은 부위에 24시간 테스트하세요. 바르는 부위에 매일 자외선 차단제를 바르세요.",
        cautionEn: "Not in pregnancy. Patch test a small area for 24 hours first. Sunscreen on the patch every day.",
        askKr: "도미나크림 4% 있어요? 기미 부위에만 쓸 겁니다.",
        askEn: "The 4% Domina cream — for the patches only."
      }
    }
  ];

  /* ------------------------------------------------------------------
     The three questions
     ------------------------------------------------------------------ */
  var concerns = [
    {
      id: "glass",
      n: "01",
      label: "Glass Skin & Hydration",
      sub: "Dewy, plump, nothing heavy",
      note: "The bag is built around water first: a hydrating serum, a cleanser that does not strip, and a mask that makes the first week feel like a treat. The pharmacy adds the one tube that finishes the look.",
      pool: ["oy-torriden", "p-bepanthen", "oy-roundlab-cleanser", "oy-medihill-mask", "oy-roundlab-sunscreen", "oy-estra-cream", "oy-illiyoon-lotion", "oy-roundlab-sunstick", "oy-goodal-serum", "oy-romand-tint"]
    },
    {
      id: "acne",
      n: "02",
      label: "Acne & Pharmacy Spot Care",
      sub: "The counter, not the shelf",
      note: "Two of the seven tubes are here, and the pharmacist will hand either over without a prescription. The rest of the bag exists to keep the treatment tolerable: a low-pH cleanse, a barrier cream, sunscreen that will not clog.",
      pool: ["oy-beplain-foam", "p-acnon", "oy-estra-cream", "p-aclin", "oy-roundlab-sunscreen", "p-patima", "oy-medihill-mask", "p-bepanthen", "oy-clio-cushion", "oy-romand-tint"]
    },
    {
      id: "pigment",
      n: "03",
      label: "Pigmentation & Melasma",
      sub: "Fade it, then keep it faded",
      note: "Hydroquinone is sold over the counter in Korea, and that is the whole reason this page is careful. The bag pairs the cream with the two things that decide whether it works: sunscreen and a barrier cream.",
      pool: ["oy-goodal-serum", "p-melatoning", "oy-roundlab-sunscreen", "oy-roundlab-sunstick", "oy-estra-cream", "p-domina", "oy-medihill-mask", "oy-roundlab-cleanser", "oy-romand-tint", "oy-lilybyred-blush"]
    },
    {
      id: "barrier",
      n: "04",
      label: "Barrier Repair & Anti-Ageing",
      sub: "Calm first, then everything else",
      note: "Irritated, reactive, or fresh from a clinic: the bag puts ceramides and panthenol first and keeps the actives out until the skin has settled. The pharmacy step is a pharmacist’s judgement, not a shelf pick.",
      pool: ["oy-estra-cream", "p-bepanthen", "oy-illiyoon-lotion", "p-rejuvenex", "oy-roundlab-cleanser", "oy-roundlab-sunscreen", "oy-medihill-mask", "oy-torriden", "oy-clio-cushion", "oy-anove-hair-oil"]
    },
    {
      id: "travel",
      n: "05",
      label: "Travel & Hair–Body",
      sub: "The suitcase bag",
      note: "Small, sealed, and useful on the eighth day of a trip: hair oil, a sunscreen you will actually reapply, and the pharmacy tube for hotel air and cold hands.",
      pool: ["oy-anove-hair-oil", "p-bepanthen", "oy-roundlab-sunstick", "oy-medihill-mask", "oy-romand-tint", "oy-roundlab-sunscreen", "oy-lilybyred-blush", "oy-clio-cushion", "oy-illiyoon-lotion", "oy-beplain-foam"]
    }
  ];

  var budgets = [
    { id: "b50", label: "Under $50", sub: "One small bag", maxUsd: 50, maxKrw: 67050 },
    { id: "b120", label: "$50–$120", sub: "A full routine", maxUsd: 120, maxKrw: 160920 },
    { id: "b200", label: "$120+", sub: "The routine and the gifts", maxUsd: null, maxKrw: null }
  ];

  /* ------------------------------------------------------------------
     The four neighbourhoods
     store.kind: olive | pharmacy
     ------------------------------------------------------------------ */
  var areas = [
    {
      id: "myeongdong",
      label: "Myeongdong",
      sub: "The global store and the makeup floor",
      note: "The only place in this planner where two Olive Youngs, a pharmacy with English on the floor and a refund desk sit inside four minutes of each other. It is also the busiest: 10 a.m. or after 8 p.m.",
      stores: [
        {
          kind: "olive",
          name: "Olive Young Myeongdong Town",
          kr: "올리브영 명동 타운",
          addr: "53 Myeongdong-gil, Jung-gu",
          exit: "Myeongdong (line 4) exit 8, or Euljiro 1-ga exit 5",
          hours: "10:00 to 22:30",
          why: "The global store: foreign-language staff, a Global Tax Free desk on 2F for slips another shop’s till would not take."
        },
        {
          kind: "olive",
          name: "Central Myeongdong Town",
          kr: "센트럴 명동 타운",
          addr: "27 Myeongdong 8-gil, M Plaza B1 to 3F",
          exit: "Myeongdong exit 6",
          hours: "10:00 to 22:30",
          why: "The makeup floor, two minutes from the global store, with a shorter till queue."
        },
        {
          kind: "pharmacy",
          name: "Myeongdong Ready Young",
          kr: "명동 레디영약국",
          addr: "Myeongdong 8na-gil 7",
          exit: "Myeongdong exit 6, about 2 min",
          hours: "10:00 to 00:30",
          why: "English, Japanese and Chinese on the floor, instant tax refund at the counter, a skin scanner, 02-318-5973."
        }
      ],
      route: {
        title: "Myeongdong in three hours",
        intro: "Pharmacy first, flagships second, one till at the end. The order matters: the pharmacy is the only stop that needs a conversation, and the creams are small enough to carry all afternoon.",
        steps: [
          { when: "0:00", title: "Exit 6, into the pharmacy", body: "명동 레디영약국 is about two minutes away, open to 00:30. Show the card on your phone, buy the tube, and put it in the bag: it is the smallest thing you will carry all day and the only thing that needs a counter conversation." },
          { when: "0:25", title: "Cross to the global store", body: "Olive Young Myeongdong Town at 명동길 53, exit 8 or Euljiro 1-ga exit 5. Two floors and English on the floor. If a receipt from another shop needs a refund desk, the Global Tax Free desk is on 2F and takes slips from its own operator only." },
          { when: "1:20", title: "The makeup floor", body: "센트럴 명동 타운 at 명동8길 27, exit 6, for colour and base shades. Test the tint on your hand and the cushion on your jaw, then put both down and keep walking: the buying happens at one till." },
          { when: "2:10", title: "Decide, then walk back", body: "Compare your list against what you actually tested, walk back to the store that has all of it, and pay once. Two shops means two receipts, each of which has to clear ₩15,000 on its own." },
          { when: "2:40", title: "One receipt, passport out", body: "At the till: the physical passport on the counter before the last item is scanned, 즉시 환급 해주세요, and check the Tax Free line prints. That single receipt is the refund." }
        ],
        foot: "No time? The pharmacy and the global store alone are forty minutes, and the bag is still one receipt."
      }
    },
    {
      id: "seongsu",
      label: "Seongsu & Olive Young N",
      sub: "The biggest store, and a lane of flagships",
      note: "The chain’s largest store, a pharmacy across the street, and four flagship doors on one lane. The trip is half a day and the bag stays light because the buying happens on the way back.",
      stores: [
        {
          kind: "olive",
          name: "Olive Young N Seongsu",
          kr: "올리브영 N 성수",
          addr: "13 Yeonmujang 7-gil, Seongdong-gu",
          exit: "Seongsu (line 2) exit 4, 100 m",
          hours: "10:00 to 22:00, last entry 21:45",
          why: "About 1,400 pyeong, shops on floors 1 to 3, testers everywhere and a skin scanner that takes same-day bookings."
        },
        {
          kind: "pharmacy",
          name: "Seongsu Berrynew Pharmacy",
          kr: "성수베리뉴약국",
          addr: "Yeonmujang 7-gil 12",
          exit: "Seongsu exit 4, about 2 min",
          hours: "10:00 to 23:00",
          why: "Directly across from the store at number 13. Small, quick and Korean-only, which is exactly what the card is for."
        },
        {
          kind: "pharmacy",
          name: "Seongsu Yeonmujang-gil Ready Young",
          kr: "성수 연무장길 레디영약국",
          addr: "Yeonmujang-gil 4",
          exit: "Ttukseom exit 5, about 6 min",
          hours: "10:00 to 23:00",
          why: "The English-speaking option for the lane, six minutes from the flagships."
        }
      ],
      route: {
        title: "Seongsu in half a day",
        intro: "Test on the lane, buy at the station. The one rule that keeps the receipt clean: everything goes into the bag on the way back.",
        steps: [
          { when: "12:00", title: "Exit 4, into N Seongsu", body: "100 m from the exit. Sign up for the skin scanner the moment you walk in — same-day bookings only, a few dozen readings a day, and the list fills before noon at a weekend. Then work down through 3F skincare, 2F colour, 1F last." },
          { when: "13:15", title: "The pharmacy across the street", body: "성수베리뉴약국 at 연무장7길 12, open to 23:00. Buy the scar gel and the spot cream here, before the lane takes your attention. Korean only: show the card and point at the line." },
          { when: "13:40", title: "The lane, west to the park", body: "Tamburins and Rom&nd are ten minutes apart on Yeonmujang-gil, both open to 21:00. Amore Seongsu is closed and moving along this lane until late January 2027, so check before you walk over." },
          { when: "15:30", title: "Seoul Forest, then back", body: "The far end of the lane is the park and a coffee. Turn around there and let the lane bring you back to Olive Young N, where the whole bag gets rung at one till, on one receipt." }
        ],
        foot: "One hour only? Exit 4 into the store, straight up to 3F, down through 2F, out past the tills; the pharmacy takes five minutes with the card."
      }
    },
    {
      id: "gangnam",
      label: "Gangnam & Hongdae",
      sub: "The two late options",
      note: "Two neighbourhoods, both open late, half an hour apart. Pick one per evening rather than trying to do both: Gangnam for the pharmacy after dinner, Hongdae for the latest closing time in the book.",
      stores: [
        {
          kind: "pharmacy",
          name: "Gangnam Ready Young",
          kr: "강남 레디영약국",
          addr: "Seocho-daero 77-gil 5",
          exit: "Gangnam exit 10, about 2 min",
          hours: "10:00 to 23:00",
          why: "The late stop on the Gangnam side, after dinner."
        },
        {
          kind: "olive",
          name: "Olive Young Hongdae Town",
          kr: "올리브영 홍대 타운",
          addr: "57 Hongik-ro 6-gil, Mapo-gu",
          exit: "Hongdae (line 2, airport line) exit 8, 92 m",
          hours: "10:00 to 22:30, 23:00 Friday and Saturday",
          why: "A fragrance bar on 2F, a hair styling bar on 3F, and the latest closing of the four stores."
        },
        {
          kind: "pharmacy",
          name: "Hongdae Ready Young",
          kr: "홍대 레디영약국",
          addr: "Hongik-ro 6-gil 8",
          exit: "Hongdae exit 9, about 3 min",
          hours: "10:00 to 23:00",
          why: "A few minutes from Olive Young Hongdae Town, which makes it the obvious pairing."
        }
      ],
      route: {
        title: "Gangnam or Hongdae, in the evening",
        intro: "Neither of these is a beauty district in the way Myeongdong is. Both are used for one thing here: a late pharmacy, and in Hongdae a store that stays open when the others have shut.",
        steps: [
          { when: "19:00", title: "Gangnam, after dinner", body: "강남 레디영약국 at exit 10, two minutes from the station, open to 23:00. This planner has no Olive Young flagship in Gangnam: buy the cosmetics in Myeongdong or Hongdae and bring the cream question here." },
          { when: "20:30", title: "Hongdae, the latest closing", body: "Olive Young Hongdae Town at exit 8, 92 m: 22:30 on weekdays, 23:00 on Friday and Saturday. The fragrance bar is 2F and the hair styling bar 3F, which is where the hair oil earns its place in the bag." },
          { when: "22:00", title: "The pharmacy on the same street", body: "홍대 레디영약국 at Hongik-ro 6-gil 8, exit 9, three minutes away and open to 23:00. The pairing is why this neighbourhood is worth a separate evening." }
        ],
        foot: "The airport line stops at Hongdae, so the last evening before a morning flight can end here rather than in Myeongdong."
      }
    },
    {
      id: "flexible",
      label: "Flexible",
      sub: "Pick by the clock",
      note: "No fixed plan is the honest answer for a short trip: the four stores close between 22:00 and 23:00, the Myeongdong pharmacies at 00:30, and the airport is an hour away. Choose the store by the hour you have, not by the map.",
      stores: [
        {
          kind: "olive",
          name: "Olive Young N Seongsu",
          kr: "올리브영 N 성수",
          addr: "13 Yeonmujang 7-gil, Seongdong-gu",
          exit: "Seongsu exit 4, 100 m",
          hours: "10:00 to 22:00, last entry 21:45",
          why: "The biggest store and the skin scanner: worth the trip if you have an afternoon."
        },
        {
          kind: "olive",
          name: "Olive Young Myeongdong Town",
          kr: "올리브영 명동 타운",
          addr: "53 Myeongdong-gil, Jung-gu",
          exit: "Myeongdong exit 8, or Euljiro 1-ga exit 5",
          hours: "10:00 to 22:30",
          why: "The safest single stop: English on the floor, a refund desk on 2F, and a pharmacy two minutes away."
        },
        {
          kind: "pharmacy",
          name: "Myeongdong Ready Young",
          kr: "명동 레디영약국",
          addr: "Myeongdong 8na-gil 7",
          exit: "Myeongdong exit 6, about 2 min",
          hours: "10:00 to 00:30",
          why: "The latest pharmacy in the book, and the one that will still be open after a late dinner."
        }
      ],
      route: {
        title: "Pick by the clock",
        intro: "One table decides it. Everything below is open at the hour in the left column; the airport is an hour from all of them.",
        steps: [
          { when: "Before 21:30", title: "N Seongsu, the full store", body: "Last entry is 21:45 and the shutters are at 22:00. If you want the skin scanner and the biggest shelf, this is the store, and the pharmacy across the street closes at 23:00." },
          { when: "21:30 to 22:30", title: "Myeongdong Town", body: "Open to 22:30, seven days. A pharmacy two minutes away (to 00:30), the makeup floor at Central Myeongdong Town, and the Global Tax Free desk on 2F if a slip needs sorting." },
          { when: "22:30 to 23:00", title: "Hongdae, Friday or Saturday only", body: "Olive Young Hongdae Town closes at 23:00 on Friday and Saturday, 22:30 otherwise. The pharmacy three minutes away closes at 23:00 every night." },
          { when: "After 23:00", title: "The pharmacy, nothing else", body: "명동 레디영약국 stays open to 00:30 and issues instant refunds at the counter. The cosmetics can wait for the morning; the tube can travel home tomorrow." }
        ],
        foot: "A Sunday? Neighbourhood pharmacies are the ones that close, so plan the tube for a weekday and treat Sunday as the shelf day."
      }
    }
  ];

  /* ------------------------------------------------------------------
     Locked: shade and alternative matcher
     ------------------------------------------------------------------ */
  var shades = [
    { want: "A grape-juice lip", ask: "롬앤 더 쥬시 래스팅 틴트 #25 베어 그레이프", rom: "#25 Bae-eo geu-re-i-peu", price: 9900, note: "The shade the December ranking sells most of, and the safest gift in the store." },
    { want: "A warm nude instead", ask: "롬앤 더 쥬시 래스팅 틴트 #23 누카다미아", rom: "#23 Nu-ka-da-mi-a", price: 9900, note: "For a warmer skin or a gift where #25 feels too pink." },
    { want: "A flush you can apply with a finger", ask: "릴리바이레드 러브빔 치크밤 01 청초빔 · 03 감성빔", rom: "01 cheong-cho-bim · 03 gam-seong-bim", price: 9800, note: "01 for a cool flush, 03 warmer. No brush, which is the point on a trip." },
    { want: "A base that will not oxidise by dinner", ask: "클리오 킬 커버 파운웨어 쿠션 02 린제리 · 03 리넨", rom: "02 rin-je-ri · 03 ri-nen", price: 27000, note: "02 for cooler skin, 03 for warmer. The bundle carries a refill." },
    { want: "A cheaper barrier cream", ask: "비판텐 5% 일반 연고 50 g", rom: "bi-pan-ten 5% il-ban yeon-go", price: 5500, note: "The plain 5% ointment, 50 g, from ₩5,500: same dexpanthenol, no tube with a brand on it." },
    { want: "If the shop is out of 애크논크림", ask: "파티마겔 2.5%", rom: "pa-ti-ma gel", price: 9500, note: "Benzoyl peroxide instead of ibuprofen piconol: works on clogged and inflamed spots, bleaches fabric." },
    { want: "A spot that looks infected", ask: "후시딘 연고 또는 에스로반 연고", rom: "hu-si-din · e-seu-ro-ban", price: null, note: "Fusidic acid and mupirocin are over the counter in Korea and prescription-only in many countries. A pharmacist will hand one over for an infected spot or a small wound. Ask the price at the counter." },
    { want: "The same pigment cream, stronger", ask: "도미나크림 4%", rom: "do-mi-na keu-rim", price: 39000, note: "Twice the hydroquinone, the same warnings: patches only, sunscreen daily, two months at most, never in pregnancy." }
  ];

  /* ------------------------------------------------------------------
     Locked: the counter cards (the kit's three full-page cards)
     ------------------------------------------------------------------ */
  var cards = [
    {
      key: "olive",
      label: "Counter card 01 · 올리브영",
      title: "At Olive Young",
      intro: "Seven lines for the till. The last two decide the refund, so say them before the payment closes.",
      entries: [
        { kr: "이거 재고 있나요?", rom: "i-geo jae-go in-na-yo?", en: "Do you have this in stock?" },
        { kr: "테스터 써봐도 돼요?", rom: "te-seu-teo sseo-bwa-do dwae-yo?", en: "May I try the tester?" },
        { kr: "같은 거 두 개 주세요", rom: "gat-eun geo du gae ju-se-yo", en: "Two of the same, please." },
        { kr: "샘플 주실 수 있어요?", rom: "sam-peul ju-sil su i-sseo-yo?", en: "Could I have a sample?" },
        { kr: "따로 계산해 주세요", rom: "tta-ro gye-san hae-ju-se-yo", en: "Please ring these separately." },
        { kr: "즉시 환급 해주세요", rom: "jeuk-si hwan-geup hae-ju-se-yo", en: "Instant tax refund, please." },
        { kr: "여권 여기 있어요", rom: "yeo-gwon yeo-gi i-sseo-yo", en: "Here is my passport." }
      ]
    },
    {
      key: "pharmacy",
      label: "Counter card 02 · 약국",
      title: "At the Pharmacy",
      intro: "Say the problem, then hand over the phone. The melasma cream is hydroquinone, so say 임신 중이에요 before you ask for it.",
      entries: [
        { kr: "여드름 연고 있어요?", rom: "yeo-deu-reum yeon-go i-sseo-yo?", en: "Do you have an acne cream?" },
        { kr: "흉터에 바르는 거 있어요?", rom: "hyung-teo-e ba-reu-neun geo i-sseo-yo?", en: "Something for scars?" },
        { kr: "기미 크림 있어요?", rom: "gi-mi keu-rim i-sseo-yo?", en: "Do you have a melasma cream?" },
        { kr: "임신 중이에요", rom: "im-sin jung-i-e-yo", en: "I am pregnant." },
        { kr: "알레르기가 있어요", rom: "al-le-reu-gi-ga i-sseo-yo", en: "I have an allergy." },
        { kr: "무슨 성분이에요?", rom: "mu-seun seong-bun-i-e-yo?", en: "What is the active ingredient?" },
        { kr: "어떻게 발라요?", rom: "eo-tteo-ke bal-la-yo?", en: "How do I apply it?" }
      ]
    },
    {
      key: "refund",
      label: "Counter card 03 · 환급",
      title: "The Refund and the Airport",
      intro: "For a till that has not mentioned tax, a slip that needs reissuing, and the customs desk at Incheon.",
      entries: [
        { kr: "택스 리펀 되나요?", rom: "taek-seu ri-peon doe-na-yo?", en: "Can I get a tax refund?" },
        { kr: "여권 실물 가져왔어요", rom: "yeo-gwon sil-mul ga-jyeo-wa-sseo-yo", en: "I have my physical passport." },
        { kr: "환급 전표 주세요", rom: "hwan-geup jeon-pyo ju-se-yo", en: "Please give me the refund slip." },
        { kr: "이거 환급 대상인가요?", rom: "i-geo hwan-geup dae-sang-in-ga-yo?", en: "Is this item eligible?" },
        { kr: "환급률이 몇 퍼센트예요?", rom: "hwan-geup-nyul-i myeot peo-sen-teu-ye-yo?", en: "What percentage is the refund?" },
        { kr: "세관 반출확인 창구는 어디예요?", rom: "se-gwan ban-chul-hwak-in chang-gu-neun eo-di-ye-yo?", en: "Where is the customs desk for the export confirmation?" }
      ]
    }
  ];

  /* ------------------------------------------------------------------
     Locked: checklists
     ------------------------------------------------------------------ */
  var checklist = [
    {
      title: "Before the till",
      items: [
        "The passport is the booklet, not a photograph of it. The terminal reads the strip inside the cover.",
        "One receipt, ₩15,000 or more, under ₩1,000,000. Two receipts of ₩14,000 earn nothing.",
        "The Tax Free line is printed on the receipt, and the total on the screen matched what you expected.",
        "Sanitary products, shopping bags and dried fruit go on a separate receipt: they are outside the scheme and do not count toward the ₩15,000.",
        "You know what you have refunded so far, against the ₩5,000,000 ceiling for the whole stay."
      ]
    },
    {
      title: "At Incheon",
      items: [
        "Customs confirmation first, in the departures hall before security: kiosk or desk. Nothing after security can supply it.",
        "Selected for inspection? The refund customs desk is in the check-in hall: Terminal 1 rows E and J, Terminal 2 rows F and G. Bring the goods.",
        "Goods in a checked bag? Tell the airline at check-in, keep the bag, and show it at the oversized-baggage belt before it disappears.",
        "Then the refund desk, airside: Terminal 1 third floor near gate 28 (07:00 to 22:00), Terminal 2 third floor opposite gate 250 and near gate 253 (07:00 to 21:30).",
        "Kiosks run around the clock and pay in won, Alipay or WeChat Pay, or onto a card if you ask.",
        "The instant refund needs no customs stamp, but keep the goods sealed: an opened jar is a discussion."
      ]
    },
    {
      title: "Packing it home",
      items: [
        "A toner or a mist counts as a liquid at security: put the bottle in the hold and keep the sticks and the cushion in your bag.",
        "Twelve sheet masks weigh less than one bottle of toner, and they are the cheapest way to fill a gap in a gift bag.",
        "One purchase stays unopened until you are through security, in case customs asks to see what you bought.",
        "Each traveller has their own ₩5,000,000 ceiling: shopping for two people means ringing it separately, with both passports.",
        "Keep the receipt until the money lands, whichever route you used."
      ]
    }
  ];

  /* The four numbers, for the free explainer --------------------- */
  var numbers = [
    { n: "₩15,000", what: "The smallest receipt that qualifies. Split badly and you get nothing." },
    { n: "₩1,000,000", what: "The ceiling on one receipt. At it or above, the till cannot refund." },
    { n: "₩5,000,000", what: "The ceiling for your whole stay, counting every instant refund." },
    { n: "3 months", what: "How long you have to carry the goods out of Korea." }
  ];

  g.KBP_DATA = {
    meta: meta,
    refund: refund,
    products: products,
    concerns: concerns,
    budgets: budgets,
    areas: areas,
    shades: shades,
    cards: cards,
    checklist: checklist,
    numbers: numbers
  };
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
