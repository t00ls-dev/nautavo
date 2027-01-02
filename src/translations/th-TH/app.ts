import { translate, type Words } from '../../dictionary';

/**
 * The app in Thai, by its English source, with the title and the description of
 * every page, addressing the reader as คุณ, without ครับ or ค่ะ. Glossary (one
 * term per concept): เส้นทาง is the route, แทร็ก the track of a file, คอร์ส the
 * TCX and FIT course; คำแนะนำเส้นทาง both the directions and the tab that lists
 * them, จุดเลี้ยว the turns a device announces. จุดเริ่มต้น / จุดหมาย / จุดแวะ
 * are the points, which are จุด, and เวลาออกเดินทาง the departure. ความสูง is the
 * elevation, ความสูงสะสม its gain, ทางขึ้นเขา the climbs and ความชัน the grade;
 * พื้นผิว the surface, จุดข้าม the Crossings coloring (bridges, tunnels,
 * ferries), ไหล่ทาง the shoulder, ข้อควรระวัง the Attention notice, ข้อมูลสำรอง
 * the saved routes and favorites file. A sentence ends without a mark, and a
 * space stands before the next one. Years are those of the common era.
 */
const th: Record<string, string> = {
  // The titles and the descriptions of the pages (src/seo.ts).
  'Nautavo: Route Planner & GPX Export': 'Nautavo: วางแผนเส้นทางและส่งออก GPX',
  'Plan routes on real roads, import GPX, FIT or TCX, replay activities, check weather, elevation, surface and crossings, then print, share or download GPX.':
    'วางแผนเส้นทางบนถนนจริง นำเข้า GPX, FIT หรือ TCX เล่นกิจกรรมซ้ำ ดูสภาพอากาศ ความสูง พื้นผิว สะพานและอุโมงค์ แล้วพิมพ์ แชร์ หรือดาวน์โหลด GPX',
  'Nautavo: Route Planner': 'Nautavo: วางแผนเส้นทาง',
  'Nautavo: Saved': 'Nautavo: ที่บันทึกไว้',
  'Nautavo: My account': 'Nautavo: บัญชีของฉัน',
  'Nautavo: Settings': 'Nautavo: การตั้งค่า',
  'Nautavo: Route Planning & GPX Help': 'Nautavo: ความช่วยเหลือเรื่องเส้นทางและ GPX',
  'Learn to plan and edit routes, import GPX, FIT and TCX, replay activities, read weather, elevation, surface and crossings, print, navigate and share routes.':
    'วิธีวางแผนและแก้ไขเส้นทาง นำเข้า GPX, FIT และ TCX เล่นกิจกรรมซ้ำ อ่านสภาพอากาศ ความสูง พื้นผิวและจุดข้าม พิมพ์ นำทาง และแชร์เส้นทาง',
  "Nautavo: What's New": 'Nautavo: มีอะไรใหม่',
  'See what changed lately in Nautavo: the main new features and improvements in the route planner and GPX export, newest first, with the earlier months.':
    'ดูสิ่งที่เปลี่ยนไปล่าสุดใน Nautavo: ฟีเจอร์ใหม่และการปรับปรุงหลักของการวางแผนเส้นทางและการส่งออก GPX เรียงจากใหม่ไปเก่า พร้อมเดือนก่อนหน้า',
  "Nautavo: What's New in December 2026": 'Nautavo: มีอะไรใหม่ในเดือนธันวาคม 2026',
  'The main changes in Nautavo in December 2026: the new home page, the account with sync, the address search, Attention, and a clearer map and weather.':
    'การเปลี่ยนแปลงหลักเดือนธันวาคม 2026: หน้าแรกใหม่ บัญชีที่ซิงค์ได้ การค้นหาที่อยู่ ข้อควรระวัง และแผนที่กับสภาพอากาศที่ชัดเจนขึ้น',
  "Nautavo: What's New in November 2026":
    'Nautavo: มีอะไรใหม่ในเดือนพฤศจิกายน 2026',
  'The main changes in Nautavo in November 2026: the first version, navigation, favorite places, recorded activities, the printed route, crossings and more.':
    'การเปลี่ยนแปลงหลักเดือนพฤศจิกายน 2026: เวอร์ชันแรก การนำทาง สถานที่โปรด กิจกรรมที่บันทึก เส้นทางฉบับพิมพ์ จุดข้าม และอื่นๆ',
  'Nautavo: A Komoot Alternative for Route Planning':
    'Nautavo: ทางเลือกแทน Komoot สำหรับวางแผนเส้นทาง',
  'Compare Nautavo and Komoot side by side: route planning, GPX, FIT and TCX import, weather, elevation, printing, navigation, and how to switch.':
    'เทียบ Nautavo กับ Komoot: การวางแผนเส้นทาง การนำเข้า GPX, FIT และ TCX สภาพอากาศ ความสูง การพิมพ์ การนำทาง และวิธีย้ายมาใช้',
  'Nautavo: Route Planners Compared': 'Nautavo: เปรียบเทียบเครื่องมือวางแผนเส้นทาง',
  'Nautavo, Komoot, Strava, Ride with GPS and Plotaroute compared: route planning, file import and export, weather, elevation, offline maps and navigation.':
    'เทียบ Nautavo, Komoot, Strava, Ride with GPS และ Plotaroute: การวางแผน การนำเข้าและส่งออกไฟล์ สภาพอากาศ ความสูง แผนที่ออฟไลน์ และการนำทาง',
  'Nautavo: How to Create a GPX File': 'Nautavo: วิธีสร้างไฟล์ GPX',
  'Create a GPX file from a route you plan on the map: add points, check the route and export the full track as GPX, or TCX and FIT courses with turns.':
    'สร้างไฟล์ GPX จากเส้นทางที่วางแผนบนแผนที่: เพิ่มจุด ตรวจเส้นทาง แล้วส่งออกแทร็กเต็มเป็น GPX หรือเป็นคอร์ส TCX และ FIT พร้อมจุดเลี้ยว',
  'Nautavo: How to Plan a Cycling Route': 'Nautavo: วิธีวางแผนเส้นทางปั่นจักรยาน',
  'Plan a cycling route on real roads, check the weather at the time you pass, the climbs, the surface and crossings, then export, print or share it.':
    'วางแผนเส้นทางปั่นจักรยานบนถนนจริง ดูสภาพอากาศตามเวลาที่ผ่าน ทางขึ้นเขา พื้นผิว และจุดข้าม แล้วส่งออก พิมพ์ หรือแชร์',
  'Nautavo: Privacy': 'Nautavo: ความเป็นส่วนตัว',
  'What Nautavo keeps on your device and in your account, what it sends to routing, search, weather and map services, and how visits are counted.':
    'สิ่งที่ Nautavo เก็บไว้ในอุปกรณ์และบัญชีของคุณ สิ่งที่ส่งไปยังบริการเส้นทาง ค้นหา สภาพอากาศ และแผนที่ และวิธีนับการเข้าชม',
  'Nautavo: Terms of Use': 'Nautavo: ข้อกำหนดการใช้งาน',
  'The terms for using Nautavo: a route planner offered as it is, the account and its sync, map data and services, and the traffic rules on the way.':
    'ข้อกำหนดการใช้ Nautavo: เครื่องมือวางแผนเส้นทางที่ให้บริการตามสภาพ บัญชีและการซิงค์ ข้อมูลแผนที่และบริการ และกฎจราจรระหว่างทาง',
  Navigate: 'นำทาง',
  'Start navigation': 'เริ่มนำทาง',
  'End navigation': 'จบการนำทาง',
  End: 'จบ',
  // A waypoint of a file without a name.
  Stop: 'จุดแวะ',
  Navigation: 'การนำทาง',
  'Before you go': 'ก่อนออกเดินทาง',
  'Navigation is still being tested and can go wrong, especially without signal. For long trips, you can':
    'การนำทางยังอยู่ในช่วงทดสอบและอาจผิดพลาดได้ โดยเฉพาะเมื่อไม่มีสัญญาณ สำหรับการเดินทางไกล คุณสามารถ',
  'export the route': 'ส่งออกเส้นทาง',
  'to a navigation app.': 'ไปยังแอปนำทาง',
  'Continue navigation?': 'นำทางต่อไหม?',
  'The page reloaded during navigation. Continue on the same route?':
    'หน้านี้โหลดใหม่ระหว่างนำทาง ต้องการไปต่อในเส้นทางเดิมไหม?',
  'Continue navigation': 'นำทางต่อ',
  'Not now': 'ไว้ทีหลัง',
  'Avoid handling the phone while moving: use a mount in view and check the route before you leave.':
    'อย่าจับโทรศัพท์ขณะเคลื่อนที่: ใช้ที่ยึดในจุดที่มองเห็น และตรวจเส้นทางก่อนออกเดินทาง',
  'Keep this tab open and the screen on, or the browser stops following you.':
    'เปิดแท็บนี้และหน้าจอไว้ มิฉะนั้นเบราว์เซอร์จะหยุดติดตามตำแหน่งของคุณ',
  "Don't show this notice again": 'ไม่ต้องแสดงข้อความนี้อีก',
  'Show the start notice': 'แสดงข้อความตอนเริ่ม',
  'Off the route, a way back is recalculated when online; turn it off to follow the planned track exactly.':
    'เมื่อออกนอกเส้นทาง จะคำนวณทางกลับใหม่หากออนไลน์อยู่ ปิดตัวเลือกนี้หากต้องการตามแทร็กที่วางแผนไว้ทุกประการ',
  'Recalculate off route': 'คำนวณใหม่เมื่อออกนอกเส้นทาง',
  'Automatic recalculation on': 'เปิดการคำนวณใหม่อัตโนมัติแล้ว',
  'Turn off': 'ปิด',
  Then: 'จากนั้น',
  'You have arrived': 'ถึงที่หมายแล้ว',
  'Weak GPS signal': 'สัญญาณ GPS อ่อน',
  'Waiting for GPS': 'กำลังรอ GPS',
  'Route overview': 'ภาพรวมเส้นทาง',
  'Re-center': 'กลับมาที่ตำแหน่งของฉัน',
  'North up': 'ทิศเหนืออยู่ด้านบน',
  'Compass imprecise. Move the phone in a figure 8.':
    'เข็มทิศไม่แม่นยำ ขยับโทรศัพท์เป็นรูปเลข 8',
  'This browser cannot draw the map. The panel still plans and exports the route.':
    'เบราว์เซอร์นี้แสดงแผนที่ไม่ได้ แผงยังคงวางแผนและส่งออกเส้นทางได้',
  'The map could not be loaded. The route still shows.':
    'โหลดแผนที่ไม่ได้ เส้นทางยังคงแสดงอยู่',
  'Terrain Tiles by Mapzen on AWS Open Data':
    'Terrain Tiles โดย Mapzen บน AWS Open Data',
  'Elevation sources: SRTM, GMTED2010, ETOPO1 and others':
    'แหล่งข้อมูลความสูง: SRTM, GMTED2010, ETOPO1 และอื่นๆ',
  'This browser cannot draw the map. Follow the directions.':
    'เบราว์เซอร์นี้แสดงแผนที่ไม่ได้ ให้ทำตามคำแนะนำเส้นทาง',
  'Back to route': 'กลับสู่เส้นทาง',
  'Which way are you going?': 'คุณกำลังไปทางไหน?',
  'Recalculate route': 'คำนวณเส้นทางใหม่',
  'Recalculating…': 'กำลังคำนวณใหม่…',
  'Route recalculated': 'คำนวณเส้นทางใหม่แล้ว',
  'Could not recalculate the route': 'คำนวณเส้นทางใหม่ไม่ได้',
  'Off the route': 'ออกนอกเส้นทาง',
  'You have arrived.': 'ถึงที่หมายแล้ว',
  'You are off the route.': 'คุณออกนอกเส้นทางแล้ว',
  'Back on the route.': 'กลับเข้าสู่เส้นทางแล้ว',
  'Route recalculated.': 'คำนวณเส้นทางใหม่แล้ว',
  'Navigation started.': 'เริ่มนำทางแล้ว',
  'Speak the directions': 'อ่านคำแนะนำเส้นทางด้วยเสียง',
  Development: 'การพัฒนา',
  Build: 'บิลด์',
  'Show Turnstile while it checks': 'แสดง Turnstile ขณะตรวจสอบ',
  'Voice on': 'เปิดเสียงแล้ว',
  'Voice off': 'ปิดเสียงแล้ว',
  'Upcoming turns': 'จุดเลี้ยวถัดไป',
  Now: 'ตอนนี้',
  'Place or coordinates': 'สถานที่หรือพิกัด',
  'Your location is not available.': 'ไม่ทราบตำแหน่งของคุณ',
  'Search is unavailable right now.': 'ขณะนี้ค้นหาไม่ได้',
  'Choose the place from the search, or paste coordinates.':
    'เลือกสถานที่จากการค้นหา หรือวางพิกัด',
  Place: 'สถานที่',
  'Edit favorite': 'แก้ไขรายการโปรด',
  'Shared without elevation.': 'แชร์แล้วโดยไม่มีข้อมูลความสูง',
  'Favorite saved on this device.': 'บันทึกรายการโปรดในอุปกรณ์นี้แล้ว',
  'Could not save the favorite on this device.': 'บันทึกรายการโปรดในอุปกรณ์นี้ไม่ได้',
  'This point': 'จุดนี้',
  'E.g. Corner bakery': 'เช่น ร้านขนมปังหัวมุม',
  Icon: 'ไอคอน',
  Home: 'บ้าน',
  Work: 'ที่ทำงาน',
  Favorite: 'รายการโปรด',
  Save: 'บันทึก',
  Name: 'ชื่อ',
  'Favorite deleted.': 'ลบรายการโปรดแล้ว',
  'Could not access favorites.': 'เข้าถึงรายการโปรดไม่ได้',
  Backup: 'ข้อมูลสำรอง',
  'Backup not saved': 'ไม่ได้บันทึกข้อมูลสำรอง',
  'Backup download started.': 'เริ่มดาวน์โหลดข้อมูลสำรองแล้ว',
  'Account data download started.': 'เริ่มดาวน์โหลดข้อมูลบัญชีแล้ว',
  'Signed out on this device. Keep this page open: the account ends the session once you are online.':
    'ออกจากระบบในอุปกรณ์นี้แล้ว เปิดหน้านี้ไว้: บัญชีจะปิดเซสชันเมื่อคุณออนไลน์',
  'Local route storage is blocked by another tab.':
    'ที่เก็บเส้นทางในเครื่องถูกแท็บอื่นใช้งานอยู่',
  'All data was read. Tap Save backup again.':
    'อ่านข้อมูลครบแล้ว แตะ "บันทึกข้อมูลสำรอง" อีกครั้ง',
  'Could not read all data. No backup was saved.':
    'อ่านข้อมูลได้ไม่ครบ จึงไม่ได้บันทึกข้อมูลสำรอง',
  'No favorites. Add one here.': 'ไม่มีรายการโปรด เพิ่มได้ที่นี่',
  'Add favorite': 'เพิ่มรายการโปรด',
  'Favorite places': 'สถานที่โปรด',
  Favorites: 'รายการโปรด',
  'Name the favorite before saving.': 'ตั้งชื่อรายการโปรดก่อนบันทึก',
  'Invalid favorite place.': 'สถานที่โปรดไม่ถูกต้อง',
  'This favorite was deleted in another tab.': 'รายการโปรดนี้ถูกลบในแท็บอื่นแล้ว',
  'A favorite with this name already exists.': 'มีรายการโปรดชื่อนี้อยู่แล้ว',
  'A favorite with this name already exists. Replace it or use another name?':
    'มีรายการโปรดชื่อนี้อยู่แล้ว จะแทนที่หรือใช้ชื่ออื่น?',
  'Use another name': 'ใช้ชื่ออื่น',
  'Replace favorite': 'แทนที่รายการโปรด',
  'Favorite restored.': 'กู้คืนรายการโปรดแล้ว',
  'A saved route with this name already exists.': 'มีเส้นทางที่บันทึกไว้ชื่อนี้อยู่แล้ว',
  'Saved route restored.': 'กู้คืนเส้นทางที่บันทึกไว้แล้ว',
  'Invalid favorite in the backup.': 'มีรายการโปรดที่ไม่ถูกต้องในข้อมูลสำรอง',
  'Straight line, not by road': 'เส้นตรง ไม่ใช่ตามถนน',
  'No map. The route and your position still show.':
    'ไม่มีแผนที่ เส้นทางและตำแหน่งของคุณยังคงแสดงอยู่',
  'Navigation needs location, which this browser does not offer here.':
    'การนำทางต้องใช้ตำแหน่ง ซึ่งเบราว์เซอร์นี้ไม่มีให้ที่นี่',
  'This needs a connection. Try again when you are back online.':
    'ต้องเชื่อมต่ออินเทอร์เน็ต ลองอีกครั้งเมื่อกลับมาออนไลน์',
  'No connection. The route on screen is kept; calculate it again when you are back online.':
    'ไม่มีการเชื่อมต่อ เส้นทางบนหน้าจอยังอยู่ คำนวณอีกครั้งเมื่อกลับมาออนไลน์',
  'No connection. The route will be calculated when the connection returns.':
    'ไม่มีการเชื่อมต่อ จะคำนวณเส้นทางเมื่อกลับมาเชื่อมต่อ',
  'No connection. The weather will load when the connection returns.':
    'ไม่มีการเชื่อมต่อ จะโหลดสภาพอากาศเมื่อกลับมาเชื่อมต่อ',
  'No connection. The elevation will load when the connection returns.':
    'ไม่มีการเชื่อมต่อ จะโหลดความสูงเมื่อกลับมาเชื่อมต่อ',
  'No connection. The surface will load when the connection returns.':
    'ไม่มีการเชื่อมต่อ จะโหลดพื้นผิวเมื่อกลับมาเชื่อมต่อ',
  'No connection. Directions will be added when the connection returns.':
    'ไม่มีการเชื่อมต่อ จะเพิ่มคำแนะนำเส้นทางเมื่อกลับมาเชื่อมต่อ',
  'You are offline. The route on screen and saved routes still work; routing, search, weather, elevation and surface need a connection.':
    'คุณออฟไลน์อยู่ เส้นทางบนหน้าจอและเส้นทางที่บันทึกไว้ยังใช้ได้ การคำนวณเส้นทาง ค้นหา สภาพอากาศ ความสูง และพื้นผิวต้องเชื่อมต่ออินเทอร์เน็ต',
  'View weather': 'ดูสภาพอากาศ',
  'Show on map': 'แสดงบนแผนที่',
  Weather: 'สภาพอากาศ',
  'Wind toward': 'ลมพัดไปทาง',
  'Zoom in to see them': 'ซูมเข้าเพื่อดู',
  'Zoom in to separate them': 'ซูมเข้าเพื่อแยกออกจากกัน',
  North: 'เหนือ',
  'North-east': 'ตะวันออกเฉียงเหนือ',
  East: 'ตะวันออก',
  'South-east': 'ตะวันออกเฉียงใต้',
  South: 'ใต้',
  'South-west': 'ตะวันตกเฉียงใต้',
  West: 'ตะวันตก',
  'North-west': 'ตะวันตกเฉียงเหนือ',
  'Calm wind': 'ลมสงบ',
  'Wind unavailable': 'ไม่มีข้อมูลลม',
  'Departure must be within the last 90 days.':
    'เวลาออกเดินทางต้องอยู่ภายใน 90 วันที่ผ่านมา',
  'No alert': 'ไม่มีการแจ้งเตือน',
  Rain: 'ฝน',
  'Weather along the route': 'สภาพอากาศตลอดเส้นทาง',
  'Loading weather…': 'กำลังโหลดสภาพอากาศ…',
  'Weather data license: CC BY 4.0': 'สัญญาอนุญาตของข้อมูลสภาพอากาศ: CC BY 4.0',
  'Try again': 'ลองอีกครั้ง',
  'Updating weather…': 'กำลังอัปเดตสภาพอากาศ…',
  'Passage times exceed the fetched interval.':
    'เวลาที่ผ่านแต่ละจุดเกินช่วงเวลาที่โหลดมา',
  'Weather data by Open-Meteo': 'ข้อมูลสภาพอากาศโดย Open-Meteo',
  'Passage times and risk summaries calculated by Nautavo.':
    'เวลาที่ผ่านแต่ละจุดและสรุปความเสี่ยงคำนวณโดย Nautavo',
  'Automatic departure': 'ตั้งเวลาออกเดินทางอัตโนมัติ',
  'Choose departure': 'เลือกเวลาออกเดินทาง',
  'Choose a departure to see the weather along the route.':
    'เลือกเวลาออกเดินทางเพื่อดูสภาพอากาศตลอดเส้นทาง',
  'Choose a departure date and time.': 'เลือกวันที่และเวลาออกเดินทาง',
  'Departure and arrival, including the weather margin, must fit within the 16-day forecast.':
    'เวลาออกเดินทางและเวลาถึง รวมช่วงเผื่อของสภาพอากาศ ต้องอยู่ในพยากรณ์ 16 วัน',
  'Calculate or import a route first.': 'คำนวณหรือนำเข้าเส้นทางก่อน',
  'Weather service returned an invalid response.':
    'บริการสภาพอากาศส่งคำตอบที่ไม่ถูกต้อง',
  'Weather usage limit reached.': 'ถึงขีดจำกัดการใช้ข้อมูลสภาพอากาศแล้ว',
  'Elevation usage limit reached.': 'ถึงขีดจำกัดการใช้ข้อมูลความสูงแล้ว',
  'Weather unavailable. Try again.': 'ไม่มีข้อมูลสภาพอากาศ ลองอีกครั้ง',
  'Weather request timed out. Try again.': 'คำขอสภาพอากาศหมดเวลา ลองอีกครั้ง',
  'Weather network error. Check your connection and try again.':
    'เครือข่ายผิดพลาดขณะโหลดสภาพอากาศ ตรวจการเชื่อมต่อแล้วลองอีกครั้ง',
  Thunderstorm: 'พายุฝนฟ้าคะนอง',
  'Heavy rain': 'ฝนตกหนัก',
  'Rain risk': 'เสี่ยงฝนตก',
  'Light rain likely': 'น่าจะมีฝนเล็กน้อย',
  'Fog / low visibility': 'หมอก / ทัศนวิสัยต่ำ',
  'Strong wind gusts': 'ลมกระโชกแรง',
  'Cold / possible ice': 'หนาว / อาจมีน้ำแข็ง',
  'Extreme heat': 'ร้อนจัด',
  'Some weather data unavailable': 'ไม่มีข้อมูลสภาพอากาศบางส่วน',
  'Clear sky': 'ท้องฟ้าแจ่มใส',
  'Mainly clear': 'ท้องฟ้าโปร่งเป็นส่วนใหญ่',
  'Partly cloudy': 'มีเมฆบางส่วน',
  Overcast: 'เมฆเต็มท้องฟ้า',
  Fog: 'หมอก',
  'Freezing fog': 'หมอกเยือกแข็ง',
  'Light drizzle': 'ฝนละอองเบาบาง',
  'Moderate drizzle': 'ฝนละอองปานกลาง',
  'Dense drizzle': 'ฝนละอองหนาแน่น',
  'Freezing drizzle': 'ฝนละอองเยือกแข็ง',
  'Light rain': 'ฝนเล็กน้อย',
  'Moderate rain': 'ฝนปานกลาง',
  'Freezing rain': 'ฝนเยือกแข็ง',
  'Light snow': 'หิมะเล็กน้อย',
  'Moderate snow': 'หิมะปานกลาง',
  'Heavy snow': 'หิมะตกหนัก',
  'Snow grains': 'หิมะเม็ดละเอียด',
  'Rain showers': 'ฝนซู่',
  'Heavy rain showers': 'ฝนซู่หนัก',
  'Snow showers': 'หิมะตกเป็นช่วงๆ',
  'Thunderstorm with hail': 'พายุฝนฟ้าคะนองพร้อมลูกเห็บ',
  'Weather unavailable': 'ไม่มีข้อมูลสภาพอากาศ',
  'Layers and analyses': 'ชั้นข้อมูลและการวิเคราะห์',
  'Base map': 'แผนที่ฐาน',
  Itinerary: 'คำแนะนำเส้นทาง',
  Language: 'ภาษา',
  Route: 'เส้นทาง',
  'Or start from': 'หรือเริ่มจาก',
  'Import a file': 'นำเข้าไฟล์',
  'Mark the exact spot': 'ระบุจุดที่แน่นอน',
  'Move the map to mark the exact spot': 'เลื่อนแผนที่เพื่อระบุจุดที่แน่นอน',
  'Address, place or coordinates': 'ที่อยู่ สถานที่ หรือพิกัด',
  'Address or place': 'ที่อยู่หรือสถานที่',
  'Results near the map': 'ผลลัพธ์ใกล้แผนที่',
  'Results near you or the map': 'ผลลัพธ์ใกล้คุณหรือแผนที่',
  'Other regions': 'ภูมิภาคอื่น',
  Results: 'ผลลัพธ์',
  Coordinates: 'พิกัด',
  'Search in another region': 'ค้นหาในภูมิภาคอื่น',
  'Number not found': 'ไม่พบบ้านเลขที่',
  Back: 'ย้อนกลับ',
  'You are offline. The search needs a connection.':
    'คุณออฟไลน์อยู่ การค้นหาต้องเชื่อมต่ออินเทอร์เน็ต',
  'The search is busy. Wait a moment and try again.':
    'มีการค้นหาจำนวนมาก รอสักครู่แล้วลองอีกครั้ง',
  'Place the start with the crosshair': 'วางจุดเริ่มต้นด้วยกากบาทเล็ง',
  'Plan a route': 'วางแผนเส้นทาง',
  'GPX, FIT or TCX': 'GPX, FIT หรือ TCX',
  Standard: 'มาตรฐาน',
  Topographic: 'ภูมิประเทศ',
  Satellite: 'ดาวเทียม',
  'Share GPX': 'แชร์ GPX',
  'Map point': 'จุดบนแผนที่',
  'Suggestions unavailable. Press Enter to search addresses.':
    'ไม่มีรายการแนะนำ กด Enter เพื่อค้นหาที่อยู่',
  'No suggestions found. Press Enter to search addresses.':
    'ไม่พบรายการแนะนำ กด Enter เพื่อค้นหาที่อยู่',
  'The route already has 50 points.': 'เส้นทางมี 50 จุดแล้ว',
  'Route panel': 'แผงเส้นทาง',
  'Map credits': 'เครดิตแผนที่',
  '© OpenStreetMap contributors': '© ผู้ร่วมสร้าง OpenStreetMap',
  Close: 'ปิด',
  'Open near me': 'เปิดใกล้ฉัน',
  'Use my location': 'ใช้ตำแหน่งของฉัน',
  'Full screen': 'เต็มหน้าจอ',
  'Location requires HTTPS. Open the secure site or choose a point on the map.':
    'ตำแหน่งต้องใช้ HTTPS เปิดเว็บไซต์ที่ปลอดภัย หรือเลือกจุดบนแผนที่',
  'This browser does not support location. Choose a point on the map.':
    'เบราว์เซอร์นี้ไม่รองรับตำแหน่ง เลือกจุดบนแผนที่',
  'Finding your location…': 'กำลังหาตำแหน่งของคุณ…',
  'Location permission denied. Allow location in your browser site settings, then try again. You can still plan routes without GPS.':
    'ไม่ได้รับอนุญาตให้ใช้ตำแหน่ง อนุญาตตำแหน่งในการตั้งค่าเว็บไซต์ของเบราว์เซอร์ แล้วลองอีกครั้ง คุณยังวางแผนเส้นทางได้โดยไม่ใช้ GPS',
  'Location timed out. Move to an open area and try again, or choose a point on the map.':
    'หาตำแหน่งนานเกินไป ย้ายไปที่โล่งแล้วลองอีกครั้ง หรือเลือกจุดบนแผนที่',
  'Location unavailable. Check your device location settings or choose a point on the map.':
    'ไม่ทราบตำแหน่ง ตรวจการตั้งค่าตำแหน่งของอุปกรณ์ หรือเลือกจุดบนแผนที่',
  Help: 'ความช่วยเหลือ',
  'Terms of use': 'ข้อกำหนดการใช้งาน',
  'Save route': 'บันทึกเส้นทาง',
  'Save route (title)': 'บันทึกเส้นทาง',
  Export: 'ส่งออก',
  Ascent: 'ความสูงสะสม',
  Show: 'แสดง',
  'Show ascent': 'แสดงความสูงสะสม',
  'No departure': 'ไม่มีเวลาออกเดินทาง',
  'Main roads': 'ถนนสายหลัก',
  'Avoid unpaved': 'เลี่ยงทางไม่ลาดยาง',
  'Avoid unpaved roads': 'เลี่ยงถนนไม่ลาดยาง',
  'This route may use unpaved roads.': 'เส้นทางนี้อาจใช้ถนนไม่ลาดยาง',
  'This route uses a ferry.': 'เส้นทางนี้ต้องขึ้นเรือข้ามฟาก',
  'Take the ferry': 'ขึ้นเรือข้ามฟาก',
  'Allow unpaved roads': 'อนุญาตถนนไม่ลาดยาง',
  'Longer than the daylight at this speed.': 'ที่ความเร็วนี้จะใช้เวลานานกว่าช่วงกลางวัน',
  // Services in Settings (#51), only in a development build.
  Services: 'บริการ',
  Routes: 'เส้นทาง',
  Search: 'ค้นหา',
  Failed: 'ไม่สำเร็จ',
  Refused: 'ถูกปฏิเสธ',
  'Route too long': 'เส้นทางยาวเกินไป',
  'No road near a point': 'ไม่มีถนนใกล้จุดหนึ่ง',
  'No route between the points': 'ไม่มีเส้นทางระหว่างจุด',
  Limit: 'ขีดจำกัด',
  Offline: 'ออฟไลน์',
  'Not used': 'ไม่ได้ใช้',
  Fallback: 'สำรอง',
  map: 'แผนที่',
  relief: 'ความนูนของพื้นที่',
  satellite: 'ดาวเทียม',
  'up to 1 per second': 'สูงสุด 1 ครั้งต่อวินาที',
  'moderate use': 'ใช้งานพอประมาณ',
  'no limit': 'ไม่จำกัด',
  'no published limit': 'ไม่ได้ประกาศขีดจำกัด',
  '1 request': '1 คำขอ',
  Minute: 'นาที',
  Hour: 'ชั่วโมง',
  'Coordinates for weather and elevation on this page, as Open-Meteo counts them; the app stops just below its free limits.':
    'พิกัดสำหรับสภาพอากาศและความสูงในหน้านี้ ตามวิธีนับของ Open-Meteo แอปจะหยุดก่อนถึงขีดจำกัดที่ไม่มีค่าใช้จ่าย',
  to: 'ถึง',
  'Name the route to save it.': 'ตั้งชื่อเส้นทางเพื่อบันทึก',
  'Route file': 'ไฟล์เส้นทาง',
  'File format': 'รูปแบบไฟล์',
  'For any app or device': 'สำหรับแอปหรืออุปกรณ์ใดก็ได้',
  'Announces the turns on GPS devices': 'บอกจุดเลี้ยวบนอุปกรณ์ GPS',
  'For Garmin, Wahoo and similar devices':
    'สำหรับ Garmin, Wahoo และอุปกรณ์ที่คล้ายกัน',
  Send: 'ส่ง',
  'Recalculated when opened': 'คำนวณใหม่เมื่อเปิด',
  'Update saved route': 'อัปเดตเส้นทางที่บันทึกไว้',
  'Saved routes': 'เส้นทางที่บันทึกไว้',
  'No saved routes': 'ไม่มีเส้นทางที่บันทึกไว้',
  'Save a route to find and open it again here.':
    'บันทึกเส้นทางเพื่อค้นหาและเปิดอีกครั้งได้ที่นี่',
  Open: 'เปิด',
  'Download GPX': 'ดาวน์โหลด GPX',
  Delete: 'ลบ',
  'Save backup': 'บันทึกข้อมูลสำรอง',
  'Import backup': 'นำเข้าข้อมูลสำรอง',
  // The optional account (src/app/account/).
  'My account': 'บัญชีของฉัน',
  'Sent to': 'ส่งไปยัง',
  'Edit email': 'แก้ไขอีเมล',
  Next: 'ถัดไป',
  'Type DELETE to confirm': 'พิมพ์ "ลบ" เพื่อยืนยัน',
  DELETE: 'ลบ',
  Email: 'อีเมล',
  'Send code': 'ส่งรหัส',
  'Wait for the check…': 'รอการตรวจสอบ…',
  'Enter the code we sent to your email': 'ป้อนรหัสที่เราส่งไปยังอีเมลของคุณ',
  'Confirm code': 'ยืนยันรหัส',
  'Check the code and type it again.': 'ตรวจรหัสแล้วพิมพ์อีกครั้ง',
  'Could not check the code. Check your connection and type it again.':
    'ตรวจสอบรหัสไม่ได้ ตรวจการเชื่อมต่อแล้วพิมพ์อีกครั้ง',
  'Too many attempts. Try again later.': 'ลองหลายครั้งเกินไป ลองใหม่ภายหลัง',
  'Too many codes were requested. Try again later.':
    'ขอรหัสบ่อยเกินไป ลองใหม่ภายหลัง',
  'By signing in you accept the': 'เมื่อเข้าสู่ระบบ ถือว่าคุณยอมรับ',
  Terms: 'ข้อกำหนด',
  'and the': 'และ',
  'Privacy notice': 'ประกาศความเป็นส่วนตัว',
  'Sign in': 'เข้าสู่ระบบ',
  'New code': 'รหัสใหม่',
  'A code was sent to this email less than a minute ago.':
    'ส่งรหัสไปยังอีเมลนี้เมื่อไม่ถึงหนึ่งนาทีที่แล้ว',
  'Code sent.': 'ส่งรหัสแล้ว',
  'Download my account data': 'ดาวน์โหลดข้อมูลบัญชีของฉัน',
  'Keep a copy before deleting': 'เก็บสำเนาไว้ก่อนลบ',
  'Sign out': 'ออกจากระบบ',
  'Routes stay on this device': 'เส้นทางยังอยู่ในอุปกรณ์นี้',
  'Sync now': 'ซิงค์ตอนนี้',
  'Needs a connection': 'ต้องเชื่อมต่ออินเทอร์เน็ต',
  'Did not finish. Try again.': 'ทำไม่เสร็จ ลองอีกครั้ง',
  'Too many requests. Try later.': 'คำขอมากเกินไป ลองใหม่ภายหลัง',
  'Sync active in another tab': 'กำลังซิงค์ในแท็บอื่น',
  'Another tab was syncing': 'แท็บอื่นกำลังซิงค์อยู่',
  'Some changes not synced': 'การเปลี่ยนแปลงบางส่วนยังไม่ซิงค์',
  'Account space': 'พื้นที่บัญชี',
  'Not known yet': 'ยังไม่ทราบ',
  'Delete account': 'ลบบัญชี',
  'Delete account?': 'ลบบัญชีไหม?',
  'Deletion is permanent. Before you continue, check what changes.':
    'การลบเป็นการถาวร ก่อนดำเนินการต่อ ดูว่าจะมีอะไรเปลี่ยนแปลง',
  'On the account': 'ในบัญชี',
  'The account and its synced routes and favorites will be deleted.':
    'บัญชี รวมถึงเส้นทางและรายการโปรดที่ซิงค์ไว้จะถูกลบ',
  'On this device': 'ในอุปกรณ์นี้',
  'The copies already saved in this browser stay.':
    'สำเนาที่บันทึกไว้ในเบราว์เซอร์นี้แล้วจะยังอยู่',
  "Ask for a one-time code to confirm that you have access to the account's email.":
    'ขอรหัสแบบใช้ครั้งเดียวเพื่อยืนยันว่าคุณเข้าถึงอีเมลของบัญชีได้',
  'Account email': 'อีเมลของบัญชี',
  '6-digit code': 'รหัส 6 หลัก',
  'Send a new code': 'ส่งรหัสใหม่',
  'Checking the code…': 'กำลังตรวจรหัส…',
  'Deletion is permanent. It erases the account and its synced routes and favorites.':
    'การลบเป็นการถาวร ซึ่งจะลบบัญชี รวมถึงเส้นทางและรายการโปรดที่ซิงค์ไว้',
  'The confirmation expired. Ask for a new code.': 'การยืนยันหมดอายุแล้ว ขอรหัสใหม่',
  'Account deleted': 'ลบบัญชีแล้ว',
  'Your session has ended. The routes and favorites already in this browser are still in Saved.':
    'เซสชันของคุณสิ้นสุดแล้ว เส้นทางและรายการโปรดที่มีในเบราว์เซอร์นี้ยังอยู่ใน "ที่บันทึกไว้"',
  'Go to Saved': 'ไปที่ "ที่บันทึกไว้"',
  Privacy: 'ความเป็นส่วนตัว',
  'Could not confirm whether the account was deleted.':
    'ยืนยันไม่ได้ว่าบัญชีถูกลบแล้วหรือไม่',
  'Syncing…': 'กำลังซิงค์…',
  '1 item could not be read here and is in the file as stored.':
    'อ่านที่นี่ไม่ได้ 1 รายการ และอยู่ในไฟล์ตามที่จัดเก็บไว้',
  '1 item only on this device': '1 รายการมีเฉพาะในอุปกรณ์นี้',
  'To keep a copy, go to Settings and tap Save backup.':
    'หากต้องการเก็บสำเนา ให้ไปที่ "การตั้งค่า" แล้วแตะ "บันทึกข้อมูลสำรอง"',
  'Over the size limit for a route': 'เกินขนาดสูงสุดของเส้นทาง',
  'Over the size limit for a place': 'เกินขนาดสูงสุดของสถานที่',
  'No room on the account': 'พื้นที่บัญชีไม่พอ',
  'The server has no room for now': 'ขณะนี้เซิร์ฟเวอร์ไม่มีพื้นที่ว่าง',
  'The account has reached its item limit': 'บัญชีมีรายการครบจำนวนสูงสุดแล้ว',
  'Not everything synced': 'ซิงค์ไม่ครบทั้งหมด',
  'The account has an earlier version.': 'บัญชีมีเวอร์ชันก่อนหน้า',
  'This route is only on this device.': 'เส้นทางนี้อยู่ในอุปกรณ์นี้เท่านั้น',
  'Could not confirm whether the account has a copy of this route.':
    'ยืนยันไม่ได้ว่าบัญชีมีสำเนาของเส้นทางนี้หรือไม่',
  'No room to sync the changes': 'พื้นที่ไม่พอสำหรับซิงค์การเปลี่ยนแปลง',
  'Not synced yet': 'ยังไม่ซิงค์',
  '1 route only on this device': '1 เส้นทางมีเฉพาะในอุปกรณ์นี้',
  '1 place only on this device': '1 สถานที่มีเฉพาะในอุปกรณ์นี้',
  '1 route on the account could not be read': 'อ่าน 1 เส้นทางในบัญชีไม่ได้',
  '1 place on the account could not be read': 'อ่าน 1 สถานที่ในบัญชีไม่ได้',
  '1 item on the account could not be read': 'อ่าน 1 รายการในบัญชีไม่ได้',
  "We'll try again when you reopen the app.": 'เราจะลองอีกครั้งเมื่อคุณเปิดแอปใหม่',
  'See routes': 'ดูเส้นทาง',
  'See places': 'ดูสถานที่',
  'See items': 'ดูรายการ',
  Hide: 'ซ่อน',
  'The account refused it': 'บัญชีปฏิเสธรายการนี้',
  'Sending code…': 'กำลังส่งรหัส…',
  'Signing in…': 'กำลังเข้าสู่ระบบ…',
  'Exporting…': 'กำลังส่งออก…',
  'Deleting the account…': 'กำลังลบบัญชี…',
  'Enter a valid email address.': 'ป้อนที่อยู่อีเมลที่ถูกต้อง',
  'Enter the 6-digit code.': 'ป้อนรหัส 6 หลัก',
  'Your session ended. Sign in again.': 'เซสชันของคุณสิ้นสุดแล้ว เข้าสู่ระบบอีกครั้ง',
  'Signed out. Your routes stay on this device.':
    'ออกจากระบบแล้ว เส้นทางของคุณยังอยู่ในอุปกรณ์นี้',
  'Wrong code. Check it and try again.': 'รหัสไม่ถูกต้อง ตรวจแล้วลองอีกครั้ง',
  'This code has expired. Ask for a new one.': 'รหัสนี้หมดอายุแล้ว ขอรหัสใหม่',
  'Too many tries. Ask for a new code.': 'ลองหลายครั้งเกินไป ขอรหัสใหม่',
  'The check did not pass. Try again.': 'ไม่ผ่านการตรวจสอบ ลองอีกครั้ง',
  'The code could not be sent. Try again later.': 'ส่งรหัสไม่ได้ ลองใหม่ภายหลัง',
  'Something went wrong. Try again.': 'เกิดข้อผิดพลาด ลองอีกครั้ง',
  'Saved route opened.': 'เปิดเส้นทางที่บันทึกไว้แล้ว',
  'Saved route deleted.': 'ลบเส้นทางที่บันทึกไว้แล้ว',
  'Could not access saved routes.': 'เข้าถึงเส้นทางที่บันทึกไว้ไม่ได้',
  'Local route storage is unavailable in this browser.':
    'ที่เก็บเส้นทางในเครื่องใช้ไม่ได้ในเบราว์เซอร์นี้',
  'Route saved on this device.': 'บันทึกเส้นทางในอุปกรณ์นี้แล้ว',
  'Could not save locally. Download the GPX to keep it.':
    'บันทึกในเครื่องไม่ได้ ดาวน์โหลด GPX เพื่อเก็บเส้นทางไว้',
  'Choose a backup smaller than 50 MB.': 'เลือกไฟล์สำรองที่เล็กกว่า 50 MB',
  'Could not import this route backup.': 'นำเข้าข้อมูลสำรองเส้นทางนี้ไม่ได้',
  'Route name': 'ชื่อเส้นทาง',
  'Average speed': 'ความเร็วเฉลี่ย',
  General: 'ทั่วไป',
  'Move points': 'การย้ายจุด',
  Magnifier: 'แว่นขยาย',
  Crosshair: 'กากบาทเล็ง',
  Cancel: 'ยกเลิก',
  'Drag or use the arrow keys to reorder': 'ลากหรือใช้ปุ่มลูกศรเพื่อเรียงลำดับใหม่',
  Confirm: 'ยืนยัน',
  Outbound: 'ขาไป',
  Return: 'ขากลับ',
  Kilometers: 'กิโลเมตร',
  Miles: 'ไมล์',
  'Calculate route': 'คำนวณเส้นทาง',
  Undo: 'เลิกทำ',
  'Change undone.': 'เลิกทำการเปลี่ยนแปลงแล้ว',
  Redo: 'ทำซ้ำ',
  'More map tools': 'เครื่องมือแผนที่เพิ่มเติม',
  'Change redone.': 'ทำการเปลี่ยนแปลงซ้ำแล้ว',
  'Set on map': 'กำหนดบนแผนที่',
  'Set your start.': 'กำหนดจุดเริ่มต้น',
  'Set your destination.': 'กำหนดจุดหมาย',
  'Enter a place, or paste coordinates.': 'ป้อนสถานที่ หรือวางพิกัด',
  'Enter a place or valid coordinates.': 'ป้อนสถานที่หรือพิกัดที่ถูกต้อง',
  'Round trip added. Check stops on divided roads.':
    'เพิ่มขากลับแล้ว ตรวจจุดแวะบนถนนที่มีเกาะกลาง',
  'Link not copied. Copy it from your address bar.':
    'ไม่ได้คัดลอกลิงก์ คัดลอกได้จากแถบที่อยู่',
  'Return to start': 'กลับไปจุดเริ่มต้น',
  'Unnamed road': 'ถนนไม่มีชื่อ',
  'Zoom in': 'ซูมเข้า',
  'Zoom out': 'ซูมออก',
  'Plan your route': 'วางแผนเส้นทางของคุณ',
  Points: 'จุด',
  'Add stop': 'เพิ่มจุดแวะ',
  Reverse: 'กลับทิศทาง',
  'Starting point': 'จุดเริ่มต้น',
  'Choose on map': 'เลือกบนแผนที่',
  'My location': 'ตำแหน่งของฉัน',
  'Add a stop': 'เพิ่มจุดแวะหนึ่งจุด',
  'Drag to add a stop': 'ลากเพื่อเพิ่มจุดแวะ',
  'Add a stop here': 'เพิ่มจุดแวะที่นี่',
  'Remove start': 'นำจุดเริ่มต้นออก',
  'Remove stop': 'นำจุดแวะออก',
  'Remove destination': 'นำจุดหมายออก',
  'Move point': 'ย้ายจุด',
  'Drag here to remove': 'ลากมาที่นี่เพื่อนำออก',
  'Release to remove': 'ปล่อยเพื่อนำออก',
  'Prefer main roads': 'เลือกถนนสายหลักก่อน',
  Settings: 'การตั้งค่า',
  // The main navigation's areas (src/app/AppNav.tsx).
  Main: 'เมนูหลัก',
  Plan: 'วางแผน',
  Saved: 'ที่บันทึกไว้',
  More: 'เพิ่มเติม',
  'Loading…': 'กำลังโหลด…',
  // Opening a saved route over unsaved work (src/app/SavedArea.tsx).
  'Open another route?': 'เปิดเส้นทางอื่นไหม?',
  'The route you are editing is not saved. Opening this one replaces it; Undo brings it back.':
    'เส้นทางที่คุณกำลังแก้ไขยังไม่ได้บันทึก การเปิดเส้นทางนี้จะแทนที่เส้นทางเดิม กด "เลิกทำ" เพื่อนำกลับมาได้',
  'Open route': 'เปิดเส้นทาง',
  Units: 'หน่วย',
  'Map and points': 'แผนที่และจุด',
  'Fit route': 'แสดงทั้งเส้นทาง',
  'Set your start and destination.': 'กำหนดจุดเริ่มต้นและจุดหมาย',
  'Updating…': 'กำลังอัปเดต…',
  'Calculating…': 'กำลังคำนวณ…',
  'Still waiting for the server…': 'ยังรอเซิร์ฟเวอร์อยู่…',
  'Calculation cancelled.': 'ยกเลิกการคำนวณแล้ว',
  'Route ready.': 'เส้นทางพร้อมแล้ว',
  'Searching…': 'กำลังค้นหา…',
  'Reading file…': 'กำลังอ่านไฟล์…',
  'Choose a place.': 'เลือกสถานที่',
  'GPX download started.': 'เริ่มดาวน์โหลด GPX แล้ว',
  'Download TCX with turns': 'ดาวน์โหลด TCX พร้อมจุดเลี้ยว',
  'Share TCX with turns': 'แชร์ TCX พร้อมจุดเลี้ยว',
  'TCX download started.': 'เริ่มดาวน์โหลด TCX แล้ว',
  'Download FIT with turns': 'ดาวน์โหลด FIT พร้อมจุดเลี้ยว',
  'Share FIT with turns': 'แชร์ FIT พร้อมจุดเลี้ยว',
  'FIT download started.': 'เริ่มดาวน์โหลด FIT แล้ว',
  'Download started, without elevation.': 'เริ่มดาวน์โหลดแล้ว โดยไม่มีข้อมูลความสูง',
  'Not exported: the route changed meanwhile. Export it again.':
    'ไม่ได้ส่งออก: เส้นทางเปลี่ยนไประหว่างนั้น ส่งออกอีกครั้ง',
  'Without elevation: open Elevation to include it.':
    'ไม่มีข้อมูลความสูง: เปิด "ความสูง" เพื่อรวมไว้',
  'Course exported without turns: directions are not available now.':
    'ส่งออกคอร์สโดยไม่มีจุดเลี้ยว: ขณะนี้ไม่มีคำแนะนำเส้นทาง',
  'Link copied.': 'คัดลอกลิงก์แล้ว',
  'Link copied. Opening it recalculates the route, which can differ from the imported track; share the GPX for the exact track.':
    'คัดลอกลิงก์แล้ว การเปิดลิงก์จะคำนวณเส้นทางใหม่ ซึ่งอาจต่างจากแทร็กที่นำเข้า หากต้องการแทร็กเดิมทุกประการ ให้แชร์ GPX',
  '1 point far from the track was not imported.': 'ไม่ได้นำเข้า 1 จุดที่อยู่ไกลจากแทร็ก',
  '1 point past the 50-point limit was not imported.':
    'ไม่ได้นำเข้า 1 จุดที่เกินขีดจำกัด 50 จุด',
  'Track aligned to the roads.': 'จัดแทร็กให้ตรงกับถนนแล้ว',
  'Keep the recorded track': 'ใช้แทร็กต้นฉบับ',
  'Recorded track restored.': 'กู้คืนแทร็กต้นฉบับแล้ว',
  'This route cannot be followed exactly in 1 place:':
    'เส้นทางนี้ตามให้ตรงไม่ได้ 1 แห่ง:',
  'The route could not be calculated along the imported track now. The imported track is kept.':
    'ขณะนี้คำนวณเส้นทางตามแทร็กที่นำเข้าไม่ได้ แทร็กที่นำเข้ายังคงอยู่',
  'Route calculated along the imported track.': 'คำนวณเส้นทางตามแทร็กที่นำเข้าแล้ว',
  'Route imported. Edits recalculate only the changed sections.':
    'นำเข้าเส้นทางแล้ว การแก้ไขจะคำนวณใหม่เฉพาะช่วงที่เปลี่ยน',
  'Finding directions…': 'กำลังค้นหาคำแนะนำเส้นทาง…',
  'Directions not added: the road has changed. Calculate route to update it.':
    'ไม่ได้เพิ่มคำแนะนำเส้นทาง: ถนนเปลี่ยนไปแล้ว แตะ "คำนวณเส้นทาง" เพื่ออัปเดต',
  'Directions unavailable for this track.': 'ไม่มีคำแนะนำเส้นทางสำหรับแทร็กนี้',
  'Directions unavailable. Try again later.': 'ไม่มีคำแนะนำเส้นทาง ลองใหม่ภายหลัง',
  'Highlighted roads are local sections to review.':
    'ถนนที่ไฮไลต์คือช่วงถนนสายย่อยที่ควรตรวจดู',
  'Import GPX, FIT or TCX': 'นำเข้า GPX, FIT หรือ TCX',
  'Route points': 'จุดของเส้นทาง',
  'Round trip': 'ไปกลับ',
  'Trip options': 'ตัวเลือกการเดินทาง',
  'More actions': 'การดำเนินการเพิ่มเติม',
  'Route summary': 'สรุปเส้นทาง',
  'Route details': 'รายละเอียดเส้นทาง',
  "What's new": 'มีอะไรใหม่',
  Import: 'นำเข้า',
  'Copy route link': 'คัดลอกลิงก์เส้นทาง',
  'Copy link': 'คัดลอกลิงก์',
  'My road trip': 'ทริปของฉัน',
  'Interactive map': 'แผนที่แบบโต้ตอบ',
  'This route link is invalid. Start a new route below.':
    'ลิงก์เส้นทางนี้ไม่ถูกต้อง เริ่มเส้นทางใหม่ด้านล่าง',
  'Invalid coordinates. Use latitude, longitude (for example: -22.90, -43.18).':
    'พิกัดไม่ถูกต้อง ใช้รูปแบบละติจูด, ลองจิจูด (เช่น -22.90, -43.18)',
  'Could not calculate the route right now. Check the points or try again.':
    'ขณะนี้คำนวณเส้นทางไม่ได้ ตรวจจุดต่างๆ หรือลองอีกครั้ง',
  'The server did not answer correctly.': 'เซิร์ฟเวอร์ตอบกลับไม่ถูกต้อง',
  'Routing server unavailable. Please try again.':
    'เซิร์ฟเวอร์เส้นทางใช้ไม่ได้ ลองอีกครั้ง',
  'A round trip would exceed the 50-point limit.':
    'การเพิ่มขากลับจะเกินขีดจำกัด 50 จุด',
  'No address found. Try a nearby street, city, or coordinates.':
    'ไม่พบที่อยู่ ลองใช้ถนนใกล้เคียง เมือง หรือพิกัด',
  'Search returned invalid coordinates.': 'การค้นหาส่งพิกัดที่ไม่ถูกต้อง',
  'Address search unavailable. Try again later or paste coordinates.':
    'ค้นหาที่อยู่ไม่ได้ ลองใหม่ภายหลังหรือวางพิกัด',
  'Choose a GPX smaller than 10 MB.': 'เลือก GPX ที่เล็กกว่า 10 MB',
  'Choose a file smaller than 10 MB.': 'เลือกไฟล์ที่เล็กกว่า 10 MB',
  'This file is not a valid GPX, TCX or FIT file.':
    'ไฟล์นี้ไม่ใช่ GPX, TCX หรือ FIT ที่ถูกต้อง',
  'No track or route geometry found in this TCX.': 'ไม่พบแทร็กหรือเส้นทางใน TCX นี้',
  'No track or route geometry found in this FIT.': 'ไม่พบแทร็กหรือเส้นทางใน FIT นี้',
  'The TCX contains invalid coordinates.': 'TCX นี้มีพิกัดที่ไม่ถูกต้อง',
  'This ZIP has no GPX, TCX or FIT file.': 'ZIP นี้ไม่มีไฟล์ GPX, TCX หรือ FIT',
  'This file is not a valid FIT.': 'ไฟล์นี้ไม่ใช่ FIT ที่ถูกต้อง',
  'This FIT file is truncated.': 'ไฟล์ FIT นี้ไม่สมบูรณ์',
  'This FIT file is damaged (checksum mismatch).':
    'ไฟล์ FIT นี้เสียหาย (ผลรวมตรวจสอบไม่ตรงกัน)',
  'This file has too many track points.': 'ไฟล์นี้มีจุดแทร็กมากเกินไป',
  'Invalid route link. Your current route has been kept.':
    'ลิงก์เส้นทางไม่ถูกต้อง เส้นทางปัจจุบันของคุณยังคงอยู่',
  'This file is not a valid GPX.': 'ไฟล์นี้ไม่ใช่ GPX ที่ถูกต้อง',
  'No track or route geometry found in this GPX.': 'ไม่พบแทร็กหรือเส้นทางใน GPX นี้',
  'GPX point without coordinates.': 'GPX มีจุดที่ไม่มีพิกัด',
  'The GPX contains invalid coordinates.': 'GPX นี้มีพิกัดที่ไม่ถูกต้อง',
  'OSRM returned an invalid route.': 'OSRM ส่งเส้นทางที่ไม่ถูกต้อง',
  'Valhalla returned an invalid route.': 'Valhalla ส่งเส้นทางที่ไม่ถูกต้อง',
  'No driving route connects these points.': 'ไม่มีเส้นทางขับรถที่เชื่อมจุดเหล่านี้',
  'Use an HTTP(S) server URL without credentials, query or hash.':
    'ใช้ URL ของเซิร์ฟเวอร์ HTTP(S) ที่ไม่มีข้อมูลเข้าสู่ระบบ คิวรี หรือแฮช',
  'Use HTTPS for a server accessed from this site.':
    'ใช้ HTTPS สำหรับเซิร์ฟเวอร์ที่เข้าถึงจากเว็บไซต์นี้',
  'This route link is invalid or too large.': 'ลิงก์เส้นทางนี้ไม่ถูกต้องหรือยาวเกินไป',
  'This route link contains invalid points or options.':
    'ลิงก์เส้นทางนี้มีจุดหรือตัวเลือกที่ไม่ถูกต้อง',
  'No valid route geometry to export.': 'ไม่มีเส้นทางที่ถูกต้องให้ส่งออก',
  'Name your route before saving.': 'ตั้งชื่อเส้นทางก่อนบันทึก',
  'Valhalla could not find a route.': 'Valhalla หาเส้นทางไม่พบ',
  'The search server returned an invalid response.':
    'เซิร์ฟเวอร์ค้นหาส่งคำตอบที่ไม่ถูกต้อง',
  'Distance and average speed must be valid positive numbers.':
    'ระยะทางและความเร็วเฉลี่ยต้องเป็นจำนวนบวกที่ถูกต้อง',
  'Imported route': 'เส้นทางที่นำเข้า',
  Depart: 'ออกเดินทาง',
  Arrive: 'ถึง',
  'U-turn': 'กลับรถ',
  'Sharp right': 'เลี้ยวขวาหักศอก',
  'Turn right': 'เลี้ยวขวา',
  'Slight right': 'เบี่ยงขวา',
  Straight: 'ตรงไป',
  Left: 'ซ้าย',
  Right: 'ขวา',
  'Slight left': 'เบี่ยงซ้าย',
  'Turn left': 'เลี้ยวซ้าย',
  'Sharp left': 'เลี้ยวซ้ายหักศอก',
  Continue: 'ไปตามทางต่อไป',
  Roundabout: 'วงเวียน',
  'Leave roundabout': 'ออกจากวงเวียน',
  Ramp: 'ทางเชื่อม',
  'Ramp left': 'ทางเชื่อมซ้าย',
  'Ramp right': 'ทางเชื่อมขวา',
  Exit: 'ทางออก',
  'Exit left': 'ทางออกซ้าย',
  'Exit right': 'ทางออกขวา',
  'Keep left': 'ชิดซ้าย',
  'Keep right': 'ชิดขวา',
  'Keep straight': 'ตรงไปตามทางเดิม',
  Merge: 'รวมเลน',
  'Merge left': 'รวมเข้าเลนซ้าย',
  'Merge right': 'รวมเข้าเลนขวา',
  'Lock editing': 'ล็อกการแก้ไข',
  'Unlock editing': 'ปลดล็อกการแก้ไข',
  'Route locked. Map, export and sharing still work.':
    'ล็อกเส้นทางแล้ว แผนที่ การส่งออก และการแชร์ยังใช้ได้',
  'Route locked. Unlock editing to change it.':
    'เส้นทางล็อกอยู่ ปลดล็อกการแก้ไขเพื่อเปลี่ยน',
  'Editing unlocked.': 'ปลดล็อกการแก้ไขแล้ว',
  Daylight: 'ช่วงกลางวัน',
  'Route coloring': 'การระบายสีเส้นทาง',
  Elevation: 'ความสูง',
  'No significant climbs on this route.': 'เส้นทางนี้ไม่มีทางขึ้นเขาที่เด่นชัด',
  max: 'สูงสุด',
  Hardest: 'ยากที่สุด',
  'Check: tunnel or bridge?': 'ตรวจดู: อุโมงค์หรือสะพาน?',
  'Loading elevation…': 'กำลังโหลดความสูง…',
  'Grade loaded.': 'โหลดความชันแล้ว',
  'Surface loaded.': 'โหลดพื้นผิวแล้ว',
  'Crossings loaded.': 'โหลดจุดข้ามแล้ว',
  'Shoulder loaded.': 'โหลดไหล่ทางแล้ว',
  'Attention loaded.': 'โหลดข้อควรระวังแล้ว',
  'Elevation unavailable.': 'ไม่มีข้อมูลความสูง',
  'Elevation unavailable. Try again.': 'ไม่มีข้อมูลความสูง ลองอีกครั้ง',
  'Elevation service returned an invalid response.':
    'บริการความสูงส่งคำตอบที่ไม่ถูกต้อง',
  'No elevation data for this route.': 'ไม่มีข้อมูลความสูงสำหรับเส้นทางนี้',
  'Elevation estimated from terrain.': 'ความสูงประมาณจากภูมิประเทศ',
  'Recorded in the imported file.': 'บันทึกไว้ในไฟล์ที่นำเข้า',
  'Elevation here': 'ความสูงที่นี่',
  Surface: 'พื้นผิว',
  'Valhalla returned an invalid response.': 'Valhalla ส่งคำตอบที่ไม่ถูกต้อง',
  'Loading surface…': 'กำลังโหลดพื้นผิว…',
  'Surface unavailable.': 'ไม่มีข้อมูลพื้นผิว',
  'Road data usage limit reached. Try again later.':
    'ถึงขีดจำกัดการใช้ข้อมูลถนนแล้ว ลองใหม่ภายหลัง',
  Paved: 'ลาดยาง',
  Unpaved: 'ไม่ลาดยาง',
  Unknown: 'ไม่ทราบ',
  'No elevation data here.': 'ไม่มีข้อมูลความสูงที่นี่',
  'Elevation data: Copernicus DEM GLO-90 via Open-Meteo':
    'ข้อมูลความสูง: Copernicus DEM GLO-90 ผ่าน Open-Meteo',
  'Route marks': 'เครื่องหมายบนเส้นทาง',
  'Direction arrows': 'ลูกศรทิศทาง',
  'Weather on the map': 'สภาพอากาศบนแผนที่',
  Grade: 'ความชัน',
  'Steep descent (8%+)': 'ทางลงชัน (8%+)',
  'Descent (3–8%)': 'ทางลง (3–8%)',
  'Flat (under 3%)': 'ทางราบ (ต่ำกว่า 3%)',
  'Climb (3–8%)': 'ทางขึ้น (3–8%)',
  'Steep climb (8%+)': 'ทางขึ้นชัน (8%+)',
  None: 'ไม่มี',
  Day: 'กลางวัน',
  Twilight: 'แสงสนธยา',
  Dark: 'มืด',
  'Choose a departure date': 'เลือกวันที่ออกเดินทาง',
  'Simulate route': 'จำลองเส้นทาง',
  Simulate: 'จำลอง',
  'See how the route will go, without using your location.':
    'ดูว่าเส้นทางจะเป็นอย่างไร โดยไม่ใช้ตำแหน่งของคุณ',
  Play: 'เล่น',
  Pause: 'หยุดชั่วคราว',
  'Playback speed': 'ความเร็วในการเล่น',
  'Position along the route': 'ตำแหน่งบนเส้นทาง',
  'Very high UV': 'UV สูงมาก',
  'Extreme UV': 'UV สูงจัด',
  Departure: 'เวลาออกเดินทาง',
  Sunrise: 'ดวงอาทิตย์ขึ้น',
  Sunset: 'ดวงอาทิตย์ตก',
  Distance: 'ระยะทาง',
  Time: 'เวลา',
  Arrival: 'เวลาถึง',
  Start: 'จุดเริ่มต้น',
  Destination: 'จุดหมาย',
  Via: 'จุดแวะ',
  // Recorded activities (#156).
  'Recorded activity': 'กิจกรรมที่บันทึกไว้',
  // Share image (#45).
  'Route image': 'ภาพเส้นทาง',
  'For messages and social media': 'สำหรับข้อความและโซเชียลมีเดีย',
  'Share image': 'แชร์ภาพ',
  'Preview of the image': 'ตัวอย่างภาพ',
  Format: 'ขนาดภาพ',
  'Day and departure': 'วันและเวลาออกเดินทาง',
  'The departure and the expected arrival': 'เวลาออกเดินทางและเวลาที่คาดว่าจะถึง',
  'Start and destination': 'จุดเริ่มต้นและจุดหมาย',
  'Start and end': 'จุดเริ่มและจุดสิ้นสุด',
  'The meeting point and where the route ends': 'จุดนัดพบและจุดที่เส้นทางสิ้นสุด',
  'Hide them to keep 500 m around each private':
    'ซ่อนไว้เพื่อให้ระยะ 500 m รอบแต่ละจุดเป็นส่วนตัว',
  'Weather on the way': 'สภาพอากาศระหว่างทาง',
  'The forecast Weather shows for this departure':
    'พยากรณ์ที่ "สภาพอากาศ" แสดงสำหรับเวลาออกเดินทางนี้',
  'Open Weather with a departure to include it':
    'เปิด "สภาพอากาศ" พร้อมเวลาออกเดินทางเพื่อรวมไว้',
  Climbs: 'ทางขึ้นเขา',
  'Time in each speed band and the top speed':
    'เวลาในแต่ละช่วงความเร็วและความเร็วสูงสุด',
  'Health data: average, highest and time in each band':
    'ข้อมูลสุขภาพ: ค่าเฉลี่ย ค่าสูงสุด และเวลาในแต่ละช่วง',
  'Average and time in each band': 'ค่าเฉลี่ยและเวลาในแต่ละช่วง',
  'From the elevation profile': 'จากกราฟความสูง',
  'This route has no climbs to show': 'เส้นทางนี้ไม่มีทางขึ้นเขาให้แสดง',
  'Open Elevation to include them': 'เปิด "ความสูง" เพื่อรวมไว้',
  'Message sent with it': 'ข้อความที่ส่งไปด้วย',
  'This route is too large for the page address. Reloading the page may lose your changes.':
    'เส้นทางนี้ใหญ่เกินกว่าจะใส่ในที่อยู่ของหน้า การโหลดหน้าใหม่อาจทำให้การเปลี่ยนแปลงหายไป',
  'This route is too large for the page address. Reloading the page may lose your changes: save the route or export a file.':
    'เส้นทางนี้ใหญ่เกินกว่าจะใส่ในที่อยู่ของหน้า การโหลดหน้าใหม่อาจทำให้การเปลี่ยนแปลงหายไป: บันทึกเส้นทางหรือส่งออกไฟล์',
  'This route is too large for the page address. Reloading the page may lose your changes: save the route.':
    'เส้นทางนี้ใหญ่เกินกว่าจะใส่ในที่อยู่ของหน้า การโหลดหน้าใหม่อาจทำให้การเปลี่ยนแปลงหายไป: บันทึกเส้นทาง',
  'This route is too large for the page address. Reloading the page may lose your changes: export a file.':
    'เส้นทางนี้ใหญ่เกินกว่าจะใส่ในที่อยู่ของหน้า การโหลดหน้าใหม่อาจทำให้การเปลี่ยนแปลงหายไป: ส่งออกไฟล์',
  'Reloading may lose this route': 'การโหลดใหม่อาจทำให้เส้นทางนี้หายไป',
  'This route is too long for a link. Share the file instead.':
    'เส้นทางนี้ยาวเกินไปสำหรับลิงก์ แชร์ไฟล์แทน',
  'Link not copied: route too long. Share the file instead.':
    'ไม่ได้คัดลอกลิงก์: เส้นทางยาวเกินไป แชร์ไฟล์แทน',
  'Dismiss notification': 'ปิดการแจ้งเตือน',
  'The link opens the route with its start and destination.':
    'ลิงก์จะเปิดเส้นทางพร้อมจุดเริ่มต้นและจุดหมาย',
  'With its start and destination hidden, the route is too short to draw.':
    'เมื่อซ่อนจุดเริ่มต้นและจุดหมายแล้ว เส้นทางสั้นเกินกว่าจะวาดได้',
  'The image is made on this device. Only the map tiles of its view are loaded; nothing else is sent.':
    'ภาพสร้างขึ้นในอุปกรณ์นี้ โหลดเฉพาะแผ่นแผนที่ในภาพเท่านั้น ไม่มีการส่งสิ่งอื่น',
  Share: 'แชร์',
  Download: 'ดาวน์โหลด',
  'Expected arrival': 'เวลาที่คาดว่าจะถึง',
  'On the way': 'ระหว่างทาง',
  Invitation: 'คำเชิญ',
  'no rain expected': 'คาดว่าไม่มีฝน',
  'Avg. heart rate': 'อัตราการเต้นของหัวใจเฉลี่ย',
  'Avg. power': 'กำลังเฉลี่ย',
  'Avg. cadence': 'รอบขาเฉลี่ย',
  'Avg. temperature': 'อุณหภูมิเฉลี่ย',
  'time in each band': 'เวลาในแต่ละช่วง',
  'Making the image…': 'กำลังสร้างภาพ…',
  'The image could not be made.': 'สร้างภาพไม่ได้',
  'Image download started.': 'เริ่มดาวน์โหลดภาพแล้ว',
  'Image download started. Its map is missing or incomplete.':
    'เริ่มดาวน์โหลดภาพแล้ว แผนที่ในภาพขาดหายหรือไม่สมบูรณ์',
  'Image shared. Its map is missing or incomplete.':
    'แชร์ภาพแล้ว แผนที่ในภาพขาดหายหรือไม่สมบูรณ์',
  'Moving time': 'เวลาเคลื่อนที่',
  'Heart rate': 'อัตราการเต้นของหัวใจ',
  Cadence: 'รอบขา',
  Power: 'กำลัง',
  Temperature: 'อุณหภูมิ',
  Climb: 'ทางขึ้นเขา',
  'Values shown': 'ค่าที่แสดง',
  HR: 'หัวใจ',
  'L/R': 'ซ/ข',
  'Grd.': 'ชัน',
  'Power balance': 'สมดุลกำลัง',
  'Spd.': 'เร็ว',
  'Cad.': 'รอบขา',
  'Pwr.': 'กำลัง',
  'Alt.': 'สูง',
  Clock: 'นาฬิกา',
  'Time of day': 'เวลาของวัน',
  Altitude: 'ระดับความสูง',
  'Highest point': 'จุดสูงสุด',
  'Max. speed': 'ความเร็วสูงสุด',
  'Max. HR': 'หัวใจสูงสุด',
  'Max. cadence': 'รอบขาสูงสุด',
  'Max. power': 'กำลังสูงสุด',
  Speed: 'ความเร็ว',
  Charts: 'กราฟ',
  'Not recorded in this activity': 'ไม่ได้บันทึกในกิจกรรมนี้',
  'Too little variation to color': 'เปลี่ยนแปลงน้อยเกินกว่าจะระบายสี',
  'Use as route': 'ใช้เป็นเส้นทาง',
  'Close activity': 'ปิดกิจกรรม',
  'Play activity': 'เล่นกิจกรรม',
  'Times and sensor values are read on this device only and are not saved.':
    'เวลาและค่าจากเซ็นเซอร์อ่านในอุปกรณ์นี้เท่านั้นและจะไม่ถูกเก็บไว้',
  'Activity opened. Its times and values stay on this device.':
    'เปิดกิจกรรมแล้ว เวลาและค่าต่างๆ ยังอยู่ในอุปกรณ์นี้',
  'Activity closed. The planned route is as you left it.':
    'ปิดกิจกรรมแล้ว เส้นทางที่วางแผนไว้ยังเหมือนเดิม',
  // Print route (#25).
  'Print route': 'พิมพ์เส้นทาง',
  Booklet: 'หนังสือเล่มเล็ก',
  Pocket: 'ฉบับพกพา',
  Map: 'แผนที่',
  Gray: 'สีเทา',
  Line: 'ลายเส้น',
  Color: 'สี',
  'Turn by turn': 'ทีละจุดเลี้ยว',
  'Directions are not available for this route': 'ไม่มีคำแนะนำเส้นทางสำหรับเส้นทางนี้',
  'Loads the directions, as the Itinerary does':
    'โหลดคำแนะนำเหมือนใน "คำแนะนำเส้นทาง"',
  'Drawing the maps…': 'กำลังวาดแผนที่…',
  'Loading directions…': 'กำลังโหลดคำแนะนำเส้นทาง…',
  'PDF made without turns: directions are not available now.':
    'สร้าง PDF โดยไม่มีจุดเลี้ยว: ขณะนี้ไม่มีคำแนะนำเส้นทาง',
  '1 sheet, 8 pages': 'กระดาษ 1 แผ่น 8 หน้า',
  descent: 'ทางลง',
  'Elevation profile': 'กราฟความสูง',
  Point: 'จุด',
  Passage: 'เวลาที่ผ่าน',
  Roads: 'ถนน',
  'Times at the average speed of': 'เวลาคำนวณจากความเร็วเฉลี่ย',
  'no stops': 'ไม่รวมการหยุดพัก',
  Instruction: 'คำแนะนำ',
  'The directions follow traffic rules.': 'คำแนะนำเส้นทางเป็นไปตามกฎจราจร',
  'The forecast changes: check it again before leaving.':
    'พยากรณ์เปลี่ยนแปลงได้: ตรวจอีกครั้งก่อนออกเดินทาง',
  Notes: 'บันทึกย่อ',
  Printed: 'พิมพ์เมื่อ',
  'Making the PDF…': 'กำลังสร้าง PDF…',
  // Crossings (#39).
  Crossings: 'จุดข้าม',
  Bridge: 'สะพาน',
  Tunnel: 'อุโมงค์',
  Ferry: 'เรือข้ามฟาก',
  Toll: 'ด่านเก็บเงิน',
  Gate: 'ประตูกั้น',
  Border: 'ด่านพรมแดน',
  bridge: 'สะพาน',
  bridges: 'สะพาน',
  tunnel: 'อุโมงค์',
  tunnels: 'อุโมงค์',
  ferry: 'เรือข้ามฟาก',
  ferries: 'เรือข้ามฟาก',
  toll: 'ด่านเก็บเงิน',
  tolls: 'ด่านเก็บเงิน',
  gate: 'ประตูกั้น',
  gates: 'ประตูกั้น',
  border: 'ด่านพรมแดน',
  borders: 'ด่านพรมแดน',
  'Loading crossings…': 'กำลังโหลดจุดข้าม…',
  'Crossings unavailable.': 'ไม่มีข้อมูลจุดข้าม',
  'No connection. The crossings will load when the connection returns.':
    'ไม่มีการเชื่อมต่อ จะโหลดจุดข้ามเมื่อกลับมาเชื่อมต่อ',
  'No crossing mapped on this route.': 'ไม่มีจุดข้ามในข้อมูลแผนที่ของเส้นทางนี้',
  Attention: 'ข้อควรระวัง',
  'Steep grade (8%+)': 'ทางชัน (8%+)',
  'No surface data': 'ไม่มีข้อมูลพื้นผิวถนน',
  'Grades not checked: elevation unavailable.': 'ไม่ได้ตรวจความชัน: ไม่มีข้อมูลความสูง',
  'Steep grades, unpaved roads and the dark': 'ทางชัน ถนนไม่ลาดยาง และช่วงมืด',
  'No steep, unpaved or dark stretch on this route.':
    'เส้นทางนี้ไม่มีช่วงที่ชัน ไม่ลาดยาง หรือมืด',
  'No steep or unpaved stretch on this route.': 'เส้นทางนี้ไม่มีช่วงที่ชันหรือไม่ลาดยาง',
  Shoulder: 'ไหล่ทาง',
  'With shoulder': 'มีไหล่ทาง',
  'Not mapped': 'ไม่มีในข้อมูลแผนที่',
  'No shoulder mapped on this route.': 'ไม่มีไหล่ทางในข้อมูลแผนที่ของเส้นทางนี้',
  'Loading shoulders…': 'กำลังโหลดไหล่ทาง…',
  'Shoulders unavailable.': 'ไม่มีข้อมูลไหล่ทาง',
  'Shoulders are not available for a route this long.':
    'ไม่มีข้อมูลไหล่ทางสำหรับเส้นทางที่ยาวขนาดนี้',
  'Surface is not available for a route this long.':
    'ไม่มีข้อมูลพื้นผิวสำหรับเส้นทางที่ยาวขนาดนี้',
  'Crossings are not available for a route this long.':
    'ไม่มีข้อมูลจุดข้ามสำหรับเส้นทางที่ยาวขนาดนี้',
  'No connection. The shoulders will load when the connection returns.':
    'ไม่มีการเชื่อมต่อ จะโหลดไหล่ทางเมื่อกลับมาเชื่อมต่อ',
  'A booklet or pocket book, as a PDF': 'หนังสือเล่มเล็กหรือฉบับพกพา เป็น PDF',
  'Open Elevation to include it': 'เปิด "ความสูง" เพื่อรวมไว้',
  'Scan to open the route': 'สแกนเพื่อเปิดเส้นทาง',
  sunset: 'ดวงอาทิตย์ตก',
  'from North': 'จากทิศเหนือ',
  'from North-east': 'จากทิศตะวันออกเฉียงเหนือ',
  'from East': 'จากทิศตะวันออก',
  'from South-east': 'จากทิศตะวันออกเฉียงใต้',
  'from South': 'จากทิศใต้',
  'from South-west': 'จากทิศตะวันตกเฉียงใต้',
  'from West': 'จากทิศตะวันตก',
  'from North-west': 'จากทิศตะวันตกเฉียงเหนือ',
  'Both sides, folded in half.': 'พิมพ์สองหน้า พับครึ่ง',
  'Front only: fold, cut the middle, fold into a book.':
    'พิมพ์หน้าเดียว: พับ ตัดตรงกลาง แล้วพับเป็นเล่ม',
  'Arrows: where the wind blows, thicker when stronger.':
    'ลูกศร: ทิศที่ลมพัดไป ยิ่งหนายิ่งแรง',
  'The PDF could not be made.': 'สร้าง PDF ไม่ได้',
  'PDF download started.': 'เริ่มดาวน์โหลด PDF แล้ว',
  'PDF download started. A map in it is missing or incomplete.':
    'เริ่มดาวน์โหลด PDF แล้ว แผนที่บางส่วนขาดหายหรือไม่สมบูรณ์',
  'PDF shared. A map in it is missing or incomplete.':
    'แชร์ PDF แล้ว แผนที่บางส่วนขาดหายหรือไม่สมบูรณ์',
  'more cards: print as Booklet': 'การ์ดเพิ่มเติม: พิมพ์เป็นหนังสือเล่มเล็ก',
  'more steps: print as Booklet': 'ขั้นตอนเพิ่มเติม: พิมพ์เป็นหนังสือเล่มเล็ก',
  'more stretches: print as Booklet': 'ช่วงเพิ่มเติม: พิมพ์เป็นหนังสือเล่มเล็ก',
  Stretch: 'ช่วง',
  'Grades and surface not loaded.': 'ไม่ได้โหลดความชันและพื้นผิว',
  'Grades not loaded.': 'ไม่ได้โหลดความชัน',
  'Surface not loaded.': 'ไม่ได้โหลดพื้นผิว',
  'Tap Attention in the panel to include it': 'แตะ "ข้อควรระวัง" ในแผงเพื่อรวมไว้',
  'Surface, crossings and shoulders are printed once loaded on the map.':
    'พื้นผิว จุดข้าม และไหล่ทางจะพิมพ์ได้เมื่อโหลดบนแผนที่แล้ว',
  Experimental: 'ทดลอง',
  'Auto (km)': 'อัตโนมัติ (km)',
  'Auto (mi)': 'อัตโนมัติ (mi)',
  'Auto (°C)': 'อัตโนมัติ (°C)',
  'Auto (°F)': 'อัตโนมัติ (°F)',
  Celsius: 'เซลเซียส (°C)',
  Fahrenheit: 'ฟาเรนไฮต์ (°F)',
};
const patterns: Words['patterns'] = [
  [/^Edit favorite: (.+)$/, (name) => `แก้ไขรายการโปรด: ${name}`],
  [/^Delete favorite: (.+)$/, (name) => `ลบรายการโปรด: ${name}`],
  // The favorites an Undo brings back, and those it could not.
  [
    /^(?:Favorite|(\d+) favorites) deleted\.( Another could not be deleted\.)?$/,
    (n, failed) =>
      `${n ? `ลบรายการโปรด ${n} รายการแล้ว` : 'ลบรายการโปรดแล้ว'}${failed ? ' อีก 1 รายการลบไม่ได้' : ''}`,
  ],
  [
    /^(?=.)(?:(\d+) favorites? restored\.)?(?: ?Could not restore, name in use: (.+?)\.)?(?: ?Could not restore, storage failed: (.+)\.)?$/,
    (n, taken, failed) =>
      [
        n && `กู้คืนรายการโปรด ${n} รายการแล้ว`,
        taken && `กู้คืนไม่ได้เพราะชื่อถูกใช้แล้ว: ${taken}`,
        failed && `กู้คืนไม่ได้เพราะบันทึกไม่สำเร็จ: ${failed}`,
      ]
        .filter(Boolean)
        .join(' '),
  ],
  [
    /^Imported (1 route|\d+ routes)(?: and (1 favorite|\d+ favorites))?\. Existing names were kept\.( Newer changes on your account, deletions included, prevail\.)?$/,
    (routes, favorites, account) => {
      const n = (text: string) => text.split(' ')[0];
      return `นำเข้า ${n(routes)} เส้นทาง${favorites ? ` และรายการโปรด ${n(favorites)} รายการ` : ''}แล้ว ชื่อที่มีอยู่ยังคงเดิม${account ? ' การเปลี่ยนแปลงที่ใหม่กว่าในบัญชีของคุณ รวมถึงการลบ จะมีผลเหนือกว่า' : ''}`;
    },
  ],
  [/^Stop (\d+)$/, (n) => `จุดแวะ ${n}`],
  // The share image's weather line (#45).
  [/^rain possible around (.+)$/, (time) => `อาจมีฝนราว ${time}`],
  // The wind's strength and relation to the route (`windText`).
  [
    /^(Light|Moderate|Strong|Very strong)(?: to (moderate|strong|very strong))? (headwind|tailwind|crosswind|wind)(, direction unavailable)?$/,
    (low, high, wind, unavailable) => {
      const strength: Record<string, string> = {
        light: 'เบา',
        moderate: 'ปานกลาง',
        strong: 'แรง',
        'very strong': 'แรงมาก',
      };
      const kind: Record<string, string> = {
        headwind: 'ลมต้าน',
        tailwind: 'ลมส่ง',
        crosswind: 'ลมขวาง',
        wind: 'ลม',
      };
      return `${kind[wind]}${strength[low.toLowerCase()]}${high ? `ถึง${strength[high]}` : ''}${unavailable ? ' ไม่มีข้อมูลทิศทาง' : ''}`;
    },
  ],
  [/^headwind around (.+)$/, (time) => `ลมต้านราว ${time}`],
  // The sign at a maneuver (#135): its first destination and exit number.
  [/^toward (.+)$/, (place) => `ไปทาง ${place}`],
  [/^Exit ([0-9][0-9A-Za-z-]*)$/, (n) => `ทางออก ${n}`],
  // Spoken directions (`src/navigation-voice.ts`): distance words and the
  // maneuver's own translation, as a whole sentence.
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), you will arrive\.$/,
    (d) => `อีก ${spokenDistance(d)} จะถึงจุดหมาย`,
  ],
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), you reach (.+)\.$/,
    (d, stop) =>
      `อีก ${spokenDistance(d)} ${stop === 'Return to start' ? 'จะกลับถึงจุดเริ่มต้น' : `จะถึง${/^Stop( \d+)?$/.test(stop) ? '' : ' '}${translate(stop, 'th-TH')}`}`,
  ],
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), (.+?)(?: onto (.+))?\.$/,
    (d, instruction, road) =>
      `อีก ${spokenDistance(d)} ${spokenInstruction(instruction, road)}`,
  ],
  [
    /^(.+?)(?: onto (.+))? now\.$/,
    (instruction, road) => {
      const words = spokenInstruction(instruction, road);
      // Next to a Thai word, apart from a number or a road's name.
      // At the end it would be said of the exit, not of entering.
      if (words.startsWith('เข้าวงเวียน')) return `ตอนนี้ ${words}`;
      return `${words}${road || /\d$/.test(words) ? ' ' : ''}ตอนนี้`;
    },
  ],
  [
    /^Contains modified Copernicus Sentinel data (2016 & 2017|2025)$/,
    (year) =>
      `มีข้อมูล Copernicus Sentinel ที่ดัดแปลงแล้ว ปี ${year.replace('&', 'และ')}`,
  ],
  [/^Open saved route: (.*?)$/, (n) => `เปิดเส้นทางที่บันทึกไว้: ${n}`],
  [/^Delete saved route: (.*?)$/, (n) => `ลบเส้นทางที่บันทึกไว้: ${n}`],

  [
    // Numbers and units are joined by a no-break space (`withUnit`): \s.
    /^(.*?)\s(km\/h|mph), no stops$/,
    (n, u) => `${n}\u00a0${u} ไม่รวมการหยุดพัก`,
  ],
  [/^Location of point (\d+)$/, (n) => `ตำแหน่งของจุด ${n}`],
  [/^Clear location of point (\d+)$/, (n) => `ล้างตำแหน่งของจุด ${n}`],
  [/^Results for point (\d+)$/, (n) => `ผลการค้นหาของจุด ${n}`],
  [/^Search of point (\d+)$/, (n) => `การค้นหาของจุด ${n}`],
  [
    /^Set (the start|the destination|stop (\d+)) on the map$/,
    (p, n) =>
      `กำหนด${n ? `จุดแวะ ${n} ` : p === 'the start' ? 'จุดเริ่มต้น' : 'จุดหมาย'}บนแผนที่`,
  ],

  [
    /^Avoiding unpaved roads adds (.+)\.$/,
    (distance) => `การเลี่ยงถนนไม่ลาดยางเพิ่มระยะทาง ${distance}`,
  ],
  [/^(.+) in the dark$/, (distance) => `${distance} ในความมืด`],
  [
    /^(Steep|Unpaved) (in|for) ([\d.,].*)$/,
    (kind, when, distance) =>
      `${kind === 'Steep' ? 'ทางชัน' : 'ทางไม่ลาดยาง'}${when === 'in' ? 'ในอีก' : 'เป็นระยะทาง'} ${distance}`,
  ],
  [/^(\d+) steep grades?$/, (n) => `ทางชัน ${n} ช่วง`],
  [/^([\d.,].*) unpaved$/, (distance) => `ไม่ลาดยาง ${distance}`],
  [
    /^([\d.,].*) without surface data$/,
    (distance) => `ไม่มีข้อมูลพื้นผิว ${distance}`,
  ],
  [/^([\d.,\s]+) requests$/, (n) => `${n} คำขอ`],
  [
    /^The last route came from (.+), the fallback\.$/,
    (router) => `เส้นทางล่าสุดมาจาก ${router} ซึ่งเป็นบริการสำรอง`,
  ],
  [
    /^The last route came from (.+)\.$/,
    (router) => `เส้นทางล่าสุดมาจาก ${router}`,
  ],
  [
    /^Shoulder: (.+) of the route \((.+)\); the rest not mapped\.$/,
    (share, length) =>
      `ไหล่ทาง: ${share} ของเส้นทาง (${length}) ส่วนที่เหลือไม่มีข้อมูลในแผนที่`,
  ],
  [
    /^Leave by (.+) to arrive before sunset\.$/,
    (time) => `ออกเดินทางภายใน ${time} เพื่อให้ถึงก่อนดวงอาทิตย์ตก`,
  ],
  [
    /^Daylight at the start from (.+)\.$/,
    (time) => `จุดเริ่มต้นเริ่มสว่างตั้งแต่ ${time}`,
  ],
  [
    /^UV (\d+(?:–\d+)?) · (Low|Moderate|High|Very high|Extreme)$/,
    (value, category) =>
      `UV ${value} · ${({ Low: 'ต่ำ', Moderate: 'ปานกลาง', High: 'สูง', 'Very high': 'สูงมาก', Extreme: 'สูงจัด' } as Record<string, string>)[category]}`,
  ],
  [
    /^(\S+\s(?:km|mi)) of (\S+\s(?:km|mi))$/,
    (done, all) => `${done} จาก ${all}`,
  ],
  // Recorded activities (#156).
  [/^max\. (.+)$/, (value) => `สูงสุด ${value}`],
  [
    /^avg\. (.+) · max\. (.+)$/,
    (average, max) => `เฉลี่ย ${average} · สูงสุด ${max}`,
  ],
  [/^Under (.+)$/, (value) => `ต่ำกว่า ${value}`],
  [/^(.+) and over$/, (value) => `${value} ขึ้นไป`],
  [
    /^(\S+)\s(bpm|W), max\. (\S+)$/,
    (n, unit, max) => `${n}\u00a0${unit} สูงสุด ${max}`,
  ],
  [/^Stop of (\d+) min skipped$/, (n) => `ข้ามการหยุด ${n} นาทีแล้ว`],
  [/^total (.+)$/, (value) => `รวม ${value}`],
  // A duration, as src/units.ts writes it.
  [/^(\d+)\u00a0min$/, (m) => `${m}\u00a0นาที`],
  [/^(\d+)h (\d+)\u00a0min$/, (h, m) => `${h}\u00a0ชม. ${m}\u00a0นาที`],
  // Sunset and sunrise ahead while navigating, on screen and spoken.
  [/^Sunset in (\d+) min$/, (n) => `ดวงอาทิตย์ตกในอีก ${n}\u00a0นาที`],
  [/^Sunrise in (\d+) min$/, (n) => `ดวงอาทิตย์ขึ้นในอีก ${n}\u00a0นาที`],
  [/^Sunset in (\d+) minutes?\.$/, (n) => `ดวงอาทิตย์จะตกในอีก ${n} นาที`],
  [/^About (-?[\d.,\s]+\s(?:m|ft))$/, (value) => `ประมาณ ${value}`],
  [
    /^Min (.+) · Max (.+) · Avg (.+)$/,
    (min, max, avg) => `ต่ำสุด ${min} · สูงสุด ${max} · เฉลี่ย ${avg}`,
  ],
  [
    /^(.+) · (.+) · Gain so far (.+) · Loss so far (.+)$/,
    (at, ele, up, down) =>
      `${at} · ${ele} · ขึ้นสะสมถึงตรงนี้ ${up} · ลงสะสมถึงตรงนี้ ${down}`,
  ],
  [
    /^Elevation gain (.+) · Elevation loss (.+)$/,
    (up, down) => `ความสูงสะสมขาขึ้น ${up} · ความสูงสะสมขาลง ${down}`,
  ],
  [
    /^Finding directions… (\d+)\/(\d+)$/,
    (a, b) => `กำลังค้นหาคำแนะนำเส้นทาง… ${a}/${b}`,
  ],
  [
    /^(Weather|Elevation) usage limit reached\. Try again in (\d+)(s| min| h)\.$/,
    (kind, n, unit) =>
      `ถึงขีดจำกัดการใช้${kind === 'Weather' ? 'ข้อมูลสภาพอากาศ' : 'ข้อมูลความสูง'}แล้ว ลองอีกครั้งในอีก ${wait(n, unit)}`,
  ],
  [/^Recalculate in (\d+) s$/, (n) => `คำนวณใหม่ในอีก ${n}\u00a0วินาที`],
  // The account's last sync and its request limits (src/app/account/).
  [/^Synced at (.+)$/, (time) => `ซิงค์แล้วเมื่อ ${time}`],
  [
    /^([\d.,\s]+|< 1) KB of ([\d.,\s]+) KB$/,
    (used, limit) => `${used}\u00a0KB จาก ${limit}\u00a0KB`,
  ],
  [
    /^less than 1 KB of ([\d.,\s]+) KB$/,
    (limit) => `น้อยกว่า 1\u00a0KB จาก ${limit}\u00a0KB`,
  ],
  [
    /^(\d+) items could not be read here and are in the file as stored\.$/,
    (n) => `อ่านที่นี่ไม่ได้ ${n} รายการ และอยู่ในไฟล์ตามที่จัดเก็บไว้`,
  ],
  [/^(\d+) items only on this device$/, (n) => `${n} รายการมีเฉพาะในอุปกรณ์นี้`],
  [/^(\d+) routes only on this device$/, (n) => `${n} เส้นทางมีเฉพาะในอุปกรณ์นี้`],
  [/^(\d+) places only on this device$/, (n) => `${n} สถานที่มีเฉพาะในอุปกรณ์นี้`],
  [
    /^(\d+) routes on the account could not be read$/,
    (n) => `อ่าน ${n} เส้นทางในบัญชีไม่ได้`,
  ],
  [
    /^(\d+) places on the account could not be read$/,
    (n) => `อ่าน ${n} สถานที่ในบัญชีไม่ได้`,
  ],
  [
    /^(\d+) items on the account could not be read$/,
    (n) => `อ่าน ${n} รายการในบัญชีไม่ได้`,
  ],
  [/^Last checked at (.+)$/, (time) => `ตรวจสอบล่าสุดเมื่อ ${time}`],
  [
    /^Last checked on (.+) at (.+)$/,
    (date, time) => `ตรวจสอบล่าสุดเมื่อ ${date} เวลา ${time}`,
  ],
  [/^Sync warning: (.*?)$/, (n) => `คำเตือนการซิงค์: ${n}`],
  [/^Last synced at (.+)$/, (time) => `ซิงค์ล่าสุดเมื่อ ${time}`],
  [
    /^Last synced on (.+) at (.+)$/,
    (date, time) => `ซิงค์ล่าสุดเมื่อ ${date} เวลา ${time}`,
  ],
  [
    /^Synced on (.+) at (.+)$/,
    (date, time) => `ซิงค์แล้วเมื่อ ${date} เวลา ${time}`,
  ],
  // New code's countdown, and its notice, which ends with a period.
  [/^New code in (\d+)s\.?$/, (n) => `ขอรหัสใหม่ได้ในอีก ${n}\u00a0วินาที`],
  [
    /^Too many codes were requested\. Try again in (\d+)(s| min| h)\.$/,
    (n, unit) => `ขอรหัสบ่อยเกินไป ลองอีกครั้งในอีก ${wait(n, unit)}`,
  ],
  [
    /^Too many attempts\. Try again in (\d+)(s| min| h)\.$/,
    (n, unit) => `ลองหลายครั้งเกินไป ลองอีกครั้งในอีก ${wait(n, unit)}`,
  ],
  [/^Step (\d+) of (\d+)$/, (a, b) => `ขั้นตอนที่ ${a} จาก ${b}`],
  [/^(\d) of (\d)$/, (a, b) => `${a} จาก ${b}`],
  [
    /^We sent a code to (.+)\. It is valid for 10 minutes\.$/,
    (email) => `เราส่งรหัสไปที่ ${email} แล้ว รหัสใช้ได้ 10 นาที`,
  ],
  [/^Climbs \((\d+)\)$/, (n) => `ทางขึ้นเขา (${n})`],
  [/^Roundabout, exit (\d+)$/, (n) => `วงเวียน ทางออกที่ ${n}`],
  [
    /^Weather sampled at (\d+) of (\d+) stops\.$/,
    (a, b) => `มีข้อมูลสภาพอากาศ ${a} จาก ${b} จุดแวะ`,
  ],
  [/^Point (\d+)$/, (n) => `จุด ${n}`],
  [/^Move the map to place point (\d+)$/, (n) => `เลื่อนแผนที่เพื่อวางจุด ${n}`],
  [
    /^(\d+) more samples? here(, none worse)?$/,
    (n, none) => `มีอีก ${n} รายการตรงนี้${none ? ' ไม่มีรายการใดแย่กว่า' : ''}`,
  ],
  [/^(\d+) of (\d+) with alerts$/, (a, b) => `มีการแจ้งเตือน ${a} จาก ${b}`],
  [
    /^(\d+) points far from the track were not imported\.$/,
    (n) => `ไม่ได้นำเข้า ${n} จุดที่อยู่ไกลจากแทร็ก`,
  ],
  [
    /^(\d+) points past the 50-point limit were not imported\.$/,
    (n) => `ไม่ได้นำเข้า ${n} จุดที่เกินขีดจำกัด 50 จุด`,
  ],
  [
    /^(Route ready\. )?Off the road: (.*?)\.( The route uses the nearest road\.)?$/,
    (ready, p, nearest) =>
      `${ready ? 'เส้นทางพร้อมแล้ว ' : ''}อยู่นอกถนน: ${p.replaceAll('point ', 'จุด ')}${nearest ? ' เส้นทางใช้ถนนที่ใกล้ที่สุด' : ''}`,
  ],
  [
    /^Route imported, without (\d+) points? of the file\. Edits recalculate only the changed sections\.$/,
    (n) =>
      `นำเข้าเส้นทางแล้ว โดยไม่รวม ${n} จุดของไฟล์ การแก้ไขจะคำนวณใหม่เฉพาะช่วงที่เปลี่ยน`,
  ],

  [/^1 local road section · (.+)$/, (d) => `ถนนสายย่อย 1 ช่วง · ${d}`],
  [
    /^This route cannot be followed exactly in (\d+) places:$/,
    (n) => `เส้นทางนี้ตามให้ตรงไม่ได้ ${n} แห่ง:`,
  ],
  [/^(\d+) local road sections · (.+)$/, (n, d) => `ถนนสายย่อย ${n} ช่วง · ${d}`],
  [/^Itinerary \((\d+)\)$/, (n) => `คำแนะนำเส้นทาง (${n})`],

  [/^(\d+) points$/, (n) => `${n} จุด`],
  [/^(\d+) points at this place$/, (n) => `${n} จุดในที่นี้`],
  [/^(\d+) points close together$/, (n) => `${n} จุดที่อยู่ใกล้กัน`],
  [/^See the (\d+) points$/, (n) => `ดูทั้ง ${n} จุด`],
  // The printed route's counts.
  [
    /^(\d+) (bridge|tunnel|ferry|ferrie|toll|gate|border)s?$/,
    (n, kind) =>
      ({
        bridge: `สะพาน ${n} แห่ง`,
        tunnel: `อุโมงค์ ${n} แห่ง`,
        toll: `ด่านเก็บเงิน ${n} แห่ง`,
        gate: `ประตูกั้น ${n} แห่ง`,
        border: `ด่านพรมแดน ${n} แห่ง`,
      })[kind] ?? `เรือข้ามฟาก ${n} ช่วง`,
  ],
  [
    /^\+(\d+) more (cards|steps|stretches): print as Booklet$/,
    (n, what) =>
      `${{ cards: `การ์ดเพิ่มเติมอีก ${n} ใบ`, steps: `ขั้นตอนเพิ่มเติมอีก ${n} ขั้นตอน` }[what] ?? `ช่วงเพิ่มเติมอีก ${n} ช่วง`}: พิมพ์เป็นหนังสือเล่มเล็ก`,
  ],
  [/^(\d+) crossings here$/, (n) => `ที่นี่มีจุดข้าม ${n} จุด`],
  [/^(\d+) instructions$/, (n) => `คำแนะนำ ${n} ข้อ`],
  [
    /^(\d+) stretch(?:es)?(; grades and surface once loaded)?$/,
    (n, partial) =>
      `${n} ช่วง${partial ? ' ความชันและพื้นผิวจะแสดงเมื่อโหลดแล้ว' : ''}`,
  ],
  [
    /^(\d+) (?:sheet|sheets), (\d+) pages$/,
    (n, pages) => `กระดาษ ${n} แผ่น ${pages} หน้า`,
  ],
  [/^at ([\d.,]+\s(?:km\/h|mph))$/, (speed) => `ที่ ${speed}`],
  [/^Set point (\d+)\.$/, (n) => `กำหนดจุด ${n}`],
  [/^Stop · (.+)$/, (at) => `จุดแวะ · ${at}`],
  [/^Select point (\d+)$/, (n) => `เลือกจุด ${n}`],
  [/^Remove point (\d+)$/, (n) => `นำจุด ${n} ออก`],
  [/^Move point (\d+)$/, (n) => `ย้ายจุด ${n}`],
  [/^(\d+)\. (Start|Destination|Via)$/, (n, kind) => `${n}. ${th[kind]}`],
];
/** How long to wait. */
const wait = (n: string, unit: string) =>
  `${n}\u00a0${{ s: 'วินาที', min: 'นาที', h: 'ชั่วโมง' }[unit.trim()] ?? unit}`;
