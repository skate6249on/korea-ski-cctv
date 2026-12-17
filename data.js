// 전국 스키장 데이터 (스트림 주소: 2026-12-17 확인)
window.REGION_LABEL = { gyeonggi: "경기", gangwon: "강원", south: "충청·전라·경상" };
const ELYSIAN_TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJwYXRoIjoiL21haW4uc3RyZWFtIiwiZXhwIjoxODI0ODcyNDAwfQ.ZQxQ30C3ZxdlaA88LHJTN1dhdMhxxjPUAEI1ymZnB1g";
const H = (id, name, src, extra = {}) => ({ id, name, kind: "hls", src, ...extra });
const HTTP_NOTE = "리조트 서버가 HTTPS를 지원하지 않아, 보안 연결(https) 페이지 안에서는 브라우저가 재생을 막습니다. 아래 버튼으로 공식 웹캠을 열어 주세요.";
window.RESORTS = [
  { id: "konjiam", name: "곤지암리조트", shortName: "곤지암", region: "gyeonggi", place: "경기 광주 도척",
    lat: 37.336926, lon: 127.293508, sLat: 37.328921, sLon: 127.281187, baseEl: 175, summitEl: 499,
    homepage: "https://www.konjiamresort.co.kr/", webcamUrl: "https://m.konjiamresort.co.kr/ski/skiLveCam.dev",
    statusUrl: "https://m.konjiamresort.co.kr/ski/skiSlope.dev",
    cameras: [[1,"정상 휴게소"],[2,"정상부 슬로프 (씽큐, 그램)"],[5,"중간 슬로프 (와이낫 상단)"],[3,"초중급 베이스 (휘센)"],[4,"중상급 베이스 (와이낫, CNP)"]]
      .map(([n, name]) => H("konjiam-" + n, name, "https://video.fpkorea.com/konjiam/cam0" + n + ".stream/playlist.m3u8")) },
  { id: "jisan", name: "지산포레스트리조트", shortName: "지산", region: "gyeonggi", place: "경기 이천 마장",
    lat: 37.217222, lon: 127.344901, sLat: 37.209838, sLon: 127.343431, baseEl: 122, summitEl: 284,
    homepage: "https://www.jisanresort.co.kr/", webcamUrl: "https://www.jisanresort.co.kr/w/ski/slopes/webcam.asp",
    statusUrl: "https://www.jisanresort.co.kr/w/ski/slopes/info.asp",
    cameras: [[1,"레몬 탑승장"],[2,"오렌지 / 뉴오렌지 탑승장"],[3,"5번 / 6번 슬로프"],[4,"블루 탑승장"],[5,"실버 탑승장"]]
      .map(([n, name]) => H("jisan-" + n, name, "https://ant.livecity.co.kr:5443/jisancam/streams/jisan" + n + ".m3u8",
        { pageUrl: "https://ant.livecity.co.kr:5443/jisancam/play.html?id=jisan" + n + "&playOrder=hls" })) },
  { id: "yongpyong", name: "모나 용평", shortName: "용평", region: "gangwon", place: "강원 평창 대관령",
    lat: 37.644475, lon: 128.679931, sLat: 37.611407, sLon: 128.671577, baseEl: 758, summitEl: 1412,
    homepage: "https://www.yongpyong.co.kr/", webcamUrl: "https://www.yongpyong.co.kr/mobile/kor/realTime/ypResortWebcam.do",
    statusUrl: "https://www.yongpyong.co.kr/mobile/kor/skiNboard/slope/openStatusBoard.do",
    cameras: [["08","베이스전경 / 레드 슬로프"],["10","핑크 슬로프"],["11","옐로우 슬로프"],["04","메가그린 슬로프"],["01","발왕산 氣 스카이워크"],["02","발왕산 천년주목숲길"],["05","모나용평 진입로"]]
      .map(([c, name]) => H("yp-" + c, name, "https://live.yongpyong.co.kr/cam" + c + "/index.m3u8")) },
  { id: "high1", name: "하이원리조트", shortName: "하이원", region: "gangwon", place: "강원 정선 고한",
    lat: 37.207905, lon: 128.825829, sLat: 37.183029, sLon: 128.817148, baseEl: 942, summitEl: 1344,
    homepage: "https://www.high1.com/", webcamUrl: "https://www.high1.com/webcam/pop_webcam.do?ch=1",
    statusUrl: "https://www.high1.com/ski/slopeView.do?key=748&mode=p",
    cameras: [["1","하이원탑 (제우스1 입구)"],["2","하이원탑 (헤라2 입구)"],["3","하이원탑 (아폴로1 입구)"],["4","마운틴허브 (스노우월드 입구)"],["5","마운틴허브 (아폴로3 입구)"],["6","마운틴허브 (아테나2 입구)"],["7","마운틴 베이스 (아테나 리프트)"],["8","아테나2 하단"],["9","밸리탑 (빅토리아1 입구)"],["10","제우스2 합류구간"],["11","밸리허브 (헤라 리프트 입구)"],["12","밸리허브 (아폴로3 합류)"],["13","밸리허브 (제우스3)"],["14","제우스3 중단"],["15","아폴로4 중단"],["16","아폴로 베이스"],["17","제우스3 하단"],["18","밸리 베이스"]]
      .map(([ch, name]) => H("high1-" + ch, name, "http://59.30.12.195:1935/live/_definst_/ch" + ch + ".stream/playlist.m3u8",
        { insecure: true, note: HTTP_NOTE, pageUrl: "https://www.high1.com/webcam/pop_webcam.do?ch=" + ch })) },
  { id: "phoenix", name: "휘닉스 스노우파크", shortName: "휘닉스", region: "gangwon", place: "강원 평창 봉평",
    lat: 37.583297, lon: 128.325111, sLat: 37.57409, sLon: 128.310128, baseEl: 657, summitEl: 1055,
    homepage: "https://phoenixhnr.co.kr/", webcamUrl: "https://phoenixhnr.co.kr/page/pyeongchang/guide/operation/sketchMovie",
    statusUrl: "https://phoenixhnr.co.kr/static/pyeongchang/snowpark/slope-lift?tabId=2",
    cameras: [["yh_02_02","호크 / 스패로우"],["sp_01_01","도도"],["ht_01_01","불새마루"],["bc_02_01","베이스"],["bc_01","펭귄"],["yh_01_01","스노우 빌리지"],["mb_03_02","몽블랑 정상"]]
      .map(([c, name]) => H("phx-" + c, name, "https://streaming.phoenixhnr.co.kr/hls/" + c + ".m3u8")) },
  { id: "vivaldi", name: "비발디파크", shortName: "비발디", region: "gangwon", place: "강원 홍천 서면",
    lat: 37.64481, lon: 127.68212, sLat: 37.63745, sLon: 127.690009, baseEl: 287, summitEl: 577,
    homepage: "https://www.sonohotelsresorts.com/", webcamUrl: "https://mice.sonohotelsresorts.com/daemyung.vp.utill.09_02_02_01.ds/dmparse.dm?areaType=S",
    statusUrl: "https://www.sonohotelsresorts.com/skiboard/status",
    note: "비발디파크 온라인캠은 리조트 전용 플레이어로만 송출되어 앱 안에서는 공식 페이지로 연결합니다.",
    cameras: [{ id: "vivaldi-live", name: "공식 온라인캠", kind: "external", src: "https://mice.sonohotelsresorts.com/daemyung.vp.utill.09_02_02_01.ds/dmparse.dm?areaType=S" }] },
  { id: "wellihilli", name: "웰리힐리파크", shortName: "웰리힐리", region: "gangwon", place: "강원 횡성 둔내",
    lat: 37.490504, lon: 128.249569, sLat: 37.480179, sLon: 128.243631, baseEl: 577, summitEl: 868,
    homepage: "https://www.wellihillipark.com/",
    webcamUrl: "https://live.wellihillipark.com/wellihillipark/_definst_/cam02.stream/playlist.m3u8", statusUrl: null,
    cameras: [["02","알파"],["03","베이스"],["04","슬로프 광장 / 전경"],["05","정상 광장"],["06","고카트 / MTB파크","스키 슬로프가 아닙니다"],["07","워터플래닛","워터파크 카메라입니다"]]
      .map(([c, name, note]) => H("welli-" + c, name, "https://live.wellihillipark.com/wellihillipark/_definst_/cam" + c + ".stream/playlist.m3u8", note ? { note } : {})) },
  { id: "elysian", name: "엘리시안 강촌", shortName: "엘리시안", region: "gangwon", place: "강원 춘천 남산",
    lat: 37.820268, lon: 127.590066, sLat: 37.815248, sLon: 127.58271, baseEl: 89, summitEl: 245,
    homepage: "https://www.elysian.co.kr/", webcamUrl: "https://webcam01.elysian.co.kr/main.stream/playlist.m3u8?token=" + ELYSIAN_TOKEN,
    statusUrl: "https://www.elysian.co.kr/gangchon/ski/ski_slope.asp",
    cameras: ["챌린지하우스 광장","페가수스 슬로프","디어 슬로프","래빗 슬로프","드래곤 슬로프","알프하우스 광장","스키하우스 광장","눈썰매장"]
      .map((name, i) => H("ely-" + (i + 1), name, "https://webcam0" + (i + 1) + ".elysian.co.kr/main.stream/playlist.m3u8?token=" + ELYSIAN_TOKEN)) },
  { id: "oakvalley", name: "오크밸리", shortName: "오크밸리", region: "gangwon", place: "강원 원주 지정",
    lat: 37.407486, lon: 127.807955, sLat: 37.402345, sLon: 127.819064, baseEl: 179, summitEl: 425,
    homepage: "https://oakvalley.co.kr/", webcamUrl: "https://app.oakvalley.co.kr/mobileapp/reserve/ski/webcam.do", statusUrl: null,
    cameras: [[1,"스노우파크 옥탑"],[5,"I 슬로프 전경"],[4,"G 슬로프 전경"],[3,"F 슬로프 전경"],[2,"플라워 정상"]]
      .map(([c, name]) => H("oak-" + c, name, "https://cctv-oak9.ktcdn.co.kr/ch" + c + ".stream/playlist.m3u8")) },
  { id: "alpensia", name: "알펜시아리조트", shortName: "알펜시아", region: "gangwon", place: "강원 평창 대관령",
    lat: 37.656947, lon: 128.672346, sLat: 37.650037, sLon: 128.673341, baseEl: 779, summitEl: 950,
    homepage: "https://www.alpensia.com/", webcamUrl: "https://www.alpensia.com/guide/web-cam.do",
    statusUrl: "https://m.alpensia.com/ski/slope-now.do?lang=ko",
    cameras: [{ id: "alpensia-live", name: "알펜시아 실시간 스트림", kind: "youtube", src: "mNElgJ0XYTU" }] },
  { id: "o2", name: "오투리조트", shortName: "오투", region: "gangwon", place: "강원 태백",
    lat: 37.177413, lon: 128.947762, sLat: 37.167622, sLon: 128.926934, baseEl: 846, summitEl: 1391,
    homepage: "https://www.o2resort.com/", webcamUrl: "https://www.o2resort.com/GDE/webcam.jsp",
    statusUrl: "https://www.o2resort.com/SKI/slopeOpen.jsp",
    cameras: [["0","글로리2 / 스키광장"],["1","드림1 (오렌지)"],["2","버금마루 (해피)"],["3","으뜸마루 (헤드)"],["20","글로리1 (타워콘도)"],["21","해피 / 패션2"],["22","드림2"],["23","글로리3"]]
      .map(([ch, name]) => H("o2-" + ch, name, "http://118.46.149.144:8080/ramdisk/cam" + ch + ".m3u8",
        { insecure: true, note: HTTP_NOTE, pageUrl: "http://118.46.149.144:8080/streaming/streamhls.jsp?ch=" + ch })) },
  { id: "muju", name: "무주덕유산리조트", shortName: "무주", region: "south", place: "전북 무주 설천",
    lat: 35.890715, lon: 127.736869, sLat: 35.864571, sLon: 127.744477, baseEl: 751, summitEl: 1510,
    homepage: "https://www.mdysresort.com/", webcamUrl: "https://www.mdysresort.com/guide/webcam.asp",
    statusUrl: "https://www.mdysresort.com/convert_main_slope_221207.asp",
    note: "무주 웹캠은 공식 팝업(http)에서 만료형 주소를 받아 재생하는 방식이라, 보안 연결 페이지 안에서는 직접 재생할 수 없습니다. 공식 웹캠 버튼으로 열어 주세요.",
    cameras: [["07","설천봉 정상"],["06","설천 상단 슬로프"],["08","모차르트, 미뉴에트"],["09","폴카"],["10","실크로드, 미뉴에트 하단"],["02","만선봉 정상"],["03","하이디하우스"],["04","서역기행, 썬다운"],["11","커넥션"],["05","설천하우스"],["01","만선하우스"]]
      .map(([c, name]) => ({ id: "muju-" + c, name, kind: "external", src: "http://www.mdysresort.com/guide/webcam_popup_jh.asp?cam_num=" + c,
        note: "공식 팝업 페이지에서 실시간 영상을 볼 수 있습니다." })) },
  { id: "eden", name: "에덴밸리리조트", shortName: "에덴밸리", region: "south", place: "경남 양산 원동",
    lat: 35.42875, lon: 128.984464, sLat: 35.419484, sLon: 128.983221, baseEl: 562, summitEl: 733,
    homepage: "https://www.edenvalley.co.kr/", webcamUrl: "https://www.edenvalley.co.kr/CS/cam_pop1.asp", statusUrl: null,
    note: "에덴밸리 웹캠은 외부 중계 플레이어로 열리며 다른 사이트 삽입이 막혀 있어, 공식 페이지로 연결합니다.",
    cameras: [
      { id: "eden-basic", name: "베이직", kind: "external", src: "https://rtsp.ru/embed/nKGZGiRD/" },
      { id: "eden-plaza", name: "슬로프 광장", kind: "external", src: "https://rtsp.ru/embed/dh6R7d4k" },
    ] },
];
