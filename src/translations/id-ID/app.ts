import { translate, type Words } from '../../dictionary';

/**
 * The app in Indonesian, by its English source, with the title and the
 * description of every page, addressing the reader as "Anda". Glossary (one term
 * per concept): Rute is the route, Trek the track of a file, Course the TCX and
 * FIT course; Petunjuk arah both the directions and the tab that lists them,
 * Belokan the turns a device announces. Titik awal / Tujuan / Singgahan are the
 * points, and Keberangkatan the departure. Ketinggian is the elevation, Kenaikan
 * and Penurunan its gain and loss, Tanjakan the climbs and Kemiringan the grade;
 * Permukaan the surface, Penyeberangan the Crossings coloring (bridges, tunnels,
 * ferries), Bahu jalan the shoulder, Perhatian the Attention notice, Cadangan the
 * saved routes and favorites file.
 */
const idID: Record<string, string> = {
  // The titles and the descriptions of the pages (src/seo.ts).
  'Nautavo: Route Planner & GPX Export': 'Nautavo: Perencana Rute & Ekspor GPX',
  'Plan routes on real roads, import GPX, FIT or TCX, replay activities, check weather, elevation, surface and crossings, then print, share or download GPX.':
    'Rencanakan rute di jalan nyata, impor GPX, FIT, TCX, putar ulang aktivitas, lihat cuaca, ketinggian, permukaan, jembatan, lalu cetak, bagikan, unduh GPX.',
  'Nautavo: Route Planner': 'Nautavo: Perencana Rute',
  'Nautavo: Saved': 'Nautavo: Tersimpan',
  'Nautavo: My account': 'Nautavo: Akun saya',
  'Nautavo: Settings': 'Nautavo: Pengaturan',
  'Nautavo: Route Planning & GPX Help':
    'Nautavo: Bantuan Perencanaan Rute & GPX',
  'Learn to plan and edit routes, import GPX, FIT and TCX, replay activities, read weather, elevation, surface and crossings, print, navigate and share routes.':
    'Cara membuat dan mengedit rute, mengimpor GPX, FIT, TCX, memutar ulang aktivitas, melihat cuaca, ketinggian, permukaan, mencetak, navigasi, dan berbagi.',
  "Nautavo: What's New": 'Nautavo: Yang Baru',
  'See what changed lately in Nautavo: the main new features and improvements in the route planner and GPX export, newest first, with the earlier months.':
    'Lihat yang baru saja berubah di Nautavo: fitur baru dan perbaikan utama pada perencana rute dan ekspor GPX, dari yang terbaru, beserta bulan sebelumnya.',
  "Nautavo: What's New in December 2026":
    'Nautavo: Yang Baru pada Desember 2026',
  'The main changes in Nautavo in December 2026: the new home page, the account with sync, the address search, Attention, and a clearer map and weather.':
    'Perubahan utama Nautavo pada Desember 2026: halaman awal baru, akun dengan sinkronisasi, pencarian alamat, Perhatian, serta peta dan cuaca yang lebih jelas.',
  "Nautavo: What's New in November 2026":
    'Nautavo: Yang Baru pada November 2026',
  'The main changes in Nautavo in November 2026: the first version, navigation, favorite places, recorded activities, the printed route, crossings and more.':
    'Perubahan utama Nautavo pada November 2026: versi pertama, navigasi, tempat favorit, aktivitas terekam, rute cetak, jembatan dan terowongan, dan lainnya.',
  'Nautavo: A Komoot Alternative for Route Planning':
    'Nautavo: Alternatif Komoot untuk Rencana Rute',
  'Compare Nautavo and Komoot side by side: route planning, GPX, FIT and TCX import, weather, elevation, printing, navigation, and how to switch.':
    'Bandingkan Nautavo dan Komoot: perencanaan rute, impor GPX, FIT, dan TCX, cuaca, ketinggian, cetak, navigasi, dan cara berpindah.',
  'Nautavo: Route Planners Compared': 'Nautavo: Perbandingan Perencana Rute',
  'Nautavo, Komoot, Strava, Ride with GPS and Plotaroute compared: route planning, file import and export, weather, elevation, offline maps and navigation.':
    'Perbandingan Nautavo, Komoot, Strava, Ride with GPS, dan Plotaroute: rencana rute, impor dan ekspor file, cuaca, ketinggian, peta offline, dan navigasi.',
  'Nautavo: How to Create a GPX File': 'Nautavo: Cara Membuat File GPX',
  'Create a GPX file from a route you plan on the map: add points, check the route and export the full track as GPX, or TCX and FIT courses with turns.':
    'Buat file GPX dari rute yang Anda rencanakan di peta: tambahkan titik, cek rute, lalu ekspor trek lengkap sebagai GPX, atau course TCX dan FIT dengan belokan.',
  'Nautavo: How to Plan a Cycling Route':
    'Nautavo: Cara Merencanakan Rute Sepeda',
  'Plan a cycling route on real roads, check the weather at the time you pass, the climbs, the surface and crossings, then export, print or share it.':
    'Rencanakan rute sepeda di jalan nyata, cek cuaca pada waktu Anda lewat, tanjakan, permukaan, dan jembatan, lalu ekspor, cetak, atau bagikan.',
  'Nautavo: Privacy': 'Nautavo: Privasi',
  'What Nautavo keeps on your device and in your account, what it sends to routing, search, weather and map services, and how visits are counted.':
    'Apa yang disimpan Nautavo di perangkat dan akun Anda, apa yang dikirim ke layanan rute, pencarian, cuaca, dan peta, serta cara kunjungan dihitung.',
  'Nautavo: Terms of Use': 'Nautavo: Ketentuan Penggunaan',
  'The terms for using Nautavo: a route planner offered as it is, the account and its sync, map data and services, and the traffic rules on the way.':
    'Ketentuan penggunaan Nautavo: perencana rute yang disediakan apa adanya, akun dan sinkronisasinya, data peta dan layanan, serta aturan lalu lintas.',
  Navigate: 'Navigasi',
  'Start navigation': 'Mulai navigasi',
  'End navigation': 'Akhiri navigasi',
  End: 'Akhiri',
  // A waypoint of a file without a name.
  Stop: 'Singgahan',
  Navigation: 'Navigasi',
  'Before you go': 'Sebelum berangkat',
  'Navigation is still being tested and can go wrong, especially without signal. For long trips, you can':
    'Navigasi masih diuji dan bisa keliru, terutama tanpa sinyal. Untuk perjalanan jauh, Anda bisa',
  'export the route': 'mengekspor rute',
  'to a navigation app.': 'ke aplikasi navigasi.',
  'Continue navigation?': 'Lanjutkan navigasi?',
  'The page reloaded during navigation. Continue on the same route?':
    'Halaman dimuat ulang saat navigasi berjalan. Lanjutkan di rute yang sama?',
  'Continue navigation': 'Lanjutkan navigasi',
  'Not now': 'Nanti saja',
  'Avoid handling the phone while moving: use a mount in view and check the route before you leave.':
    'Jangan pegang ponsel saat bergerak: pasang di dudukan yang terlihat dan cek rute sebelum berangkat.',
  'Keep this tab open and the screen on, or the browser stops following you.':
    'Biarkan tab ini terbuka dan layar menyala, atau browser berhenti mengikuti Anda.',
  "Don't show this notice again": 'Jangan tampilkan pemberitahuan ini lagi',
  'Show the start notice': 'Tampilkan pemberitahuan awal',
  'Off the route, a way back is recalculated when online; turn it off to follow the planned track exactly.':
    'Saat keluar dari rute, jalan kembali dihitung ulang jika online; nonaktifkan untuk mengikuti trek yang direncanakan persis seperti aslinya.',
  'Recalculate off route': 'Hitung ulang saat keluar rute',
  'Automatic recalculation on': 'Hitung ulang otomatis aktif',
  'Turn off': 'Nonaktifkan',
  Then: 'Lalu',
  'You have arrived': 'Anda sudah sampai',
  'Weak GPS signal': 'Sinyal GPS lemah',
  'Waiting for GPS': 'Menunggu GPS',
  'Route overview': 'Seluruh rute',
  'Re-center': 'Kembali ke posisi saya',
  'North up': 'Utara di atas',
  'Compass imprecise. Move the phone in a figure 8.':
    'Kompas tidak akurat. Gerakkan ponsel membentuk angka 8.',
  'This browser cannot draw the map. The panel still plans and exports the route.':
    'Browser ini tidak dapat menggambar peta. Panel tetap bisa merencanakan dan mengekspor rute.',
  'The map could not be loaded. The route still shows.':
    'Peta tidak dapat dimuat. Rute tetap ditampilkan.',
  'Terrain Tiles by Mapzen on AWS Open Data':
    'Terrain Tiles oleh Mapzen di AWS Open Data',
  'Elevation sources: SRTM, GMTED2010, ETOPO1 and others':
    'Sumber ketinggian: SRTM, GMTED2010, ETOPO1, dan lainnya',
  'This browser cannot draw the map. Follow the directions.':
    'Browser ini tidak dapat menggambar peta. Ikuti petunjuk arah.',
  'Back to route': 'Kembali ke rute',
  'Which way are you going?': 'Anda menuju ke arah mana?',
  'Recalculate route': 'Hitung ulang rute',
  'Recalculating…': 'Menghitung ulang…',
  'Route recalculated': 'Rute dihitung ulang',
  'Could not recalculate the route': 'Rute tidak dapat dihitung ulang',
  'Off the route': 'Di luar rute',
  'You have arrived.': 'Anda sudah sampai.',
  'You are off the route.': 'Anda keluar dari rute.',
  'Back on the route.': 'Anda kembali ke rute.',
  'Route recalculated.': 'Rute dihitung ulang.',
  'Navigation started.': 'Navigasi dimulai.',
  'Speak the directions': 'Bacakan petunjuk arah',
  Development: 'Pengembangan',
  Build: 'Build',
  'Show Turnstile while it checks': 'Tampilkan Turnstile saat memeriksa',
  'Voice on': 'Suara aktif',
  'Voice off': 'Suara nonaktif',
  'Upcoming turns': 'Belokan berikutnya',
  Now: 'Sekarang',
  'Place or coordinates': 'Tempat atau koordinat',
  'Your location is not available.': 'Lokasi Anda tidak tersedia.',
  'Search is unavailable right now.': 'Pencarian sedang tidak tersedia.',
  'Choose the place from the search, or paste coordinates.':
    'Pilih tempat dari pencarian, atau tempel koordinat.',
  Place: 'Tempat',
  'Edit favorite': 'Edit favorit',
  'Shared without elevation.': 'Dibagikan tanpa ketinggian.',
  'Favorite saved on this device.': 'Favorit disimpan di perangkat ini.',
  'Could not save the favorite on this device.':
    'Favorit tidak dapat disimpan di perangkat ini.',
  'This point': 'Titik ini',
  'E.g. Corner bakery': 'Mis. toko roti di sudut jalan',
  Icon: 'Ikon',
  Home: 'Rumah',
  Work: 'Kantor',
  Favorite: 'Favorit',
  Save: 'Simpan',
  Name: 'Nama',
  'Favorite deleted.': 'Favorit dihapus.',
  'Could not access favorites.': 'Favorit tidak dapat diakses.',
  Backup: 'Cadangan',
  'Backup not saved': 'Cadangan tidak tersimpan',
  'Backup download started.': 'Pengunduhan cadangan dimulai.',
  'Account data download started.': 'Pengunduhan data akun dimulai.',
  'Signed out on this device. Keep this page open: the account ends the session once you are online.':
    'Anda sudah keluar di perangkat ini. Biarkan halaman ini terbuka: akun mengakhiri sesi setelah Anda online.',
  'Local route storage is blocked by another tab.':
    'Penyimpanan rute lokal diblokir oleh tab lain.',
  'All data was read. Tap Save backup again.':
    'Semua data sudah dibaca. Ketuk Simpan cadangan lagi.',
  'Could not read all data. No backup was saved.':
    'Tidak semua data dapat dibaca. Tidak ada cadangan yang disimpan.',
  'No favorites. Add one here.': 'Belum ada favorit. Tambahkan di sini.',
  'Add favorite': 'Tambah favorit',
  'Favorite places': 'Tempat favorit',
  Favorites: 'Favorit',
  'Name the favorite before saving.': 'Beri nama favorit sebelum menyimpan.',
  'Invalid favorite place.': 'Tempat favorit tidak valid.',
  'This favorite was deleted in another tab.':
    'Favorit ini dihapus di tab lain.',
  'A favorite with this name already exists.':
    'Favorit dengan nama ini sudah ada.',
  'A favorite with this name already exists. Replace it or use another name?':
    'Favorit dengan nama ini sudah ada. Ganti, atau gunakan nama lain?',
  'Use another name': 'Gunakan nama lain',
  'Replace favorite': 'Ganti favorit',
  'Favorite restored.': 'Favorit dipulihkan.',
  'A saved route with this name already exists.':
    'Rute tersimpan dengan nama ini sudah ada.',
  'Saved route restored.': 'Rute tersimpan dipulihkan.',
  'Invalid favorite in the backup.':
    'Ada favorit yang tidak valid dalam cadangan.',
  'Straight line, not by road': 'Garis lurus, bukan lewat jalan',
  'No map. The route and your position still show.':
    'Tidak ada peta. Rute dan posisi Anda tetap ditampilkan.',
  'Navigation needs location, which this browser does not offer here.':
    'Navigasi memerlukan lokasi, yang tidak disediakan browser ini di sini.',
  'This needs a connection. Try again when you are back online.':
    'Ini memerlukan koneksi. Coba lagi setelah Anda online.',
  'No connection. The route on screen is kept; calculate it again when you are back online.':
    'Tidak ada koneksi. Rute di layar tetap ada; hitung lagi setelah Anda online.',
  'No connection. The route will be calculated when the connection returns.':
    'Tidak ada koneksi. Rute akan dihitung setelah koneksi kembali.',
  'No connection. The weather will load when the connection returns.':
    'Tidak ada koneksi. Cuaca akan dimuat setelah koneksi kembali.',
  'No connection. The elevation will load when the connection returns.':
    'Tidak ada koneksi. Ketinggian akan dimuat setelah koneksi kembali.',
  'No connection. The surface will load when the connection returns.':
    'Tidak ada koneksi. Permukaan akan dimuat setelah koneksi kembali.',
  'No connection. Directions will be added when the connection returns.':
    'Tidak ada koneksi. Petunjuk arah akan ditambahkan setelah koneksi kembali.',
  'You are offline. The route on screen and saved routes still work; routing, search, weather, elevation and surface need a connection.':
    'Anda sedang offline. Rute di layar dan rute tersimpan tetap bisa dipakai; penghitungan rute, pencarian, cuaca, ketinggian, dan permukaan memerlukan koneksi.',
  'View weather': 'Lihat cuaca',
  'Show on map': 'Tampilkan di peta',
  Weather: 'Cuaca',
  'Wind toward': 'Angin bertiup ke',
  'Zoom in to see them': 'Perbesar untuk melihatnya',
  'Zoom in to separate them': 'Perbesar untuk memisahkannya',
  North: 'Utara',
  'North-east': 'Timur laut',
  East: 'Timur',
  'South-east': 'Tenggara',
  South: 'Selatan',
  'South-west': 'Barat daya',
  West: 'Barat',
  'North-west': 'Barat laut',
  'Calm wind': 'Angin tenang',
  'Wind unavailable': 'Data angin tidak tersedia',
  'Departure must be within the last 90 days.':
    'Keberangkatan harus dalam 90 hari terakhir.',
  'No alert': 'Tanpa peringatan',
  Rain: 'Hujan',
  'Weather along the route': 'Cuaca sepanjang rute',
  'Loading weather…': 'Memuat cuaca…',
  'Weather data license: CC BY 4.0': 'Lisensi data cuaca: CC BY 4.0',
  'Try again': 'Coba lagi',
  'Updating weather…': 'Memperbarui cuaca…',
  'Passage times exceed the fetched interval.':
    'Waktu lewat melampaui rentang prakiraan yang dimuat.',
  'Weather data by Open-Meteo': 'Data cuaca oleh Open-Meteo',
  'Passage times and risk summaries calculated by Nautavo.':
    'Waktu lewat dan ringkasan risiko dihitung oleh Nautavo.',
  'Automatic departure': 'Keberangkatan otomatis',
  'Choose departure': 'Pilih keberangkatan',
  'Choose a departure to see the weather along the route.':
    'Pilih keberangkatan untuk melihat cuaca sepanjang rute.',
  'Choose a departure date and time.': 'Pilih tanggal dan waktu keberangkatan.',
  'Departure and arrival, including the weather margin, must fit within the 16-day forecast.':
    'Keberangkatan dan kedatangan, termasuk margin waktu untuk cuaca, harus berada dalam prakiraan 16 hari.',
  'Calculate or import a route first.':
    'Hitung atau impor rute terlebih dahulu.',
  'Weather service returned an invalid response.':
    'Layanan cuaca mengirim respons yang tidak valid.',
  'Weather usage limit reached.': 'Batas penggunaan cuaca tercapai.',
  'Elevation usage limit reached.': 'Batas penggunaan ketinggian tercapai.',
  'Weather unavailable. Try again.': 'Cuaca tidak tersedia. Coba lagi.',
  'Weather request timed out. Try again.':
    'Permintaan cuaca terlalu lama. Coba lagi.',
  'Weather network error. Check your connection and try again.':
    'Kesalahan jaringan saat memuat cuaca. Periksa koneksi Anda dan coba lagi.',
  Thunderstorm: 'Badai petir',
  'Heavy rain': 'Hujan lebat',
  'Rain risk': 'Risiko hujan',
  'Light rain likely': 'Kemungkinan hujan ringan',
  'Fog / low visibility': 'Kabut / jarak pandang rendah',
  'Strong wind gusts': 'Embusan angin kencang',
  'Cold / possible ice': 'Dingin / mungkin ada es',
  'Extreme heat': 'Panas ekstrem',
  'Some weather data unavailable': 'Sebagian data cuaca tidak tersedia',
  'Clear sky': 'Cerah',
  'Mainly clear': 'Sebagian besar cerah',
  'Partly cloudy': 'Cerah berawan',
  Overcast: 'Mendung',
  Fog: 'Kabut',
  'Freezing fog': 'Kabut beku',
  'Light drizzle': 'Gerimis ringan',
  'Moderate drizzle': 'Gerimis sedang',
  'Dense drizzle': 'Gerimis lebat',
  'Freezing drizzle': 'Gerimis beku',
  'Light rain': 'Hujan ringan',
  'Moderate rain': 'Hujan sedang',
  'Freezing rain': 'Hujan beku',
  'Light snow': 'Salju ringan',
  'Moderate snow': 'Salju sedang',
  'Heavy snow': 'Salju lebat',
  'Snow grains': 'Butiran salju',
  'Rain showers': 'Hujan sesaat',
  'Heavy rain showers': 'Hujan sesaat yang lebat',
  'Snow showers': 'Hujan salju sesaat',
  'Thunderstorm with hail': 'Badai petir disertai hujan es',
  'Weather unavailable': 'Cuaca tidak tersedia',
  'Layers and analyses': 'Lapisan dan analisis',
  'Base map': 'Peta dasar',
  Itinerary: 'Petunjuk arah',
  Language: 'Bahasa',
  Route: 'Rute',
  'Or start from': 'Atau mulai dari',
  'Import a file': 'Impor file',
  'Mark the exact spot': 'Tandai titik persisnya',
  'Move the map to mark the exact spot':
    'Geser peta untuk menandai titik persisnya',
  'Address, place or coordinates': 'Alamat, tempat, atau koordinat',
  'Address or place': 'Alamat atau tempat',
  'Results near the map': 'Hasil di dekat peta',
  'Results near you or the map': 'Hasil di dekat Anda atau peta',
  'Other regions': 'Wilayah lain',
  Results: 'Hasil',
  Coordinates: 'Koordinat',
  'Search in another region': 'Cari di wilayah lain',
  'Number not found': 'Nomor tidak ditemukan',
  Back: 'Kembali',
  'You are offline. The search needs a connection.':
    'Anda sedang offline. Pencarian memerlukan koneksi.',
  'The search is busy. Wait a moment and try again.':
    'Pencarian sedang sibuk. Tunggu sebentar dan coba lagi.',
  'Place the start with the crosshair': 'Tentukan titik awal dengan bidikan',
  'Plan a route': 'Rencanakan rute',
  'GPX, FIT or TCX': 'GPX, FIT, atau TCX',
  Standard: 'Standar',
  Topographic: 'Topografi',
  Satellite: 'Satelit',
  'Share GPX': 'Bagikan GPX',
  'Map point': 'Titik di peta',
  'Suggestions unavailable. Press Enter to search addresses.':
    'Saran tidak tersedia. Tekan Enter untuk mencari alamat.',
  'No suggestions found. Press Enter to search addresses.':
    'Tidak ada saran. Tekan Enter untuk mencari alamat.',
  'The route already has 50 points.': 'Rute sudah memiliki 50 titik.',
  'Route panel': 'Panel rute',
  'Map credits': 'Kredit peta',
  '© OpenStreetMap contributors': '© kontributor OpenStreetMap',
  Close: 'Tutup',
  'Open near me': 'Buka di dekat saya',
  'Use my location': 'Gunakan lokasi saya',
  'Full screen': 'Layar penuh',
  'Location requires HTTPS. Open the secure site or choose a point on the map.':
    'Lokasi memerlukan HTTPS. Buka situs yang aman atau pilih titik di peta.',
  'This browser does not support location. Choose a point on the map.':
    'Browser ini tidak mendukung lokasi. Pilih titik di peta.',
  'Finding your location…': 'Mencari lokasi Anda…',
  'Location permission denied. Allow location in your browser site settings, then try again. You can still plan routes without GPS.':
    'Izin lokasi ditolak. Izinkan lokasi di pengaturan situs pada browser, lalu coba lagi. Anda tetap bisa merencanakan rute tanpa GPS.',
  'Location timed out. Move to an open area and try again, or choose a point on the map.':
    'Pencarian lokasi terlalu lama. Pindah ke tempat terbuka dan coba lagi, atau pilih titik di peta.',
  'Location unavailable. Check your device location settings or choose a point on the map.':
    'Lokasi tidak tersedia. Periksa pengaturan lokasi perangkat atau pilih titik di peta.',
  Help: 'Bantuan',
  'Terms of use': 'Ketentuan penggunaan',
  'Save route': 'Simpan rute',
  'Save route (title)': 'Simpan rute',
  Export: 'Ekspor',
  Ascent: 'Kenaikan',
  Show: 'Tampilkan',
  'Show ascent': 'Tampilkan kenaikan',
  'No departure': 'Tanpa keberangkatan',
  'Main roads': 'Jalan utama',
  'Avoid unpaved': 'Hindari tak beraspal',
  'Avoid unpaved roads': 'Hindari jalan tak beraspal',
  'This route may use unpaved roads.':
    'Rute ini mungkin melewati jalan tak beraspal.',
  'This route uses a ferry.': 'Rute ini menggunakan feri.',
  'Take the ferry': 'Naik feri',
  'Allow unpaved roads': 'Izinkan jalan tak beraspal',
  'Longer than the daylight at this speed.':
    'Lebih lama dari siang hari pada kecepatan ini.',
  // Services in Settings (#51), only in a development build.
  Services: 'Layanan',
  Routes: 'Rute',
  Search: 'Pencarian',
  Failed: 'Gagal',
  Refused: 'Ditolak',
  'Route too long': 'Rute terlalu panjang',
  'No road near a point': 'Tidak ada jalan di dekat salah satu titik',
  'No route between the points': 'Tidak ada rute di antara titik',
  Limit: 'Batas',
  Offline: 'Offline',
  'Not used': 'Tidak dipakai',
  Fallback: 'Pengganti',
  map: 'peta',
  relief: 'relief',
  satellite: 'satelit',
  'up to 1 per second': 'hingga 1 per detik',
  'moderate use': 'penggunaan wajar',
  'no limit': 'tanpa batas',
  'no published limit': 'batas tidak dipublikasikan',
  '1 request': '1 permintaan',
  Minute: 'Menit',
  Hour: 'Jam',
  'Coordinates for weather and elevation on this page, as Open-Meteo counts them; the app stops just below its free limits.':
    'Koordinat untuk cuaca dan ketinggian di halaman ini, menurut hitungan Open-Meteo; aplikasi berhenti sedikit di bawah batas gratisnya.',
  to: 'ke',
  'Name the route to save it.': 'Beri nama rute untuk menyimpannya.',
  'Route file': 'File rute',
  'File format': 'Format file',
  'For any app or device': 'Untuk aplikasi atau perangkat apa pun',
  'Announces the turns on GPS devices': 'Mengumumkan belokan di perangkat GPS',
  'For Garmin, Wahoo and similar devices':
    'Untuk Garmin, Wahoo, dan perangkat serupa',
  Send: 'Kirim',
  'Recalculated when opened': 'Dihitung ulang saat dibuka',
  'Update saved route': 'Perbarui rute tersimpan',
  'Saved routes': 'Rute tersimpan',
  'No saved routes': 'Belum ada rute tersimpan',
  'Save a route to find and open it again here.':
    'Simpan rute agar bisa ditemukan dan dibuka lagi di sini.',
  Open: 'Buka',
  'Download GPX': 'Unduh GPX',
  Delete: 'Hapus',
  'Save backup': 'Simpan cadangan',
  'Import backup': 'Impor cadangan',
  // The optional account (src/app/account/).
  'My account': 'Akun saya',
  'Sent to': 'Dikirim ke',
  'Edit email': 'Ubah email',
  Next: 'Berikutnya',
  'Type DELETE to confirm': 'Ketik HAPUS untuk mengonfirmasi',
  DELETE: 'HAPUS',
  Email: 'Email',
  'Send code': 'Kirim kode',
  'Wait for the check…': 'Tunggu pemeriksaan…',
  'Enter the code we sent to your email':
    'Masukkan kode yang kami kirim ke email Anda',
  'Confirm code': 'Konfirmasi kode',
  'Check the code and type it again.': 'Periksa kode dan ketik lagi.',
  'Could not check the code. Check your connection and type it again.':
    'Kode tidak dapat diperiksa. Periksa koneksi Anda dan ketik lagi.',
  'Too many attempts. Try again later.':
    'Terlalu banyak percobaan. Coba lagi nanti.',
  'Too many codes were requested. Try again later.':
    'Terlalu banyak kode yang diminta. Coba lagi nanti.',
  'By signing in you accept the': 'Dengan masuk, Anda menyetujui',
  Terms: 'Ketentuan',
  'and the': 'dan',
  'Privacy notice': 'Pemberitahuan privasi',
  'Sign in': 'Masuk',
  'New code': 'Kode baru',
  'A code was sent to this email less than a minute ago.':
    'Kode sudah dikirim ke email ini kurang dari semenit yang lalu.',
  'Code sent.': 'Kode dikirim.',
  'Download my account data': 'Unduh data akun saya',
  'Keep a copy before deleting': 'Simpan salinan sebelum menghapus',
  'Sign out': 'Keluar',
  'Routes stay on this device': 'Rute tetap ada di perangkat ini',
  'Sync now': 'Sinkronkan sekarang',
  'Needs a connection': 'Memerlukan koneksi',
  'Did not finish. Try again.': 'Tidak selesai. Coba lagi.',
  'Too many requests. Try later.': 'Terlalu banyak permintaan. Coba nanti.',
  'Sync active in another tab': 'Sinkronisasi aktif di tab lain',
  'Another tab was syncing': 'Tab lain sedang menyinkronkan',
  'Some changes not synced': 'Sebagian perubahan belum disinkronkan',
  'Account space': 'Ruang akun',
  'Not known yet': 'Belum diketahui',
  'Delete account': 'Hapus akun',
  'Delete account?': 'Hapus akun?',
  'Deletion is permanent. Before you continue, check what changes.':
    'Penghapusan bersifat permanen. Sebelum melanjutkan, lihat apa yang berubah.',
  'On the account': 'Di akun',
  'The account and its synced routes and favorites will be deleted.':
    'Akun beserta rute dan favorit yang disinkronkan akan dihapus.',
  'On this device': 'Di perangkat ini',
  'The copies already saved in this browser stay.':
    'Salinan yang sudah tersimpan di browser ini tetap ada.',
  "Ask for a one-time code to confirm that you have access to the account's email.":
    'Minta kode sekali pakai untuk memastikan Anda memiliki akses ke email akun.',
  'Account email': 'Email akun',
  '6-digit code': 'Kode 6 digit',
  'Send a new code': 'Kirim kode baru',
  'Checking the code…': 'Memeriksa kode…',
  'Deletion is permanent. It erases the account and its synced routes and favorites.':
    'Penghapusan bersifat permanen. Akun beserta rute dan favorit yang disinkronkan akan terhapus.',
  'The confirmation expired. Ask for a new code.':
    'Konfirmasi sudah kedaluwarsa. Minta kode baru.',
  'Account deleted': 'Akun dihapus',
  'Your session has ended. The routes and favorites already in this browser are still in Saved.':
    'Sesi Anda berakhir. Rute dan favorit yang sudah ada di browser ini tetap ada di Tersimpan.',
  'Go to Saved': 'Buka Tersimpan',
  Privacy: 'Privasi',
  'Could not confirm whether the account was deleted.':
    'Tidak dapat dipastikan apakah akun sudah dihapus.',
  'Syncing…': 'Menyinkronkan…',
  '1 item could not be read here and is in the file as stored.':
    '1 item tidak dapat dibaca di sini dan ada di file sebagaimana tersimpan.',
  '1 item only on this device': '1 item hanya di perangkat ini',
  'To keep a copy, go to Settings and tap Save backup.':
    'Untuk menyimpan salinan, buka Pengaturan dan ketuk Simpan cadangan.',
  'Over the size limit for a route': 'Melebihi batas ukuran rute',
  'Over the size limit for a place': 'Melebihi batas ukuran tempat',
  'No room on the account': 'Ruang akun penuh',
  'The server has no room for now': 'Server sedang tidak memiliki ruang',
  'The account has reached its item limit':
    'Akun sudah mencapai batas jumlah item',
  'Not everything synced': 'Belum semua disinkronkan',
  'The account has an earlier version.': 'Akun memiliki versi yang lebih lama.',
  'This route is only on this device.': 'Rute ini hanya ada di perangkat ini.',
  'Could not confirm whether the account has a copy of this route.':
    'Tidak dapat dipastikan apakah akun memiliki salinan rute ini.',
  'No room to sync the changes':
    'Tidak ada ruang untuk menyinkronkan perubahan',
  'Not synced yet': 'Belum disinkronkan',
  '1 route only on this device': '1 rute hanya di perangkat ini',
  '1 place only on this device': '1 tempat hanya di perangkat ini',
  '1 route on the account could not be read':
    '1 rute di akun tidak dapat dibaca',
  '1 place on the account could not be read':
    '1 tempat di akun tidak dapat dibaca',
  '1 item on the account could not be read':
    '1 item di akun tidak dapat dibaca',
  "We'll try again when you reopen the app.":
    'Kami akan mencoba lagi saat Anda membuka aplikasi lagi.',
  'See routes': 'Lihat rute',
  'See places': 'Lihat tempat',
  'See items': 'Lihat item',
  Hide: 'Sembunyikan',
  'The account refused it': 'Ditolak oleh akun',
  'Sending code…': 'Mengirim kode…',
  'Signing in…': 'Sedang masuk…',
  'Exporting…': 'Mengekspor…',
  'Deleting the account…': 'Menghapus akun…',
  'Enter a valid email address.': 'Masukkan alamat email yang valid.',
  'Enter the 6-digit code.': 'Masukkan kode 6 digit.',
  'Your session ended. Sign in again.': 'Sesi Anda berakhir. Masuk lagi.',
  'Signed out. Your routes stay on this device.':
    'Anda sudah keluar. Rute Anda tetap ada di perangkat ini.',
  'Wrong code. Check it and try again.': 'Kode salah. Periksa dan coba lagi.',
  'This code has expired. Ask for a new one.':
    'Kode ini sudah kedaluwarsa. Minta yang baru.',
  'Too many tries. Ask for a new code.':
    'Terlalu banyak percobaan. Minta kode baru.',
  'The check did not pass. Try again.':
    'Pemeriksaan tidak berhasil. Coba lagi.',
  'The code could not be sent. Try again later.':
    'Kode tidak dapat dikirim. Coba lagi nanti.',
  'Something went wrong. Try again.': 'Terjadi kesalahan. Coba lagi.',
  'Saved route opened.': 'Rute tersimpan dibuka.',
  'Saved route deleted.': 'Rute tersimpan dihapus.',
  'Could not access saved routes.': 'Rute tersimpan tidak dapat diakses.',
  'Local route storage is unavailable in this browser.':
    'Penyimpanan rute lokal tidak tersedia di browser ini.',
  'Route saved on this device.': 'Rute disimpan di perangkat ini.',
  'Could not save locally. Download the GPX to keep it.':
    'Tidak dapat disimpan di perangkat. Unduh GPX untuk menyimpannya.',
  'Choose a backup smaller than 50 MB.':
    'Pilih cadangan yang lebih kecil dari 50 MB.',
  'Could not import this route backup.':
    'Cadangan rute ini tidak dapat diimpor.',
  'Route name': 'Nama rute',
  'Average speed': 'Kecepatan rata-rata',
  General: 'Umum',
  'Move points': 'Geser titik',
  Magnifier: 'Kaca pembesar',
  Crosshair: 'Bidikan',
  Cancel: 'Batal',
  'Drag or use the arrow keys to reorder':
    'Seret atau gunakan tombol panah untuk mengurutkan',
  Confirm: 'Konfirmasi',
  Outbound: 'Pergi',
  Return: 'Pulang',
  Kilometers: 'Kilometer',
  Miles: 'Mil',
  'Calculate route': 'Hitung rute',
  Undo: 'Urungkan',
  'Change undone.': 'Perubahan diurungkan.',
  Redo: 'Ulangi',
  'More map tools': 'Alat peta lainnya',
  'Change redone.': 'Perubahan diulangi.',
  'Set on map': 'Tentukan di peta',
  'Set your start.': 'Tentukan titik awal.',
  'Set your destination.': 'Tentukan tujuan.',
  'Enter a place, or paste coordinates.':
    'Masukkan tempat, atau tempel koordinat.',
  'Enter a place or valid coordinates.':
    'Masukkan tempat atau koordinat yang valid.',
  'Round trip added. Check stops on divided roads.':
    'Perjalanan pulang ditambahkan. Periksa singgahan di jalan dengan pembatas tengah.',
  'Link not copied. Copy it from your address bar.':
    'Tautan tidak disalin. Salin dari bilah alamat.',
  'Return to start': 'Kembali ke titik awal',
  'Unnamed road': 'Jalan tanpa nama',
  'Zoom in': 'Perbesar',
  'Zoom out': 'Perkecil',
  'Plan your route': 'Rencanakan rute Anda',
  Points: 'Titik',
  'Add stop': 'Tambah singgahan',
  Reverse: 'Balik arah',
  'Starting point': 'Titik awal',
  'Choose on map': 'Pilih di peta',
  'My location': 'Lokasi saya',
  'Add a stop': 'Tambah singgahan',
  'Drag to add a stop': 'Seret untuk menambah singgahan',
  'Add a stop here': 'Tambah singgahan di sini',
  'Remove start': 'Hapus titik awal',
  'Remove stop': 'Hapus singgahan',
  'Remove destination': 'Hapus tujuan',
  'Move point': 'Geser titik',
  'Drag here to remove': 'Seret ke sini untuk menghapus',
  'Release to remove': 'Lepaskan untuk menghapus',
  'Prefer main roads': 'Utamakan jalan utama',
  Settings: 'Pengaturan',
  // The main navigation's areas (src/app/AppNav.tsx).
  Main: 'Utama',
  Plan: 'Rencana',
  Saved: 'Tersimpan',
  More: 'Lainnya',
  'Loading…': 'Memuat…',
  // Opening a saved route over unsaved work (src/app/SavedArea.tsx).
  'Open another route?': 'Buka rute lain?',
  'The route you are editing is not saved. Opening this one replaces it; Undo brings it back.':
    'Rute yang sedang Anda edit belum disimpan. Membuka rute ini akan menggantikannya; Urungkan mengembalikannya.',
  'Open route': 'Buka rute',
  Units: 'Satuan',
  'Map and points': 'Peta dan titik',
  'Fit route': 'Tampilkan seluruh rute',
  'Set your start and destination.': 'Tentukan titik awal dan tujuan.',
  'Updating…': 'Memperbarui…',
  'Calculating…': 'Menghitung…',
  'Still waiting for the server…': 'Masih menunggu server…',
  'Calculation cancelled.': 'Penghitungan dibatalkan.',
  'Route ready.': 'Rute siap.',
  'Searching…': 'Mencari…',
  'Reading file…': 'Membaca file…',
  'Choose a place.': 'Pilih tempat.',
  'GPX download started.': 'Pengunduhan GPX dimulai.',
  'Download TCX with turns': 'Unduh TCX dengan belokan',
  'Share TCX with turns': 'Bagikan TCX dengan belokan',
  'TCX download started.': 'Pengunduhan TCX dimulai.',
  'Download FIT with turns': 'Unduh FIT dengan belokan',
  'Share FIT with turns': 'Bagikan FIT dengan belokan',
  'FIT download started.': 'Pengunduhan FIT dimulai.',
  'Download started, without elevation.':
    'Pengunduhan dimulai, tanpa ketinggian.',
  'Not exported: the route changed meanwhile. Export it again.':
    'Tidak diekspor: rute berubah di tengah proses. Ekspor lagi.',
  'Without elevation: open Elevation to include it.':
    'Tanpa ketinggian: buka Ketinggian untuk menyertakannya.',
  'Course exported without turns: directions are not available now.':
    'Course diekspor tanpa belokan: petunjuk arah sedang tidak tersedia.',
  'Link copied.': 'Tautan disalin.',
  'Link copied. Opening it recalculates the route, which can differ from the imported track; share the GPX for the exact track.':
    'Tautan disalin. Saat dibuka, rute dihitung ulang dan bisa berbeda dari trek yang diimpor; bagikan GPX untuk trek persisnya.',
  '1 point far from the track was not imported.':
    '1 titik yang jauh dari trek tidak diimpor.',
  '1 point past the 50-point limit was not imported.':
    '1 titik yang melewati batas 50 titik tidak diimpor.',
  'Track aligned to the roads.': 'Trek diselaraskan dengan jalan.',
  'Keep the recorded track': 'Pertahankan trek terekam',
  'Recorded track restored.': 'Trek terekam dipulihkan.',
  'This route cannot be followed exactly in 1 place:':
    'Rute ini tidak dapat diikuti persis di 1 tempat:',
  'The route could not be calculated along the imported track now. The imported track is kept.':
    'Rute tidak dapat dihitung mengikuti trek yang diimpor saat ini. Trek yang diimpor tetap dipertahankan.',
  'Route calculated along the imported track.':
    'Rute dihitung mengikuti trek yang diimpor.',
  'Route imported. Edits recalculate only the changed sections.':
    'Rute diimpor. Pengeditan hanya menghitung ulang bagian yang berubah.',
  'Finding directions…': 'Mencari petunjuk arah…',
  'Directions not added: the road has changed. Calculate route to update it.':
    'Petunjuk arah tidak ditambahkan: jalannya sudah berubah. Hitung rute untuk memperbaruinya.',
  'Directions unavailable for this track.':
    'Petunjuk arah tidak tersedia untuk trek ini.',
  'Directions unavailable. Try again later.':
    'Petunjuk arah tidak tersedia. Coba lagi nanti.',
  'Highlighted roads are local sections to review.':
    'Jalan yang disorot adalah bagian jalan lokal yang perlu diperiksa.',
  'Import GPX, FIT or TCX': 'Impor GPX, FIT, atau TCX',
  'Route points': 'Titik rute',
  'Round trip': 'Pulang pergi',
  'Trip options': 'Opsi perjalanan',
  'More actions': 'Tindakan lainnya',
  'Route summary': 'Ringkasan rute',
  'Route details': 'Detail rute',
  "What's new": 'Yang baru',
  Import: 'Impor',
  'Copy route link': 'Salin tautan rute',
  'Copy link': 'Salin tautan',
  'My road trip': 'Perjalanan saya',
  'Interactive map': 'Peta interaktif',
  'This route link is invalid. Start a new route below.':
    'Tautan rute ini tidak valid. Mulai rute baru di bawah.',
  'Invalid coordinates. Use latitude, longitude (for example: -22.90, -43.18).':
    'Koordinat tidak valid. Gunakan lintang, bujur (misalnya: -22.90, -43.18).',
  'Could not calculate the route right now. Check the points or try again.':
    'Rute tidak dapat dihitung saat ini. Periksa titik-titiknya atau coba lagi.',
  'The server did not answer correctly.':
    'Server tidak merespons dengan benar.',
  'Routing server unavailable. Please try again.':
    'Server rute tidak tersedia. Silakan coba lagi.',
  'A round trip would exceed the 50-point limit.':
    'Pulang pergi akan melewati batas 50 titik.',
  'No address found. Try a nearby street, city, or coordinates.':
    'Alamat tidak ditemukan. Coba jalan terdekat, kota, atau koordinat.',
  'Search returned invalid coordinates.':
    'Pencarian mengembalikan koordinat yang tidak valid.',
  'Address search unavailable. Try again later or paste coordinates.':
    'Pencarian alamat tidak tersedia. Coba lagi nanti atau tempel koordinat.',
  'Choose a GPX smaller than 10 MB.': 'Pilih GPX yang lebih kecil dari 10 MB.',
  'Choose a file smaller than 10 MB.':
    'Pilih file yang lebih kecil dari 10 MB.',
  'This file is not a valid GPX, TCX or FIT file.':
    'File ini bukan file GPX, TCX, atau FIT yang valid.',
  'No track or route geometry found in this TCX.':
    'Tidak ada trek atau garis rute dalam TCX ini.',
  'No track or route geometry found in this FIT.':
    'Tidak ada trek atau garis rute dalam FIT ini.',
  'The TCX contains invalid coordinates.':
    'TCX berisi koordinat yang tidak valid.',
  'This ZIP has no GPX, TCX or FIT file.':
    'ZIP ini tidak berisi file GPX, TCX, atau FIT.',
  'This file is not a valid FIT.': 'File ini bukan FIT yang valid.',
  'This FIT file is truncated.': 'File FIT ini terpotong.',
  'This FIT file is damaged (checksum mismatch).':
    'File FIT ini rusak (checksum tidak cocok).',
  'This file has too many track points.':
    'File ini memiliki terlalu banyak titik trek.',
  'Invalid route link. Your current route has been kept.':
    'Tautan rute tidak valid. Rute Anda saat ini dipertahankan.',
  'This file is not a valid GPX.': 'File ini bukan GPX yang valid.',
  'No track or route geometry found in this GPX.':
    'Tidak ada trek atau garis rute dalam GPX ini.',
  'GPX point without coordinates.': 'Titik GPX tanpa koordinat.',
  'The GPX contains invalid coordinates.':
    'GPX berisi koordinat yang tidak valid.',
  'OSRM returned an invalid route.':
    'OSRM mengembalikan rute yang tidak valid.',
  'Valhalla returned an invalid route.':
    'Valhalla mengembalikan rute yang tidak valid.',
  'No driving route connects these points.':
    'Tidak ada rute mobil yang menghubungkan titik-titik ini.',
  'Use an HTTP(S) server URL without credentials, query or hash.':
    'Gunakan URL server HTTP(S) tanpa kredensial, kueri, atau hash.',
  'Use HTTPS for a server accessed from this site.':
    'Gunakan HTTPS untuk server yang diakses dari situs ini.',
  'This route link is invalid or too large.':
    'Tautan rute ini tidak valid atau terlalu besar.',
  'This route link contains invalid points or options.':
    'Tautan rute ini berisi titik atau opsi yang tidak valid.',
  'No valid route geometry to export.':
    'Tidak ada garis rute yang valid untuk diekspor.',
  'Name your route before saving.': 'Beri nama rute sebelum menyimpan.',
  'Valhalla could not find a route.': 'Valhalla tidak menemukan rute.',
  'The search server returned an invalid response.':
    'Server pencarian mengembalikan respons yang tidak valid.',
  'Distance and average speed must be valid positive numbers.':
    'Jarak dan kecepatan rata-rata harus berupa angka positif yang valid.',
  'Imported route': 'Rute yang diimpor',
  Depart: 'Berangkat',
  Arrive: 'Tiba',
  'U-turn': 'Putar balik',
  'Sharp right': 'Belok tajam ke kanan',
  'Turn right': 'Belok kanan',
  'Slight right': 'Serong kanan',
  Straight: 'Lurus',
  Left: 'Kiri',
  Right: 'Kanan',
  'Slight left': 'Serong kiri',
  'Turn left': 'Belok kiri',
  'Sharp left': 'Belok tajam ke kiri',
  Continue: 'Terus',
  Roundabout: 'Bundaran',
  'Leave roundabout': 'Keluar dari bundaran',
  Ramp: 'Jalur penghubung',
  'Ramp left': 'Jalur penghubung kiri',
  'Ramp right': 'Jalur penghubung kanan',
  Exit: 'Jalan keluar',
  'Exit left': 'Jalan keluar kiri',
  'Exit right': 'Jalan keluar kanan',
  'Keep left': 'Tetap di kiri',
  'Keep right': 'Tetap di kanan',
  'Keep straight': 'Tetap lurus',
  Merge: 'Bergabung',
  'Merge left': 'Bergabung ke kiri',
  'Merge right': 'Bergabung ke kanan',
  'Lock editing': 'Kunci pengeditan',
  'Unlock editing': 'Buka kunci pengeditan',
  'Route locked. Map, export and sharing still work.':
    'Rute dikunci. Peta, ekspor, dan berbagi tetap berfungsi.',
  'Route locked. Unlock editing to change it.':
    'Rute dikunci. Buka kunci pengeditan untuk mengubahnya.',
  'Editing unlocked.': 'Kunci pengeditan dibuka.',
  Daylight: 'Siang hari',
  'Route coloring': 'Pewarnaan rute',
  Elevation: 'Ketinggian',
  'No significant climbs on this route.':
    'Tidak ada tanjakan berarti di rute ini.',
  max: 'maks.',
  Hardest: 'Terberat',
  'Check: tunnel or bridge?': 'Periksa: terowongan atau jembatan?',
  'Loading elevation…': 'Memuat ketinggian…',
  'Grade loaded.': 'Kemiringan dimuat.',
  'Surface loaded.': 'Permukaan dimuat.',
  'Crossings loaded.': 'Penyeberangan dimuat.',
  'Shoulder loaded.': 'Bahu jalan dimuat.',
  'Attention loaded.': 'Perhatian dimuat.',
  'Elevation unavailable.': 'Ketinggian tidak tersedia.',
  'Elevation unavailable. Try again.': 'Ketinggian tidak tersedia. Coba lagi.',
  'Elevation service returned an invalid response.':
    'Layanan ketinggian mengirim respons yang tidak valid.',
  'No elevation data for this route.':
    'Tidak ada data ketinggian untuk rute ini.',
  'Elevation estimated from terrain.': 'Ketinggian diperkirakan dari medan.',
  'Recorded in the imported file.': 'Terekam dalam file yang diimpor.',
  'Elevation here': 'Ketinggian di sini',
  Surface: 'Permukaan',
  'Valhalla returned an invalid response.':
    'Valhalla mengirim respons yang tidak valid.',
  'Loading surface…': 'Memuat permukaan…',
  'Surface unavailable.': 'Permukaan tidak tersedia.',
  'Road data usage limit reached. Try again later.':
    'Batas penggunaan data jalan tercapai. Coba lagi nanti.',
  Paved: 'Beraspal',
  Unpaved: 'Tak beraspal',
  Unknown: 'Tidak diketahui',
  'No elevation data here.': 'Tidak ada data ketinggian di sini.',
  'Elevation data: Copernicus DEM GLO-90 via Open-Meteo':
    'Data ketinggian: Copernicus DEM GLO-90 melalui Open-Meteo',
  'Route marks': 'Tanda rute',
  'Direction arrows': 'Panah arah',
  'Weather on the map': 'Cuaca di peta',
  Grade: 'Kemiringan',
  'Steep descent (8%+)': 'Turunan curam (8%+)',
  'Descent (3–8%)': 'Turunan (3–8%)',
  'Flat (under 3%)': 'Datar (di bawah 3%)',
  'Climb (3–8%)': 'Tanjakan (3–8%)',
  'Steep climb (8%+)': 'Tanjakan curam (8%+)',
  None: 'Tidak ada',
  Day: 'Siang',
  Twilight: 'Fajar/senja',
  Dark: 'Gelap',
  'Choose a departure date': 'Pilih tanggal keberangkatan',
  'Simulate route': 'Simulasikan rute',
  Simulate: 'Simulasi',
  'See how the route will go, without using your location.':
    'Lihat bagaimana rute akan berjalan, tanpa menggunakan lokasi Anda.',
  Play: 'Putar',
  Pause: 'Jeda',
  'Playback speed': 'Kecepatan putar',
  'Position along the route': 'Posisi di sepanjang rute',
  'Very high UV': 'UV sangat tinggi',
  'Extreme UV': 'UV ekstrem',
  Departure: 'Keberangkatan',
  Sunrise: 'Matahari terbit',
  Sunset: 'Matahari terbenam',
  Distance: 'Jarak',
  Time: 'Waktu',
  Arrival: 'Kedatangan',
  Start: 'Titik awal',
  Destination: 'Tujuan',
  Via: 'Singgahan',
  // Recorded activities (#156).
  'Recorded activity': 'Aktivitas terekam',
  // Share image (#45).
  'Route image': 'Gambar rute',
  'For messages and social media': 'Untuk pesan dan media sosial',
  'Share image': 'Bagikan gambar',
  'Preview of the image': 'Pratinjau gambar',
  Format: 'Format',
  'Day and departure': 'Hari dan keberangkatan',
  'The departure and the expected arrival':
    'Keberangkatan dan perkiraan kedatangan',
  'Start and destination': 'Titik awal dan tujuan',
  'Start and end': 'Awal dan akhir',
  'The meeting point and where the route ends':
    'Titik kumpul dan tempat rute berakhir',
  'Hide them to keep 500 m around each private':
    'Sembunyikan agar 500 m di sekitar masing-masing tetap privat',
  'Weather on the way': 'Cuaca di perjalanan',
  'The forecast Weather shows for this departure':
    'Prakiraan yang ditampilkan Cuaca untuk keberangkatan ini',
  'Open Weather with a departure to include it':
    'Buka Cuaca dengan keberangkatan untuk menyertakannya',
  Climbs: 'Tanjakan',
  'Time in each speed band and the top speed':
    'Waktu di setiap rentang kecepatan dan kecepatan tertinggi',
  'Health data: average, highest and time in each band':
    'Data kesehatan: rata-rata, tertinggi, dan waktu di setiap rentang',
  'Average and time in each band': 'Rata-rata dan waktu di setiap rentang',
  'From the elevation profile': 'Dari profil ketinggian',
  'This route has no climbs to show':
    'Rute ini tidak memiliki tanjakan untuk ditampilkan',
  'Open Elevation to include them': 'Buka Ketinggian untuk menyertakannya',
  'Message sent with it': 'Pesan yang dikirim bersamanya',
  'This route is too large for the page address. Reloading the page may lose your changes.':
    'Rute ini terlalu besar untuk alamat halaman. Memuat ulang halaman bisa menghilangkan perubahan Anda.',
  'This route is too large for the page address. Reloading the page may lose your changes: save the route or export a file.':
    'Rute ini terlalu besar untuk alamat halaman. Memuat ulang halaman bisa menghilangkan perubahan Anda: simpan rute atau ekspor file.',
  'This route is too large for the page address. Reloading the page may lose your changes: save the route.':
    'Rute ini terlalu besar untuk alamat halaman. Memuat ulang halaman bisa menghilangkan perubahan Anda: simpan rute.',
  'This route is too large for the page address. Reloading the page may lose your changes: export a file.':
    'Rute ini terlalu besar untuk alamat halaman. Memuat ulang halaman bisa menghilangkan perubahan Anda: ekspor file.',
  'Reloading may lose this route': 'Memuat ulang bisa menghilangkan rute ini',
  'This route is too long for a link. Share the file instead.':
    'Rute ini terlalu panjang untuk tautan. Bagikan filenya saja.',
  'Link not copied: route too long. Share the file instead.':
    'Tautan tidak disalin: rute terlalu panjang. Bagikan filenya saja.',
  'Dismiss notification': 'Tutup pemberitahuan',
  'The link opens the route with its start and destination.':
    'Tautan membuka rute beserta titik awal dan tujuannya.',
  'With its start and destination hidden, the route is too short to draw.':
    'Jika titik awal dan tujuannya disembunyikan, rute terlalu pendek untuk digambar.',
  'The image is made on this device. Only the map tiles of its view are loaded; nothing else is sent.':
    'Gambar dibuat di perangkat ini. Hanya petak peta untuk tampilannya yang dimuat; tidak ada data lain yang dikirim.',
  Share: 'Bagikan',
  Download: 'Unduh',
  'Expected arrival': 'Perkiraan tiba',
  'On the way': 'Di perjalanan',
  Invitation: 'Undangan',
  'no rain expected': 'tidak diperkirakan hujan',
  'Avg. heart rate': 'Detak jantung rata-rata',
  'Avg. power': 'Daya rata-rata',
  'Avg. cadence': 'Kadens rata-rata',
  'Avg. temperature': 'Suhu rata-rata',
  'time in each band': 'waktu di setiap rentang',
  'Making the image…': 'Membuat gambar…',
  'The image could not be made.': 'Gambar tidak dapat dibuat.',
  'Image download started.': 'Pengunduhan gambar dimulai.',
  'Image download started. Its map is missing or incomplete.':
    'Pengunduhan gambar dimulai. Petanya tidak ada atau tidak lengkap.',
  'Image shared. Its map is missing or incomplete.':
    'Gambar dibagikan. Petanya tidak ada atau tidak lengkap.',
  'Moving time': 'Waktu bergerak',
  'Heart rate': 'Detak jantung',
  Cadence: 'Kadens',
  Power: 'Daya',
  Temperature: 'Suhu',
  Climb: 'Tanjakan',
  'Values shown': 'Nilai yang ditampilkan',
  HR: 'Detak',
  'L/R': 'Ki/Ka',
  'Grd.': 'Kmr.',
  'Power balance': 'Keseimbangan daya',
  'Spd.': 'Kec.',
  'Cad.': 'Kad.',
  'Pwr.': 'Daya',
  'Alt.': 'Ktg.',
  Clock: 'Jam',
  'Time of day': 'Waktu setempat',
  Altitude: 'Ketinggian',
  'Highest point': 'Titik tertinggi',
  'Max. speed': 'Kecepatan maks.',
  'Max. HR': 'Detak jantung maks.',
  'Max. cadence': 'Kadens maks.',
  'Max. power': 'Daya maks.',
  Speed: 'Kecepatan',
  Charts: 'Grafik',
  'Not recorded in this activity': 'Tidak terekam dalam aktivitas ini',
  'Too little variation to color': 'Variasinya terlalu kecil untuk diwarnai',
  'Use as route': 'Gunakan sebagai rute',
  'Close activity': 'Tutup aktivitas',
  'Play activity': 'Putar aktivitas',
  'Times and sensor values are read on this device only and are not saved.':
    'Waktu dan nilai sensor hanya dibaca di perangkat ini dan tidak disimpan.',
  'Activity opened. Its times and values stay on this device.':
    'Aktivitas dibuka. Waktu dan nilainya tetap di perangkat ini.',
  'Activity closed. The planned route is as you left it.':
    'Aktivitas ditutup. Rute yang direncanakan tetap seperti semula.',
  // Print route (#25).
  'Print route': 'Cetak rute',
  Booklet: 'Buklet',
  Pocket: 'Saku',
  Map: 'Peta',
  Gray: 'Abu-abu',
  Line: 'Garis',
  Color: 'Warna',
  'Turn by turn': 'Per belokan',
  'Directions are not available for this route':
    'Petunjuk arah tidak tersedia untuk rute ini',
  'Loads the directions, as the Itinerary does':
    'Memuat petunjuk arah, seperti tab Petunjuk arah',
  'Drawing the maps…': 'Menggambar peta…',
  'Loading directions…': 'Memuat petunjuk arah…',
  'PDF made without turns: directions are not available now.':
    'PDF dibuat tanpa belokan: petunjuk arah sedang tidak tersedia.',
  '1 sheet, 8 pages': '1 lembar, 8 halaman',
  descent: 'penurunan',
  'Elevation profile': 'Profil ketinggian',
  Point: 'Titik',
  Passage: 'Waktu lewat',
  Roads: 'Jalan',
  'Times at the average speed of': 'Waktu pada kecepatan rata-rata',
  'no stops': 'tanpa waktu berhenti',
  Instruction: 'Petunjuk',
  'The directions follow traffic rules.':
    'Petunjuk arah mengikuti aturan lalu lintas.',
  'The forecast changes: check it again before leaving.':
    'Prakiraan bisa berubah: cek lagi sebelum berangkat.',
  Notes: 'Catatan',
  Printed: 'Dicetak',
  'Making the PDF…': 'Membuat PDF…',
  // Crossings (#39).
  Crossings: 'Penyeberangan',
  Bridge: 'Jembatan',
  Tunnel: 'Terowongan',
  Ferry: 'Feri',
  Toll: 'Tol',
  Gate: 'Gerbang',
  Border: 'Perbatasan',
  bridge: 'jembatan',
  bridges: 'jembatan',
  tunnel: 'terowongan',
  tunnels: 'terowongan',
  ferry: 'feri',
  ferries: 'feri',
  toll: 'gerbang tol',
  tolls: 'gerbang tol',
  gate: 'gerbang',
  gates: 'gerbang',
  border: 'perbatasan',
  borders: 'perbatasan',
  'Loading crossings…': 'Memuat penyeberangan…',
  'Crossings unavailable.': 'Penyeberangan tidak tersedia.',
  'No connection. The crossings will load when the connection returns.':
    'Tidak ada koneksi. Penyeberangan akan dimuat setelah koneksi kembali.',
  'No crossing mapped on this route.':
    'Tidak ada penyeberangan yang tercatat di rute ini.',
  Attention: 'Perhatian',
  'Steep grade (8%+)': 'Kemiringan curam (8%+)',
  'No surface data': 'Tanpa data permukaan',
  'Grades not checked: elevation unavailable.':
    'Kemiringan tidak diperiksa: ketinggian tidak tersedia.',
  'Steep grades, unpaved roads and the dark':
    'Kemiringan curam, jalan tak beraspal, dan bagian gelap',
  'No steep, unpaved or dark stretch on this route.':
    'Tidak ada bagian curam, tak beraspal, atau gelap di rute ini.',
  'No steep or unpaved stretch on this route.':
    'Tidak ada bagian curam atau tak beraspal di rute ini.',
  Shoulder: 'Bahu jalan',
  'With shoulder': 'Dengan bahu jalan',
  'Not mapped': 'Tidak tercatat',
  'No shoulder mapped on this route.':
    'Tidak ada bahu jalan yang tercatat di rute ini.',
  'Loading shoulders…': 'Memuat bahu jalan…',
  'Shoulders unavailable.': 'Bahu jalan tidak tersedia.',
  'Shoulders are not available for a route this long.':
    'Bahu jalan tidak tersedia untuk rute sepanjang ini.',
  'Surface is not available for a route this long.':
    'Permukaan tidak tersedia untuk rute sepanjang ini.',
  'Crossings are not available for a route this long.':
    'Penyeberangan tidak tersedia untuk rute sepanjang ini.',
  'No connection. The shoulders will load when the connection returns.':
    'Tidak ada koneksi. Bahu jalan akan dimuat setelah koneksi kembali.',
  'A booklet or pocket book, as a PDF': 'Buklet atau buku saku, sebagai PDF',
  'Open Elevation to include it': 'Buka Ketinggian untuk menyertakannya',
  'Scan to open the route': 'Pindai untuk membuka rute',
  sunset: 'matahari terbenam',
  'from North': 'dari utara',
  'from North-east': 'dari timur laut',
  'from East': 'dari timur',
  'from South-east': 'dari tenggara',
  'from South': 'dari selatan',
  'from South-west': 'dari barat daya',
  'from West': 'dari barat',
  'from North-west': 'dari barat laut',
  'Both sides, folded in half.': 'Dua sisi, dilipat dua.',
  'Front only: fold, cut the middle, fold into a book.':
    'Satu sisi: lipat, potong bagian tengah, lipat menjadi buku.',
  'Arrows: where the wind blows, thicker when stronger.':
    'Panah: arah angin bertiup, makin tebal makin kencang.',
  'The PDF could not be made.': 'PDF tidak dapat dibuat.',
  'PDF download started.': 'Pengunduhan PDF dimulai.',
  'PDF download started. A map in it is missing or incomplete.':
    'Pengunduhan PDF dimulai. Ada peta di dalamnya yang hilang atau tidak lengkap.',
  'PDF shared. A map in it is missing or incomplete.':
    'PDF dibagikan. Ada peta di dalamnya yang hilang atau tidak lengkap.',
  'more cards: print as Booklet': 'kartu lainnya: cetak sebagai Buklet',
  'more steps: print as Booklet': 'petunjuk lainnya: cetak sebagai Buklet',
  'more stretches: print as Booklet': 'bagian lainnya: cetak sebagai Buklet',
  Stretch: 'Bagian',
  'Grades and surface not loaded.': 'Kemiringan dan permukaan belum dimuat.',
  'Grades not loaded.': 'Kemiringan belum dimuat.',
  'Surface not loaded.': 'Permukaan belum dimuat.',
  'Tap Attention in the panel to include it':
    'Ketuk Perhatian di panel untuk menyertakannya',
  'Surface, crossings and shoulders are printed once loaded on the map.':
    'Permukaan, penyeberangan, dan bahu jalan dicetak setelah dimuat di peta.',
  Experimental: 'Eksperimental',
};
const patterns: Words['patterns'] = [
  [/^Edit favorite: (.+)$/, (name) => `Edit favorit: ${name}`],
  [/^Delete favorite: (.+)$/, (name) => `Hapus favorit: ${name}`],
  // The favorites an Undo brings back, and those it could not.
  [
    /^(?:Favorite|(\d+) favorites) deleted\.( Another could not be deleted\.)?$/,
    (n, failed) =>
      `${n ? `${n} favorit dihapus` : 'Favorit dihapus'}.${failed ? ' Satu lagi tidak dapat dihapus.' : ''}`,
  ],
  [
    /^(?=.)(?:(\d+) favorites? restored\.)?(?: ?Could not restore, name in use: (.+?)\.)?(?: ?Could not restore, storage failed: (.+)\.)?$/,
    (n, taken, failed) =>
      [
        n && `${n} favorit dipulihkan.`,
        taken && `Tidak dipulihkan, nama sudah dipakai: ${taken}.`,
        failed && `Tidak dipulihkan, penyimpanan gagal: ${failed}.`,
      ]
        .filter(Boolean)
        .join(' '),
  ],
  [
    /^Imported (1 route|\d+ routes)(?: and (1 favorite|\d+ favorites))?\. Existing names were kept\.( Newer changes on your account, deletions included, prevail\.)?$/,
    (routes, favorites, account) => {
      const n = (text: string) => text.split(' ')[0];
      return `${n(routes)} rute${favorites ? ` dan ${n(favorites)} favorit` : ''} diimpor. Nama yang sudah ada dipertahankan.${account ? ' Perubahan yang lebih baru di akun Anda, termasuk penghapusan, diutamakan.' : ''}`;
    },
  ],
  [/^Stop (\d+)$/, (n) => `Singgahan ${n}`],
  // The share image's weather line (#45).
  [/^rain possible around (.+)$/, (time) => `mungkin hujan sekitar ${time}`],
  // The wind's strength and relation to the route (`windText`).
  [
    /^(Light|Moderate|Strong|Very strong)(?: to (moderate|strong|very strong))? (headwind|tailwind|crosswind|wind)(, direction unavailable)?$/,
    (low, high, wind, unavailable) => {
      const strength: Record<string, string> = {
        light: 'lemah',
        moderate: 'sedang',
        strong: 'kencang',
        'very strong': 'sangat kencang',
      };
      const kind: Record<string, string> = {
        headwind: 'Angin depan',
        tailwind: 'Angin belakang',
        crosswind: 'Angin samping',
        wind: 'Angin',
      };
      return `${kind[wind]} ${strength[low.toLowerCase()]}${high ? ` hingga ${strength[high]}` : ''}${unavailable ? ', arah tidak tersedia' : ''}`;
    },
  ],
  [/^headwind around (.+)$/, (time) => `angin depan sekitar ${time}`],
  // The sign at a maneuver (#135): its first destination and exit number.
  [/^toward (.+)$/, (place) => `arah ${place}`],
  [/^Exit ([0-9][0-9A-Za-z-]*)$/, (n) => `Jalan keluar ${n}`],
  // Spoken directions (`src/navigation-voice.ts`): distance words and the
  // maneuver's own translation, mid-sentence.
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), you will arrive\.$/,
    (d) => `Dalam ${spokenDistance(d)}, Anda akan sampai di tujuan.`,
  ],
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), you reach (.+)\.$/,
    (d, stop) =>
      `Dalam ${spokenDistance(d)}, Anda akan ${stop === 'Return to start' ? 'kembali ke titik awal' : `sampai di ${spokenStop(stop)}`}.`,
  ],
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), (.+?)(?: onto (.+))?\.$/,
    (d, instruction, road) =>
      `Dalam ${spokenDistance(d)}, ${spokenInstruction(instruction)}${road ? ` ke ${road}` : ''}.`,
  ],
  [
    /^(.+?)(?: onto (.+))? now\.$/,
    (instruction, road) =>
      `Sekarang ${spokenInstruction(instruction)}${road ? ` ke ${road}` : ''}.`,
  ],
  [
    /^Contains modified Copernicus Sentinel data (2016 & 2017|2025)$/,
    (year) =>
      `Berisi data Copernicus Sentinel yang dimodifikasi dari ${year.replace('&', 'dan')}`,
  ],
  [/^Open saved route: (.*?)$/, (n) => `Buka rute tersimpan: ${n}`],
  [/^Delete saved route: (.*?)$/, (n) => `Hapus rute tersimpan: ${n}`],

  [
    // Numbers and units are joined by a no-break space (`withUnit`): \s.
    /^(.*?)\s(km\/h|mph), no stops$/,
    (n, u) => `${n}\u00a0${u}, tanpa waktu berhenti`,
  ],
  [/^Location of point (\d+)$/, (n) => `Lokasi titik ${n}`],
  [/^Clear location of point (\d+)$/, (n) => `Kosongkan lokasi titik ${n}`],
  [/^Results for point (\d+)$/, (n) => `Hasil untuk titik ${n}`],
  [/^Search of point (\d+)$/, (n) => `Pencarian titik ${n}`],
  [
    /^Set (the start|the destination|stop (\d+)) on the map$/,
    (p, n) =>
      `Tentukan ${n ? `singgahan ${n}` : p === 'the start' ? 'titik awal' : 'tujuan'} di peta`,
  ],

  [
    /^Avoiding unpaved roads adds (.+)\.$/,
    (distance) => `Menghindari jalan tak beraspal menambah ${distance}.`,
  ],
  [/^(.+) in the dark$/, (distance) => `${distance} dalam gelap`],
  [
    /^(Steep|Unpaved) (in|for) ([\d.,].*)$/,
    (kind, when, distance) =>
      `${kind === 'Steep' ? 'Curam' : 'Tak beraspal'} ${when === 'in' ? `${distance} lagi` : `sepanjang ${distance}`}`,
  ],
  [/^(\d+) steep grades?$/, (n) => `${n} bagian curam`],
  [/^([\d.,].*) unpaved$/, (distance) => `${distance} tak beraspal`],
  [
    /^([\d.,].*) without surface data$/,
    (distance) => `${distance} tanpa data permukaan`,
  ],
  [/^([\d.,\s]+) requests$/, (n) => `${n} permintaan`],
  [
    /^The last route came from (.+), the fallback\.$/,
    (router) => `Rute terakhir berasal dari ${router}, layanan pengganti.`,
  ],
  [
    /^The last route came from (.+)\.$/,
    (router) => `Rute terakhir berasal dari ${router}.`,
  ],
  [
    /^Shoulder: (.+) of the route \((.+)\); the rest not mapped\.$/,
    (share, length) =>
      `Bahu jalan: ${share} dari rute (${length}); sisanya tidak tercatat.`,
  ],
  [
    /^Leave by (.+) to arrive before sunset\.$/,
    (time) =>
      `Berangkat paling lambat ${time} agar tiba sebelum matahari terbenam.`,
  ],
  [
    /^Daylight at the start from (.+)\.$/,
    (time) => `Di titik awal sudah terang mulai ${time}.`,
  ],
  [
    /^UV (\d+(?:–\d+)?) · (Low|Moderate|High|Very high|Extreme)$/,
    (value, category) =>
      `UV ${value} · ${({ Low: 'rendah', Moderate: 'sedang', High: 'tinggi', 'Very high': 'sangat tinggi', Extreme: 'ekstrem' } as Record<string, string>)[category]}`,
  ],
  [
    /^(\S+\s(?:km|mi)) of (\S+\s(?:km|mi))$/,
    (done, all) => `${done} dari ${all}`,
  ],
  // Recorded activities (#156).
  [/^max\. (.+)$/, (value) => `maks. ${value}`],
  [
    /^avg\. (.+) · max\. (.+)$/,
    (average, max) => `rata-rata ${average} · maks. ${max}`,
  ],
  [/^Under (.+)$/, (value) => `Di bawah ${value}`],
  [/^(.+) and over$/, (value) => `${value} ke atas`],
  [
    /^(\S+)\s(bpm|W), max\. (\S+)$/,
    (n, unit, max) => `${n}\u00a0${unit}, maks. ${max}`,
  ],
  [/^Stop of (\d+) min skipped$/, (n) => `Berhenti ${n} menit dilewati`],
  [/^total (.+)$/, (value) => `total ${value}`],
  // A duration, as src/units.ts writes it.
  [/^(\d+)\u00a0min$/, (m) => `${m}\u00a0mnt`],
  [/^(\d+)h (\d+)\u00a0min$/, (h, m) => `${h}\u00a0jam ${m}\u00a0mnt`],
  // Sunset and sunrise ahead while navigating, on screen and spoken.
  [/^Sunset in (\d+) min$/, (n) => `Matahari terbenam dalam ${n}\u00a0menit`],
  [/^Sunrise in (\d+) min$/, (n) => `Matahari terbit dalam ${n}\u00a0menit`],
  [
    /^Sunset in (\d+) minutes?\.$/,
    (n) => `Matahari terbenam dalam ${n} menit.`,
  ],
  [/^About (-?[\d.,\s]+\s(?:m|ft))$/, (value) => `Sekitar ${value}`],
  [
    /^Min (.+) · Max (.+) · Avg (.+)$/,
    (min, max, avg) => `Min. ${min} · Maks. ${max} · Rata-rata ${avg}`,
  ],
  [
    /^(.+) · (.+) · Gain so far (.+) · Loss so far (.+)$/,
    (at, ele, up, down) =>
      `${at} · ${ele} · Kenaikan sejauh ini ${up} · Penurunan sejauh ini ${down}`,
  ],
  [
    /^Elevation gain (.+) · Elevation loss (.+)$/,
    (up, down) => `Kenaikan ${up} · Penurunan ${down}`,
  ],
  [
    /^Finding directions… (\d+)\/(\d+)$/,
    (a, b) => `Mencari petunjuk arah… ${a}/${b}`,
  ],
  [
    /^(Weather|Elevation) usage limit reached\. Try again in (\d+)(s| min| h)\.$/,
    (kind, n, unit) =>
      `Batas penggunaan ${kind === 'Weather' ? 'cuaca' : 'ketinggian'} tercapai. Coba lagi dalam ${wait(n, unit)}.`,
  ],
  [/^Recalculate in (\d+) s$/, (n) => `Hitung ulang dalam ${n}\u00a0detik`],
  // The account's last sync and its request limits (src/app/account/).
  [/^Synced at (.+)$/, (time) => `Disinkronkan pukul ${time}`],
  [
    /^([\d.,\s]+|< 1) KB of ([\d.,\s]+) KB$/,
    (used, limit) => `${used}\u00a0KB dari ${limit}\u00a0KB`,
  ],
  [
    /^less than 1 KB of ([\d.,\s]+) KB$/,
    (limit) => `kurang dari 1\u00a0KB dari ${limit}\u00a0KB`,
  ],
  [
    /^(\d+) items could not be read here and are in the file as stored\.$/,
    (n) =>
      `${n} item tidak dapat dibaca di sini dan ada di file sebagaimana tersimpan.`,
  ],
  [
    /^(\d+) items only on this device$/,
    (n) => `${n} item hanya di perangkat ini`,
  ],
  [
    /^(\d+) routes only on this device$/,
    (n) => `${n} rute hanya di perangkat ini`,
  ],
  [
    /^(\d+) places only on this device$/,
    (n) => `${n} tempat hanya di perangkat ini`,
  ],
  [
    /^(\d+) routes on the account could not be read$/,
    (n) => `${n} rute di akun tidak dapat dibaca`,
  ],
  [
    /^(\d+) places on the account could not be read$/,
    (n) => `${n} tempat di akun tidak dapat dibaca`,
  ],
  [
    /^(\d+) items on the account could not be read$/,
    (n) => `${n} item di akun tidak dapat dibaca`,
  ],
  [/^Last checked at (.+)$/, (time) => `Terakhir diperiksa pukul ${time}`],
  [
    /^Last checked on (.+) at (.+)$/,
    (date, time) => `Terakhir diperiksa ${date} pukul ${time}`,
  ],
  [/^Sync warning: (.*?)$/, (n) => `Peringatan sinkronisasi: ${n}`],
  [/^Last synced at (.+)$/, (time) => `Terakhir disinkronkan pukul ${time}`],
  [
    /^Last synced on (.+) at (.+)$/,
    (date, time) => `Terakhir disinkronkan ${date} pukul ${time}`,
  ],
  [
    /^Synced on (.+) at (.+)$/,
    (date, time) => `Disinkronkan ${date} pukul ${time}`,
  ],
  // New code's countdown, and its notice, which ends with a period.
  [
    /^New code in (\d+)s(\.?)$/,
    (n, end) => `Kode baru dalam ${n}\u00a0detik${end}`,
  ],
  [
    /^Too many codes were requested\. Try again in (\d+)(s| min| h)\.$/,
    (n, unit) =>
      `Terlalu banyak kode yang diminta. Coba lagi dalam ${wait(n, unit)}.`,
  ],
  [
    /^Too many attempts\. Try again in (\d+)(s| min| h)\.$/,
    (n, unit) => `Terlalu banyak percobaan. Coba lagi dalam ${wait(n, unit)}.`,
  ],
  [/^Step (\d+) of (\d+)$/, (a, b) => `Langkah ${a} dari ${b}`],
  [/^(\d) of (\d)$/, (a, b) => `${a} dari ${b}`],
  [
    /^We sent a code to (.+)\. It is valid for 10 minutes\.$/,
    (email) => `Kami mengirim kode ke ${email}. Kode berlaku 10 menit.`,
  ],
  [/^Climbs \((\d+)\)$/, (n) => `Tanjakan (${n})`],
  [/^Roundabout, exit (\d+)$/, (n) => `Bundaran, jalan keluar ke-${n}`],
  [
    /^Weather sampled at (\d+) of (\d+) stops\.$/,
    (a, b) => `Cuaca diambil di ${a} dari ${b} singgahan.`,
  ],
  [/^Point (\d+)$/, (n) => `Titik ${n}`],
  [
    /^Move the map to place point (\d+)$/,
    (n) => `Geser peta untuk menempatkan titik ${n}`,
  ],
  [
    /^(\d+) more samples? here(, none worse)?$/,
    (n, none) =>
      `${n} sampel lagi di sini${none ? ', tidak ada yang lebih buruk' : ''}`,
  ],
  [
    /^(\d+) of (\d+) with alerts$/,
    (a, b) => `${a} dari ${b} dengan peringatan`,
  ],
  [
    /^(\d+) points far from the track were not imported\.$/,
    (n) => `${n} titik yang jauh dari trek tidak diimpor.`,
  ],
  [
    /^(\d+) points past the 50-point limit were not imported\.$/,
    (n) => `${n} titik yang melewati batas 50 titik tidak diimpor.`,
  ],
  [
    /^(Route ready\. )?Off the road: (.*?)\.( The route uses the nearest road\.)?$/,
    (ready, p, nearest) =>
      `${ready ? 'Rute siap. ' : ''}Di luar jalan: ${p.replaceAll('point ', 'titik ')}.${nearest ? ' Rute memakai jalan terdekat.' : ''}`,
  ],
  [
    /^Route imported, without (\d+) points? of the file\. Edits recalculate only the changed sections\.$/,
    (n) =>
      `Rute diimpor, tanpa ${n} titik dari file. Pengeditan hanya menghitung ulang bagian yang berubah.`,
  ],

  [/^1 local road section · (.+)$/, (d) => `1 bagian jalan lokal · ${d}`],
  [
    /^This route cannot be followed exactly in (\d+) places:$/,
    (n) => `Rute ini tidak dapat diikuti persis di ${n} tempat:`,
  ],
  [
    /^(\d+) local road sections · (.+)$/,
    (n, d) => `${n} bagian jalan lokal · ${d}`,
  ],
  [/^Itinerary \((\d+)\)$/, (n) => `Petunjuk arah (${n})`],

  [/^(\d+) points$/, (n) => `${n} titik`],
  [/^(\d+) points at this place$/, (n) => `${n} titik di tempat ini`],
  [/^(\d+) points close together$/, (n) => `${n} titik yang berdekatan`],
  [/^See the (\d+) points$/, (n) => `Lihat ${n} titik`],
  [/^(\d+) crossings here$/, (n) => `${n} penyeberangan di sini`],
  [/^(\d+) instructions$/, (n) => `${n} petunjuk`],
  [
    /^(\d+) stretch(?:es)?(; grades and surface once loaded)?$/,
    (n, partial) =>
      `${n} bagian${partial ? '; kemiringan dan permukaan setelah dimuat' : ''}`,
  ],
  [
    /^(\d+) (?:sheet|sheets), (\d+) pages$/,
    (n, pages) => `${n} lembar, ${pages} halaman`,
  ],
  [/^at ([\d.,]+\s(?:km\/h|mph))$/, (speed) => `pada ${speed}`],
  [/^Set point (\d+)\.$/, (n) => `Tentukan titik ${n}.`],
  [/^Stop · (.+)$/, (at) => `Singgahan · ${at}`],
  [/^Select point (\d+)$/, (n) => `Pilih titik ${n}`],
  [/^Remove point (\d+)$/, (n) => `Hapus titik ${n}`],
  [/^Move point (\d+)$/, (n) => `Geser titik ${n}`],
  [/^(\d+)\. (Start|Destination|Via)$/, (n, kind) => `${n}. ${idID[kind]}`],
];
/** How long to wait, with the unit as a word. */
const wait = (n: string, unit: string) =>
  `${n}\u00a0${{ s: 'detik', min: 'menit', h: 'jam' }[unit.trim()] ?? unit}`;