/** A spoken distance: the unit word translated, next to its number. */
function spokenDistance(distance: string): string {
  const words: Record<string, string> = {
    meters: 'เมตร',
    kilometers: 'กิโลเมตร',
    feet: 'ฟุต',
    miles: 'ไมล์',
  };
  return distance.replace(/[a-z]+$/, (w) => words[w] ?? w);
}
/**
 * A maneuver instruction to be spoken: what the banner shortens, as a whole
 * sentence, with the road after it: "เลี้ยวขวาเข้า ถนนสุขุมวิท".
 */
function spokenInstruction(instruction: string, road?: string): string {
  const source = instruction.charAt(0).toUpperCase() + instruction.slice(1);
  const words = translate(source, 'th-TH')
    .replace(/^(ซ้าย|ขวา)$/, 'เลี้ยว$1')
    .replace(/^ทางเชื่อม(ซ้าย|ขวา)?$/, (_, side: string = '') =>
      side ? `เข้าทางเชื่อมด้าน${side}` : 'เข้าทางเชื่อม',
    )
    .replace(/^ทางออก(ซ้าย|ขวา)?$/, (_, side: string = '') =>
      side ? `ออกทางด้าน${side}` : 'ใช้ทางออก',
    )
    .replace(/^ทางออก (.+)$/, 'ใช้ทางออก $1')
    .replace(/^วงเวียน$/, 'เข้าวงเวียน')
    .replace(/^วงเวียน ทางออกที่ (\d+)$/, 'เข้าวงเวียน แล้วใช้ทางออกที่ $1');
  return road ? `${words}${/\d$/.test(words) ? ' ' : ''}เข้า ${road}` : words;
}
export const dictionary: Words = { words: th, patterns };