/** A spoken distance: the unit word translated. */
function spokenDistance(distance: string): string {
  const words: Record<string, string> = {
    meters: 'meter',
    kilometers: 'kilometer',
    feet: 'kaki',
    miles: 'mil',
  };
  return distance.replace(/[a-z]+$/, (w) => words[w] ?? w);
}
/** What a spoken arrival reaches: a place keeps its capital. */
function spokenStop(stop: string): string {
  if (/^Stop(?: \d+)?$/.test(stop))
    return translate(stop, 'id-ID').toLowerCase();
  return translate(stop, 'id-ID');
}
const ORDINALS = [
  'pertama',
  'kedua',
  'ketiga',
  'keempat',
  'kelima',
  'keenam',
  'ketujuh',
  'kedelapan',
  'kesembilan',
  'kesepuluh',
];
/**
 * A maneuver instruction to be spoken: translated, mid-sentence, with the
 * verb the banner leaves out.
 */
function spokenInstruction(instruction: string): string {
  const source = instruction.charAt(0).toUpperCase() + instruction.slice(1);
  const words = translate(source, 'id-ID')
    .replace(/^Lurus$/, 'lurus terus')
    .replace(/^Terus$/, 'lanjutkan perjalanan')
    .replace(
      /^(Kiri|Kanan)$/,
      (_, side: string) => `belok ${side.toLowerCase()}`,
    )
    .replace(
      /^(Jalan keluar|Jalur penghubung)\b/,
      (way) => `ambil ${way.toLowerCase()}`,
    )
    .replace(/^Bundaran$/, 'masuk bundaran')
    .replace(
      /^Bundaran, jalan keluar ke-(\d+)$/,
      (_, n: string) =>
        `di bundaran ambil jalan keluar ${ORDINALS[Number(n) - 1] ?? `ke-${n}`}`,
    );
  return words.charAt(0).toLowerCase() + words.slice(1);
}
export const dictionary: Words = { words: idID, patterns };
